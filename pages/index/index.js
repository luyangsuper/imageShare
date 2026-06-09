const auth = require('../../utils/auth')
const api = require('../../utils/api')
const themeBehavior = require('../../behaviors/theme')

const TABS = [
  { label: '全部', value: '' },
  { label: '壁纸', value: '壁纸' },
  { label: '表情包', value: '表情包' },
  { label: '视频', value: '视频' }
]

Page({
  behaviors: [themeBehavior],

  data: {
    images: [],
    loading: false,
    hasMore: true,
    page: 1,
    user: null,
    isAdmin: false,
    tabs: TABS,
    activeTab: 0,
    activeCategory: '',
    keyword: '',
    searchKeyword: '',
    emptyText: '暂无内容',
    refreshing: false,
    scrollTop: 0
  },

  onLoad() {
    if (!auth.ensureLogin()) return
    this.applyPageTheme()
    this.syncUser()
    this.loadImages(true)
  },

  onUnload() {
    if (this._searchTimer) clearTimeout(this._searchTimer)
  },

  onShow() {
    this.applyPageTheme()
    this.syncUser()
  },

  syncUser() {
    this.setData({
      user: auth.getUser(),
      isAdmin: auth.isAdmin()
    })
  },

  getQueryOptions() {
    return {
      category: this.data.activeCategory,
      keyword: this.data.searchKeyword
    }
  },

  getEmptyText() {
    const { activeCategory, searchKeyword } = this.data
    if (searchKeyword) return `未找到「${searchKeyword}」相关内容`
    if (activeCategory) return `暂无${activeCategory}`
    return '暂无内容'
  },

  resetScrollTop() {
    this.setData({ scrollTop: 0 })
  },

  onListRefresh() {
    if (this.data.loading) {
      this.setData({ refreshing: false })
      return
    }
    this.setData({ refreshing: true })
    this.loadImages(true).finally(() => {
      this.setData({ refreshing: false })
    })
  },

  onListLoadMore() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadImages()
    }
  },

  onTabTap(e) {
    const index = Number(e.currentTarget.dataset.index)
    if (index === this.data.activeTab) return

    const tab = TABS[index]
    this.setData({
      activeTab: index,
      activeCategory: tab.value,
      page: 1,
      hasMore: true,
      images: []
    })
    this.resetScrollTop()
    this.loadImages(true)
  },

  onSearchInput(e) {
    const keyword = e.detail.value
    this.setData({ keyword })

    if (this._searchTimer) clearTimeout(this._searchTimer)
    this._searchTimer = setTimeout(() => {
      this.applySearch(keyword)
    }, 400)
  },

  onSearchConfirm(e) {
    if (this._searchTimer) clearTimeout(this._searchTimer)
    this.applySearch(e.detail.value)
  },

  onClearSearch() {
    if (this._searchTimer) clearTimeout(this._searchTimer)
    this.setData({ keyword: '', searchKeyword: '', page: 1, hasMore: true, images: [] })
    this.resetScrollTop()
    this.loadImages(true)
  },

  applySearch(keyword) {
    const searchKeyword = (keyword || '').trim()
    if (searchKeyword === this.data.searchKeyword) return

    this.setData({
      searchKeyword,
      page: 1,
      hasMore: true,
      images: []
    })
    this.resetScrollTop()
    this.loadImages(true)
  },

  loadImages(refresh = false) {
    if (this.data.loading) return Promise.resolve()

    this.setData({ loading: true })
    const page = refresh ? 1 : this.data.page

    return api.getImages(page, 10, this.getQueryOptions())
      .then(({ list, hasMore }) => {
        this.setData({
          images: refresh ? list : [...this.data.images, ...list],
          loading: false,
          hasMore,
          page: page + 1,
          emptyText: this.getEmptyText()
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
