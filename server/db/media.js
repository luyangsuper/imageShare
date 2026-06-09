const { getDb } = require('./index')
const { CATEGORY_TREE, formatCategoryLabel, normalizeCategory, normalizeSubCategory } = require('../constants/categories')

function rowToPackItem(row) {
  return {
    id: row.file_id,
    fileId: row.file_id,
    url: row.file_id,
    sortOrder: row.sort_order
  }
}

function rowToMedia(row) {
  const media = {
    id: row.file_id,
    fileId: row.file_id,
    url: row.file_id,
    title: row.title,
    description: row.description,
    category: row.category,
    subCategory: row.sub_category,
    categoryLabel: formatCategoryLabel(row.category, row.sub_category),
    type: row.type,
    createdAt: row.created_at
  }

  if (row.type === 'pack') {
    media.itemCount = row.item_count || 0
  }

  return media
}

function getPackItems(packFileId) {
  const db = getDb()
  const rows = db.prepare(`
    SELECT file_id, sort_order
    FROM media_pack_items
    WHERE pack_file_id = ?
    ORDER BY sort_order ASC, id ASC
  `).all(packFileId)

  return rows.map(rowToPackItem)
}

function getPackFileIds(packFileId) {
  const items = getPackItems(packFileId)
  return [packFileId, ...items.map((item) => item.fileId)]
}

