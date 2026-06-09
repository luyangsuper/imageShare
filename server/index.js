const path = require('path')
const os = require('os')

require('dotenv').config({ path: path.join(__dirname, '.env') })

const express = require('express')
const cors = require('cors')
const { initDb } = require('./db')
const { PORT: DEFAULT_PORT, TCB_ENV } = require('./config')
const { isCloudStorageConfigured } = require('./services/cloudStorage')

initDb()

const app = express()
const PORT = process.env.PORT || DEFAULT_PORT

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.get('/api/health', (_req, res) => {
  res.json({ code: 0, message: 'ok' })
})

app.use('/api/auth', require('./routes/auth'))
app.use('/api/images', require('./routes/images'))
app.use('/api/admin', require('./routes/admin'))

app.use((_req, res) => {
  res.status(404).json({ code: 404, message: '接口不存在，请重启后台 npm run server' })
})

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ code: 500, message: err.message || '服务器错误' })
})

const server = app.listen(PORT, () => {
  console.log(`后台已启动: http://localhost:${PORT}`)
  const lanIps = []
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const addr of addrs || []) {
      if (addr.family === 'IPv4' && !addr.internal) {
        lanIps.push(addr.address)
        console.log(`真机/预览请用: http://${addr.address}:${PORT}`)
      }
    }
  }
  if (!lanIps.length) {
    console.warn('未检测到局域网 IPv4，请用 ipconfig 查看后写入 utils/config.js')
  }
  console.log(`云环境: ${TCB_ENV}`)
  if (isCloudStorageConfigured()) {
    console.log('云存储临时链接: 已启用（服务端换取）')
  } else {
    console.warn('云存储临时链接: 未配置 TCB_SECRET_ID / TCB_SECRET_KEY，普通用户可能无法查看图片')
    console.warn('请在腾讯云控制台创建 API 密钥后设置环境变量并重启后台')
  }
})

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n端口 ${PORT} 已被占用，请执行: npm run server:stop\n`)
    process.exit(1)
  }
  throw err
})
