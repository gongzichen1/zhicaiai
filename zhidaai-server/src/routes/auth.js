const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const https = require('https');
const config = require('../config');
const { getDb } = require('../db/init');
const { signToken, authMiddleware } = require('../middleware/auth');

/**
 * Exchange wx.login code for openid via WeChat API
 */
function codeToOpenid(code) {
  return new Promise((resolve, reject) => {
    if (!config.wx.appId || !config.wx.appSecret) {
      // Fallback: dev mode mock openid
      return resolve('dev_' + crypto.createHash('md5').update(code).digest('hex').slice(0, 16));
    }
    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${config.wx.appId}&secret=${config.wx.appSecret}&js_code=${code}&grant_type=authorization_code`;
    https.get(url, (resp) => {
      let data = '';
      resp.on('data', chunk => data += chunk);
      resp.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.errcode) {
            console.error('[wx] jscode2session error:', json.errmsg);
            return reject(new Error(`微信登录失败: ${json.errmsg}`));
          }
          resolve(json.openid);
        } catch (e) {
          reject(new Error('微信登录响应解析失败'));
        }
      });
    }).on('error', (e) => reject(new Error('微信API请求失败: ' + e.message)));
  });
}

// WeChat login (wx.login code → openid)
router.post('/login', async (req, res) => {
  const { code, openid: directOpenid, nickname, avatarUrl } = req.body;
  const db = getDb();

  let openid;
  if (directOpenid && (!config.wx.appId || !config.wx.appSecret)) {
    // Dev mode: accept direct openid
    openid = directOpenid;
  } else if (code) {
    try {
      openid = await codeToOpenid(code);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  } else {
    return res.status(400).json({ error: '缺少登录凭证' });
  }

  let user = db.prepare('SELECT * FROM users WHERE openid = ?').get(openid);
  if (!user) {
    const result = db.prepare(
      'INSERT INTO users (openid, nickname, avatar_url) VALUES (?, ?, ?)'
    ).run(openid, nickname || '', avatarUrl || '');
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    // Auto-create a personal family for new user
    const inviteCode = generateInviteCode();
    const famResult = db.prepare(
      'INSERT INTO families (name, invite_code, creator_id) VALUES (?, ?, ?)'
    ).run(`${nickname || '我的'}家庭`, inviteCode, user.id);
    db.prepare(
      'INSERT INTO family_members (family_id, user_id, role) VALUES (?, ?, ?)'
    ).run(famResult.lastInsertRowid, user.id, 'admin');
  } else if (nickname) {
    db.prepare('UPDATE users SET nickname = ?, avatar_url = ? WHERE id = ?')
      .run(nickname, avatarUrl || user.avatar_url, user.id);
  }

  // Get user's families
  const families = db.prepare(`
    SELECT f.*, fm.role FROM families f
    JOIN family_members fm ON f.id = fm.family_id
    WHERE fm.user_id = ?
  `).all(user.id);

  const token = signToken({ userId: user.id, openid: user.openid });

  res.json({
    token,
    user: { id: user.id, nickname: user.nickname, avatarUrl: user.avatar_url },
    families
  });
});

// Update profile
router.put('/phone', authMiddleware, (req, res) => {
  const userId = req.userId;
  const { phone } = req.body;
  const db = getDb();
  if (!phone) return res.status(400).json({ error: '手机号不能为空' });
  try {
    db.prepare('UPDATE users SET phone = ? WHERE id = ?').run(phone, userId);
    res.json({ success: true });
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(409).json({ error: '该手机号已被绑定' });
    throw err;
  }
});

function generateInviteCode() {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

module.exports = router;
