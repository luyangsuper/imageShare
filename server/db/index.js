const fs = require('fs')
const path = require('path')
const Database = require('better-sqlite3')

const DB_DIR = path.join(__dirname, '../data')
const DB_FILE = path.join(DB_DIR, 'app.db')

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

function initSchema(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_id TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      sub_category TEXT NOT NULL DEFAULT '',
      type TEXT NOT NULL DEFAULT 'image' CHECK(type IN ('image', 'video', 'pack')),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_media_category ON media(category);
    CREATE INDEX IF NOT EXISTS idx_media_sub_category ON media(sub_category);
    CREATE INDEX IF NOT EXISTS idx_media_created_at ON media(created_at DESC);

    CREATE TABLE IF NOT EXISTS media_pack_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pack_file_id TEXT NOT NULL,
      file_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      UNIQUE(pack_file_id, file_id)
    );

    CREATE INDEX IF NOT EXISTS idx_pack_items_pack ON media_pack_items(pack_file_id);

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      openid TEXT NOT NULL UNIQUE,
      nickname TEXT NOT NULL DEFAULT '',
      avatar TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin', 'user', 'vip')),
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
}

function migrateSchema(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS media_pack_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pack_file_id TEXT NOT NULL,
      file_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      UNIQUE(pack_file_id, file_id)
    );
    CREATE INDEX IF NOT EXISTS idx_pack_items_pack ON media_pack_items(pack_file_id);
  `)

  migrateMediaType(database)
  migrateUserRoles(database)
}

function migrateMediaType(database) {
  const row = database.prepare(`SELECT sql FROM sqlite_master WHERE type='table' AND name='media'`).get()
  if (!row || row.sql.includes("'pack'")) return

  database.exec(`
    PRAGMA foreign_keys=off;
    BEGIN;
    CREATE TABLE media_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_id TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      sub_category TEXT NOT NULL DEFAULT '',
      type TEXT NOT NULL DEFAULT 'image' CHECK(type IN ('image', 'video', 'pack')),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    INSERT INTO media_new (id, file_id, title, description, category, sub_category, type, created_at, updated_at)
      SELECT id, file_id, title, description, category, sub_category, type, created_at, updated_at FROM media;
    DROP TABLE media;
    ALTER TABLE media_new RENAME TO media;
    CREATE INDEX IF NOT EXISTS idx_media_category ON media(category);
    CREATE INDEX IF NOT EXISTS idx_media_sub_category ON media(sub_category);
    CREATE INDEX IF NOT EXISTS idx_media_created_at ON media(created_at DESC);
    COMMIT;
    PRAGMA foreign_keys=on;
  `)
}

function migrateUserRoles(database) {
  const row = database.prepare(`SELECT sql FROM sqlite_master WHERE type='table' AND name='users'`).get()
  if (!row || row.sql.includes("'vip'")) return

  database.exec(`
    PRAGMA foreign_keys=off;
    BEGIN;
    CREATE TABLE users_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      openid TEXT NOT NULL UNIQUE,
      nickname TEXT NOT NULL DEFAULT '',
      avatar TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin', 'user', 'vip')),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    INSERT INTO users_new (id, openid, nickname, avatar, role, created_at, updated_at)
      SELECT id, openid, nickname, avatar, role, created_at, updated_at FROM users;
    DROP TABLE users;
    ALTER TABLE users_new RENAME TO users;
    COMMIT;
    PRAGMA foreign_keys=on;
  `)
}

function initDb() {
  ensureDbDir()
  db = new Database(DB_FILE)
  db.pragma('journal_mode = WAL')
  initSchema(db)
  return db
}

module.exports = {
  initDb,
  getDb,
  DB_FILE
}
