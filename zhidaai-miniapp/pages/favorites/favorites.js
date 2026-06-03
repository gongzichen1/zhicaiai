const { get, del } = require('../../utils/api')

Page({
  data: {
    tabs: ['全部', '家常菜', '减脂餐', '早餐', '汤类', '面食'],
    activeTab: 0,
    recipes: [],
    loading: false
  },

  onLoad() {
    this.loadFavorites()
  },

  onShow() {
    this.loadFavorites()
  },

  selectTab(e) {
    const index = e.currentTarget.dataset.index
    this.setData({ activeTab: index })
    this.loadFavorites()
  },

  async loadFavorites() {
    this.setData({ loading: true })
    try {
      const params = {}
      const activeCategory = this.data.tabs[this.data.activeTab]
      if (activeCategory !== '全部') {
        params.category = activeCategory
      }
      const data = await get('/favorites', params)
      const recipes = (data && data.recipes) || (Array.isArray(data) ? data : [])
      this.setData({
        recipes: recipes,
        loading: false
      })
    } catch (err) {
      console.log('加载收藏失败，使用空状态', err)
      this.setData({
        recipes: [],
        loading: false
      })
    }
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/recipe-detail/recipe-detail?id=' + id })
  },

  goBrowse() {
    wx.switchTab({ url: '/pages/recipes/recipes' })
  }
})
