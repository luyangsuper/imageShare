const CATEGORY_TREE = [
  { name: '壁纸', subCategories: ['普通图', '动图'] },
  { name: '表情包', subCategories: ['普通图', '动图'] },
  { name: '视频', subCategories: [] }
]

const CATEGORIES = CATEGORY_TREE.map((item) => item.name)
const SUB_CATEGORIES = ['普通图', '动图']

function getSubCategories(category) {
  const found = CATEGORY_TREE.find((item) => item.name === category)
  return found ? [...found.subCategories] : []
}

function normalizeCategory(category) {
  const value = (category || '').trim()
  return CATEGORIES.includes(value) ? value : CATEGORIES[0]
}

function normalizeSubCategory(category, subCategory) {
  const subs = getSubCategories(category)
  if (subs.length === 0) return ''
  const value = (subCategory || '').trim()
  return subs.includes(value) ? value : subs[0]
}

function parsePathMeta(relativePath, legacyMeta = {}) {
  const fileMeta = legacyMeta[relativePath] || {}
  const parts = relativePath.split('/')
  const filename = parts[parts.length - 1]
  const ext = filename.includes('.') ? filename.slice(filename.lastIndexOf('.')).toLowerCase() : ''
  const isGif = ext === '.gif'

  if (fileMeta.category && fileMeta.subCategory !== undefined) {
    return {
      category: normalizeCategory(fileMeta.category),
      subCategory: normalizeSubCategory(fileMeta.category, fileMeta.subCategory)
    }
  }

  if (parts.length >= 3 && CATEGORIES.includes(parts[0]) && SUB_CATEGORIES.includes(parts[1])) {
    return { category: parts[0], subCategory: parts[1] }
  }

  if (parts.length === 2) {
    if (parts[0] === '视频') {
      return { category: '视频', subCategory: '' }
    }
    if (parts[0] === '动图') {
      return { category: '壁纸', subCategory: '动图' }
    }
    if (parts[0] === '默认') {
      return { category: '壁纸', subCategory: isGif ? '动图' : '普通图' }
    }
    if (CATEGORIES.includes(parts[0])) {
      return {
        category: parts[0],
        subCategory: isGif ? '动图' : '普通图'
      }
    }
  }

  return {
    category: normalizeCategory(fileMeta.category),
    subCategory: normalizeSubCategory(
      fileMeta.category || '壁纸',
      fileMeta.subCategory || (isGif ? '动图' : '普通图')
    )
  }
}

function buildStoragePath(category, subCategory, filename) {
  if (category === '视频' || !subCategory) {
    return `${category}/${filename}`
  }
  return `${category}/${subCategory}/${filename}`
}

function formatCategoryLabel(category, subCategory) {
  if (!subCategory) return category
  return `${category} · ${subCategory}`
}

module.exports = {
  CATEGORY_TREE,
  CATEGORIES,
  SUB_CATEGORIES,
  getSubCategories,
  normalizeCategory,
  normalizeSubCategory,
  parsePathMeta,
  buildStoragePath,
  formatCategoryLabel
}
