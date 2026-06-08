const { getSession, getUserByOpenid } = require('../db/users')

function authRequired(req, res, next) {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : req.headers['x-token']

  if (!token) {
    return res.status(401).json({ code: 401, message: '请先登录' })
  }

  const session = getSession(token)
  if (!session) {
    return res.status(401).json({ code: 401, message: '登录已过期，请重新登录' })
  }

  const user = getUserByOpenid(session.openid)
  if (!user) {
    return res.status(401).json({ code: 401, message: '用户不存在' })
  }

  req.token = token
  req.user = user
  next()
}

function adminRequired(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ code: 403, message: '需要管理员权限' })
  }
  next()
}

module.exports = {
  authRequired,
  adminRequired
}
