const { get, post, del } = require('../../utils/api')

Page({
  data: {
    id: '',
    recipe: {},
    isFavorited: false,
    userRating: 0,
    avgRating: 0,
    ratingCount: 0,
    stars: [1, 2, 3, 4, 5]
  },

  onLoad(options) {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
    if (options.id) {
      this.setData({ id: options.id })
      this.loadRecipe(options.id)
    }
  },

  async loadRecipe(id) {
    try {
      wx.showLoading({ title: '加载中...' })
      const data = await get('/recipes/' + id)
      const recipe = data || {}
      this.setData({
        recipe,
        isFavorited: recipe.is_favorited || recipe.isFavorited || false,
        avgRating: recipe.avg_rating || recipe.avgRating || 0,
        ratingCount: recipe.rating_count || recipe.ratingCount || 0,
        userRating: recipe.user_rating || recipe.userRating || 0
      })
      wx.hideLoading()
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  toggleFavorite() {
    const id = this.data.id
    const isFavorited = !this.data.isFavorited
    this.setData({ isFavorited })
    if (isFavorited) {
      post('/favorites', { recipe_id: id }).catch(err => {
        this.setData({ isFavorited: false })
        wx.showToast({ title: '收藏失败', icon: 'none' })
      })
      wx.showToast({ title: '已收藏', icon: 'success' })
    } else {
      del('/favorites/' + id).catch(err => {
        this.setData({ isFavorited: true })
        wx.showToast({ title: '取消收藏失败', icon: 'none' })
      })
      wx.showToast({ title: '已取消收藏', icon: 'none' })
    }
  },

  rateRecipe(e) {
    const rating = e.currentTarget.dataset.rating
    this.setData({ userRating: rating })
    post('/recipes/' + this.data.id + '/rate', { rating }).then(data => {
      this.setData({
        avgRating: data.avg_rating || data.avgRating || rating,
        ratingCount: data.rating_count || data.ratingCount || (this.data.ratingCount + 1)
      })
    }).catch(err => {
      this.setData({ userRating: this.data.userRating === rating ? 0 : rating })
    })
  },

  addToMenu() {
    const id = this.data.id
    wx.showLoading({ title: '添加中...' })
    post('/menus/add-recipe', { recipe_id: id }).then(() => {
      wx.hideLoading()
      wx.showToast({ title: '已加入一周菜单', icon: 'success' })
    }).catch(() => {
      wx.hideLoading()
      wx.showToast({ title: '添加失败', icon: 'none' })
    })
  },

  startCooking() {
    const recipe = this.data.recipe
    const steps = recipe.steps || []
    wx.showModal({
      title: '开始做饭',
      content: '共 ' + steps.length + ' 个步骤，准备好了吗？',
      confirmText: '开始',
      success: (res) => {
        if (res.confirm) {
          wx.setStorageSync('cooking_recipe', {
            id: this.data.id,
            name: recipe.name,
            steps: steps.map(s => typeof s === 'string' ? { text: s } : { text: s.text || s.description || '' }),
            startTime: Date.now()
          })
          wx.navigateTo({ url: '/pages/cooking/cooking' })
        }
      }
    })
  },

  async markCooked() {
    try {
      await post('/recipes/' + this.data.id + '/cook')
      const recipe = this.data.recipe
      this.setData({ recipe: { ...recipe, cook_count: (recipe.cook_count || 0) + 1 } })
      wx.showToast({ title: '记录成功！', icon: 'success' })
    } catch (err) {
      wx.showToast({ title: '记录失败', icon: 'none' })
    }
  },

  onShareAppMessage() {
    return {
      title: this.data.recipe.name + ' - 知菜AI',
      path: '/pages/recipe-detail/recipe-detail?id=' + this.data.id
    }
  }
})
