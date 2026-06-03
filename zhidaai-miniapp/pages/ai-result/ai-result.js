const { post } = require('../../utils/api')

Page({
  data: {
    recipe: {},
    modeLabel: '',
    flavorTags: [],
    isFavorited: false
  },

  onLoad(options) {
    // 从上一页传递的数据，通过 eventChannel 或全局数据
    const eventChannel = this.getOpenerEventChannel()
    if (eventChannel) {
      eventChannel.on('recipeData', (data) => {
        this.setRecipeData(data)
      })
    }
    // 也支持通过 URL 参数传递简化数据
    if (options.data) {
      try {
        const data = JSON.parse(decodeURIComponent(options.data))
        this.setRecipeData(data)
      } catch (e) { }
    }
  },

  setRecipeData(data) {
    const recipe = data.recipe || data
    this.setData({
      recipe: {
        name: recipe.name || '',
        emoji: recipe.emoji || '🍳',
        category: recipe.category || '',
        difficulty: recipe.difficulty || '',
        cookTime: recipe.cookTime || recipe.cook_time || '',
        servings: recipe.servings || '',
        ingredients: recipe.ingredients || [],
        steps: recipe.steps || [],
        tips: recipe.tips || '',
        versionTags: recipe.version_tags || recipe.versionTags || []
      },
      modeLabel: data.modeLabel || '',
      flavorTags: data.flavorTags || [],
      isFavorited: false
    })
  },

  addToMenu() {
    const recipe = this.data.recipe
    const recipeId = recipe._id || recipe.id || ''
    wx.showLoading({ title: '添加中...' })
    post('/menus/add-recipe', { recipe_id: recipeId, name: recipe.name }).then(() => {
      wx.hideLoading()
      wx.showToast({ title: '已加入一周菜单', icon: 'success' })
    }).catch(() => {
      wx.hideLoading()
      wx.showToast({ title: '添加失败，请重试', icon: 'none' })
    })
  },

  regenerate() {
    wx.navigateBack()
  },

  editAndSave() {
    const recipe = this.data.recipe
    const data = encodeURIComponent(JSON.stringify({
      name: recipe.name,
      ingredients: recipe.ingredients,
      steps: recipe.steps,
      tips: recipe.tips,
      category: recipe.category
    }))
    wx.navigateTo({ url: '/pages/add-recipe/add-recipe?prefill=' + data })
  },

  toggleFavorite() {
    const isFavorited = !this.data.isFavorited
    this.setData({ isFavorited })
    if (isFavorited) {
      const recipeId = this.data.recipe._id || this.data.recipe.id || ''
      post('/favorites', { recipe_id: recipeId }).catch(() => {
        this.setData({ isFavorited: false })
      })
      wx.showToast({ title: '已收藏', icon: 'success' })
    } else {
      wx.showToast({ title: '已取消收藏', icon: 'none' })
    }
  },

  onShareAppMessage() {
    return {
      title: this.data.recipe.name + ' - AI生成菜谱',
      path: '/pages/ai-result/ai-result'
    }
  }
})