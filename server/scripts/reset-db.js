const fs = require('fs')
const path = require('path')
const Database = require('better-sqlite3')

const DB_FILE = path.join(__dirname, '../data/app.db')

if (!fs.existsSync(DB_FILE)) {
  console.log('数据库不存在，无需清空')
  process.exit(0)
}

try {
  const db = new Database(DB_FILE)
  db.exec(`
    DROP TABLE IF EXISTS media;
    DROP TABLE IF EXISTS sessions;
    DROP TABLE IF EXISTS users;
  `)
  db.close()
  console.log('数据库已清空')
} catch (err) {
  console.error('清空失败:', err.message)
  process.exit(1)
}
