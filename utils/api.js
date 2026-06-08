const { BASE_URL } = require('./config')
const auth = require('./auth')
const request = require('./request')

const formatImage = (item) => ({
  ...item,
  createdAt: item.createdAt
})

const wxLogin = () => {
  return new Promise((resolve, reject) => {
    wx.login({
      success: resolve,
      fail: reject
    })
  })
}

const login = async () => {
  const loginRes = await wxLogin()
  if (!loginRes.code) {
    throw new Error('获取登录凭证失败')
  }

  const res = await request.post('/api/auth/login', { code: loginRes.code }, {}, false)
  if (res.code !== 0) throw new Error(res.message || '登录失败')

  auth.setAuth(res.data.token, res.data.user)
  return res.data.user
}

const fetchMe = () => {
  return request.get('/api/auth/me').then((res) => {
    if (res.code !== 0) throw new Error(res.message || '获取用户信息失败')
    auth.setAuth(auth.getToken(), res.data)
    return res.data
  })
}

const logout = () => {
  return request.post('/api/auth/logout').finally(() => {
    auth.clearAuth()
  })
}

const getImages = (page = 1, pageSize = 10, category = '') => {
  return request.get('/api/images', { page, pageSize, category }).then((res) => {
    if (res.code !== 0) throw new Error(res.message || '获取列表失败')
    return {
      list: res.data.list.map(formatImage),
      hasMore: res.data.hasMore
    }
  })
}

const getImageDetail = (id) => {
  return request.get(`/api/images/${encodeURIComponent(id)}`).then((res) => {
    if (res.code !== 0) throw new Error(res.message || '获取详情失败')
    return formatImage(res.data)
  })
}

const uploadImage = ({ filePath, title, description, category, subCategory }) => {
  const token = auth.getToken()
  if (!token) return Promise.reject(new Error('请先登录'))

  const query = [
    `category=${encodeURIComponent(category)}`,
    `subCategory=${encodeURIComponent(subCategory || '')}`
  ].join('&')

  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${BASE_URL}/api/admin/upload?${query}`,
      filePath,
      name: 'file',
      formData: {
        title: title || '',
        description: description || '',
        category: category || '壁纸',
        subCategory: subCategory || ''
      },
      header: {
        Authorization: `Bearer ${token}`
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data)
          if (res.statusCode === 401) {
            auth.clearAuth()
            auth.redirectToLogin()
            reject(new Error(data.message || '请先登录'))
            return
          }
          if (res.statusCode >= 200 && res.statusCode < 300 && data.code === 0) {
            resolve(data.data)
          } else {
            reject(new Error(data.message || '上传失败'))
          }
        } catch (err) {
          reject(err)
        }
      },
      fail: reject
    })
  })
}

const updateMedia = (id, payload) => {
  return request.put(`/api/admin/media/${encodeURIComponent(id)}`, payload).then((res) => {
    if (res.code !== 0) throw new Error(res.message || '更新失败')
    return formatImage(res.data)
  })
}

const deleteMedia = (id) => {
  return request.del(`/api/admin/media/${encodeURIComponent(id)}`).then((res) => {
    if (res.code !== 0) throw new Error(res.message || '删除失败')
    return res
  })
}

module.exports = {
  login,
  fetchMe,
  logout,
  getImages,
  getImageDetail,
  uploadImage,
  updateMedia,
  deleteMedia
}
