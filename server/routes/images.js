const express = require('express')
const { getImages, getImageById, getCategories } = require('../data/store')
const { authRequired } = require('../middleware/auth')
const { attachTempUrlsToList, attachTempUrlToItem } = require('../services/cloudStorage')

const router = express.Router()

router.use(authRequired)

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1)
    const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 10))
    const category = req.query.category || ''
    const subCategory = req.query.subCategory || ''
    const keyword = req.query.keyword || ''
    const { list, total, hasMore } = getImages({ page, pageSize, category, subCategory, keyword })
    const resolvedList = await attachTempUrlsToList(list)

    res.json({
      code: 0,
      data: { list: resolvedList, total, hasMore, page, pageSize }
    })
  } catch (err) {
    next(err)
  }
})

router.get('/categories/list', (_req, res) => {
  res.json({ code: 0, data: getCategories() })
})

router.get('/:id', async (req, res, next) => {
  try {
    const id = decodeURIComponent(req.params.id)
    const image = getImageById(id)

    if (!image) {
      return res.status(404).json({ code: 404, message: '内容不存在' })
    }

    const resolved = await attachTempUrlToItem(image)
    res.json({ code: 0, data: resolved })
  } catch (err) {
    next(err)
  }
})

module.exports = router
