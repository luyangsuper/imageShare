const TOKEN_KEY = 'token'
const USER_KEY = 'user'
const theme = require('./theme')

const getToken = () => wx.getStorageSync(TOKEN_KEY) || ''

const setAuth = (token, user) => {
  wx.setStorageSync(TOKEN_KEY, token)
  wx.setStorageSync(USER_KEY, user)
  const app = getApp()
  if (app) {
    app.globalData.user = user
    app.globalData.token = token
  }
  const applied = theme.syncGlobal(user?.role || theme.DEFAULT_ROLE)
  if (app) {
    app.globalData.themeKey = applied.key
    app.globalData.themeStyle = applied.style
  }
}

const getUser = () => {
  const cached = wx.getStorageSync(USER_KEY)
  if (cached) return cached
  const app = getApp()
  return app && app.globalData.user ? app.globalData.user : null
}

const clearAuth = () => {
  wx.removeStorageSync(TOKEN_KEY)
  wx.removeStorageSync(USER_KEY)
  const app = getApp()
  if (app) {
    app.globalData.user = null
    app.globalData.token = ''
  }
  const applied = theme.syncGlobal(theme.DEFAULT_ROLE)
  if (app) {
    app.globalData.themeKey = applied.key
    app.globalData.themeStyle = applied.style
  }
}

const isLoggedIn = () => !!getToken()

const isAdmin = () => {
  const user = getUser()
  return !!(user && user.role === 'admin')
}

const getRole = () => {
  const user = getUser()
  return (user && user.role) || 'user'
}

const redirectToLogin = () => {
  wx.reLaunch({ url: '/pages/login/login' })
}

const ensureLogin = () => {
  if (!isLoggedIn()) {
    redirectToLogin()
    return false
  }
  return true
}

module.exports = {
  getToken,
  setAuth,
  getUser,
  clearAuth,
  isLoggedIn,
  isAdmin,
  getRole,
  redirectToLogin,
  ensureLogin
}
