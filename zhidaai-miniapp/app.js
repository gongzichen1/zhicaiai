App({
  onLaunch() {
    this.autoLogin()
  },

  async autoLogin() {
    try {
      const res = await new Promise((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject
        })
      })
      const code = res.code
      // 获取本地存储的用户信息
      const userInfo = wx.getStorageSync('userInfo')
      const loginData = {
        code: code,
        nickname: userInfo ? userInfo.nickName : '微信用户',
        avatarUrl: userInfo ? userInfo.avatarUrl : ''
      }
      // 调用后端登录
      const { request } = require('./utils/api')
      const data = await request({
        url: '/auth/login',
        method: 'POST',
        data: loginData,
        noAuth: true
      })
      if (data.token) {
        wx.setStorageSync('token', data.token)
        wx.setStorageSync('userInfo', data.user || userInfo)
        if (data.families) {
          wx.setStorageSync('families', data.families)
        }
      }
    } catch (err) {
      console.log('自动登录失败:', err)
    }
  },

  globalData: {
    userInfo: null,
    currentFamily: null
  }
})
