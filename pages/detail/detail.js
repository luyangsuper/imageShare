const { CATEGORIES, getSubCategories } = require('../../utils/categories')
const auth = require('../../utils/auth')
const api = require('../../utils/api')

Page({
  data: {
    image: null,
    loading: true,
    saving: false,
    isAdmin: false,
    editing: false,
    categories: CATEGORIES,
    categoryIndex: 0,
    subCategories: [],
    subCategoryIndex: 0,
    editForm: {
      title: '',
      description: '',
      category: '',
      subCategory: ''
    }
  },

  onLoad(options) {
    if (!auth.ensureLogin()) return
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
    if (!image || image.type === 'video') return

    wx.previewImage({
      urls: [image.url],
      current: image.url
    })
  },

  saveMedia() {
    const { image, saving } = this.data
    if (!image || saving) return

    this.setData({ saving: true })

    wx.downloadFile({
      url: image.url,
      success: (res) => {
        const saveApi = image.type === 'video' ? wx.saveVideoToPhotosAlbum : wx.saveImageToPhotosAlbum
        saveApi({
          filePath: res.tempFilePath,
          success: () => {
            wx.showToast({ title: '已保存到相册', icon: 'success' })
          },
          fail: () => {
            wx.showToast({ title: '保存失败，请授权相册权限', icon: 'none' })
          },
          complete: () => {
            this.setData({ saving: false })
          }
        })
      },
      fail: () => {
        this.setData({ saving: false })
        wx.showToast({ title: '下载失败', icon: 'none' })
      }
    })
  },

  startEdit() {
    this.setData({ editing: true })
  },

  cancelEdit() {
    const { image } = this.data
    const subCategories = getSubCategories(image.category)
    this.setData({
      editing: false,
      subCategories,
      editForm: {
        title: image.title,
        description: image.description,
        category: image.category,
        subCategory: image.subCategory || ''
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

    this.setData({
      categoryIndex: index,
      subCategories,
      subCategoryIndex: 0,
      'editForm.category': category,
      'editForm.subCategory': subCategories[0] || ''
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
    const { image, editForm } = this.data

    try {
      const updated = await api.updateMedia(image.id, editForm)
      wx.showToast({ title: '已保存', icon: 'success' })
      this.setData({
        image: updated,
        editing: false
      })
    } catch (err) {
      wx.showToast({ title: err.message || '保存失败', icon: 'none' })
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
