/**
 * 角色主题配置（小程序端）
 * 新增角色：在此添加配置，并在 server/constants/roles.js 同步角色定义
 */
const DEFAULT_ROLE = 'user'

const THEMES = {
  user: {
    key: 'user',
    primary: '#c2410c',
    primaryDark: '#9a3412',
    primaryLight: '#fff7ed',
    primaryMuted: '#ffedd5',
    tagColor: '#9a3412',
    tagBg: '#fff7ed',
    tagBorder: '#fed7aa',
    navBarBg: '#f4f1ec',
    navBarFront: '#000000'
  },
  admin: {
    key: 'admin',
    primary: '#b45309',
    primaryDark: '#92400e',
    primaryLight: '#fffbeb',
    primaryMuted: '#fef3c7',
    tagColor: '#92400e',
    tagBg: '#fffbeb',
    tagBorder: '#fde68a',
    navBarBg: '#fffbeb',
    navBarFront: '#000000'
  },
  vip: {
    key: 'vip',
    primary: '#4f46e5',
    primaryDark: '#4338ca',
    primaryLight: '#eef2ff',
    primaryMuted: '#e0e7ff',
    tagColor: '#3730a3',
    tagBg: '#eef2ff',
    tagBorder: '#c7d2fe',
    navBarBg: '#eef2ff',
    navBarFront: '#000000'
  }
}

function getTheme(role) {
  return THEMES[role] || THEMES[DEFAULT_ROLE]
}

function getThemeVars(role) {
  const theme = getTheme(role)
  return {
    '--color-primary': theme.primary,
    '--color-primary-dark': theme.primaryDark,
    '--color-primary-light': theme.primaryLight,
    '--color-primary-muted': theme.primaryMuted,
    '--color-tag': theme.tagColor,
    '--color-tag-bg': theme.tagBg,
    '--color-tag-border': theme.tagBorder,
    '--shadow-primary': `0 12rpx 32rpx ${theme.primary}47`
  }
}

function varsToStyle(vars) {
  return Object.entries(vars)
    .map(([key, value]) => `${key}:${value}`)
    .join(';')
}

function applyRole(role) {
  const theme = getTheme(role)
  return {
    key: theme.key,
    theme: theme,
    style: varsToStyle(getThemeVars(role))
  }
}

function applyNavBar(role) {
  const theme = getTheme(role)
  wx.setNavigationBarColor({
    frontColor: theme.navBarFront,
    backgroundColor: theme.navBarBg,
    animation: { duration: 200, timingFunc: 'easeIn' }
  })
}

function syncGlobal(role) {
  const applied = applyRole(role)
  const app = getApp()
  if (app) {
    app.globalData.themeKey = applied.key
    app.globalData.themeStyle = applied.style
  }
  applyNavBar(role)
  return applied
}

module.exports = {
  DEFAULT_ROLE,
  THEMES,
  getTheme,
  getThemeVars,
  applyRole,
  applyNavBar,
  syncGlobal
}
