const express = require('express');
const router = express.Router();
const { getDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/favorites - 获取用户收藏列表（分页）
router.get('/', (req, res) => {
  const db = getDb();
  const { page = 1, limit = 20 } = req.query;
  const safeLimit = Math.min(parseInt(limit) || 20, 100);
  const offset = (page - 1) * safeLimit;

  const total = db.prepare('SELECT COUNT(*) as c FROM favorites WHERE user_id = ?').get(req.userId).c;
  const favorites = db.prepare(
    'SELECT id, recipe_id, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ).all(req.userId, safeLimit, offset);

  // 关联菜谱详情
  const rows = favorites.map(fav => {
    const recipe = db.prepare('SELECT * FROM recipes WHERE id = ?').get(fav.recipe_id);
    if (recipe) {
      recipe.ingredients = JSON.parse(recipe.ingredients || '[]');
      recipe.steps = JSON.parse(recipe.steps || '[]');
      recipe.tags = JSON.parse(recipe.tags || '[]');
      recipe.nutrition = JSON.parse(recipe.nutrition || '{}');
    }
    return { id: fav.id, created_at: fav.created_at, recipe };
  });

  res.json({
    favorites: rows,
    pagination: { total, page: Number(page), limit: safeLimit, pages: Math.ceil(total / safeLimit) }
  });
});

// POST /api/favorites - 添加收藏
router.post('/', (req, res) => {
  const db = getDb();
  const { recipe_id } = req.body;

  if (!recipe_id) return res.status(400).json({ error: 'recipe_id 为必填' });

  // 验证菜谱存在
  const recipe = db.prepare('SELECT id FROM recipes WHERE id = ?').get(recipe_id);
  if (!recipe) return res.status(404).json({ error: '菜谱不存在' });

  try {
    const result = db.prepare(
      'INSERT INTO favorites (user_id, recipe_id) VALUES (?, ?)'
    ).run(req.userId, recipe_id);
    res.json({ success: true, id: result.lastInsertRowid });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: '已收藏', favorited: true });
    }
    throw err;
  }
});

// DELETE /api/favorites/:recipe_id - 取消收藏
router.delete('/:recipe_id', (req, res) => {
  const db = getDb();
  const result = db.prepare(
    'DELETE FROM favorites WHERE user_id = ? AND recipe_id = ?'
  ).run(req.userId, req.params.recipe_id);

  if (result.changes === 0) {
    return res.status(404).json({ error: '未收藏' });
  }
  res.json({ success: true });
});

// GET /api/favorites/check/:recipe_id - 检查是否已收藏
router.get('/check/:recipe_id', (req, res) => {
  const db = getDb();
  const fav = db.prepare(
    'SELECT id FROM favorites WHERE user_id = ? AND recipe_id = ?'
  ).get(req.userId, req.params.recipe_id);

  res.json({ favorited: !!fav });
});

module.exports = router;
