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

function formatCategoryLabel(category, subCategory) {
  if (!subCategory) return category
  return `${category} · ${subCategory}`
}

module.exports = {
  CATEGORY_TREE,
  CATEGORIES,
  getSubCategories,
  formatCategoryLabel
}
