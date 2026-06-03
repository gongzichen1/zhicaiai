const { getDb } = require('./init');
const path = require('path');
const fs = require('fs');

function migrateRecipes() {
  const db = getDb();

  const recipesJsonPath = path.resolve(__dirname, '../../../家庭菜谱/recipes.json');
  if (!fs.existsSync(recipesJsonPath)) {
    console.error('[migrate] recipes.json not found at', recipesJsonPath);
    process.exit(1);
  }

  const recipes = JSON.parse(fs.readFileSync(recipesJsonPath, 'utf-8'));
  console.log(`[migrate] Found ${recipes.length} recipes in recipes.json`);

  // Get detail data if exists
  let detailMap = {};
  const detailPaths = [
    path.resolve(__dirname, '../../../recipes_detail.js'),
    path.resolve(__dirname, '../../../家庭菜谱/recipes_detail.js')
  ];
  for (const dp of detailPaths) {
    if (fs.existsSync(dp)) {
      const content = fs.readFileSync(dp, 'utf-8');
      const match = content.match(/const\s+recipes_detail\s*=\s*(\[[\s\S]*\]);?/);
      if (match) {
        try {
          const details = new Function('return ' + match[1])();
          details.forEach(d => { detailMap[d.name] = d; });
          console.log(`[migrate] Loaded ${details.length} recipe details`);
        } catch (e) {
          console.warn('[migrate] Could not parse recipes_detail.js:', e.message);
        }
      }
    }
  }

  const insert = db.prepare(`
    INSERT OR IGNORE INTO recipes (name, category, description, difficulty, ingredients, steps, tips, cover_image, source, tags)
    VALUES (@name, @category, @description, @difficulty, @ingredients, @steps, @tips, @cover_image, 'family', @tags)
  `);

  const categoryMap = { '汤': '汤', '荤菜': '荤菜', '素菜': '素菜', '水果': '水果', '主食': '主食', '凉菜小吃': '凉菜小吃' };

  let imported = 0;
  const tx = db.transaction(() => {
    for (const r of recipes) {
      const cat = categoryMap[r.category] || r.category || '其他';
      const detail = detailMap[r.name] || {};
      const ingredients = detail.ingredients || [];
      const steps = detail.steps || [];
      const tips = detail.tips || '';
      const coverImage = r.image || '';

      insert.run({
        name: r.name,
        category: cat,
        description: detail.description || `${cat} - ${r.name}`,
        difficulty: detail.difficulty || 3,
        ingredients: JSON.stringify(ingredients),
        steps: JSON.stringify(steps),
        tips: typeof tips === 'string' ? tips : JSON.stringify(tips),
        cover_image: coverImage,
        tags: JSON.stringify([cat])
      });
      imported++;
    }
  });

  tx();

  const count = db.prepare('SELECT COUNT(*) as c FROM recipes').get();
  console.log(`[migrate] Imported ${imported} recipes, total in DB: ${count.c}`);
}

// Run if called directly
if (require.main === module) {
  const { initDb } = require('./init');
  initDb();
  migrateRecipes();
}

module.exports = { migrateRecipes };
