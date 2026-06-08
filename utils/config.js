// 端口需与 server/config.js 保持一致；真机调试时改成局域网 IP，例如 http://192.168.1.100:4567
// 开发者工具里建议用 127.0.0.1，比 localhost 更稳定
const DEV_BASE_URL = 'http://127.0.0.1:4567'
module.exports = {
  BASE_URL: DEV_BASE_URL
}
