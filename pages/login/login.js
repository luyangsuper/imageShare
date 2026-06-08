const auth = require('../../utils/auth')
const api = require('../../utils/api')

Page({
  data: {
    loading: true,
    error: ''
  },

  onLoad() {
    this.handleLogin()
  },

  async handleLogin() {
    if (auth.isLoggedIn()) {
      try {
        await api.fetchMe()
        wx.reLaunch({ url: '/pages/index/index' })
        return
      } catch (err) {
        auth.clearAuth()
      }
    }

    try {
      await api.login()
      wx.reLaunch({ url: '/pages/index/index' })
    } catch (err) {
      this.setData({
        loading: false,
        error: err.message || '登录失败，请重试'
      })
    }
  },

  retryLogin() {
    this.setData({ loading: true, error: '' })
    this.handleLogin()
  }
})
