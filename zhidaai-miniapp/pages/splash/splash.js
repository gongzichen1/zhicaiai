const app = getApp()

Page({
  data: {
    dotStep: 0
  },

  onLoad() {
    this.startDots()
    this.checkAuth()
  },

  startDots() {
    this.dotsTimer = setInterval(() => {
      this.setData({
        dotStep: (this.data.dotStep + 1) % 4
      })
    }, 400)
  },

  checkAuth() {
    const token = wx.getStorageSync('token')
    const timer = setTimeout(() => {
      if (token) {
        wx.switchTab({ url: '/pages/index/index' })
      } else {
        this.doLogin()
      }
    }, 2500)

    this.navTimer = timer
  },

  doLogin() {
    wx.login({
      success: (res) => {
        if (res.code) {
          // 将 code 发送给后端换取 token
          console.log('login code:', res.code)
          // 模拟登录成功，存储 token
          wx.setStorageSync('token', 'mock_token_' + Date.now())
        }
      },
      fail: (err) => {
        console.log('wx.login failed', err)
      },
      complete: () => {
        // 登录完成，跳转首页
        wx.switchTab({ url: '/pages/index/index' })
      }
    })
  },

  onUnload() {
    if (this.dotsTimer) {
      clearInterval(this.dotsTimer)
    }
    if (this.navTimer) {
      clearTimeout(this.navTimer)
    }
  }
})
