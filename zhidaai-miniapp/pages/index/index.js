const { get, post } = require('../../utils/api')
const { getCurrentFamily } = require('../../utils/auth')

Page({
  data: {
    categories: [
      { name: '早餐', icon: '🌅' },
      { name: '家常菜', icon: '🥘' },
      { name: '快手菜', icon: '⚡' },
      { name: '面食', icon: '🍜' },
      { name: '汤类', icon: '🥣' },
      { name: '甜品', icon: '🍰' },
      { name: '减脂餐', icon: '🥗' }
    ],
    DEFAULT_MEALS: [
      { tag: '早餐', tagStyle: 'meal-yellow', emoji: '🌾', name: '南瓜小米粥', id: '' },
      { tag: '午餐', tagStyle: 'meal-orange', emoji: '🥩', name: '番茄牛腩饭', id: '' },
      { tag: '晚餐', tagStyle: 'meal-blue', emoji: '🐟', name: '清蒸鲈鱼', id: '' }
    ],
    meals: [],
    hotRecipes: [],
    ingredients: [],
    loadingMeals: false
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  async loadData() {
    try {
      const family = getCurrentFamily()
      const familyId = family ? family.id : ''
      const [ingData, recipeData] = await Promise.all([
        get('/ingredients', { family_id: familyId }),
        get('/recipes', { page: 1, limit: 8 })
      ])
      const ingredients = (ingData && ingData.ingredients) || []
      const hotRecipes = (recipeData && recipeData.recipes) || []
      this.setData({ ingredients: ingredients.slice(0, 12), hotRecipes })
    } catch (err) {
      console.log('加载首页数据失败', err)
    }
    this.loadMeals()
  },

  async loadMeals() {
    this.setData({ loadingMeals: true })
    try {
      const data = await get('/menus', { latest: 'true' })
      const menus = (data && data.menus) || []
      // 找到今天的菜单
      const today = new Date().toISOString().split('T')[0]
      let todayMenu = menus.find(m => m.date === today)
      if (!todayMenu && menus.length > 0) {
        // 找未来最近的菜单
        todayMenu = menus.find(m => m.date >= today) || menus[menus.length - 1]
      }
      if (todayMenu && todayMenu.meals && todayMenu.meals.length > 0) {
        const mealStyles = ['meal-yellow', 'meal-orange', 'meal-blue']
        const meals = todayMenu.meals.slice(0, 3).map((m, i) => ({
          tag: m.tag || (i === 0 ? '早餐' : i === 1 ? '午餐' : '晚餐'),
          tagStyle: m.tagStyle || mealStyles[i] || 'meal-yellow',
          emoji: m.emoji || '🍽️',
          name: m.name || (m.recipe ? m.recipe.name : ''),
          id: m.recipe_id || (m.recipe ? m.recipe.id || m.recipe._id : '') || ''
        }))
        this.setData({ meals, loadingMeals: false })
      } else {
        // 没有菜单数据，使用默认引导三餐
        this.setData({ meals: this.data.DEFAULT_MEALS, loadingMeals: false })
      }
    } catch (err) {
      console.log('加载三餐失败', err)
      this.setData({ meals: this.data.DEFAULT_MEALS, loadingMeals: false })
    }
  },

  goToSearch() {
    wx.switchTab({ url: '/pages/recipes/recipes' })
  },

  goCategory(e) {
    const category = e.currentTarget.dataset.category
    if (category === '全部') {
      wx.switchTab({ url: '/pages/recipes/recipes' })
    } else {
      wx.setStorageSync('searchFilter', { category })
      wx.switchTab({ url: '/pages/recipes/recipes' })
    }
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    if (id) {
      wx.navigateTo({ url: '/pages/recipe-detail/recipe-detail?id=' + id })
    }
  },

  goAddRecipe() {
    wx.switchTab({ url: '/pages/add-recipe/add-recipe' })
  },

  goIngredients() {
    wx.switchTab({ url: '/pages/ingredients/ingredients' })
  },

  goWeekly() {
    wx.showToast({ title: '菜单功能开发中', icon: 'none' })
  },

  async randomRecommend() {
    try {
      const ingredients = this.data.ingredients.map(i => i.name)
      wx.showLoading({ title: '推荐中...' })
      const data = await post('/recipes/recommend', { ingredients: ingredients.length > 0 ? ingredients : ['鸡翅'] })
      wx.hideLoading()
      const recipes = (data && data.recommendations) ? data.recommendations : []
      if (recipes.length > 0) {
        wx.navigateTo({
          url: '/pages/recipe-detail/recipe-detail?id=' + (recipes[0].id || recipes[0]._id)
        })
      } else {
        wx.showToast({ title: '暂无推荐，先添加食材吧', icon: 'none' })
      }
    } catch (err) {
      wx.hideLoading()
      console.log('推荐失败', err)
    }
  }
})
