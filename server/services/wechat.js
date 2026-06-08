const https = require('https')
const { WX_APPID, WX_SECRET } = require('../config')

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let raw = ''
      res.on('data', (chunk) => { raw += chunk })
      res.on('end', () => {
        try {
          resolve(JSON.parse(raw))
        } catch (err) {
          reject(err)
        }
      })
    }).on('error', reject)
  })
}

async function code2Session(code) {
  if (!WX_SECRET) {
    console.warn('[开发模式] 未配置 WX_SECRET，使用模拟 openid: dev_openid_local')
    return {
      openid: 'dev_openid_local',
      session_key: 'dev_session'
    }
  }

  const url = [
    'https://api.weixin.qq.com/sns/jscode2session',
    `?appid=${WX_APPID}`,
    `&secret=${WX_SECRET}`,
    `&js_code=${code}`,
    '&grant_type=authorization_code'
  ].join('')

  const data = await httpsGet(url)

  if (data.errcode) {
    throw new Error(data.errmsg || '微信登录失败')
  }

  return data
}

module.exports = {
  code2Session
}
