const path = require('path')
const fs = require('fs')
const express = require('express')
const multer = require('multer')
const { v4: uuidv4 } = require('uuid')
const {
  normalizeCategory,
  normalizeSubCategory,
  buildStoragePath
} = require('../constants/categories')
const { authRequired, adminRequired } = require('../middleware/auth')
const { createMedia, updateMedia, deleteMedia, getImageById, CONTENT_DIR } = require('../data/store')

const router = express.Router()

function getCategoryFromReq(req) {
  return normalizeCategory(req.query.category || req.body.category)
}

function getSubCategoryFromReq(req) {
  const category = getCategoryFromReq(req)
  return normalizeSubCategory(category, req.query.subCategory || req.body.subCategory)
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const category = getCategoryFromReq(req)
    const subCategory = getSubCategoryFromReq(req)
    const dir = subCategory
      ? path.join(CONTENT_DIR, category, subCategory)
      : path.join(CONTENT_DIR, category)
    ensureDir(dir)
    cb(null, dir)
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg'
    cb(null, `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true)
    } else {
      cb(new Error('仅支持图片或视频文件'))
    }
  }
})

router.use(authRequired, adminRequired)

router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ code: 400, message: '请上传文件' })
  }

  const category = getCategoryFromReq(req)
  const subCategory = getSubCategoryFromReq(req)
  const title = (req.body.title || '').trim()
  const description = (req.body.description || '').trim()
  const isVideo = category === '视频'
  const isValid = isVideo
    ? req.file.mimetype.startsWith('video/')
    : req.file.mimetype.startsWith('image/')

  if (!isValid) {
    fs.unlinkSync(req.file.path)
    return res.status(400).json({
      code: 400,
      message: isVideo ? '视频分类请选择视频文件' : '该分类请选择图片文件'
    })
  }

  const relativePath = buildStoragePath(category, subCategory, req.file.filename)
  const type = isVideo ? 'video' : 'image'
  const finalTitle = title || path.basename(req.file.filename, path.extname(req.file.filename))

  createMedia({
    relativePath,
    title: finalTitle,
    description,
    category,
    subCategory,
    type
  })

  res.json({
    code: 0,
    message: '上传成功',
    data: { id: relativePath, type, category, subCategory }
  })
})

router.put('/media/:id', (req, res) => {
  const id = decodeURIComponent(req.params.id)
  const media = getImageById(id)

  if (!media) {
    return res.status(404).json({ code: 404, message: '内容不存在' })
  }

  try {
    const updated = updateMedia(id, {
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      subCategory: req.body.subCategory
    })

    res.json({ code: 0, message: '更新成功', data: updated })
  } catch (err) {
    res.status(400).json({ code: 400, message: err.message || '更新失败' })
  }
})

router.delete('/media/:id', (req, res) => {
  const id = decodeURIComponent(req.params.id)
  const media = getImageById(id)

  if (!media) {
    return res.status(404).json({ code: 404, message: '内容不存在' })
  }

  deleteMedia(id)
  res.json({ code: 0, message: '删除成功' })
})

module.exports = router
