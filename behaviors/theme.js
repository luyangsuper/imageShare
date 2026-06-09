const auth = require('../utils/auth')
const theme = require('../utils/theme')

module.exports = Behavior({
  data: {
    themeKey: theme.DEFAULT_ROLE,
    themeStyle: ''
  },

  methods: {
    applyPageTheme() {
      const user = auth.getUser()
      const role = (user && user.role) || theme.DEFAULT_ROLE
      const applied = theme.syncGlobal(role)
      this.setData({
        themeKey: applied.key,
        themeStyle: applied.style
      })
    }
  },

  pageLifetimes: {
    show() {
      this.applyPageTheme()
    }
  }
})
