const app = getApp()

Page({
  data: {
    profile: {
      avatar: '',
      nickname: '小厨房用户',
    },
    familyName: '我的家',
    tasteTags: ['清淡', '偏咸', '微辣'],
    foodReminder: true,
    menuReminder: true,
    version: 'v1.0.0'
  },

  onLoad() {
    this.loadSettings()
  },

  onShow() {
    this.loadSettings()
  },

  loadSettings() {
    const userInfo = wx.getStorageSync('userInfo') || {}
    const family = wx.getStorageSync('familyName') || '我的家'
    const tastes = wx.getStorageSync('tasteTags') || ['清淡', '偏咸', '微辣']
    const foodReminder = wx.getStorageSync('foodReminder')
    const menuReminder = wx.getStorageSync('menuReminder')

    this.setData({
      profile: {
        avatar: userInfo.avatarUrl || '',
        nickname: userInfo.nickName || '小厨房用户',
      },
      familyName: family,
      tasteTags: tastes,
      foodReminder: foodReminder !== false,
      menuReminder: menuReminder !== false
    })
  },

  onEditProfile() {
    wx.navigateTo({ url: '/pages/profile/profile' })
  },

  onFamilySetting() {
    wx.showToast({ title: '家庭设置开发中', icon: 'none' })
  },

  onTasteSetting() {
    wx.showToast({ title: '口味偏好设置开发中', icon: 'none' })
  },

  onFoodReminderChange(e) {
    const value = e.detail.value
    this.setData({ foodReminder: value })
    wx.setStorageSync('foodReminder', value)
  },

  onMenuReminderChange(e) {
    const value = e.detail.value
    this.setData({ menuReminder: value })
    wx.setStorageSync('menuReminder', value)
  },

  onPrivacyPolicy() {
    wx.showToast({ title: '隐私政策', icon: 'none' })
  },

  onUserAgreement() {
    wx.showToast({ title: '用户协议', icon: 'none' })
  },

  onFeedback() {
    wx.showToast({ title: '意见反馈', icon: 'none' })
  },

  onLogout() {
    wx.showModal({
      title: '确认退出',
      content: '退出登录后将清除本地数据',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('token')
          wx.removeStorageSync('userInfo')
          wx.removeStorageSync('familyName')
          wx.removeStorageSync('tasteTags')
          wx.reLaunch({ url: '/pages/splash/splash' })
        }
      }
    })
  }
})
