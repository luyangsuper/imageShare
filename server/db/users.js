const { v4: uuidv4 } = require('uuid')
const { getDb } = require('./index')
const { ADMIN_OPENIDS } = require('../config')

const SESSION_MS = 30 * 24 * 60 * 60 * 1000

function isAdminOpenid(openid) {
  const db = getDb()
  const setting = db.prepare("SELECT value FROM settings WHERE key = 'admin_openids'").get()
  const fromDb = setting ? JSON.parse(setting.value) : []
  const all = new Set([...ADMIN_OPENIDS, ...fromDb])
  return all.has(openid)
}

function getRole(openid) {
  return isAdminOpenid(openid) ? 'admin' : 'user'
}

function getRoleLabel(role) {
  return role === 'admin' ? '管理员SVIP' : '普通用户'
}

function upsertUser({ openid, nickname = '', avatar = '' }) {
  const db = getDb()
  const role = getRole(openid)
  const now = Date.now()
  const existing = db.prepare('SELECT * FROM users WHERE openid = ?').get(openid)

  if (existing) {
    db.prepare(`
      UPDATE users
      SET nickname = ?, avatar = ?, role = ?, updated_at = ?
      WHERE openid = ?
    `).run(nickname || existing.nickname, avatar || existing.avatar, role, now, openid)
  } else {
    db.prepare(`
      INSERT INTO users (openid, nickname, avatar, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(openid, nickname || '微信用户', avatar, role, now, now)
  }

  return getUserByOpenid(openid)
}

function getUserByOpenid(openid) {
  const db = getDb()
  const row = db.prepare('SELECT * FROM users WHERE openid = ?').get(openid)
  if (!row) return null

  return {
    openid: row.openid,
    nickname: row.nickname,
    avatar: row.avatar,
    role: row.role,
    roleLabel: getRoleLabel(row.role)
  }
}

function createSession(openid) {
  const db = getDb()
  const token = uuidv4().replace(/-/g, '')
  const expiresAt = Date.now() + SESSION_MS

  db.prepare(`
    INSERT INTO sessions (token, openid, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).run(token, openid, expiresAt, Date.now())

  return { token, expiresAt }
}

function getSession(token) {
  const db = getDb()
  const row = db.prepare('SELECT * FROM sessions WHERE token = ?').get(token)
  if (!row) return null
  if (row.expires_at < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
    return null
  }
  return row
}

function deleteSession(token) {
  const db = getDb()
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
}

module.exports = {
  upsertUser,
  getUserByOpenid,
  createSession,
  getSession,
  deleteSession,
  getRoleLabel,
  isAdminOpenid
}
