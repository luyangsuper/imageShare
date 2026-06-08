Component({
  properties: {
    image: {
      type: Object,
      value: {}
    }
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { id: this.properties.image.id })
    }
  }
})
