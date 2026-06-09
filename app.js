const auth = require('./utils/auth')
const cloud = require('./utils/cloud')
const theme = require('./utils/theme')

App({
  onLaunch() {
    cloud.initCloud()
    this.globalData.user = auth.getUser()
    this.globalData.token = auth.getToken()

    const user = this.globalData.user
    const applied = theme.syncGlobal(user?.role || theme.DEFAULT_ROLE)
    this.globalData.themeKey = applied.key
    this.globalData.themeStyle = applied.style
  },

  globalData: {
    user: null,
    token: '',
    themeKey: theme.DEFAULT_ROLE,
    themeStyle: ''
  }
})
