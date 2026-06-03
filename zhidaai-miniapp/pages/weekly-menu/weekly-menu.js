const { get, post } = require('../../utils/api')

const DAYS = [
  { label: '一', full: '周一' },
  { label: '二', full: '周二' },
  { label: '三', full: '周三' },
  { label: '四', full: '周四' },
  { label: '五', full: '周五' },
  { label: '六', full: '周六' },
  { label: '日', full: '周日' },
]

function getTodayIndex() {
  const d = new Date().getDay()
  return d === 0 ? 6 : d - 1
}

Page({
  data: {
    days: DAYS,
    activeDay: 0,
    activeDayFull: '周一',
    meals: [],
    macros: [],
    loading: false,
    generating: false
  },

  onLoad() {
    const todayIndex = getTodayIndex()
    const today = DAYS[todayIndex]
    this.setData({
      activeDay: todayIndex,
      activeDayFull: today.full
    })
    this.loadMenu(todayIndex)
  },

  onShow() {
    const todayIndex = getTodayIndex()
    const today = DAYS[todayIndex]
    this.setData({
      activeDay: todayIndex,
      activeDayFull: today.full
    })
    this.loadMenu(todayIndex)
  },

  selectDay(e) {
    const index = e.currentTarget.dataset.index
    const day = DAYS[index]
    this.setData({
      activeDay: index,
      activeDayFull: day.full
    })
    this.loadMenu(index)
  },

  async loadMenu(dayIndex) {
    this.setData({ loading: true })
    try {
      const data = await get('/menus', { day: dayIndex })
      if (data && data.meals) {
        this.setData({
          meals: data.meals,
          macros: data.macros || [],
          loading: false
        })
      } else {
        this.setData({
          meals: this.getDefaultMeals(),
          macros: this.getDefaultMacros(),
          loading: false
        })
      }
    } catch (err) {
      console.log('加载菜单失败，使用默认数据', err)
      this.setData({
        meals: this.getDefaultMeals(),
        macros: this.getDefaultMacros(),
        loading: false
      })
    }
  },

  async generateMenu() {
    if (this.data.generating) return
    this.setData({ generating: true })
    wx.showLoading({ title: 'AI生成中...' })
    try {
      const data = await post('/menus/generate')
      if (data && data.meals) {
        this.setData({
          meals: data.meals,
          macros: data.macros || []
        })
      }
    } catch (err) {
      console.log('AI生成失败', err)
    } finally {
      wx.hideLoading()
      this.setData({ generating: false })
    }
  },

  changeMeal(e) {
    const type = e.currentTarget.dataset.type
    wx.showToast({ title: '正在切换' + type + '...', icon: 'none' })
    // 模拟重新请求该餐
    post('/menus/generate', { type: type }).then(data => {
      if (data && data.meals) {
        this.setData({ meals: data.meals })
      }
    }).catch(() => {})
  },

  goShoppingList() {
    wx.navigateTo({ url: '/pages/shopping-list/shopping-list' })
  },

  getDefaultMeals() {
    return [
      { type: '早餐', time: '07:30', dish: '南瓜小米粥', emoji: '🌾', kcal: 210, color: 'var(--c-yellow)' },
      { type: '午餐', time: '12:00', dish: '番茄牛腩饭', emoji: '🥩', kcal: 680, color: 'var(--c-primary)' },
      { type: '晚餐', time: '18:30', dish: '清蒸鲈鱼', emoji: '🐟', kcal: 290, color: 'var(--c-blue)' },
    ]
  },

  getDefaultMacros() {
    return [
      { label: '蛋白质', value: '68g', color: 'var(--c-blue)', max: 100, cur: 68 },
      { label: '脂肪', value: '42g', color: 'var(--c-yellow)', max: 80, cur: 42 },
      { label: '碳水', value: '185g', color: 'var(--c-primary)', max: 300, cur: 185 },
      { label: '热量', value: '1180 kcal', color: 'var(--c-green)', max: 2000, cur: 1180 },
    ]
  }
})
