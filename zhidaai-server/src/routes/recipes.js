const express = require('express');
const router = express.Router();
const { getDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');
const aiService = require('../services/ai');

// All recipe routes require auth
router.use(authMiddleware);

// GET /api/recipes - List recipes
router.get('/', (req, res) => {
  const db = getDb();
  const { category, keyword, family_id, page = 1, limit = 20 } = req.query;
  const safeLimit = Math.min(parseInt(limit) || 20, 100);
  const userId = req.userId;

  let where = [];
  let params = [];

  // Show family recipes + user's own recipes
  if (family_id) {
    where.push('(r.family_id = ? OR r.creator_id = ?)');
    params.push(family_id, userId);
  } else {
    // Show all families the user belongs to + personal recipes
    const userFamilies = db.prepare(
      'SELECT family_id FROM family_members WHERE user_id = ?'
    ).all(userId).map(f => f.family_id);

    if (userFamilies.length > 0) {
      const placeholders = userFamilies.map(() => '?').join(',');
      where.push(`(r.family_id IN (${placeholders}) OR r.creator_id = ? OR r.source = 'family')`);
      params.push(...userFamilies, userId);
    } else {
      where.push('(r.creator_id = ? OR r.source = \'family\')');
      params.push(userId);
    }
  }

  if (category) {
    where.push('r.category = ?');
    params.push(category);
  }
  if (keyword) {
    where.push('(r.name LIKE ? OR r.description LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`);
  }

  const whereClause = where.length > 0 ? 'WHERE ' + where.join(' AND ') : '';
  const offset = (page - 1) * safeLimit;

  const total = db.prepare(`SELECT COUNT(*) as c FROM recipes r ${whereClause}`).get(...params).c;
  const recipes = db.prepare(
    `SELECT r.* FROM recipes r ${whereClause} ORDER BY r.updated_at DESC LIMIT ? OFFSET ?`
  ).all(...params, safeLimit, offset);

  res.json({
    recipes,
    pagination: { total, page: Number(page), limit: safeLimit, pages: Math.ceil(total / safeLimit) }
  });
});

// GET /api/recipes/:id
router.get('/:id', (req, res) => {
  const db = getDb();
  const recipe = db.prepare('SELECT * FROM recipes WHERE id = ?').get(req.params.id);
  if (!recipe) return res.status(404).json({ error: '菜谱不存在' });
  // Parse JSON fields
  recipe.ingredients = JSON.parse(recipe.ingredients || '[]');
  recipe.steps = JSON.parse(recipe.steps || '[]');
  recipe.tags = JSON.parse(recipe.tags || '[]');
  recipe.nutrition = JSON.parse(recipe.nutrition || '{}');

  // 添加平均评分
  const avgRating = db.prepare(
    'SELECT ROUND(AVG(rating), 1) as avg FROM recipe_ratings WHERE recipe_id = ?'
  ).get(req.params.id);
  recipe.rating = avgRating.avg || 0;

  // 添加是否收藏
  const fav = db.prepare(
    'SELECT id FROM favorites WHERE user_id = ? AND recipe_id = ?'
  ).get(req.userId, req.params.id);
  recipe.favorited = !!fav;

  res.json(recipe);
});

// GET /api/recipes/tags - 获取所有菜谱标签
router.get('/tags', (req, res) => {
  const db = getDb();
  const rows = db.prepare("SELECT tags FROM recipes WHERE tags IS NOT NULL AND tags != '' AND tags != '[]'").all();
  const tagSet = new Set();
  for (const row of rows) {
    try {
      const tags = JSON.parse(row.tags);
      if (Array.isArray(tags)) {
        tags.forEach(t => { if (t && typeof t === 'string') tagSet.add(t); });
      }
    } catch {}
  }
  res.json({ tags: Array.from(tagSet) });
});

// POST /api/recipes/:id/rate - 打分
router.post('/:id/rate', (req, res) => {
  const db = getDb();
  const { rating } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: '评分需在 1-5 之间' });
  }

  // 验证菜谱存在
  const recipe = db.prepare('SELECT id FROM recipes WHERE id = ?').get(req.params.id);
  if (!recipe) return res.status(404).json({ error: '菜谱不存在' });

  try {
    db.prepare(
      'INSERT INTO recipe_ratings (user_id, recipe_id, rating) VALUES (?, ?, ?)'
    ).run(req.userId, req.params.id, rating);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      // 更新已有评分
      db.prepare(
        'UPDATE recipe_ratings SET rating = ?, created_at = CURRENT_TIMESTAMP WHERE user_id = ? AND recipe_id = ?'
      ).run(rating, req.userId, req.params.id);
    } else {
      throw err;
    }
  }

  res.json({ success: true, rating });
});

