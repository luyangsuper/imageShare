const auth = require('./utils/auth')

App({
  onLaunch() {
    this.globalData.token = auth.getToken()
    this.globalData.user = auth.getUser()
  },

  globalData: {
    user: null,
    token: '',
    systemInfo: null
  }
})
