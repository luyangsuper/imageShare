const { getBaseUrl } = require('./config')
const auth = require('./auth')

const request = (options) => {
  const { url, method = 'GET', data = {}, header = {}, authRequired = true } = options
  const isJson = (header['content-type'] || '').includes('application/json')
  const token = auth.getToken()
  const baseUrl = getBaseUrl()

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${baseUrl}${url}`,
      method,
      data: isJson && method !== 'GET' ? JSON.stringify(data) : data,
      header: {
        'content-type': 'application/json',
        ...(authRequired && token ? { Authorization: `Bearer ${token}` } : {}),
        ...header
      },
      success: (res) => {
        if (res.statusCode === 401) {
          auth.clearAuth()
          auth.redirectToLogin()
          reject(new Error((res.data && res.data.message) || '请先登录'))
          return
        }

        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
          return
        }

        if (res.statusCode === 404) {
          reject(new Error(
            (res.data && res.data.message) || '接口不存在，请执行 npm run server 重启后台'
          ))
          return
        }

        const message = (res.data && res.data.message) || `请求失败(${res.statusCode})`
        reject(new Error(message))
      },
      fail: (err) => {
        reject(new Error(
          `${err.errMsg || '网络请求失败'}（${baseUrl}${url}）`
        ))
      }
    })
  })
}

module.exports = {
  get: (url, data, header, authRequired) => request({ url, method: 'GET', data, header, authRequired }),
  post: (url, data, header, authRequired) => request({ url, method: 'POST', data, header, authRequired }),
  put: (url, data, header, authRequired) => request({ url, method: 'PUT', data, header, authRequired }),
  del: (url, data, header, authRequired) => request({ url, method: 'DELETE', data, header, authRequired })
}
