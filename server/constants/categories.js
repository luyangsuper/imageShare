const CATEGORY_TREE = [
  { name: '壁纸', subCategories: ['普通图', '动图'] },
  { name: '表情包', subCategories: ['普通图', '动图'] },
  { name: '视频', subCategories: [] }
]

const CATEGORIES = CATEGORY_TREE.map((item) => item.name)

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

function formatCategoryLabel(category, subCategory) {
  if (!subCategory) return category
  return `${category} · ${subCategory}`
}

module.exports = {
  CATEGORY_TREE,
  CATEGORIES,
  getSubCategories,
  normalizeCategory,
  normalizeSubCategory,
  formatCategoryLabel
}
