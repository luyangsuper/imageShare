const { CATEGORIES, getSubCategories } = require('../../utils/categories')
const auth = require('../../utils/auth')
const api = require('../../utils/api')
const { saveImagesToAlbum, MAX_PACK_ITEMS } = require('../../utils/download')
const themeBehavior = require('../../behaviors/theme')

Page({
  behaviors: [themeBehavior],

  data: {
    image: null,
    loading: true,
    saving: false,
    saveProgressText: '保存中...',
    isAdmin: false,
    editing: false,
    savingEdit: false,
    editProgressText: '保存中...',
    categories: CATEGORIES,
    categoryIndex: 0,
    subCategories: [],
    subCategoryIndex: 0,
    maxPackItems: MAX_PACK_ITEMS,
    editForm: {
      title: '',
      description: '',
      category: '',
      subCategory: ''
    },
    editFilePath: '',
    editPreviewPath: '',
    editPreviewSrc: '',
    editPackItems: [],
    editIsVideo: false
  },

  onLoad(options) {
    if (!auth.ensureLogin()) return
    this.applyPageTheme()
    this.setData({ isAdmin: auth.isAdmin() })
    const id = decodeURIComponent(options.id || '')
    this.loadDetail(id)
  },

  loadDetail(id) {
    this.setData({ loading: true })
    api.getImageDetail(id)
      .then((image) => {
        const subCategories = getSubCategories(image.category)
        const categoryIndex = CATEGORIES.indexOf(image.category)
        const subCategoryIndex = Math.max(0, subCategories.indexOf(image.subCategory))

        this.setData({
          image,
          loading: false,
          categoryIndex: categoryIndex >= 0 ? categoryIndex : 0,
          subCategories,
          subCategoryIndex,
          editForm: {
            title: image.title,
            description: image.description,
            category: image.category,
            subCategory: image.subCategory || ''
          }
        })
      })
      .catch(() => {
        this.setData({ loading: false })
        wx.showToast({ title: '加载失败', icon: 'none' })
      })
  },

  previewImage() {
    const { image } = this.data
    if (!image || image.type === 'video' || image.type === 'pack') return

    wx.previewImage({
      urls: [image.url],
      current: image.url
    })
  },

  previewPackItem(e) {
    const { image } = this.data
    if (!image || image.type !== 'pack' || !image.items) return

    const index = Number(e.currentTarget.dataset.index)
    const urls = image.items.map((item) => item.url).filter(Boolean)

    wx.previewImage({
      urls,
      current: urls[index] || urls[0]
    })
  },

  async saveMedia() {
    const { image, saving } = this.data
    if (!image || saving) return

    this.setData({ saving: true })

    if (image.type === 'pack') {
      try {
        const urls = (image.items || []).map((item) => item.url).filter(Boolean)
        if (!urls.length) throw new Error('没有可保存的图片')

        wx.showLoading({ title: '保存中 0/' + urls.length, mask: true })

        const result = await saveImagesToAlbum(urls, ({ current, total }) => {
          wx.showLoading({ title: `保存中 ${current}/${total}`, mask: true })
        })

        wx.hideLoading()

        if (result.successCount === 0) {
          wx.showToast({ title: '保存失败，请授权相册权限', icon: 'none' })
        } else if (result.failCount > 0) {
          wx.showToast({
            title: `成功 ${result.successCount} 张，失败 ${result.failCount} 张`,
            icon: 'none'
          })
        } else {
          wx.showToast({ title: `已保存 ${result.successCount} 张`, icon: 'success' })
        }
      } catch (err) {
        wx.hideLoading()
        wx.showToast({ title: err.message || '保存失败', icon: 'none' })
      } finally {
        this.setData({ saving: false })
      }
      return
    }

    wx.downloadFile({
      url: image.url,
      success: (res) => {
        const saveApi = image.type === 'video' ? wx.saveVideoToPhotosAlbum : wx.saveImageToPhotosAlbum
        saveApi({
          filePath: res.tempFilePath,
          success: () => wx.showToast({ title: '已保存到相册', icon: 'success' }),
          fail: () => wx.showToast({ title: '保存失败，请授权相册权限', icon: 'none' }),
          complete: () => this.setData({ saving: false })
        })
      },
      fail: () => {
        this.setData({ saving: false })
        wx.showToast({ title: '下载失败', icon: 'none' })
      }
    })
  },

  isVideoCategory(category) {
    return category === '视频'
  },

  startEdit() {
    const { image } = this.data
    const editIsVideo = image.type === 'video' || this.isVideoCategory(image.category)
    const editState = {
      editing: true,
      editFilePath: '',
      editPreviewPath: '',
      editPreviewSrc: image.url,
      editPackItems: [],
      editIsVideo
    }

    if (image.type === 'pack') {
      editState.editPackItems = (image.items || []).map((item) => ({
        fileId: item.fileId || item.id,
        src: item.url
      }))
    }

    this.setData(editState)
  },

  cancelEdit() {
    const { image } = this.data
    const subCategories = getSubCategories(image.category)
    this.setData({
      editing: false,
      savingEdit: false,
      editFilePath: '',
      editPreviewPath: '',
      editPreviewSrc: '',
      editPackItems: [],
      editIsVideo: false,
      subCategories,
      editForm: {
        title: image.title,
        description: image.description,
        category: image.category,
        subCategory: image.subCategory || ''
      }
    })
  },

  chooseEditFile() {
    const { editForm, savingEdit } = this.data
    if (savingEdit) return

    if (this.isVideoCategory(editForm.category)) {
      wx.chooseVideo({
        sourceType: ['album', 'camera'],
        compressed: false,
        success: (res) => {
          this.setData({
            editFilePath: res.tempFilePath,
            editIsVideo: true
          })
        }
      })
      return
    }

    wx.chooseImage({
      count: 1,
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({
          editFilePath: res.tempFilePaths[0],
          editIsVideo: false
        })
      }
    })
  },

  clearEditFile() {
    if (this.data.savingEdit) return
    const { image } = this.data
    this.setData({
      editFilePath: '',
      editIsVideo: image.type === 'video' || this.isVideoCategory(image.category)
    })
  },

  chooseEditPreview() {
    if (this.data.savingEdit) return
    wx.chooseImage({
      count: 1,
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({
          editPreviewPath: res.tempFilePaths[0],
          editPreviewSrc: res.tempFilePaths[0]
        })
      }
    })
  },

  clearEditPreview() {
    if (this.data.savingEdit) return
    const { image } = this.data
    this.setData({
      editPreviewPath: '',
      editPreviewSrc: image.url
    })
  },

  chooseEditPackItems() {
    const { editPackItems, savingEdit } = this.data
    if (savingEdit) return

    const remain = MAX_PACK_ITEMS - editPackItems.length
    if (remain <= 0) {
      wx.showToast({ title: `最多 ${MAX_PACK_ITEMS} 张`, icon: 'none' })
      return
    }

    wx.chooseImage({
      count: Math.min(9, remain),
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const added = res.tempFilePaths.map((path) => ({ path, src: path }))
        this.setData({
          editPackItems: [...editPackItems, ...added].slice(0, MAX_PACK_ITEMS)
        })
      }
    })
  },

  removeEditPackItem(e) {
    if (this.data.savingEdit) return
    const index = Number(e.currentTarget.dataset.index)
    const editPackItems = [...this.data.editPackItems]
    editPackItems.splice(index, 1)
    this.setData({ editPackItems })
  },

  replaceEditPackItem(e) {
    if (this.data.savingEdit) return
    const index = Number(e.currentTarget.dataset.index)

    wx.chooseImage({
      count: 1,
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const editPackItems = [...this.data.editPackItems]
        editPackItems[index] = { path: res.tempFilePaths[0], src: res.tempFilePaths[0] }
        this.setData({ editPackItems })
      }
    })
  },

  onEditTitleInput(e) {
    this.setData({ 'editForm.title': e.detail.value })
  },

  onEditDescInput(e) {
    this.setData({ 'editForm.description': e.detail.value })
  },

  onEditCategoryChange(e) {
    const index = Number(e.detail.value)
    const category = this.data.categories[index]
    const subCategories = getSubCategories(category)
    const editIsVideo = this.isVideoCategory(category)

    this.setData({
      categoryIndex: index,
      subCategories,
      subCategoryIndex: 0,
      'editForm.category': category,
      'editForm.subCategory': subCategories[0] || '',
      editFilePath: '',
      editIsVideo
    })
  },

  onEditSubCategoryChange(e) {
    const index = Number(e.detail.value)
    this.setData({
      subCategoryIndex: index,
      'editForm.subCategory': this.data.subCategories[index]
    })
  },

  async submitEdit() {
    const {
      image,
      editForm,
      editFilePath,
      editPreviewPath,
      editPackItems,
      savingEdit
    } = this.data

    if (savingEdit) return

    if (image.type === 'pack' && !editPackItems.length) {
      wx.showToast({ title: '请至少保留一张表情包', icon: 'none' })
      return
    }

    this.setData({ savingEdit: true, editProgressText: '准备保存...' })

    try {
      const updated = await api.updateMedia({
        id: image.id,
        title: editForm.title,
        description: editForm.description,
        category: editForm.category,
        subCategory: editForm.subCategory,
        type: image.type === 'pack' ? 'pack' : (editForm.category === '视频' ? 'video' : 'image'),
        filePath: image.type !== 'pack' ? editFilePath : '',
        previewPath: image.type === 'pack' ? editPreviewPath : '',
        packItems: image.type === 'pack' ? editPackItems : undefined,
        onProgress: ({ label }) => {
          this.setData({ editProgressText: label || '保存中...' })
        }
      })

      const resolved = await api.getImageDetail(updated.id || image.id)
      const subCategories = getSubCategories(resolved.category)
      const categoryIndex = CATEGORIES.indexOf(resolved.category)
      const subCategoryIndex = Math.max(0, subCategories.indexOf(resolved.subCategory))

      wx.showToast({ title: '已保存', icon: 'success' })
      this.setData({
        image: resolved,
        editing: false,
        savingEdit: false,
        categoryIndex: categoryIndex >= 0 ? categoryIndex : 0,
        subCategories,
        subCategoryIndex,
        editFilePath: '',
        editPreviewPath: '',
        editPreviewSrc: '',
        editPackItems: [],
        editIsVideo: resolved.type === 'video' || this.isVideoCategory(resolved.category),
        editForm: {
          title: resolved.title,
          description: resolved.description,
          category: resolved.category,
          subCategory: resolved.subCategory || ''
        }
      })
    } catch (err) {
      wx.showToast({ title: err.message || '保存失败', icon: 'none' })
      this.setData({ savingEdit: false })
    }
  },

  deleteMedia() {
    const { image } = this.data
    if (!image) return

    wx.showModal({
      title: '确认删除',
      content: `确定删除「${image.title}」吗？`,
      confirmColor: '#e64340',
      success: async (res) => {
        if (!res.confirm) return

        try {
          await api.deleteMedia(image.id)
          wx.showToast({ title: '已删除', icon: 'success' })
          setTimeout(() => wx.navigateBack(), 800)
        } catch (err) {
          wx.showToast({ title: err.message || '删除失败', icon: 'none' })
        }
      }
    })
  },

  onShareAppMessage() {
    const { image } = this.data
    return {
      title: image ? image.title : '图库',
      path: image ? `/pages/detail/detail?id=${encodeURIComponent(image.id)}` : '/pages/index/index',
      imageUrl: image && image.type !== 'video' ? image.url : ''
    }
  }
})
