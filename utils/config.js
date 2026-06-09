// 端口需与 server/config.js 保持一致
const PORT = 4567

// 真机/预览用：换 WiFi 或热点后改这里（ipconfig 查看 WLAN 的 IPv4）
const LAN_HOST = '10.78.0.158'

function getBaseUrl() {
  try {
    const { platform } = wx.getSystemInfoSync()
    if (platform === 'devtools') {
      return `http://127.0.0.1:${PORT}`
    }
  } catch (e) {
    // 非小程序环境（如单元测试）
  }
  return `http://${LAN_HOST}:${PORT}`
}

module.exports = {
  PORT,
  LAN_HOST,
  getBaseUrl
}
