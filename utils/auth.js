const TOKEN_KEY = 'token'
const USER_KEY = 'user'

const getToken = () => wx.getStorageSync(TOKEN_KEY) || ''

const setAuth = (token, user) => {
  wx.setStorageSync(TOKEN_KEY, token)
  wx.setStorageSync(USER_KEY, user)
  const app = getApp()
  if (app) {
    app.globalData.user = user
    app.globalData.token = token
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
}

const isLoggedIn = () => !!getToken()

const isAdmin = () => {
  const user = getUser()
  return !!(user && user.role === 'admin')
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
  redirectToLogin,
  ensureLogin
}
