const path = require('path')
const express = require('express')
const cors = require('cors')
const { initDb } = require('./db')
const { PORT: DEFAULT_PORT } = require('./config')
const imagesRouter = require('./routes/images')

initDb()
const app = express()
const PORT = process.env.PORT || DEFAULT_PORT

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/content/images', express.static(path.join(__dirname, 'content/images')))

app.get('/api/health', (_req, res) => {
  res.json({ code: 0, message: 'ok' })
})

app.use('/api/auth', require('./routes/auth'))
app.use('/api/images', imagesRouter)
app.use('/api/admin', require('./routes/admin'))

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({
    code: 500,
    message: err.message || '服务器错误'
  })
})

const server = app.listen(PORT, () => {
  console.log(`图片分享后台已启动: http://localhost:${PORT}`)
  console.log(`健康检查: http://localhost:${PORT}/api/health`)
  console.log(`数据库文件: ${path.join(__dirname, 'data/app.db')}`)
})

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n端口 ${PORT} 已被占用，请先停止旧进程：`)
    console.error(`  npm run server:stop`)
    console.error(`或临时换端口启动：`)
    console.error(`  $env:PORT=4568; npm run server`)
    console.error(`\n同时记得把 utils/config.js 里的地址改成相同端口。\n`)
    process.exit(1)
  }
  throw err
})
