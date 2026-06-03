const { get, post, del } = require('../../utils/api')
const { getCurrentFamily } = require('../../utils/auth')

Page({
  data: {
    newName: '',
    newQuantity: '',
    newUnit: '',
    categoryIndex: 0,
    categories: ['荤菜', '素菜', '主食', '水果', '调料', '其他'],
    ingredients: [],
    startX: 0,
    currentItemIndex: -1
  },

  onLoad() {
    this.loadIngredients()
  },

  onShow() {
    this.loadIngredients()
  },

  onPullDownRefresh() {
    this.loadIngredients().then(() => wx.stopPullDownRefresh())
  },

  onNameInput(e) {
    this.setData({ newName: e.detail.value })
  },

  onQuantityInput(e) {
    this.setData({ newQuantity: e.detail.value })
  },

  onUnitInput(e) {
    this.setData({ newUnit: e.detail.value })
  },

  onCategoryChange(e) {
    this.setData({ categoryIndex: parseInt(e.detail.value) })
  },

  async addIngredient() {
    const { newName, newQuantity, newUnit, categories, categoryIndex } = this.data
    if (!newName.trim()) {
      wx.showToast({ title: '请输入食材名称', icon: 'none' })
      return
    }
    try {
      const family = getCurrentFamily()
      const data = await post('/ingredients', {
        name: newName.trim(),
        quantity: newQuantity,
        unit: newUnit,
        category: categories[categoryIndex],
        family_id: family ? family.id : ''
      })
      wx.showToast({ title: '添加成功', icon: 'success' })
      this.setData({
        newName: '',
        newQuantity: '',
        newUnit: ''
      })
      this.loadIngredients()
    } catch (err) {
      wx.showToast({ title: '添加失败', icon: 'none' })
    }
  },

  async loadIngredients() {
    try {
      const family = getCurrentFamily()
      const params = {}
      if (family) params.family_id = family.id
      const data = await get('/ingredients', params)
      const list = (data && data.ingredients) || (Array.isArray(data) ? data : [])
      // 初始化 _translateX
      list.forEach(item => { item._translateX = 0 })
      this.setData({ ingredients: list })
    } catch (err) {
      console.log('加载食材失败', err)
    }
  },

  async deleteIngredient(e) {
    const index = e.currentTarget.dataset.index
    const item = this.data.ingredients[index]
    try {
      await del('/ingredients/' + (item.id || item._id))
      wx.showToast({ title: '已删除', icon: 'success' })
      this.loadIngredients()
    } catch (err) {
      wx.showToast({ title: '删除失败', icon: 'none' })
    }
  },

  touchStart(e) {
    this.setData({
      startX: e.touches[0].clientX,
      currentItemIndex: e.currentTarget.dataset.index
    })
  },

  touchMove(e) {
    const index = this.data.currentItemIndex
    if (index < 0) return
    const moveX = e.touches[0].clientX - this.data.startX
    const translateX = Math.min(0, moveX)
    // 先重置所有
    const ingredients = this.data.ingredients.map(item => ({
      ...item,
      _translateX: 0
    }))
    if (translateX < -40) {
      ingredients[index]._translateX = -160
    }
    this.setData({ ingredients })
  },

  touchEnd(e) {
    const index = this.data.currentItemIndex
    if (index < 0) return
    const item = this.data.ingredients[index]
    // 如果没有滑出，恢复
    if (item._translateX > -80) {
      this.setData({
        ['ingredients[' + index + ']._translateX']: 0
      })
    }
    this.setData({ currentItemIndex: -1 })
  },

  async smartRecommend() {
    try {
      const ingredients = this.data.ingredients.map(i => i.name)
      if (ingredients.length === 0) {
        wx.showToast({ title: '先添加一些食材吧', icon: 'none' })
        return
      }
      wx.showLoading({ title: '推荐中...' })
      const data = await post('/recipes/recommend', { ingredients })
      wx.hideLoading()
      // server returns { recommendations: [...] }
      const recipes = data && data.recommendations ? data.recommendations : []
      if (recipes.length > 0) {
      wx.setStorageSync('searchFilter', { keyword: ingredients[0] })
      wx.switchTab({ url: '/pages/recipes/recipes' })
      } else {
        wx.showToast({ title: '暂无推荐', icon: 'none' })
      }
    } catch (err) {
      wx.hideLoading()
    }
  }
})
