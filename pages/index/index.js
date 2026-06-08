const { formatRelativeTime } = require('../../utils/util')
const auth = require('../../utils/auth')
const api = require('../../utils/api')

Page({
  data: {
    images: [],
    loading: false,
    hasMore: true,
    page: 1,
    user: null,
    isAdmin: false
  },

  onLoad() {
    if (!auth.ensureLogin()) return
    this.syncUser()
    this.loadImages()
  },

  onShow() {
    this.syncUser()
  },

  syncUser() {
    const user = auth.getUser()
    this.setData({
      user,
      isAdmin: auth.isAdmin()
    })
  },

  onPullDownRefresh() {
    this.setData({ page: 1, hasMore: true })
    this.loadImages(true).finally(() => {
      wx.stopPullDownRefresh()
    })
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadImages()
    }
  },

  loadImages(refresh = false) {
    if (this.data.loading) return Promise.resolve()

    this.setData({ loading: true })
    const page = refresh ? 1 : this.data.page

    return api.getImages(page)
      .then(({ list, hasMore }) => {
        const images = list.map((item) => ({
          ...item,
          timeText: formatRelativeTime(item.createdAt)
        }))

        this.setData({
          images: refresh ? images : [...this.data.images, ...images],
          loading: false,
          hasMore,
          page: page + 1
        })
      })
      .catch((err) => {
        this.setData({ loading: false })
        wx.showToast({ title: err.message || '加载失败', icon: 'none' })
      })
  },

  onImageTap(e) {
    const { id } = e.detail
    wx.navigateTo({
      url: `/pages/detail/detail?id=${encodeURIComponent(id)}`
    })
  },

  goUpload() {
    wx.navigateTo({ url: '/pages/admin/admin' })
  }
})