// POST /api/recipes - Create recipe
router.post('/', async (req, res) => {
  const db = getDb();
  const userId = req.userId;
  const { name, category, description, difficulty, cook_time, ingredients, steps, tips, cover_image, family_id, source, source_url, tags, ai_metadata } = req.body;

  if (!name || !name.trim()) return res.status(400).json({ error: '菜谱名称不能为空' });

  const result = db.prepare(`
    INSERT INTO recipes (name, category, description, difficulty, cook_time, ingredients, steps, tips,
      cover_image, creator_id, family_id, source, source_url, tags, ai_metadata)
    VALUES (@name, @category, @description, @difficulty, @cook_time, @ingredients, @steps, @tips,
      @cover_image, @creator_id, @family_id, @source, @source_url, @tags, @ai_metadata)
  `).run({
    name, category: category || '其他', description: description || '',
    difficulty: difficulty || 3, cook_time: cook_time || 30,
    ingredients: JSON.stringify(ingredients || []),
    steps: JSON.stringify(steps || []),
    tips: typeof tips === 'string' ? tips : JSON.stringify(tips || ''),
    cover_image: cover_image || '', creator_id: userId,
    family_id: family_id || null, source: source || 'user',
    source_url: source_url || '',
    tags: JSON.stringify(tags || []),
    ai_metadata: JSON.stringify(ai_metadata || {})
  });

  const recipe = db.prepare('SELECT * FROM recipes WHERE id = ?').get(result.lastInsertRowid);
  res.json({ success: true, recipe });
});

// PUT /api/recipes/:id
router.put('/:id', (req, res) => {
  const db = getDb();
  const userId = req.userId;
  const recipe = db.prepare('SELECT * FROM recipes WHERE id = ?').get(req.params.id);
  if (!recipe) return res.status(404).json({ error: '菜谱不存在' });
  if (recipe.source !== 'family' && recipe.creator_id !== userId) {
    return res.status(403).json({ error: '无权编辑此菜谱' });
  }

  const fields = ['name', 'category', 'description', 'difficulty', 'cook_time', 'tips', 'cover_image', 'tags', 'nutrition'];
  const updates = [];
  const params = {};
  for (const f of fields) {
    if (req.body[f] !== undefined) {
      params[f] = typeof req.body[f] === 'object' ? JSON.stringify(req.body[f]) : req.body[f];
      updates.push(`${f} = @${f}`);
    }
  }
  if (req.body.ingredients) {
    params.ingredients = JSON.stringify(req.body.ingredients);
    updates.push('ingredients = @ingredients');
  }
  if (req.body.steps) {
    params.steps = JSON.stringify(req.body.steps);
    updates.push('steps = @steps');
  }
  updates.push('updated_at = CURRENT_TIMESTAMP');

  if (updates.length > 0) {
    params.id = req.params.id;
    db.prepare(`UPDATE recipes SET ${updates.join(', ')} WHERE id = @id`).run(params);
  }

  res.json({ success: true });
});

// DELETE /api/recipes/:id
router.delete('/:id', (req, res) => {
  const db = getDb();
  const recipe = db.prepare('SELECT * FROM recipes WHERE id = ?').get(req.params.id);
  if (!recipe) return res.status(404).json({ error: '菜谱不存在' });
  if (recipe.creator_id !== req.userId) return res.status(403).json({ error: '无权删除' });
  db.prepare('DELETE FROM recipes WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// POST /api/recipes/ai-generate - AI generate recipe from natural language
router.post('/ai-generate', async (req, res) => {
  const { text, images } = req.body;
  if (!text) return res.status(400).json({ error: '请描述菜谱内容' });

  try {
    const result = await aiService.generateRecipe(text, images);
    res.json({ success: true, recipe: result });
  } catch (err) {
    console.error('[ai-generate] error:', err);
    const errorResponse = { error: 'AI 生成失败，请稍后重试' };
    if (process.env.NODE_ENV !== 'production') {
      errorResponse.detail = err.message;
    }
    res.status(500).json(errorResponse);
  }
});

// POST /api/recipes/recommend - AI recommend recipes based on ingredients
router.post('/recommend', async (req, res) => {
  const db = getDb();
  const userId = req.userId;
  const { ingredient_ids, count = 5 } = req.body;

  // Get ingredient names
  let ingredientNames = [];
  if (ingredient_ids && ingredient_ids.length > 0) {
    const ingredients = db.prepare('SELECT name FROM ingredients WHERE id IN (' + ingredient_ids.map(() => '?').join(',') + ')').all(...ingredient_ids);
    ingredientNames = ingredients.map(i => i.name);
  } else if (req.body.ingredients) {
    ingredientNames = req.body.ingredients;
  }

  // First: simple matching algorithm
  const allRecipes = db.prepare('SELECT * FROM recipes WHERE source = ? OR family_id IN (SELECT family_id FROM family_members WHERE user_id = ?)').all('family', userId);

  const scored = allRecipes.map(recipe => {
    const recipeIngredients = JSON.parse(recipe.ingredients || '[]');
    const ingNames = recipeIngredients.map(i => typeof i === 'string' ? i : i.name);
    let matchCount = 0;
    for (const name of ingredientNames) {
      for (const ri of ingNames) {
        if (ri.includes(name) || name.includes(ri)) { matchCount++; break; }
      }
    }
    return { ...recipe, matchCount, matchPercent: ingNames.length > 0 ? Math.round(matchCount / ingNames.length * 100) : 0 };
  }).filter(r => r.matchCount > 0).sort((a, b) => b.matchPercent - a.matchPercent).slice(0, count);

  // Parse JSON fields for response
  scored.forEach(r => {
    r.ingredients = JSON.parse(r.ingredients || '[]');
    r.steps = JSON.parse(r.steps || '[]');
  });

  res.json({ recommendations: scored });
});

module.exports = router;
