import re, json, os

BASE = "/Users/gongzichen/WorkBuddy/2026-05-26-18-35-44/家庭菜谱"
categories = ["汤", "荤菜", "素菜", "水果", "主食", "凉菜小吃"]

all_recipes = []
all_ingredients = set()

def normalize(s):
    s = s.replace("（", "(").replace("）", ")")
    s = s.strip()
    return s

def extract_core(ing):
    """提取食材核心名称"""
    s = normalize(ing)
    # 去掉括号及内容
    s = re.sub(r'\([^)]*\)', '', s)
    # 去掉末尾的 数字+单位（含"少许""适量""半个"等中文单位）
    s = re.sub(r'\s*\d+[\.\d]*\s*(?:克|g|斤|两|棵|个|块|只|条|根|瓣|汤匙|茶匙|杯|毫升|ml|盒|把|朵|段|片|张)', '', s, flags=re.IGNORECASE)
    # 去掉"少许""适量""半个""小块"等修饰
    s = re.sub(r'\s*(?:少许|适量|半个|小块|大块|小朵|大朵|小段|大段|几滴|一点点)\s*', '', s)
    # 去掉残留数字
    s = re.sub(r'\s*\d+[\.\d]*\s*', '', s)
    # 去掉"约"
    s = re.sub(r'约', '', s)
    s = s.strip('- ').strip()
    if len(s) <= 1:
        return ""
    return s

for cat in categories:
    path = os.path.join(BASE, cat, "README.md")
    if not os.path.exists(path):
        continue
    with open(path, 'r') as f:
        content = f.read()
    
    blocks = re.split(r'\n### ', content)
    for block in blocks[1:]:
        lines = block.strip().split('\n')
        name = lines[0].strip()
        
        ingredients = []
        ing_set = set()  # 去重
        in_ingredients = False
        for line in lines:
            if '**食材**' in line:
                in_ingredients = True
                continue
            if '**调料**' in line:
                in_ingredients = False
                continue
            if in_ingredients:
                m = re.match(r'\s*- (.+)', line)
                if m:
                    core = extract_core(m.group(1))
                    if core and core not in ing_set:
                        ingredients.append(core)
                        ing_set.add(core)
        
        diff = ""
        for line in lines:
            m = re.search(r'难度\*\*：(.+)', line)
            if m:
                diff = m.group(1).strip()
                break
        
        all_recipes.append({
            "name": name,
            "category": cat,
            "difficulty": diff,
            "ingredients": ingredients
        })
        for ing in ingredients:
            all_ingredients.add(ing)

# 构建食材→菜谱反向索引
ingredient_map = {}
for recipe in all_recipes:
    for ing in recipe["ingredients"]:
        ingredient_map.setdefault(ing, []).append(recipe["name"])

# 荤素分类
MEAT = {"肉","鸡","鸭","鹅","鱼","虾","蟹","贝","猪","牛","羊",
        "蛋饺","肉沫","肉末","肉饼","火腿","腊肉","香肠","培根",
        "排骨","肋排","猪蹄","五花","牛腩","鸡腿","鸡翅","鸡胸",
        "开洋","虾滑","虾仁","牛肉丸","羊肉卷","臭豆腐","河虾",
        "鳜鱼","小黄鱼","白水鱼","大虾","鸡蛋","皮蛋","咸蛋","蛋"}

VEG = {"菜","瓜","豆","菇","笋","椒","茄","葱","蒜","姜",
       "花菜","西兰花","番茄","西红柿","土豆","胡萝卜","萝卜",
       "洋葱","木耳","紫菜","海带","粉丝","面粉","面条","米",
       "草头","苋菜","韭黄","韭菜","豇豆","四季豆","毛豆",
       "蚕豆","丝瓜","冬瓜","西葫芦","包菜","卷心菜","生菜",
       "地瓜叶","香菜","青椒","小米辣","扁尖","八角","桂皮","香叶",
       "白芝麻","淀粉","水","包菜","大白菜","豆腐","嫩豆腐","绢豆腐",
       "西葫芦","生菜","红米苋","红椒","小葱","蘑菇"}

def classify(name):
    # 精确：蛋/肉/鱼/虾 → 荤
    if any(name == x for x in ["鸡蛋","皮蛋","咸蛋","蛋饺","臭豆腐"]):
        return "荤"
    if name == "豆腐" or name == "嫩豆腐":
        return "素"
    m = sum(1 for kw in MEAT if kw in name)
    v = sum(1 for kw in VEG if kw in name)
    if m > v: return "荤"
    if v > m: return "素"
    return "素"

classified = {ing: classify(ing) for ing in sorted(all_ingredients)}

result = {
    "recipes": all_recipes,
    "ingredients": sorted(list(all_ingredients)),
    "ingredient_map": ingredient_map,
    "classified": classified,
    "total_recipes": len(all_recipes),
    "total_ingredients": len(all_ingredients)
}

with open(os.path.join(BASE, "../recipes_data.json"), 'w') as f:
    json.dump(result, f, ensure_ascii=False, indent=2)

print(f"菜谱: {len(all_recipes)}, 去重食材: {len(all_ingredients)}")
print(f"荤: {sum(1 for v in classified.values() if v=='荤')}, 素: {sum(1 for v in classified.values() if v=='素')}")
for k,v in sorted(classified.items()):
    print(f"  [{v}] {k}")
