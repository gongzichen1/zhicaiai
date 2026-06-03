const { get, post, put } = require('../../utils/api')
const { getFamilies, getCurrentFamily, setCurrentFamily } = require('../../utils/auth')

const ROLE_LABELS = { dad: '爸爸', mom: '妈妈', baby: '宝宝', grandma: '奶奶', grandpa: '爷爷', other: '家人' }
const ROLE_CLASSES = {
  dad: 'role-dad', mom: 'role-mom', baby: 'role-baby',
  grandma: 'role-grandma', grandpa: 'role-grandpa', other: 'role-other'
}
const DIET_PRESETS = ['减脂', '少油', '低盐控糖', '不吃香菜', '增肌高蛋白', '素食', '无辣']

function getMemberPreferences(memberId) {
  try {
    const all = wx.getStorageSync('member_prefs') || {}
    return all[memberId] || null
  } catch (e) { return null }
}
function setMemberPreferences(memberId, prefs) {
  try {
    const all = wx.getStorageSync('member_prefs') || {}
    all[memberId] = prefs
    wx.setStorageSync('member_prefs', all)
  } catch (e) { }
}

Page({
  data: {
    families: [],
    currentFamily: null,
    members: []
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  async loadData() {
    try {
      const [familiesData, currentFamily] = await Promise.all([
        get('/families'),
        Promise.resolve(getCurrentFamily())
      ])
      const families = (familiesData && familiesData.families) || (Array.isArray(familiesData) ? familiesData : [])
      const family = currentFamily || families[0] || null
      const rawMembers = (family || {}).members || []
      const members = this.enrichMembers(rawMembers)
      this.setData({ families, currentFamily: family, members })
    } catch (err) {
      console.log('加载家庭数据失败', err)
    }
  },

  enrichMembers(rawMembers) {
    return rawMembers.map(m => {
      const prefs = getMemberPreferences(m.id)
      const role = m.role_type || m.roleType || (prefs && prefs.role_type) || 'other'
      const dietary = (prefs && prefs.dietary) || m.dietary_tags || m.dietaryTags || []
      const babyMonths = m.baby_months || m.babyMonths || (prefs && prefs.baby_months) || 0
      return {
        ...m,
        roleLabel: ROLE_LABELS[role] || '家人',
        roleClass: ROLE_CLASSES[role] || 'role-other',
        roleType: role,
        dietaryTags: Array.isArray(dietary) ? dietary : [],
        babyMonths: Number(babyMonths) || 0,
        isBaby: role === 'baby'
      }
    })
  },

  switchFamily(e) {
    const index = e.currentTarget.dataset.index
    const family = this.data.families[index]
    setCurrentFamily(family)
    const rawMembers = family.members || []
    this.setData({
      currentFamily: family,
      members: this.enrichMembers(rawMembers)
    })
    wx.showToast({ title: '已切换家庭', icon: 'success' })
  },

  editMember(e) {
    const index = e.currentTarget.dataset.index
    const member = this.data.members[index]
    const pref = getMemberPreferences(member.id) || {}
    const currentNickname = pref.nickname || member.nickname || member.name || ''
    const currentDietary = pref.dietary || member.dietaryTags || []
    const roles = Object.entries(ROLE_LABELS)

    wx.showActionSheet({
      itemList: ['修改昵称', '修改角色', '设置饮食偏好'],
      success: (res) => {
        switch (res.tapIndex) {
          case 0: this._editNickname(member, currentNickname); break
          case 1: this._editRole(member, pref); break
          case 2: this._editDietary(member, currentDietary); break
        }
      }
    })
  },

  _editNickname(member, currentNickname) {
    wx.showModal({
      title: '修改昵称',
      editable: true,
      placeholderText: '输入昵称',
      content: currentNickname,
      success: async (res) => {
        if (res.confirm && res.content) {
          const pref = getMemberPreferences(member.id) || {}
          pref.nickname = res.content
          setMemberPreferences(member.id, pref)
          this._refreshMembers()
          // 同步到服务端
          try { await put('/family-members/' + member.id + '/preferences', { nickname: res.content }) } catch (e) { }
          wx.showToast({ title: '昵称已更新', icon: 'success' })
        }
      }
    })
  },

  _editRole(member, pref) {
    const roles = Object.entries(ROLE_LABELS)
    wx.showActionSheet({
      itemList: roles.map(r => r[1]),
      success: (res2) => {
        const key = roles[res2.tapIndex][0]
        const newPref = { ...pref, role_type: key }
        if (key === 'baby') wx.showActionSheet({
          itemList: ['6月龄', '7月龄', '8月龄', '9月龄', '10月龄', '12月龄', '18月龄', '24月龄'],
          success: (res3) => {
            const ages = [6, 7, 8, 9, 10, 12, 18, 24]
            newPref.baby_months = ages[res3.tapIndex]
            setMemberPreferences(member.id, newPref)
            this._syncPreferences(member.id, newPref)
            this._refreshMembers()
            wx.showToast({ title: '角色已更新', icon: 'success' })
          }
        })
        else {
          newPref.baby_months = 0
          setMemberPreferences(member.id, newPref)
          this._syncPreferences(member.id, newPref)
          this._refreshMembers()
          wx.showToast({ title: '角色已更新', icon: 'success' })
        }
      }
    })
  },

  _editDietary(member, currentDietary) {
    const choices = DIET_PRESETS.map(d => currentDietary.indexOf(d) >= 0 ? '✓ ' + d : d)
    wx.showActionSheet({
      itemList: choices,
      success: (res2) => {
        const tag = DIET_PRESETS[res2.tapIndex]
        const idx = currentDietary.indexOf(tag)
        const updated = idx >= 0 ? currentDietary.filter(t => t !== tag) : [...currentDietary, tag]
        const pref = getMemberPreferences(member.id) || {}
        pref.dietary = updated
        setMemberPreferences(member.id, pref)
        this._syncPreferences(member.id, pref)
        this._refreshMembers()
        wx.showToast({ title: '偏好已更新', icon: 'success' })
      }
    })
  },

  _refreshMembers() {
    const rawMembers = this.data.members.map(m => ({
      id: m.id, nickname: m.nickname, name: m.name,
      avatarUrl: m.avatarUrl, role_type: m.role_type, baby_months: m.baby_months,
      dietary_tags: m.dietary_tags, isOwner: m.isOwner
    }))
    this.setData({ members: this.enrichMembers(rawMembers) })
  },

  async _syncPreferences(memberId, pref) {
    try {
      await put('/family-members/' + memberId + '/preferences', {
        nickname: pref.nickname,
        role_type: pref.role_type,
        dietary: pref.dietary,
        baby_months: pref.baby_months
      })
    } catch (e) { console.log('同步偏好失败', e) }
  },

  createFamily() {
    wx.showModal({
      title: '创建新家庭',
      editable: true,
      placeholderText: '输入家庭名称',
      success: async (res) => {
        if (res.confirm && res.content) {
          try {
            wx.showLoading({ title: '创建中...' })
            await post('/families', { name: res.content })
            wx.hideLoading()
            wx.showToast({ title: '创建成功', icon: 'success' })
            this.loadData()
          } catch (err) {
            wx.hideLoading()
          }
        }
      }
    })
  },

  joinFamily() {
    wx.showModal({
      title: '加入家庭',
      editable: true,
      placeholderText: '输入邀请码',
      success: async (res) => {
        if (res.confirm && res.content) {
          try {
            wx.showLoading({ title: '加入中...' })
            await post('/families/join', { invite_code: res.content })
            wx.hideLoading()
            wx.showToast({ title: '加入成功', icon: 'success' })
            this.loadData()
          } catch (err) {
            wx.hideLoading()
          }
        }
      }
    })
  },

  onShareAppMessage() {
    const family = this.data.currentFamily
    return {
      title: '邀请你加入「' + family.name + '」家庭',
      path: '/pages/family/family?invite_code=' + (family.invite_code || '')
    }
  }
})
