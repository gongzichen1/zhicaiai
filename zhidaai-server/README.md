# 家庭菜谱平台 - 部署与运行指南

## 项目结构

```
zhidaai-server/          # Node.js 后端 API
zhidaai-miniapp/         # 微信小程序
zhidaai-ios/             # iOS App (SwiftUI)
家庭菜谱/                 # 菜谱数据与图片（现有68道）
```

## 后端部署（腾讯云）

### 1. 上传文件
```bash
scp -r zhidaai-server/ ubuntu@101.34.63.112:/var/www/zhidaai.site/server/
```

### 2. 安装依赖
```bash
ssh ubuntu@101.34.63.112
cd /var/www/zhidaai.site/server
npm install --production
```

### 3. 配置环境变量
```bash
# 编辑 .env 文件，设置 JWT_SECRET 和 DEEPSEEK_API_KEY
nano .env
```

### 4. 初始化数据库
```bash
node src/db/init.js
node src/db/migrate.js
```

### 5. 启动服务
```bash
# 使用 PM2 守护进程
npm install -g pm2
pm2 start src/index.js --name zhidaai
pm2 save
pm2 startup
```

### 6. Nginx 配置
```nginx
server {
    listen 443 ssl;
    server_name zhidaai.site www.zhidaai.site;

    # 静态文件（菜谱图片）
    location /家庭菜谱/ {
        alias /var/www/zhidaai.site/家庭菜谱/;
        expires 30d;
    }

    # API 反向代理
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 前端静态文件
    location / {
        root /var/www/zhidaai.site;
        try_files $uri $uri/ /index.html;
    }
}
```

## 微信小程序

1. 用微信开发者工具导入 `zhidaai-miniapp/` 目录
2. 在 app.js 中配置真实的 AppID
3. 在微信公众平台配置服务器域名：`https://zhidaai.site`
4. 编译预览

## iOS App

1. 用 Xcode 打开 `zhidaai-ios/zhidaai.xcodeproj`
2. 修改 Bundle Identifier 为你的 Apple 开发者团队 ID
3. 配置 App Transport Security（已在 Info.plist 允许 https://zhidaai.site）
4. 编译运行

## API 文档

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 微信登录（传 openid） |
| GET | /api/recipes | 菜谱列表（支持 category/keyword 分页） |
| GET | /api/recipes/:id | 菜谱详情 |
| POST | /api/recipes | 新增菜谱 |
| PUT | /api/recipes/:id | 更新菜谱 |
| DELETE | /api/recipes/:id | 删除菜谱 |
| POST | /api/recipes/ai-generate | AI 生成菜谱 |
| POST | /api/recipes/recommend | 智能推荐 |
| GET | /api/families | 家庭列表 |
| POST | /api/families | 创建家庭 |
| POST | /api/families/join | 加入家庭（邀请码） |
| GET | /api/families/:id/members | 家庭成员 |
| GET | /api/ingredients | 食材库存 |
| POST | /api/ingredients | 添加食材 |
| POST | /api/ingredients/batch | 批量添加食材 |
| GET | /api/profile | 个人信息 |
