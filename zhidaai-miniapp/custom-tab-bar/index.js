Component({
  data: {
    active: 0,
    tabs: [
      { key: 'index', label: '首页', icon: 'home' },
      { key: 'recipes', label: '食谱', icon: 'book' },
      { key: 'add-recipe', label: 'AI厨师', icon: 'sparkles', isAI: true },
      { key: 'ingredients', label: '食材', icon: 'box' },
      { key: 'profile', label: '我的', icon: 'user' }
    ]
  },

  methods: {
    switchTab(e) {
      const index = e.currentTarget.dataset.index
      const tab = this.data.tabs[index]
      const url = '/pages/' + tab.key + '/' + tab.key
      wx.switchTab({ url })
    }
  },

  pageLifetimes: {
    show() {
      const pages = getCurrentPages()
      if (pages.length === 0) return
      const route = pages[pages.length - 1].route
      const parts = route.split('/')
      const pageName = parts[parts.length - 1]
      const tabs = this.data.tabs
      const idx = tabs.findIndex(t => t.key === pageName)
      if (idx >= 0) this.setData({ active: idx })
    }
  }
})
