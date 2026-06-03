const { get } = require('../../utils/api')

Page({
  data: {
    categories: [],
    checkedIds: {},
    totalItems: 0,
    totalPrice: '0',
    loading: false
  },

  onLoad() {
    this.loadList()
  },

  onShow() {
    this.loadList()
  },

  async loadList() {
    this.setData({ loading: true })
    try {
      const data = await get('/shopping-list')
      if (data && data.categories) {
        const checkedIds = {}
        let totalCount = 0
        let totalPrice = 0
        data.categories.forEach(cat => {
          cat.items.forEach(item => {
            totalCount++
            totalPrice += parseFloat(item.price.replace('¥', '')) || 0
          })
        })
        this.setData({
          categories: data.categories,
          checkedIds: checkedIds,
          totalItems: data.totalItems || totalCount,
          totalPrice: data.totalPrice || totalPrice.toFixed(0),
          loading: false
        })
      } else {
        this.setData({
          categories: this.getDefaultCategories(),
          totalItems: 11,
          totalPrice: '186',
          loading: false
        })
      }
    } catch (err) {
      console.log('加载采购清单失败', err)
      this.setData({
        categories: this.getDefaultCategories(),
        totalItems: 11,
        totalPrice: '186',
        loading: false
      })
    }
  },

  toggleCheck(e) {
    const id = e.currentTarget.dataset.id
    const checkedIds = { ...this.data.checkedIds }
    if (checkedIds[id]) {
      delete checkedIds[id]
    } else {
      checkedIds[id] = true
    }
    this.setData({ checkedIds })
  },

  copyList() {
    let text = '🍳 采购清单\n\n'
    this.data.categories.forEach(cat => {
      text += cat.icon + ' ' + cat.label + '\n'
      cat.items.forEach(item => {
        const checked = this.data.checkedIds[item.id] ? '✅' : '⬜'
        text += '  ' + checked + ' ' + item.emoji + ' ' + item.name + ' ' + item.amount + ' ' + item.price + '\n'
      })
      text += '\n'
    })
    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showToast({ title: '已复制清单', icon: 'success' })
      }
    })
  },

  markAllPurchased() {
    const checkedIds = {}
    this.data.categories.forEach(cat => {
      cat.items.forEach(item => {
        checkedIds[item.id] = true
      })
    })
    this.setData({ checkedIds })
    wx.showToast({ title: '已全部标记', icon: 'success' })
  },

  getDefaultCategories() {
    return [
      {
        icon: '🥩', label: '肉禽蛋',
        items: [
          { id: '1', emoji: '🥩', name: '牛腩', amount: '500g', price: '¥45' },
          { id: '2', emoji: '🥚', name: '鸡蛋', amount: '6个', price: '¥12' },
        ]
      },
      {
        icon: '🐟', label: '水产',
        items: [
          { id: '3', emoji: '🐟', name: '三文鱼', amount: '100g', price: '¥28' },
        ]
      },
      {
        icon: '🥬', label: '蔬菜',
        items: [
          { id: '4', emoji: '🍅', name: '番茄', amount: '4个', price: '¥8' },
          { id: '5', emoji: '🥔', name: '土豆', amount: '2个', price: '¥6' },
          { id: '6', emoji: '🎃', name: '南瓜', amount: '300g', price: '¥10' },
          { id: '7', emoji: '🥬', name: '青菜', amount: '1把', price: '¥5' },
        ]
      },
      {
        icon: '🍚', label: '主食',
        items: [
          { id: '8', emoji: '🌾', name: '小米', amount: '100g', price: '¥8' },
          { id: '9', emoji: '🍚', name: '大米', amount: '500g', price: '¥12' },
        ]
      },
      {
        icon: '🧂', label: '调味品',
        items: [
          { id: '10', emoji: '🫙', name: '生抽', amount: '1瓶', price: '¥15' },
          { id: '11', emoji: '🧂', name: '盐', amount: '适量', price: '¥3' },
        ]
      },
    ]
  }
})
