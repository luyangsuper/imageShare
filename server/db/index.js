const fs = require('fs')
const path = require('path')
const Database = require('better-sqlite3')
const { parsePathMeta } = require('../constants/categories')

const DB_DIR = path.join(__dirname, '../data')
const DB_FILE = path.join(DB_DIR, 'app.db')
const META_FILE = path.join(__dirname, '../content/meta.json')
const CONTENT_DIR = path.join(__dirname, '../content/images')

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'])
const VIDEO_EXT = new Set(['.mp4', '.mov', '.webm', '.m4v'])

let db

function getDb() {
  if (!db) {
    throw new Error('数据库尚未初始化，请先调用 initDb()')
  }
  return db
}

function ensureDbDir() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true })
  }
}

function ensureContentDir() {
  if (!fs.existsSync(CONTENT_DIR)) {
    fs.mkdirSync(CONTENT_DIR, { recursive: true })
  }
}

function getMediaType(ext) {
  if (VIDEO_EXT.has(ext)) return 'video'
  if (IMAGE_EXT.has(ext)) return 'image'
  return null
}

function readLegacyMeta() {
  try {
    if (fs.existsSync(META_FILE)) {
      return JSON.parse(fs.readFileSync(META_FILE, 'utf-8'))
    }
  } catch (err) {
    console.warn('读取 meta.json 失败:', err.message)
  }
  return {}
}

function initSchema(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      relative_path TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('image', 'video')),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_media_category ON media(category);
    CREATE INDEX IF NOT EXISTS idx_media_created_at ON media(created_at DESC);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      openid TEXT NOT NULL UNIQUE,
      nickname TEXT NOT NULL DEFAULT '',
      avatar TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin', 'user')),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      openid TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_openid ON sessions(openid);
  `)

  migrateSchema(database)

  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_media_sub_category ON media(sub_category);
  `)
}

function migrateSchema(database) {
  const columns = database.prepare('PRAGMA table_info(media)').all()
  const hasSubCategory = columns.some((column) => column.name === 'sub_category')

  if (!hasSubCategory) {
    database.exec(`ALTER TABLE media ADD COLUMN sub_category TEXT NOT NULL DEFAULT ''`)
  }

  const legacyMeta = readLegacyMeta()
  const rows = database.prepare('SELECT relative_path FROM media').all()

  const update = database.prepare(`
    UPDATE media
    SET category = @category, sub_category = @subCategory, updated_at = @updatedAt
    WHERE relative_path = @relativePath
  `)

  for (const row of rows) {
    const { category, subCategory } = parsePathMeta(row.relative_path, legacyMeta)
    update.run({
      relativePath: row.relative_path,
      category,
      subCategory,
      updatedAt: Date.now()
    })
  }
}

function scanFilesOnDisk() {
  ensureContentDir()
  const legacyMeta = readLegacyMeta()
  const files = []

  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true })

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)

      if (entry.isDirectory()) {
        walk(fullPath)
        continue
      }

      if (!entry.isFile()) continue

      const ext = path.extname(entry.name).toLowerCase()
      const type = getMediaType(ext)
      if (!type) continue

      const relativePath = path.relative(CONTENT_DIR, fullPath).replace(/\\/g, '/')
      const stat = fs.statSync(fullPath)
      const baseName = path.basename(entry.name, ext)
      const fileMeta = legacyMeta[relativePath] || legacyMeta[entry.name] || {}
      const { category, subCategory } = parsePathMeta(relativePath, fileMeta)

      files.push({
        relativePath,
        title: fileMeta.title || baseName,
        description: fileMeta.description || '',
        category,
        subCategory,
        type: fileMeta.type || type,
        createdAt: stat.mtimeMs
      })
    }
  }

  walk(CONTENT_DIR)
  return files
}

function syncFilesystem() {
  const database = getDb()
  const insert = database.prepare(`
    INSERT OR IGNORE INTO media (
      relative_path, title, description, category, sub_category, type, created_at, updated_at
    ) VALUES (
      @relativePath, @title, @description, @category, @subCategory, @type, @createdAt, @createdAt
    )
  `)

  const updateMeta = database.prepare(`
    UPDATE media
    SET title = @title,
        description = @description,
        category = @category,
        sub_category = @subCategory,
        type = @type,
        updated_at = @createdAt
    WHERE relative_path = @relativePath
  `)

  const files = scanFilesOnDisk()
  let imported = 0
  let updated = 0

  for (const file of files) {
    const result = insert.run(file)
    if (result.changes > 0) {
      imported++
    } else {
      updateMeta.run(file)
      updated++
    }
  }

  const dbRows = database.prepare('SELECT relative_path FROM media').all()
  const fileSet = new Set(files.map((item) => item.relativePath))
  let removed = 0

  for (const row of dbRows) {
    if (!fileSet.has(row.relative_path)) {
      database.prepare('DELETE FROM media WHERE relative_path = ?').run(row.relative_path)
      removed++
    }
  }

  if (imported > 0 || updated > 0 || removed > 0) {
    console.log(`数据库同步完成：新增 ${imported} 条，更新 ${updated} 条，清理 ${removed} 条`)
  }
}

function initDb() {
  ensureDbDir()
  ensureContentDir()
  db = new Database(DB_FILE)
  db.pragma('journal_mode = WAL')
  initSchema(db)
  syncFilesystem()
  return db
}

module.exports = {
  initDb,
  getDb,
  CONTENT_DIR,
  DB_FILE
}
