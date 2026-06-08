const express = require('express')
const { getImages, getImageById, getCategories } = require('../data/store')
const { authRequired } = require('../middleware/auth')

const router = express.Router()

router.use(authRequired)
function toPublicUrl(req, filePath) {
  const encoded = filePath.split('/').map(encodeURIComponent).join('/')
  return `${req.protocol}://${req.get('host')}${encoded}`
}

router.get('/', (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1)
  const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 10))
  const category = req.query.category || ''
  const subCategory = req.query.subCategory || ''
  const { list, total, hasMore } = getImages({ page, pageSize, category, subCategory })

  res.json({
    code: 0,
    data: {
      list: list.map((item) => ({
        ...item,
        url: toPublicUrl(req, item.url)
      })),
      total,
      hasMore,
      page,
      pageSize
    }
  })
})

router.get('/categories/list', (_req, res) => {
  res.json({
    code: 0,
    data: getCategories()
  })
})

router.get('/:id', (req, res) => {
  const id = decodeURIComponent(req.params.id)
  const image = getImageById(id)

  if (!image) {
    return res.status(404).json({ code: 404, message: '图片不存在' })
  }

  res.json({
    code: 0,
    data: {
      ...image,
      url: toPublicUrl(req, image.url)
    }
  })
})

module.exports = router
