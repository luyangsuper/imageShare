const { CATEGORIES, getSubCategories } = require('../../utils/categories')
const auth = require('../../utils/auth')
const api = require('../../utils/api')

Page({
  data: {
    tempFilePath: '',
    mediaType: 'image',
    title: '',
    description: '',
    categories: CATEGORIES,
    categoryIndex: 0,
    category: CATEGORIES[0],
    subCategories: getSubCategories(CATEGORIES[0]),
    subCategoryIndex: 0,
    subCategory: getSubCategories(CATEGORIES[0])[0] || '',
    uploading: false
  },

  onLoad() {
    if (!auth.ensureLogin()) return

    if (!auth.isAdmin()) {
      wx.showToast({ title: '需要管理员权限', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }
  },

  onCategoryChange(e) {
    const index = Number(e.detail.value)
    const category = this.data.categories[index]
    const subCategories = getSubCategories(category)

    this.setData({
      categoryIndex: index,
      category,
      subCategories,
      subCategoryIndex: 0,
      subCategory: subCategories[0] || '',
      tempFilePath: '',
      mediaType: 'image'
    })
  },

  onSubCategoryChange(e) {
    const index = Number(e.detail.value)
    this.setData({
      subCategoryIndex: index,
      subCategory: this.data.subCategories[index],
      tempFilePath: '',
      mediaType: 'image'
    })
  },

  chooseFile() {
    const { category } = this.data

    if (category === '视频') {
      wx.chooseVideo({
        sourceType: ['album', 'camera'],
        compressed: false,
        success: (res) => {
          this.setData({ tempFilePath: res.tempFilePath, mediaType: 'video' })
        }
      })
      return
    }

    wx.chooseImage({
      count: 1,
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ tempFilePath: res.tempFilePaths[0], mediaType: 'image' })
      }
    })
  },

  clearFile() {
    this.setData({ tempFilePath: '', mediaType: 'image' })
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value })
  },

  onDescInput(e) {
    this.setData({ description: e.detail.value })
  },

  async submit() {
    const { tempFilePath, title, description, category, subCategory, uploading } = this.data

    if (uploading) return

    if (!tempFilePath) {
      wx.showToast({ title: '请先选择文件', icon: 'none' })
      return
    }

    this.setData({ uploading: true })

    try {
      await api.uploadImage({
        filePath: tempFilePath,
        title: title.trim(),
        description: description.trim(),
        category,
        subCategory
      })

      wx.showToast({ title: '上传成功', icon: 'success' })
      this.setData({
        tempFilePath: '',
        mediaType: 'image',
        title: '',
        description: ''
      })
    } catch (err) {
      wx.showToast({ title: err.message || '上传失败', icon: 'none' })
    } finally {
      this.setData({ uploading: false })
    }
  }
})
