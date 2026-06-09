const express = require('express')
const {
  normalizeCategory,
  normalizeSubCategory
} = require('../constants/categories')
const { authRequired, adminRequired } = require('../middleware/auth')
const { createMedia, createMediaPack, updateMedia, deleteMedia, getImageById } = require('../data/store')

const router = express.Router()

router.use(authRequired, adminRequired)

router.post('/media/pack', (req, res) => {
  const previewFileId = (req.body.previewFileId || '').trim()
  const itemFileIds = Array.isArray(req.body.itemFileIds) ? req.body.itemFileIds : []
  const title = (req.body.title || '').trim()
  const description = (req.body.description || '').trim()
  const category = normalizeCategory(req.body.category)
  const subCategory = normalizeSubCategory(category, req.body.subCategory)

  if (category !== '表情包') {
    return res.status(400).json({ code: 400, message: '仅表情包支持套装上传' })
  }

  if (!previewFileId || !previewFileId.startsWith('cloud://')) {
    return res.status(400).json({ code: 400, message: '无效的预览图 ID' })
  }

  const validItems = itemFileIds.filter((id) => typeof id === 'string' && id.startsWith('cloud://'))
  if (!validItems.length) {
    return res.status(400).json({ code: 400, message: '请至少上传一张表情包' })
  }

  try {
    const media = createMediaPack({
      previewFileId,
      itemFileIds: validItems,
      title: title || '未命名表情包',
      description,
      category,
      subCategory
    })

    res.json({
      code: 0,
      message: '上传成功',
      data: media
    })
  } catch (err) {
    res.status(400).json({ code: 400, message: err.message || '创建套装失败' })
  }
})

router.post('/media', (req, res) => {
  const fileId = (req.body.fileId || '').trim()
  const title = (req.body.title || '').trim()
  const description = (req.body.description || '').trim()
  const category = normalizeCategory(req.body.category)
  const subCategory = normalizeSubCategory(category, req.body.subCategory)
  const type = req.body.type === 'video' ? 'video' : 'image'

  if (!fileId || !fileId.startsWith('cloud://')) {
    return res.status(400).json({ code: 400, message: '无效的云文件 ID' })
  }

  const media = createMedia({
    fileId,
    title: title || '未命名',
    description,
    category,
    subCategory,
    type
  })

  res.json({
    code: 0,
    message: '上传成功',
    data: media
  })
})

router.put('/media/:id', (req, res) => {
  const id = decodeURIComponent(req.params.id)
  const media = getImageById(id)

  if (!media) {
    return res.status(404).json({ code: 404, message: '内容不存在' })
  }

  try {
    const result = updateMedia(id, {
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      subCategory: req.body.subCategory,
      type: req.body.type,
      fileId: req.body.fileId,
      previewFileId: req.body.previewFileId,
      itemFileIds: Array.isArray(req.body.itemFileIds) ? req.body.itemFileIds : undefined
    })

    if (!result || !result.media) {
      return res.status(404).json({ code: 404, message: '内容不存在' })
    }

    res.json({
      code: 0,
      message: '更新成功',
      data: result.media,
      oldFileIds: result.oldFileIds || []
    })
  } catch (err) {
    res.status(400).json({ code: 400, message: err.message || '更新失败' })
  }
})

router.delete('/media/:id', (req, res) => {
  const id = decodeURIComponent(req.params.id)
  const media = deleteMedia(id)

  if (!media) {
    return res.status(404).json({ code: 404, message: '内容不存在' })
  }

  res.json({
    code: 0,
    message: '删除成功',
    data: {
      fileId: media.fileId || '',
      fileIds: media.fileIds || [media.fileId].filter(Boolean)
    }
  })
})

module.exports = router
