const express = require('express');
const router = express.Router();
const { getDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/ingredients - List user's ingredients (with family shared)
router.get('/', (req, res) => {
  const db = getDb();
  const { family_id } = req.query;

  let ingredients;
  if (family_id) {
    ingredients = db.prepare(`
      SELECT i.* FROM ingredients i
      WHERE i.family_id = ? OR (i.user_id = ? AND i.family_id IS NULL)
      ORDER BY i.category, i.name
    `).all(family_id, req.userId);
  } else {
    ingredients = db.prepare(
      'SELECT * FROM ingredients WHERE user_id = ? ORDER BY category, name'
    ).all(req.userId);
  }

  res.json({ ingredients });
});

// POST /api/ingredients - Add ingredient
router.post('/', (req, res) => {
  const db = getDb();
  const { name, category, quantity, unit, family_id, expiry_date } = req.body;
  if (!name) return res.status(400).json({ error: '食材名称不能为空' });

  const result = db.prepare(`
    INSERT INTO ingredients (user_id, family_id, name, category, quantity, unit, expiry_date)
    VALUES (@user_id, @family_id, @name, @category, @quantity, @unit, @expiry_date)
  `).run({
    user_id: req.userId, family_id: family_id || null,
    name, category: category || 'other', quantity: quantity || '',
    unit: unit || '', expiry_date: expiry_date || null
  });

  const ingredient = db.prepare('SELECT * FROM ingredients WHERE id = ?').get(result.lastInsertRowid);
  res.json({ success: true, ingredient });
});

// PUT /api/ingredients/:id
router.put('/:id', (req, res) => {
  const db = getDb();
  const ing = db.prepare('SELECT * FROM ingredients WHERE id = ?').get(req.params.id);
  if (!ing) return res.status(404).json({ error: '食材不存在' });
  if (ing.user_id !== req.userId) return res.status(403).json({ error: '无权修改' });

  const { name, category, quantity, unit, expiry_date } = req.body;
  db.prepare(`
    UPDATE ingredients SET name = ?, category = ?, quantity = ?, unit = ?, expiry_date = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name || ing.name, category || ing.category, quantity !== undefined ? quantity : ing.quantity,
    unit !== undefined ? unit : ing.unit, expiry_date || ing.expiry_date, req.params.id);

  res.json({ success: true });
});

// DELETE /api/ingredients/:id
router.delete('/:id', (req, res) => {
  const db = getDb();
  const ing = db.prepare('SELECT * FROM ingredients WHERE id = ?').get(req.params.id);
  if (!ing || ing.user_id !== req.userId) return res.status(404).json({ error: '食材不存在' });
  db.prepare('DELETE FROM ingredients WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// POST /api/ingredients/batch - Batch add/update
router.post('/batch', (req, res) => {
  const db = getDb();
  const { ingredients, family_id } = req.body;
  if (!Array.isArray(ingredients)) return res.status(400).json({ error: '格式错误' });

  const upsert = db.prepare(`
    INSERT INTO ingredients (user_id, family_id, name, category, quantity, unit)
    VALUES (@user_id, @family_id, @name, @category, @quantity, @unit)
    ON CONFLICT(user_id, name) DO UPDATE SET
      quantity = @quantity, unit = @unit, category = @category, updated_at = CURRENT_TIMESTAMP
  `);

  const tx = db.transaction(() => {
    for (const item of ingredients) {
      upsert.run({
        user_id: req.userId, family_id: family_id || null,
        name: item.name, category: item.category || 'other',
        quantity: item.quantity || '', unit: item.unit || ''
      });
    }
  });
  tx();

  res.json({ success: true, count: ingredients.length });
});

module.exports = router;
