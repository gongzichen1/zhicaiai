const { post, request } = require('./api')

function login() {
  return new Promise((resolve, reject) => {
    wx.login({
      success(res) {
        const code = res.code
        const userInfo = wx.getStorageSync('userInfo')
        const loginData = {
          code: code,
          nickname: userInfo ? userInfo.nickName : '微信用户',
          avatarUrl: userInfo ? userInfo.avatarUrl : ''
        }
        request({
          url: '/auth/login',
          method: 'POST',
          data: loginData,
          noAuth: true
        }).then(data => {
          if (data.token) {
            wx.setStorageSync('token', data.token)
            if (data.user) {
              wx.setStorageSync('userInfo', data.user)
            }
            if (data.families) {
              wx.setStorageSync('families', data.families)
            }
          }
          resolve(data)
        }).catch(reject)
      },
      fail: reject
    })
  })
}

function logout() {
  wx.removeStorageSync('token')
  wx.removeStorageSync('userInfo')
  wx.removeStorageSync('families')
}

function getToken() {
  return wx.getStorageSync('token') || ''
}

function isLoggedIn() {
  return !!getToken()
}

function getUserInfo() {
  return wx.getStorageSync('userInfo') || null
}

function setUserInfo(info) {
  wx.setStorageSync('userInfo', info)
}

function getFamilies() {
  return wx.getStorageSync('families') || []
}

function getCurrentFamily() {
  const families = getFamilies()
  const currentId = wx.getStorageSync('currentFamilyId')
  if (currentId) {
    return families.find(f => f.id === currentId) || families[0] || null
  }
  return families[0] || null
}

function setCurrentFamily(family) {
  if (family) {
    wx.setStorageSync('currentFamilyId', family.id)
  } else {
    wx.removeStorageSync('currentFamilyId')
  }
}

module.exports = {
  login,
  logout,
  getToken,
  isLoggedIn,
  getUserInfo,
  setUserInfo,
  getFamilies,
  getCurrentFamily,
  setCurrentFamily
}
