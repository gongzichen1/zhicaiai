const BASE_URL = 'https://zhidaai.site/api'

function getToken() {
  return wx.getStorageSync('token') || ''
}

function request(options) {
  return new Promise((resolve, reject) => {
    const token = getToken()
    const header = {
      'Content-Type': 'application/json',
      ...options.header
    }
    if (token && !options.noAuth) {
      header['Authorization'] = 'Bearer ' + token
    }

    function doRequest(retried) {
      wx.request({
        url: BASE_URL + options.url,
        method: options.method || 'GET',
        data: options.data || {},
        header: header,
        success(res) {
          if (res.statusCode === 200) {
            resolve(res.data)
          } else if (res.statusCode === 401) {
            wx.removeStorageSync('token')
            // 触发重新登录
            const app = getApp()
            if (app && app.autoLogin && !retried) {
              app.autoLogin().then(() => {
                // 重试一次，更新 token
                const newToken = getToken()
                if (newToken) {
                  header['Authorization'] = 'Bearer ' + newToken
                }
                doRequest(true)
              }).catch(() => {
                wx.showToast({ title: '请重新登录', icon: 'none' })
                reject(new Error('未授权'))
              })
            } else {
              wx.showToast({ title: '请重新登录', icon: 'none' })
              reject(new Error('未授权'))
            }
          } else {
            wx.showToast({
              title: res.data.error || res.data.message || '请求失败',
              icon: 'none'
            })
            reject(new Error(res.data.error || res.data.message || '请求失败'))
          }
        },
        fail(err) {
          wx.showToast({ title: '网络错误', icon: 'none' })
          reject(err)
        }
      })
    }

    doRequest(false)
  })
}

// GET 请求
function get(url, data) {
  return request({ url, method: 'GET', data })
}

// POST 请求
function post(url, data) {
  return request({ url, method: 'POST', data })
}

// DELETE 请求
function del(url, data) {
  return request({ url, method: 'DELETE', data })
}

// PUT 请求
function put(url, data) {
  return request({ url, method: 'PUT', data })
}

module.exports = {
  request,
  get,
  post,
  del,
  put,
  BASE_URL
}
