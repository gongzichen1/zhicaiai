const { get } = require('../../utils/api')

Page({
  data: {
    allCategories: ['全部', '早餐', '家常菜', '快手菜', '面食', '汤类', '甜品', '减脂餐'],
    activeCategory: '全部',
    keyword: '',
    recipes: [],
    page: 1,
    limit: 20,
    hasMore: true,
    loading: false
  },

  onLoad(options) {
    if (options.category) {
      this.setData({ activeCategory: options.category })
    }
    this.loadRecipes()
  },

  onShow() {
    const filter = wx.getStorageSync('searchFilter')
    if (filter) {
      const newData = { page: 1, recipes: [], hasMore: true }
      if (filter.category) {
        newData.activeCategory = filter.category
      }
      if (filter.keyword !== undefined) {
        newData.keyword = filter.keyword
      }
      this.setData(newData)
      this.loadRecipes()
      wx.removeStorageSync('searchFilter')
      return
    }
    if (!this.data._firstLoad) {
      this.data._firstLoad = true
      return
    }
    this.setData({ page: 1, recipes: [], hasMore: true })
    this.loadRecipes()
  },

  onPullDownRefresh() {
    this.setData({ page: 1, recipes: [], hasMore: true })
    this.loadRecipes().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadMore()
    }
  },

  onSearchInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  doSearch() {
    this.setData({ page: 1, recipes: [], hasMore: true })
    this.loadRecipes()
  },

  selectCategory(e) {
    this.setData({
      activeCategory: e.currentTarget.dataset.category,
      page: 1,
      recipes: [],
      hasMore: true
    })
    this.loadRecipes()
  },

  async loadRecipes() {
    if (this.data.loading) return
    this.setData({ loading: true })
    try {
      const params = {
        page: this.data.page,
        limit: this.data.limit
      }
      if (this.data.activeCategory !== '全部') {
        params.category = this.data.activeCategory
      }
      if (this.data.keyword) {
        params.keyword = this.data.keyword
      }
      const data = await get('/recipes', params)
      // server returns { recipes: [...], pagination: { page, limit, total } }
      const recipes = (data && data.recipes) || (Array.isArray(data) ? data : [])
      const hasMore = data && data.pagination
        ? data.pagination.page * data.pagination.limit < data.pagination.total
        : recipes.length >= this.data.limit
      this.setData({
        recipes: this.data.page === 1 ? recipes : [...this.data.recipes, ...recipes],
        hasMore,
        loading: false
      })
    } catch (err) {
      this.setData({ loading: false })
      console.log('加载菜谱失败', err)
    }
  },

  loadMore() {
    if (this.data.loading || !this.data.hasMore) return
    this.setData({ page: this.data.page + 1 })
    this.loadRecipes()
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/recipe-detail/recipe-detail?id=' + id })
  }
})
