const { CATEGORIES, getSubCategories } = require('../../utils/categories')
const auth = require('../../utils/auth')
const api = require('../../utils/api')
const themeBehavior = require('../../behaviors/theme')

const MAX_PACK_ITEMS = api.MAX_PACK_ITEMS

Page({
  behaviors: [themeBehavior],

  data: {
    tempFilePath: '',
    mediaType: 'image',
    previewPath: '',
    packItems: [],
    isPackMode: false,
    maxPackItems: MAX_PACK_ITEMS,
    title: '',
    description: '',
    categories: CATEGORIES,
    categoryIndex: 0,
    category: CATEGORIES[0],
    subCategories: getSubCategories(CATEGORIES[0]),
    subCategoryIndex: 0,
    subCategory: getSubCategories(CATEGORIES[0])[0] || '',
    uploading: false,
    uploadPercent: 0,
    uploadProgressText: '准备上传...'
  },

  noop() {},

  onLoad() {
    if (!auth.ensureLogin()) return
    this.applyPageTheme()

    if (!auth.isAdmin()) {
      wx.showToast({ title: '需要管理员权限', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }

    this.syncPackMode(CATEGORIES[0])
  },

  syncPackMode(category) {
    this.setData({ isPackMode: category === '表情包' })
  },

  resetFiles() {
    this.setData({
      tempFilePath: '',
      mediaType: 'image',
      previewPath: '',
      packItems: []
    })
  },

  updateUploadProgress({ done, total, label }) {
    const uploadPercent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0
    this.setData({
      uploadPercent,
      uploadProgressText: label || `上传中 ${done}/${total}`
    })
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
      subCategory: subCategories[0] || ''
    })
    this.syncPackMode(category)
    this.resetFiles()
  },

  onSubCategoryChange(e) {
    const index = Number(e.detail.value)
    this.setData({
      subCategoryIndex: index,
      subCategory: this.data.subCategories[index]
    })
    this.resetFiles()
  },

  chooseFile() {
    if (this.data.uploading) return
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

  choosePreview() {
    if (this.data.uploading) return
    wx.chooseImage({
      count: 1,
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ previewPath: res.tempFilePaths[0] })
      }
    })
  },

  choosePackItems() {
    if (this.data.uploading) return
    const remain = MAX_PACK_ITEMS - this.data.packItems.length
    if (remain <= 0) {
      wx.showToast({ title: `最多 ${MAX_PACK_ITEMS} 张`, icon: 'none' })
      return
    }

    wx.chooseImage({
      count: Math.min(9, remain),
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const merged = [...this.data.packItems, ...res.tempFilePaths].slice(0, MAX_PACK_ITEMS)
        this.setData({ packItems: merged })
      }
    })
  },

  clearFile() {
    if (this.data.uploading) return
    this.setData({ tempFilePath: '', mediaType: 'image' })
  },

  clearPreview() {
    if (this.data.uploading) return
    this.setData({ previewPath: '' })
  },

  removePackItem(e) {
    if (this.data.uploading) return
    const index = Number(e.currentTarget.dataset.index)
    const packItems = [...this.data.packItems]
    packItems.splice(index, 1)
    this.setData({ packItems })
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value })
  },

  onDescInput(e) {
    this.setData({ description: e.detail.value })
  },

  async submit() {
    const {
      tempFilePath,
      previewPath,
      packItems,
      isPackMode,
      title,
      description,
      category,
      subCategory,
      uploading
    } = this.data

    if (uploading) return

    if (isPackMode) {
      if (!previewPath) {
        wx.showToast({ title: '请选择预览图', icon: 'none' })
        return
      }
      if (!packItems.length) {
        wx.showToast({ title: '请至少添加一张表情包', icon: 'none' })
        return
      }
    } else if (!tempFilePath) {
      wx.showToast({ title: '请先选择文件', icon: 'none' })
      return
    }

    this.setData({
      uploading: true,
      uploadPercent: 0,
      uploadProgressText: '准备上传...'
    })

    const onProgress = (payload) => this.updateUploadProgress(payload)

    try {
      if (isPackMode) {
        await api.uploadPack({
          previewPath,
          itemPaths: packItems,
          title: title.trim(),
          description: description.trim(),
          category,
          subCategory,
          onProgress
        })
      } else {
        await api.uploadImage({
          filePath: tempFilePath,
          title: title.trim(),
          description: description.trim(),
          category,
          subCategory,
          onProgress
        })
      }

      this.setData({ uploadPercent: 100, uploadProgressText: '上传完成' })
      wx.showToast({ title: '上传成功', icon: 'success' })
      this.setData({
        tempFilePath: '',
        mediaType: 'image',
        previewPath: '',
        packItems: [],
        title: '',
        description: ''
      })
    } catch (err) {
      wx.showToast({ title: err.message || '上传失败', icon: 'none', duration: 3000 })
    } finally {
      setTimeout(() => {
        this.setData({
          uploading: false,
          uploadPercent: 0,
          uploadProgressText: '准备上传...'
        })
      }, 400)
    }
  }
})
