import SwiftUI

struct HomeView: View {
    @State private var recipes: [Recipe] = []
    @State private var recommendedRecipe: Recipe?
    @State private var isLoading = false

    private let categories = RecipeCategory.allCases
    private let columns = [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)]

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                // MARK: - Header
                VStack(alignment: .leading, spacing: 4) {
                    Text("今天吃什么？")
                        .font(.title)
                        .fontWeight(.bold)

                    Text("为家人做一顿好饭")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 16)

                // MARK: - 随便吃点
                Button {
                    fetchRandomRecommendation()
                } label: {
                    HStack {
                        Image(systemName: "dice.fill")
                            .font(.title2)
                        Text("随便吃点")
                            .font(.title3)
                            .fontWeight(.semibold)
                    }
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 20)
                    .background(
                        LinearGradient(
                            colors: [Color("AccentPink"), Color("AccentPink").opacity(0.7)],
                            startPoint: .leading,
                            endPoint: .trailing
                        )
                    )
                    .clipShape(RoundedRectangle(cornerRadius: 16))
                    .shadow(color: Color("AccentPink").opacity(0.3), radius: 8, y: 4)
                }
                .padding(.horizontal, 16)

                if let recommendedRecipe = recommendedRecipe {
                    NavigationLink(value: recommendedRecipe) {
                        RecommendedCard(recipe: recommendedRecipe)
                    }
                    .padding(.horizontal, 16)
                }

                // MARK: - 分类卡片
                VStack(alignment: .leading, spacing: 12) {
                    Text("菜谱分类")
                        .font(.headline)
                        .padding(.horizontal, 16)

                    LazyVGrid(columns: columns, spacing: 12) {
                        ForEach(categories, id: \.self) { category in
                            NavigationLink {
                                RecipeListView(initialCategory: category.rawValue)
                            } label: {
                                CategoryCard(category: category)
                            }
                        }
                    }
                    .padding(.horizontal, 16)
                }

                // MARK: - 最新菜谱
                VStack(alignment: .leading, spacing: 12) {
                    HStack {
                        Text("最新菜谱")
                            .font(.headline)
                        Spacer()
                        NavigationLink {
                            RecipeListView()
                        } label: {
                            Text("查看全部")
                                .font(.subheadline)
                                .foregroundStyle(Color("AccentPink"))
                        }
                    }
                    .padding(.horizontal, 16)

                    LazyVStack(spacing: 12) {
                        ForEach(recipes) { recipe in
                            NavigationLink(value: recipe) {
                                RecipeCard(recipe: recipe)
                            }
                        }
                    }
                    .padding(.horizontal, 16)
                }
            }
            .padding(.vertical, 8)
        }
        .navigationTitle("智爱菜谱")
        .navigationDestination(for: Recipe.self) { recipe in
            RecipeDetailView(recipe: recipe)
        }
        .task {
            await fetchRecentRecipes()
        }
        .refreshable {
            await fetchRecentRecipes()
        }
    }

    private func fetchRecentRecipes() async {
        isLoading = true
        do {
            let response: RecipesResponse = try await APIClient.shared.get(
                path: "/recipes?limit=6&page=1"
            )
            recipes = response.recipes
        } catch {
            recipes = []
        }
        isLoading = false
    }

    private func fetchRandomRecommendation() {
        Task {
            isLoading = true
            do {
                let response: RecipesResponse = try await APIClient.shared.get(
                    path: "/recipes?limit=20&page=1"
                )
                recommendedRecipe = response.recipes.randomElement()
            } catch {
                recommendedRecipe = nil
            }
            isLoading = false
        }
    }
}

// MARK: - Supporting Views

struct CategoryCard: View {
    let category: RecipeCategory

    var body: some View {
        VStack(spacing: 8) {
            Text(category.icon)
                .font(.system(size: 36))

            Text(category.rawValue)
                .font(.subheadline)
                .fontWeight(.medium)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 20)
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .shadow(color: .black.opacity(0.06), radius: 4, y: 2)
        .overlay(
            RoundedRectangle(cornerRadius: 12)
                .stroke(Color("AccentPink").opacity(0.2), lineWidth: 1)
        )
    }
}

struct RecommendedCard: View {
    let recipe: Recipe

    var body: some View {
        HStack(spacing: 12) {
            RoundedRectangle(cornerRadius: 10)
                .fill(Color("AccentPink").opacity(0.15))
                .frame(width: 70, height: 70)
                .overlay {
                    Image(systemName: "sparkles")
                        .font(.title2)
                        .foregroundStyle(Color("AccentPink"))
                }

            VStack(alignment: .leading, spacing: 4) {
                Text("为你推荐")
                    .font(.caption)
                    .foregroundStyle(Color("AccentPink"))
                Text(recipe.name)
                    .font(.headline)
                    .lineLimit(1)
                Text(recipe.category ?? "")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            Spacer()

            Image(systemName: "chevron.right")
                .foregroundStyle(.secondary)
        }
        .padding(12)
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .shadow(color: .black.opacity(0.06), radius: 4, y: 2)
    }
}

struct RecipeCard: View {
    let recipe: Recipe

    var body: some View {
        HStack(spacing: 12) {
            RoundedRectangle(cornerRadius: 10)
                .fill(Color("AccentGreen").opacity(0.15))
                .frame(width: 60, height: 60)
                .overlay {
                    Image(systemName: "fork.knife")
                        .foregroundStyle(Color("AccentGreen"))
                }

            VStack(alignment: .leading, spacing: 4) {
                Text(recipe.name)
                    .font(.headline)
                    .lineLimit(1)
                Text(recipe.category ?? "")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                Text(recipe.description ?? "")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }

            Spacer()

            Image(systemName: "chevron.right")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .padding(12)
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .shadow(color: .black.opacity(0.06), radius: 4, y: 2)
    }
}

// MARK: - Response Models

struct RecipesResponse: Decodable {
    let recipes: [Recipe]
    let pagination: Pagination?
}

struct Pagination: Decodable {
    let total: Int
    let page: Int
    let limit: Int
    let pages: Int
}

#Preview {
    NavigationStack {
        HomeView()
    }
}
