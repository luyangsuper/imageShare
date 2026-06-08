module.exports = {
  PORT: 4567,
  WX_APPID: 'wx8f15147182f4d6ef',
  WX_SECRET: process.env.WX_SECRET || '',
  // 管理员微信 openid；本地开发可先填 dev_openid_local
  ADMIN_OPENIDS: (process.env.ADMIN_OPENIDS || 'dev_openid_local').split(',').filter(Boolean),
  SESSION_EXPIRE_DAYS: 30
}
