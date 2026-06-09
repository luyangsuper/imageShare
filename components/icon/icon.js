const ICONS = {
  gallery: '/assets/icons/gallery.svg',
  galleryWhite: '/assets/icons/gallery-white.svg',
  plus: '/assets/icons/plus.svg',
  plusDark: '/assets/icons/plus-dark.svg',
  upload: '/assets/icons/upload.svg',
  uploadWhite: '/assets/icons/upload-white.svg',
  download: '/assets/icons/download.svg',
  edit: '/assets/icons/edit.svg',
  trash: '/assets/icons/trash.svg',
  crown: '/assets/icons/crown.svg',
  user: '/assets/icons/user.svg',
  userWhite: '/assets/icons/user-white.svg',
  empty: '/assets/icons/empty.svg',
  video: '/assets/icons/video.svg',
  play: '/assets/icons/play.svg',
  close: '/assets/icons/close.svg',
  chevronDown: '/assets/icons/chevron-down.svg',
  wechat: '/assets/icons/wechat.svg'
}

const SIZE_MAP = {
  xs: 28,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 80
}

Component({
  properties: {
    name: {
      type: String,
      value: ''
    },
    size: {
      type: String,
      value: 'md'
    }
  },

  data: {
    src: '',
    dimension: 40
  },

  observers: {
    'name, size'(name, size) {
      this.setData({
        src: ICONS[name] || '',
        dimension: SIZE_MAP[size] || SIZE_MAP.md
      })
    }
  },

  lifetimes: {
    attached() {
      const { name, size } = this.properties
      this.setData({
        src: ICONS[name] || '',
        dimension: SIZE_MAP[size] || SIZE_MAP.md
      })
    }
  }
})
