const config = require('../config');
const fetch = require('node-fetch');

const SYSTEM_PROMPT = `你是一个专业的菜谱助手。用户会给你一段关于菜谱的自然语言描述，你需要将其转换为结构化的 JSON 格式。

返回格式要求（严格 JSON，不要其他文字）：
{
  "name": "菜名",
  "category": "分类（汤/荤菜/素菜/主食/凉菜小吃）",
  "description": "一句话描述",
  "difficulty": 1-5的难度数字,
  "cook_time": 预计烹饪时间（分钟），
  "ingredients": [
    {"name": "食材名", "quantity": "用量", "unit": "单位"}
  ],
  "steps": [
    "步骤1描述",
    "步骤2描述"
  ],
  "tips": "烹饪小贴士"
}

规则：
1. 食材只列出需要购买的主要食材，不包含盐、生抽、老抽、料酒、白糖、葱姜蒜等常见调料
2. 步骤要具体清晰，每步一个操作
3. 难度 1=极简单 5=非常复杂
4. 如果用户描述不完整，合理补充细节`;

async function generateRecipe(text, images) {
  if (!config.deepseek.apiKey) {
    console.warn('[ai] No DeepSeek API key, using fallback');
    return fallbackRecipe(text);
  }

  const userMessage = images && images.length > 0
    ? `[用户上传了${images.length}张图片] ${text}`
    : text;

  try {
    const response = await fetch(`${config.deepseek.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.deepseek.apiKey}`
      },
      body: JSON.stringify({
        model: config.deepseek.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.7,
        max_tokens: 2000
      }),
      timeout: 30000
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error.message);

    const content = data.choices[0].message.content;
    // Extract JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('AI response is not valid JSON');

    const recipe = JSON.parse(jsonMatch[0]);
    recipe.ai_metadata = { model: config.deepseek.model, prompt: text.slice(0, 200) };
    return recipe;
  } catch (err) {
    console.error('[ai] DeepSeek API error:', err.message);
    return fallbackRecipe(text);
  }
}

function fallbackRecipe(text) {
  // Simple rule-based fallback when AI is unavailable
  const name = text.slice(0, 20).replace(/[，。！？、]/g, ' ').trim();
  return {
    name: name,
    category: '其他',
    description: text.slice(0, 100),
    difficulty: 3,
    cook_time: 30,
    ingredients: [],
    steps: ['AI 服务未配置，请手动编辑菜谱内容'],
    tips: '',
    ai_metadata: { model: 'fallback', prompt: text.slice(0, 200) }
  };
}

module.exports = { generateRecipe };