function getImages({ page = 1, pageSize = 10, category = '', subCategory = '', keyword = '' } = {}) {
  const db = getDb()
  const offset = (page - 1) * pageSize
  const params = []
  const conditions = []

  if (category) {
    conditions.push('m.category = ?')
    params.push(category)
  }

  if (subCategory) {
    conditions.push('m.sub_category = ?')
    params.push(subCategory)
  }

  const trimmedKeyword = (keyword || '').trim()
  if (trimmedKeyword) {
    conditions.push('(m.title LIKE ? OR m.description LIKE ?)')
    const pattern = `%${trimmedKeyword}%`
    params.push(pattern, pattern)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const total = db.prepare(`SELECT COUNT(*) AS count FROM media m ${where}`).get(...params).count
  const rows = db.prepare(`
    SELECT
      m.*,
      CASE
        WHEN m.type = 'pack' THEN (
          SELECT COUNT(*) FROM media_pack_items p WHERE p.pack_file_id = m.file_id
        )
        ELSE 0
      END AS item_count
    FROM media m
    ${where}
    ORDER BY m.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, pageSize, offset)

  return {
    list: rows.map(rowToMedia),
    total,
    hasMore: offset + rows.length < total
  }
}

function getImageById(fileId) {
  const db = getDb()
  const row = db.prepare(`
    SELECT
      m.*,
      CASE
        WHEN m.type = 'pack' THEN (
          SELECT COUNT(*) FROM media_pack_items p WHERE p.pack_file_id = m.file_id
        )
        ELSE 0
      END AS item_count
    FROM media m
    WHERE m.file_id = ?
  `).get(fileId)

  if (!row) return null

  const media = rowToMedia(row)
  if (media.type === 'pack') {
    media.items = getPackItems(fileId)
  }
  return media
}

function getCategories() {
  return CATEGORY_TREE
}

function createMedia({ fileId, title, description, category, subCategory, type }) {
  const db = getDb()
  const now = Date.now()

  db.prepare(`
    INSERT INTO media (
      file_id, title, description, category, sub_category, type, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(fileId, title, description, category, subCategory || '', type, now, now)

  return getImageById(fileId)
}

function createMediaPack({ previewFileId, itemFileIds, title, description, category, subCategory }) {
  const db = getDb()
  const now = Date.now()
  const uniqueItems = [...new Set((itemFileIds || []).filter(Boolean))]

  if (!previewFileId || uniqueItems.length === 0) {
    throw new Error('预览图和表情包内容不能为空')
  }

  const insertPack = db.transaction(() => {
    db.prepare(`
      INSERT INTO media (
        file_id, title, description, category, sub_category, type, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'pack', ?, ?)
    `).run(previewFileId, title, description, category, subCategory || '', now, now)

    const insertItem = db.prepare(`
      INSERT INTO media_pack_items (pack_file_id, file_id, sort_order, created_at)
      VALUES (?, ?, ?, ?)
    `)

    uniqueItems.forEach((fileId, index) => {
      insertItem.run(previewFileId, fileId, index, now)
    })
  })

  insertPack()
  return getImageById(previewFileId)
}

function updateMediaPack(oldPackFileId, payload) {
  const current = getImageById(oldPackFileId)
  if (!current || current.type !== 'pack') {
    throw new Error('不是表情包套装')
  }

  const db = getDb()
  const now = payload.now || Date.now()
  const oldFileIds = []
  const newPreviewFileId = payload.previewFileId && payload.previewFileId.startsWith('cloud://')
    ? payload.previewFileId
    : oldPackFileId

  if (newPreviewFileId !== oldPackFileId) {
    oldFileIds.push(oldPackFileId)
  }

  const oldItemIds = getPackItems(oldPackFileId).map((item) => item.fileId)
  const itemFileIds = Array.isArray(payload.itemFileIds)
    ? payload.itemFileIds.filter((id) => typeof id === 'string' && id.startsWith('cloud://'))
    : null

  if (itemFileIds && itemFileIds.length === 0) {
    throw new Error('请至少保留一张表情包')
  }

  const updatePack = db.transaction(() => {
    if (newPreviewFileId !== oldPackFileId) {
      db.prepare(`
        UPDATE media
        SET file_id = ?, title = ?, description = ?, category = ?, sub_category = ?, updated_at = ?
        WHERE file_id = ?
      `).run(
        newPreviewFileId,
        payload.title,
        payload.description,
        payload.category,
        payload.subCategory || '',
        now,
        oldPackFileId
      )

      db.prepare(`
        UPDATE media_pack_items
        SET pack_file_id = ?
        WHERE pack_file_id = ?
      `).run(newPreviewFileId, oldPackFileId)
    } else {
      db.prepare(`
        UPDATE media
        SET title = ?, description = ?, category = ?, sub_category = ?, updated_at = ?
        WHERE file_id = ?
      `).run(
        payload.title,
        payload.description,
        payload.category,
        payload.subCategory || '',
        now,
        oldPackFileId
      )
    }

    if (itemFileIds) {
      oldItemIds.forEach((id) => {
        if (!itemFileIds.includes(id)) {
          oldFileIds.push(id)
        }
      })

      db.prepare('DELETE FROM media_pack_items WHERE pack_file_id = ?').run(newPreviewFileId)
      const insertItem = db.prepare(`
        INSERT INTO media_pack_items (pack_file_id, file_id, sort_order, created_at)
        VALUES (?, ?, ?, ?)
      `)
      itemFileIds.forEach((id, index) => {
        insertItem.run(newPreviewFileId, id, index, now)
      })
    }
  })

  updatePack()
  return { media: getImageById(newPreviewFileId), oldFileIds }
}

function updateMedia(fileId, payload) {
  const current = getImageById(fileId)
  if (!current) return null

  const category = normalizeCategory(payload.category || current.category)
  const subCategory = normalizeSubCategory(
    category,
    payload.subCategory !== undefined ? payload.subCategory : current.subCategory
  )
  const title = (payload.title !== undefined ? payload.title : current.title).trim()
  const description = (payload.description !== undefined ? payload.description : current.description).trim()
  const type = current.type === 'pack'
    ? 'pack'
    : (payload.type === 'video' || category === '视频' ? 'video' : 'image')
  const now = Date.now()

  if (current.type === 'pack') {
    return updateMediaPack(fileId, {
      title,
      description,
      category,
      subCategory,
      now,
      previewFileId: payload.previewFileId,
      itemFileIds: payload.itemFileIds
    })
  }

  const newFileId = (payload.fileId || '').trim()
  const db = getDb()
  const oldFileIds = []

  if (newFileId && newFileId !== fileId && newFileId.startsWith('cloud://')) {
    oldFileIds.push(fileId)
    db.prepare(`
      UPDATE media
      SET file_id = ?, title = ?, description = ?, category = ?, sub_category = ?, type = ?, updated_at = ?
      WHERE file_id = ?
    `).run(newFileId, title, description, category, subCategory || '', type, now, fileId)

    return { media: getImageById(newFileId), oldFileIds }
  }

  db.prepare(`
    UPDATE media
    SET title = ?, description = ?, category = ?, sub_category = ?, type = ?, updated_at = ?
    WHERE file_id = ?
  `).run(title, description, category, subCategory || '', type, now, fileId)

  return { media: getImageById(fileId), oldFileIds }
}

function deleteMedia(fileId) {
  const current = getImageById(fileId)
  if (!current) return null

  const db = getDb()
  const fileIds = current.type === 'pack' ? getPackFileIds(fileId) : [fileId]

  db.prepare('DELETE FROM media_pack_items WHERE pack_file_id = ?').run(fileId)
  db.prepare('DELETE FROM media WHERE file_id = ?').run(fileId)

  return { ...current, fileIds }
}

module.exports = {
  getImages,
  getImageById,
  getCategories,
  createMedia,
  createMediaPack,
  updateMedia,
  deleteMedia,
  getPackFileIds
}
