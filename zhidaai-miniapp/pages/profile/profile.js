const { get } = require('../../utils/api')

Page({
  data: {
    userInfo: {},
    stats: {},
    profileStats: {
      weeklyCooks: 0,
      plannedDays: 0,
      favoritesCount: 0
    },
    hasFavorites: false,
    myItems: [
      { icon: '📅', label: '我的菜单', screen: 'weekly-menu' },
      { icon: '❤️', label: '我的收藏', screen: 'favorites', badge: 0 },
      { icon: '👶', label: '辅食记录', screen: 'baby-food' },
      { icon: '👨‍👩‍👧‍👦', label: '家庭成员', screen: 'family' }
    ],
    toolItems: [
      { icon: '🤖', label: 'AI 历史', screen: 'add-recipe' },
      { icon: '📊', label: '营养分析', screen: 'nutrition' }
    ],
    otherItems: [
      { icon: '⚙️', label: '设置', screen: 'settings' },
      { icon: '💬', label: '意见反馈', screen: null }
    ]
  },

  onLoad() {
    this.loadProfile()
  },

  onShow() {
    this.loadProfile()
  },

  async loadProfile() {
    try {
      const [profileData, statsData] = await Promise.all([
        get('/profile'),
        get('/profile/stats').catch(() => null)
      ])
      const pStats = statsData || {}
      const favoritesCount = pStats.favorites_count || pStats.favoritesCount || 0
      const updatedItems = [...this.data.myItems]
      const favIndex = updatedItems.findIndex(i => i.label === '我的收藏')
      if (favIndex >= 0) {
        updatedItems[favIndex] = { ...updatedItems[favIndex], badge: favoritesCount }
      }
      this.setData({
        userInfo: profileData.user || {},
        stats: profileData.stats || {},
        profileStats: {
          weeklyCooks: pStats.weekly_cooks || pStats.weeklyCooks || 0,
          plannedDays: pStats.planned_days || pStats.plannedDays || 0,
          favoritesCount: favoritesCount
        },
        hasFavorites: favoritesCount > 0,
        myItems: updatedItems
      })
    } catch (err) {
      console.log('加载个人资料失败', err)
      const token = wx.getStorageSync('token')
      if (token) {
        this.setData({ userInfo: { nickname: '美食家' }, stats: { familyCount: 0, recipeCount: 0 } })
      }
    }
  },

  editProfile() {
    wx.showToast({ title: '编辑资料开发中', icon: 'none' })
  },

  navigate(e) {
    const screen = e.currentTarget.dataset.screen
    if (screen === 'family') {
      wx.navigateTo({ url: '/pages/family/family' })
    } else if (screen === 'add-recipe') {
      wx.switchTab({ url: '/pages/add-recipe/add-recipe' })
    } else if (screen === 'favorites') {
      wx.showToast({ title: '收藏功能开发中', icon: 'none' })
    } else if (screen === 'weekly-menu') {
      wx.showToast({ title: '菜单功能开发中', icon: 'none' })
    } else if (screen === 'baby-food') {
      wx.showToast({ title: '辅食功能开发中', icon: 'none' })
    } else if (screen === 'nutrition') {
      wx.showToast({ title: '营养分析开发中', icon: 'none' })
    } else {
      wx.showToast({ title: '功能开发中', icon: 'none' })
    }
  }
})
