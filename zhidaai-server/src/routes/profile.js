const express = require('express');
const router = express.Router();
const { getDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/profile
router.get('/', (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT id, openid, phone, nickname, avatar_url, role, created_at FROM users WHERE id = ?').get(req.userId);
  const familyCount = db.prepare('SELECT COUNT(*) as c FROM family_members WHERE user_id = ?').get(req.userId).c;
  const recipeCount = db.prepare('SELECT COUNT(*) as c FROM recipes WHERE creator_id = ?').get(req.userId).c;
  res.json({ user, stats: { familyCount, recipeCount } });
});

// PUT /api/profile
router.put('/', (req, res) => {
  const db = getDb();
  const { nickname, avatar_url } = req.body;
  db.prepare('UPDATE users SET nickname = COALESCE(?, nickname), avatar_url = COALESCE(?, avatar_url), updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(nickname || null, avatar_url || null, req.userId);
  res.json({ success: true });
});

// GET /api/profile/stats - 用户统计数据
router.get('/stats', (req, res) => {
  const db = getDb();
  const userId = req.userId;

  const weeklyCookCount = db.prepare(
    "SELECT COUNT(*) as c FROM recipe_feedback WHERE user_id = ? AND type = 'cook' AND created_at >= date('now', '-7 days')"
  ).get(userId).c;

  const plannedDays = db.prepare(
    "SELECT COUNT(DISTINCT mi.day_index) as c FROM menus m INNER JOIN menu_items mi ON mi.menu_id = m.id WHERE m.user_id = ? AND m.week_start >= date('now', '-7 days')"
  ).get(userId).c;

  const totalFavorites = db.prepare(
    'SELECT COUNT(*) as c FROM favorites WHERE user_id = ?'
  ).get(userId).c;

  const totalMenus = db.prepare(
    'SELECT COUNT(*) as c FROM menus WHERE user_id = ?'
  ).get(userId).c;

  res.json({
    weeklyCookCount,
    plannedDays,
    totalFavorites,
    totalMenus
  });
});

module.exports = router;
