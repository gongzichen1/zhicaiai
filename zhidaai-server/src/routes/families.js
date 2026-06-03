const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { getDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/families - List user's families
router.get('/', (req, res) => {
  const db = getDb();
  const families = db.prepare(`
    SELECT f.*, fm.role, fm.joined_at as member_since
    FROM families f
    JOIN family_members fm ON f.id = fm.family_id
    WHERE fm.user_id = ?
  `).all(req.userId);

  // Get member count for each family
  for (const f of families) {
    const count = db.prepare('SELECT COUNT(*) as c FROM family_members WHERE family_id = ?').get(f.id);
    f.member_count = count.c;
    const recipeCount = db.prepare('SELECT COUNT(*) as c FROM recipes WHERE family_id = ?').get(f.id);
    f.recipe_count = recipeCount.c;
  }

  res.json({ families });
});

// POST /api/families - Create family
router.post('/', (req, res) => {
  const db = getDb();
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: '家庭名称不能为空' });

  const inviteCode = generateInviteCode();
  const result = db.prepare(
    'INSERT INTO families (name, invite_code, creator_id) VALUES (?, ?, ?)'
  ).run(name, inviteCode, req.userId);

  db.prepare(
    'INSERT INTO family_members (family_id, user_id, role) VALUES (?, ?, ?)'
  ).run(result.lastInsertRowid, req.userId, 'admin');

  res.json({ success: true, family: { id: result.lastInsertRowid, name, invite_code: inviteCode } });
});

// POST /api/families/join - Join family by invite code
router.post('/join', (req, res) => {
  const db = getDb();
  const { invite_code } = req.body;
  if (!invite_code) return res.status(400).json({ error: '请输入邀请码' });

  const family = db.prepare('SELECT * FROM families WHERE invite_code = ?').get(invite_code.toUpperCase());
  if (!family) return res.status(404).json({ error: '邀请码无效' });

  const existing = db.prepare('SELECT * FROM family_members WHERE family_id = ? AND user_id = ?').get(family.id, req.userId);
  if (existing) return res.status(409).json({ error: '你已经是这个家庭的成员了' });

  db.prepare('INSERT INTO family_members (family_id, user_id, role) VALUES (?, ?, ?)').run(family.id, req.userId, 'member');

  res.json({ success: true, family: { id: family.id, name: family.name } });
});

// GET /api/families/:id/members
router.get('/:id/members', (req, res) => {
  const db = getDb();
  const members = db.prepare(`
    SELECT u.id, u.nickname, u.avatar_url, fm.role, fm.joined_at
    FROM users u
    JOIN family_members fm ON u.id = fm.user_id
    WHERE fm.family_id = ?
    ORDER BY fm.role = 'admin' DESC, fm.joined_at ASC
  `).all(req.params.id);
  res.json({ members });
});

// DELETE /api/families/:id - Leave family (only non-creator)
router.delete('/:id', (req, res) => {
  const db = getDb();
  const membership = db.prepare('SELECT * FROM family_members WHERE family_id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!membership) return res.status(404).json({ error: '你不是这个家庭的成员' });
  if (membership.role === 'admin') {
    const count = db.prepare('SELECT COUNT(*) as c FROM family_members WHERE family_id = ?').get(req.params.id);
    if (count.c > 1) return res.status(400).json({ error: '你是创建者，请先转让或移除其他成员' });
  }
  db.prepare('DELETE FROM family_members WHERE family_id = ? AND user_id = ?').run(req.params.id, req.userId);
  res.json({ success: true });
});

function generateInviteCode() {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

module.exports = router;
