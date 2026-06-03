# Zhidaai iOS App

家庭菜谱平台 iOS 客户端（SwiftUI）

## 运行方式

### 方式一：Swift Package Manager（推荐）
```bash
cd zhidaai-ios
swift build
# 或用 Xcode 打开 Package.swift
open Package.swift
```

### 方式二：手动创建 Xcode 项目
1. 打开 Xcode → Create New Project → App → SwiftUI
2. 删除自动生成的 ContentView.swift
3. 将 `zhidaai/` 目录下所有文件拖入项目
4. 在 Info.plist 中添加 `NSAppTransportSecurity` 允许 HTTP（仅开发期）
5. 配置 Bundle Identifier 和 Signing Team

## 项目结构

```
zhidaai/
  App/ZhidaaiApp.swift         - @main 入口
  Models/
    Recipe.swift               - 菜谱模型
    User.swift                 - 用户模型
    Family.swift               - 家庭模型
    Ingredient.swift          - 食材模型
  Services/
    APIClient.swift            - 网络请求（async/await）
    AuthService.swift          - 登录认证
  Views/
    ContentView.swift          - TabView 主框架
    HomeView.swift             - 首页
    RecipeListView.swift       - 菜谱列表
    RecipeDetailView.swift     - 菜谱详情
    AddRecipeView.swift        - AI 新增菜谱
    FamilyView.swift           - 家庭管理
    IngredientView.swift       - 食材库存
    ProfileView.swift          - 个人中心
  Assets.xcassets/             - 图片资源
```

## API 地址

- 生产环境：`https://zhidaai.site/api`
- 需要 iOS 16+（使用了 async/await NavigationStack）
