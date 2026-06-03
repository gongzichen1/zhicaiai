const { post } = require('../../utils/api')

Page({
  data: {
    inputText: '',
    ingredients: [],
    quickIngs: ['鸡蛋', '番茄', '青菜', '豆腐', '鸡胸肉', '土豆'],
    selectedMode: 'home',
    selectedFlavors: ['清淡'],
    modes: [
      { key: 'home', icon: '🏠', label: '家常剩菜' },
      { key: 'diet', icon: '🥗', label: '减脂餐' },
      { key: 'baby', icon: '👶', label: '宝宝辅食' },
      { key: 'muscle', icon: '💪', label: '增肌高蛋白' },
      { key: 'elder', icon: '👴', label: '老人低盐' }
    ],
    flavors: ['清淡', '微辣', '少油', '少盐', '宝宝可吃'],
    generating: false,
    generated: false,
    categories: ['早餐', '家常菜', '快手菜', '面食', '汤类', '甜品', '减脂餐'],
    categoryIndex: 0,
    formData: {
      name: '',
      ingredients: [{ name: '', amount: '' }],
      steps: [],
      tips: ''
    }
  },

  onLoad(options) {
    // 从 ai-result 页面编辑后保存，接收 prefill 数据
    if (options.prefill) {
      try {
        const prefill = JSON.parse(decodeURIComponent(options.prefill))
        const formData = {
          name: prefill.name || '',
          ingredients: (prefill.ingredients || []).map(ing => {
            if (typeof ing === 'string') return { name: ing, amount: '' }
            return { name: ing.name || '', amount: ing.amount || ing.quantity || '' }
          }),
          steps: (prefill.steps || []).map(step => {
            if (typeof step === 'string') return { text: step }
            return { text: step.text || step.description || '' }
          }),
          tips: prefill.tips || ''
        }
        if (formData.ingredients.length === 0) formData.ingredients = [{ name: '', amount: '' }]
        const categoryIndex = this.data.categories.indexOf(prefill.category)
        this.setData({
          generated: true,
          formData,
          categoryIndex: categoryIndex >= 0 ? categoryIndex : 0
        })
      } catch (e) { }
    }
  },

  onInput(e) { this.setData({ inputText: e.detail.value }) },

  selectMode(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ selectedMode: key })
  },

  toggleFlavor(e) {
    const flavor = e.currentTarget.dataset.flavor
    const flavors = [...this.data.selectedFlavors]
    const idx = flavors.indexOf(flavor)
    if (idx >= 0) {
      flavors.splice(idx, 1)
    } else {
      flavors.push(flavor)
    }
    this.setData({ selectedFlavors: flavors })
  },

  addQuickIng(e) {
    const ing = e.currentTarget.dataset.ing
    const ingredients = this.data.ingredients
    if (ingredients.indexOf(ing) >= 0) return
    this.setData({ ingredients: [...ingredients, ing] })
  },

  removeIng(e) {
    const ing = e.currentTarget.dataset.ing
    this.setData({
      ingredients: this.data.ingredients.filter(i => i !== ing)
    })
  },

  startVoice() {
    wx.showToast({ title: '语音输入开发中', icon: 'none' })
  },

  async generateRecipe() {
    if (this.data.generating) return
    const text = this.data.inputText || this.data.ingredients.join('、')
    if (!text) {
      wx.showToast({ title: '请输入食材或菜名', icon: 'none' })
      return
    }
    this.setData({ generating: true })
    try {
      const modeLabel = this.data.modes.find(m => m.key === this.data.selectedMode)
      const prompt = `${modeLabel ? modeLabel.label + '：' : ''}${text}，口味：${this.data.selectedFlavors.join('、')}`
      const data = await post('/recipes/ai-generate', { text: prompt })
      const recipe = (data && data.recipe) || data || {}
      // 构建传递给 ai-result 的数据
      const passData = {
        modeLabel: modeLabel ? modeLabel.label : '',
        flavorTags: [...this.data.selectedFlavors],
        recipe: recipe
      }
      this.setData({ generating: false, generated: true })
      // 跳转到 AI 结果页
      wx.navigateTo({
        url: '/pages/ai-result/ai-result',
        success: (res) => {
          res.eventChannel.emit('recipeData', passData)
        }
      })
      // 重置输入区域
      this.resetForm()
    } catch (err) {
      this.setData({ generating: false })
      wx.showToast({ title: '生成失败，请重试', icon: 'none' })
    }
  },

  resetForm() {
    this.setData({
      generated: false, inputText: '', ingredients: [],
      formData: {
        name: '', ingredients: [{ name: '', amount: '' }], steps: [], tips: ''
      }
    })
  },

  onFormInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ ['formData.' + field]: e.detail.value })
  },

  onCategoryPick(e) {
    this.setData({ categoryIndex: parseInt(e.detail.value) })
  },

  onIngInput(e) {
    const index = e.currentTarget.dataset.index
    const field = e.currentTarget.dataset.field
    this.setData({ ['formData.ingredients[' + index + '].' + field]: e.detail.value })
  },

  addIngredient() {
    const ingredients = [...this.data.formData.ingredients, { name: '', amount: '' }]
    this.setData({ 'formData.ingredients': ingredients })
  },

  removeIngredient(e) {
    const index = e.currentTarget.dataset.index
    const ingredients = this.data.formData.ingredients.filter((_, i) => i !== index)
    this.setData({ 'formData.ingredients': ingredients })
  },

  onStepInput(e) {
    const index = e.currentTarget.dataset.index
    this.setData({ ['formData.steps[' + index + '].text']: e.detail.value })
  },

  async saveRecipe() {
    const { formData, categories, categoryIndex } = this.data
    if (!formData.name.trim()) { wx.showToast({ title: '请填写菜名', icon: 'none' }); return }
    const validIngredients = formData.ingredients.filter(i => i.name.trim())
    if (validIngredients.length === 0) { wx.showToast({ title: '请至少添加一种食材', icon: 'none' }); return }
    const validSteps = formData.steps.filter(s => s.text.trim())
    if (validSteps.length === 0) { wx.showToast({ title: '请至少添加一个步骤', icon: 'none' }); return }
    try {
      wx.showLoading({ title: '保存中...' })
      await post('/recipes', {
        name: formData.name, category: categories[categoryIndex],
        ingredients: validIngredients, steps: validSteps, tips: formData.tips
      })
      wx.hideLoading()
      wx.showToast({ title: '保存成功！', icon: 'success' })
      setTimeout(() => { this.resetForm() }, 1500)
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  }
})
