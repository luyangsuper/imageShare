const { code2Session } = require('../services/wechat')
const {
  upsertUser,
  createSession,
  deleteSession
} = require('../db/users')

const router = require('express').Router()
const { authRequired } = require('../middleware/auth')

router.post('/login', async (req, res) => {
  try {
    const { code, nickname = '', avatar = '' } = req.body

    if (!code) {
      return res.status(400).json({ code: 400, message: '缺少登录 code' })
    }

    const wxSession = await code2Session(code)
    const user = upsertUser({
      openid: wxSession.openid,
      nickname,
      avatar
    })
    const session = createSession(wxSession.openid)

    console.log(`用户登录: ${user.nickname} (${user.roleLabel}) openid=${wxSession.openid}`)

    if (user.role === 'admin') {
      console.log('管理员已登录')
    } else {
      console.log('如需设为管理员，请将上述 openid 填入 server/config.js 的 ADMIN_OPENIDS')
    }

    res.json({
      code: 0,
      data: {
        token: session.token,
        expiresAt: session.expiresAt,
        user
      }
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ code: 500, message: err.message || '登录失败' })
  }
})

router.get('/me', authRequired, (req, res) => {
  res.json({ code: 0, data: req.user })
})

router.post('/logout', authRequired, (req, res) => {
  deleteSession(req.token)
  res.json({ code: 0, message: '已退出登录' })
})

module.exports = router
