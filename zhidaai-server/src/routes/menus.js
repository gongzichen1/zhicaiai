const express = require('express');
const router = express.Router();
const { getDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/menus - 获取用户的菜单列表
router.get('/', (req, res) => {
  const db = getDb();
  const { family_id } = req.query;

  let menus;
  if (family_id) {
    menus = db.prepare(
      'SELECT * FROM menus WHERE user_id = ? AND family_id = ? ORDER BY week_start DESC'
    ).all(req.userId, family_id);
  } else {
    menus = db.prepare(
      'SELECT * FROM menus WHERE user_id = ? ORDER BY week_start DESC'
    ).all(req.userId);
  }

  res.json({ menus });
});

// GET /api/menus/:id - 获取单个菜单含 items
router.get('/:id', (req, res) => {
  const db = getDb();
  const menu = db.prepare('SELECT * FROM menus WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!menu) return res.status(404).json({ error: '菜单不存在' });

  const items = db.prepare('SELECT * FROM menu_items WHERE menu_id = ? ORDER BY day_index, meal_type').all(menu.id);
  res.json({ menu, items });
});

// POST /api/menus - 创建/更新一周菜单
router.post('/', (req, res) => {
  const db = getDb();
  const { week_start, items, name, family_id } = req.body;

  if (!week_start || !Array.isArray(items)) {
    return res.status(400).json({ error: 'week_start 和 items 为必填' });
  }

  const upsertMenu = db.transaction(() => {
    // Upsert: 同用户+同 week_start 则更新
    let menu = db.prepare(
      'SELECT id FROM menus WHERE user_id = ? AND week_start = ?'
    ).get(req.userId, week_start);

    if (menu) {
      // 更新已存在的菜单
      db.prepare('UPDATE menus SET name = ?, family_id = ?, created_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(name || '', family_id || null, menu.id);
      // 删除旧的 items
      db.prepare('DELETE FROM menu_items WHERE menu_id = ?').run(menu.id);
    } else {
      // 创建新菜单
      const result = db.prepare(
        'INSERT INTO menus (user_id, family_id, name, week_start) VALUES (?, ?, ?, ?)'
      ).run(req.userId, family_id || null, name || '', week_start);
      menu = { id: result.lastInsertRowid };
    }

    // 插入 items
    const insertItem = db.prepare(`
      INSERT INTO menu_items (menu_id, day_index, meal_type, recipe_id, recipe_name, recipe_emoji, kcal)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of items) {
      insertItem.run(
        menu.id,
        item.day_index,
        item.meal_type,
        item.recipe_id || null,
        item.recipe_name || '',
        item.recipe_emoji || '',
        item.kcal || 0
      );
    }

    return db.prepare('SELECT * FROM menus WHERE id = ?').get(menu.id);
  });

  const menu = upsertMenu();
  const menuItems = db.prepare('SELECT * FROM menu_items WHERE menu_id = ? ORDER BY day_index, meal_type').all(menu.id);
  res.json({ success: true, menu, items: menuItems });
});

// DELETE /api/menus/:id - 删除菜单
router.delete('/:id', (req, res) => {
  const db = getDb();
  const menu = db.prepare('SELECT * FROM menus WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!menu) return res.status(404).json({ error: '菜单不存在' });

  db.prepare('DELETE FROM menus WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
