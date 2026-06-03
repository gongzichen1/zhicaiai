import SwiftUI

struct ProfileView: View {
    @StateObject private var auth = AuthService.shared
    @State private var showLogoutConfirm = false

    var body: some View {
        List {
            // MARK: - User Info
            Section {
                HStack(spacing: 16) {
                    Circle()
                        .fill(Color("AccentPink").opacity(0.2))
                        .frame(width: 60, height: 60)
                        .overlay {
                            Image(systemName: "person.fill")
                                .font(.title2)
                                .foregroundStyle(Color("AccentPink"))
                        }

                    VStack(alignment: .leading, spacing: 4) {
                        Text(auth.currentUser?.nickname ?? "用户")
                            .font(.title3)
                            .fontWeight(.semibold)
                        if let role = auth.currentUser?.role {
                            Text(role)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                }
                .padding(.vertical, 4)
            }

            // MARK: - Family
            Section {
                NavigationLink {
                    FamilyView()
                } label: {
                    Label("家庭管理", systemImage: "house.fill")
                }
            } header: {
                Text("家庭")
            }

            // MARK: - Features
            Section {
                NavigationLink {
                    RecipeRecommendView()
                } label: {
                    Label("智能推荐", systemImage: "sparkles")
                }

                NavigationLink {
                    RecipeListView()
                } label: {
                    Label("我的菜谱", systemImage: "book.fill")
                }
            } header: {
                Text("功能")
            }

            // MARK: - Settings
            Section {
                HStack {
                    Label("版本", systemImage: "info.circle")
                    Spacer()
                    Text("1.0.0")
                        .foregroundStyle(.secondary)
                }
            } header: {
                Text("关于")
            }

            // MARK: - Logout
            Section {
                Button(role: .destructive) {
                    showLogoutConfirm = true
                } label: {
                    HStack {
                        Spacer()
                        Text("退出登录")
                            .fontWeight(.medium)
                        Spacer()
                    }
                }
            }
        }
        .navigationTitle("我的")
        .alert("确认退出", isPresented: $showLogoutConfirm) {
            Button("取消", role: .cancel) {}
            Button("退出", role: .destructive) {
                auth.logout()
            }
        } message: {
            Text("退出登录后将无法查看家庭菜谱")
        }
    }
}

// MARK: - Recipe Recommend View

struct RecipeRecommendResponse: Decodable {
    let recommendations: [Recipe]
}

struct RecipeRecommendView: View {
    @State private var ingredientInput = ""
    @State private var recommendedRecipes: [Recipe] = []
    @State private var isLoading = false
    @State private var hasSearched = false

    private let quickIngredients = ["番茄", "鸡蛋", "土豆", "鸡肉", "豆腐", "排骨"]

    var body: some View {
        VStack(spacing: 16) {
            VStack(alignment: .leading, spacing: 8) {
                Text("输入你有的食材")
                    .font(.headline)

                HStack {
                    TextField("例如：番茄、鸡蛋", text: $ingredientInput)
                        .textFieldStyle(.roundedBorder)

                    Button {
                        fetchRecommendations()
                    } label: {
                        if isLoading {
                            ProgressView()
                        } else {
                            Image(systemName: "magnifyingglass")
                        }
                    }
                    .disabled(ingredientInput.isEmpty || isLoading)
                }

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(quickIngredients, id: \.self) { item in
                            Button {
                                if ingredientInput.isEmpty {
                                    ingredientInput = item
                                } else if !ingredientInput.contains(item) {
                                    ingredientInput += "、\(item)"
                                }
                            } label: {
                                Text(item)
                                    .font(.caption)
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 6)
                                    .background(Color("AccentGreen").opacity(0.1))
                                    .foregroundStyle(Color("AccentGreen"))
                                    .clipShape(Capsule())
                            }
                        }
                    }
                }
            }
            .padding(.horizontal, 16)

            if hasSearched && recommendedRecipes.isEmpty && !isLoading {
                Spacer()
                VStack(spacing: 8) {
                    Image(systemName: "questionmark.folder")
                        .font(.system(size: 40))
                        .foregroundStyle(.secondary)
                    Text("未找到匹配的菜谱")
                        .foregroundStyle(.secondary)
                }
                Spacer()
            } else {
                List(recommendedRecipes) { recipe in
                    NavigationLink(value: recipe) {
                        RecipeListRow(recipe: recipe)
                    }
                }
                .listStyle(.insetGrouped)
            }
        }
        .navigationTitle("智能推荐")
        .navigationDestination(for: Recipe.self) { recipe in
            RecipeDetailView(recipe: recipe)
        }
    }

    private func fetchRecommendations() {
        isLoading = true
        hasSearched = true

        let ingredientsList = ingredientInput
            .components(separatedBy: CharacterSet(charactersIn: "、,，"))
            .map { $0.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty }

        Task {
            do {
                let body = ["ingredients": ingredientsList]
                let response: RecipeRecommendResponse = try await APIClient.shared.post(
                    path: "/recipes/recommend",
                    body: body
                )
                recommendedRecipes = response.recommendations
            } catch {
                recommendedRecipes = []
            }
            isLoading = false
        }
    }
}

#Preview {
    NavigationStack {
        ProfileView()
    }
}
