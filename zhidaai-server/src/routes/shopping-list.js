const express = require('express');
const router = express.Router();
const { getDb } = require('../db/init');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// 食材分类映射表
const ingredientCategoryMap = {
  '鸡蛋': '蛋奶', '牛奶': '蛋奶', '酸奶': '蛋奶', '芝士': '蛋奶', '黄油': '蛋奶', '奶酪': '蛋奶',
  '番茄': '蔬菜', '西红柿': '蔬菜', '土豆': '蔬菜', '胡萝卜': '蔬菜', '黄瓜': '蔬菜', '白菜': '蔬菜',
  '菠菜': '蔬菜', '西兰花': '蔬菜', '花菜': '蔬菜', '芹菜': '蔬菜', '茄子': '蔬菜', '辣椒': '蔬菜',
  '青椒': '蔬菜', '洋葱': '蔬菜', '大蒜': '蔬菜', '生姜': '蔬菜', '葱': '蔬菜', '香菜': '蔬菜',
  '玉米': '蔬菜', '豌豆': '蔬菜', '豆角': '蔬菜', '冬瓜': '蔬菜', '南瓜': '蔬菜', '丝瓜': '蔬菜',
  '苦瓜': '蔬菜', '蘑菇': '蔬菜', '香菇': '蔬菜', '木耳': '蔬菜', '海带': '蔬菜', '紫菜': '蔬菜',
  '猪肉': '肉类', '牛肉': '肉类', '羊肉': '肉类', '鸡肉': '肉类', '鸭肉': '肉类', '排骨': '肉类',
  '五花肉': '肉类', '瘦肉': '肉类', '肉末': '肉类', '培根': '肉类', '火腿': '肉类', '香肠': '肉类',
  '虾': '海鲜', '鱼': '海鲜', '蟹': '海鲜', '贝': '海鲜', '鱿鱼': '海鲜', '带鱼': '海鲜',
  '大米': '主食', '面粉': '主食', '面条': '主食', '面包': '主食', '馒头': '主食', '粉丝': '主食',
  '酱油': '调料', '盐': '调料', '糖': '调料', '醋': '调料', '料酒': '调料', '生抽': '调料',
  '老抽': '调料', '蚝油': '调料', '豆瓣酱': '调料', '胡椒粉': '调料', '花椒': '调料', '辣椒酱': '调料',
  '味精': '调料', '鸡精': '调料', '淀粉': '调料', '芝麻油': '调料', '香油': '调料', '番茄酱': '调料',
  '豆腐': '豆制品', '豆皮': '豆制品', '腐竹': '豆制品', '千张': '豆制品',
  '苹果': '水果', '香蕉': '水果', '橙子': '水果', '梨': '水果', '葡萄': '水果',
};

const categoryIcons = {
  '蔬菜': '🥬', '肉类': '🥩', '海鲜': '🦐', '主食': '🍚', '调料': '🧂',
  '蛋奶': '🥚', '豆制品': '🫘', '水果': '🍎', '其他': '📦'
};

const ingredientEmojis = {
  '鸡蛋': '🥚', '牛奶': '🥛', '番茄': '🍅', '土豆': '🥔', '猪肉': '🥩',
  '鸡肉': '🍗', '牛肉': '🥩', '虾': '🦐', '鱼': '🐟', '大米': '🍚',
  '豆腐': '🫘', '酱油': '🧂', '苹果': '🍎', '胡萝卜': '🥕', '黄瓜': '🥒',
  '辣椒': '🌶️', '大蒜': '🧄', '洋葱': '🧅', '面包': '🍞', '西兰花': '🥦',
};

function getIngredientCategory(name) {
  return ingredientCategoryMap[name] || '其他';
}

function getCategoryIcon(category) {
  return categoryIcons[category] || '📦';
}

function getEmoji(name) {
  return ingredientEmojis[name] || '📌';
}

// Parse ingredient from recipe - handle both string and object formats
function parseIngredients(ingredientsJson) {
  try {
    const arr = JSON.parse(ingredientsJson || '[]');
    return arr.map(i => {
      if (typeof i === 'string') {
        return { name: i, amount: '', category: getIngredientCategory(i) };
      }
      return {
        name: i.name || '',
        amount: i.amount || (i.quantity ? (i.quantity + (i.unit || '')) : ''),
        category: i.category || getIngredientCategory(i.name || '')
      };
    });
  } catch {
    return [];
  }
}

// GET /api/shopping-list?menu_id=xxx - 生成分类采购清单
router.get('/', (req, res) => {
  const db = getDb();
  const { menu_id } = req.query;

  if (!menu_id) return res.status(400).json({ error: 'menu_id 为必填' });

  // 验证菜单属于当前用户
  const menu = db.prepare('SELECT * FROM menus WHERE id = ? AND user_id = ?').get(menu_id, req.userId);
  if (!menu) return res.status(404).json({ error: '菜单不存在' });

  // 获取菜单中所有 recipe_id
  const items = db.prepare('SELECT DISTINCT recipe_id FROM menu_items WHERE menu_id = ? AND recipe_id IS NOT NULL').all(menu_id);
  const recipeIds = items.map(i => i.recipe_id);

  if (recipeIds.length === 0) {
    return res.json({ summary: { itemCount: 0, totalPrice: 0 }, categories: [] });
  }

  // 获取所有菜谱的食材
  const placeholders = recipeIds.map(() => '?').join(',');
  const recipes = db.prepare(`SELECT id, name, ingredients FROM recipes WHERE id IN (${placeholders})`).all(...recipeIds);

  // 聚合食材，按名称合并
  const ingredientMap = {};
  for (const recipe of recipes) {
    const ings = parseIngredients(recipe.ingredients);
    for (const ing of ings) {
      const name = ing.name;
      if (!name) continue;
      if (!ingredientMap[name]) {
        ingredientMap[name] = { name, amount: ing.amount, category: ing.category, checked: false };
      } else if (ing.amount) {
        // 如果已存在且有数量，尝试合并
        ingredientMap[name].amount = ingredientMap[name].amount
          ? ingredientMap[name].amount + ' + ' + ing.amount
          : ing.amount;
      }
    }
  }

  // 按分类分组
  const categoryMap = {};
  for (const [, ing] of Object.entries(ingredientMap)) {
    const cat = ing.category || '其他';
    if (!categoryMap[cat]) {
      categoryMap[cat] = [];
    }
    categoryMap[cat].push({
      emoji: getEmoji(ing.name),
      name: ing.name,
      amount: ing.amount,
      price: 0,
      checked: ing.checked
    });
  }

  const categories = Object.entries(categoryMap).map(([label, items]) => ({
    icon: getCategoryIcon(label),
    label,
    items
  }));

  const itemCount = Object.keys(ingredientMap).length;

  res.json({
    summary: { itemCount, totalPrice: 0 },
    categories
  });
});

// PUT /api/shopping-list/check - 更新勾选状态
router.put('/check', (req, res) => {
  // 勾选状态为前端维护，这里只是接收并确认
  const { menu_id, itemIndex, categoryIndex, checked } = req.body;

  if (menu_id === undefined) return res.status(400).json({ error: 'menu_id 为必填' });

  // 验证菜单所属
  const db = getDb();
  const menu = db.prepare('SELECT * FROM menus WHERE id = ? AND user_id = ?').get(menu_id, req.userId);
  if (!menu) return res.status(404).json({ error: '菜单不存在' });

  res.json({
    success: true,
    itemIndex,
    categoryIndex,
    checked
  });
});

module.exports = router;
