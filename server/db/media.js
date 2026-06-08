const fs = require('fs')
const path = require('path')
const { getDb, CONTENT_DIR } = require('./index')
const { CATEGORY_TREE, formatCategoryLabel, buildStoragePath, normalizeCategory, normalizeSubCategory } = require('../constants/categories')

function rowToMedia(row) {
  return {
    id: row.relative_path,
    url: `/content/images/${row.relative_path}`,
    title: row.title,
    description: row.description,
    category: row.category,
    subCategory: row.sub_category,
    categoryLabel: formatCategoryLabel(row.category, row.sub_category),
    type: row.type,
    createdAt: row.created_at
  }
}

function getImages({ page = 1, pageSize = 10, category = '', subCategory = '' } = {}) {
  const db = getDb()
  const offset = (page - 1) * pageSize
  const params = []
  const conditions = []

  if (category) {
    conditions.push('category = ?')
    params.push(category)
  }

  if (subCategory) {
    conditions.push('sub_category = ?')
    params.push(subCategory)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const total = db.prepare(`SELECT COUNT(*) AS count FROM media ${where}`).get(...params).count
  const rows = db.prepare(`
    SELECT * FROM media
    ${where}
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, pageSize, offset)

  return {
    list: rows.map(rowToMedia),
    total,
    hasMore: offset + rows.length < total
  }
}

function getImageById(relativePath) {
  const db = getDb()
  const row = db.prepare('SELECT * FROM media WHERE relative_path = ?').get(relativePath)
  return row ? rowToMedia(row) : null
}

function getCategories() {
  return CATEGORY_TREE
}

function createMedia({ relativePath, title, description, category, subCategory, type }) {
  const db = getDb()
  const now = Date.now()

  db.prepare(`
    INSERT INTO media (
      relative_path, title, description, category, sub_category, type, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(relativePath, title, description, category, subCategory || '', type, now, now)

  return getImageById(relativePath)
}

function updateMediaRecord(oldPath, { title, description, category, subCategory, type, newRelativePath }) {
  const db = getDb()
  const now = Date.now()
  const targetPath = newRelativePath || oldPath

  db.prepare(`
    UPDATE media
    SET relative_path = ?, title = ?, description = ?, category = ?, sub_category = ?, type = ?, updated_at = ?
    WHERE relative_path = ?
  `).run(targetPath, title, description, category, subCategory || '', type, now, oldPath)

  return getImageById(targetPath)
}

function moveMediaFile(oldRelativePath, category, subCategory) {
  const oldFull = path.join(CONTENT_DIR, oldRelativePath)
  if (!fs.existsSync(oldFull)) {
    throw new Error('文件不存在')
  }

  const filename = path.basename(oldRelativePath)
  const newRelativePath = buildStoragePath(category, subCategory, filename)
  const newFull = path.join(CONTENT_DIR, newRelativePath)

  if (oldFull === newFull) {
    return oldRelativePath
  }

  fs.mkdirSync(path.dirname(newFull), { recursive: true })

  if (fs.existsSync(newFull)) {
    throw new Error('目标路径已存在同名文件')
  }

  fs.renameSync(oldFull, newFull)
  return newRelativePath
}

function updateMedia(relativePath, payload) {
  const current = getImageById(relativePath)
  if (!current) return null

  const category = normalizeCategory(payload.category || current.category)
  const subCategory = normalizeSubCategory(category, payload.subCategory !== undefined ? payload.subCategory : current.subCategory)
  const title = (payload.title !== undefined ? payload.title : current.title).trim()
  const description = (payload.description !== undefined ? payload.description : current.description).trim()
  const type = payload.type || current.type

  const newRelativePath = moveMediaFile(relativePath, category, subCategory)

  return updateMediaRecord(relativePath, {
    title,
    description,
    category,
    subCategory,
    type,
    newRelativePath
  })
}

function deleteMedia(relativePath) {
  const db = getDb()
  const fullPath = path.join(CONTENT_DIR, relativePath)

  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath)
  }

  return db.prepare('DELETE FROM media WHERE relative_path = ?').run(relativePath)
}

module.exports = {
  getImages,
  getImageById,
  getCategories,
  createMedia,
  updateMedia,
  deleteMedia
}
