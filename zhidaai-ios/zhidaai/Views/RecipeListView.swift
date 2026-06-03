import SwiftUI

struct RecipeListView: View {
    var initialCategory: String? = nil

    @State private var recipes: [Recipe] = []
    @State private var selectedCategory: String?
    @State private var searchText = ""
    @State private var isLoading = false
    @State private var page = 1
    @State private var hasMore = true

    private let categories = RecipeCategory.allCases

    var body: some View {
        VStack(spacing: 0) {
            // MARK: - Category Filter
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    FilterChip(title: "全部", isSelected: selectedCategory == nil) {
                        selectedCategory = nil
                        page = 1
                        Task { await fetchRecipes() }
                    }

                    ForEach(categories, id: \.self) { category in
                        FilterChip(
                            title: category.rawValue,
                            isSelected: selectedCategory == category.rawValue
                        ) {
                            selectedCategory = category.rawValue
                            page = 1
                            Task { await fetchRecipes() }
                        }
                    }
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 8)
            }

            Divider()

            // MARK: - Recipe List
            if isLoading && recipes.isEmpty {
                Spacer()
                ProgressView("加载中...")
                Spacer()
            } else if recipes.isEmpty {
                Spacer()
                VStack(spacing: 12) {
                    Image(systemName: "book.closed")
                        .font(.system(size: 48))
                        .foregroundStyle(.secondary)
                    Text("暂无菜谱")
                        .foregroundStyle(.secondary)
                }
                Spacer()
            } else {
                ScrollView {
                    LazyVStack(spacing: 12) {
                        ForEach(filteredRecipes) { recipe in
                            NavigationLink(value: recipe) {
                                RecipeListRow(recipe: recipe)
                            }
                            .onAppear {
                                if recipe.id == recipes.last?.id && hasMore {
                                    page += 1
                                    Task { await fetchRecipes(append: true) }
                                }
                            }
                        }
                    }
                    .padding(16)
                }
            }
        }
        .navigationTitle("菜谱")
        .searchable(text: $searchText, prompt: "搜索菜谱")
        .navigationDestination(for: Recipe.self) { recipe in
            RecipeDetailView(recipe: recipe)
        }
        .task {
            if let initialCategory = initialCategory {
                selectedCategory = initialCategory
            }
            await fetchRecipes()
        }
        .refreshable {
            page = 1
            await fetchRecipes()
        }
        .onChange(of: searchText) { _, _ in
            page = 1
            Task { await fetchRecipes() }
        }
    }

    private var filteredRecipes: [Recipe] {
        if searchText.isEmpty {
            return recipes
        }
        return recipes.filter {
            $0.name.localizedCaseInsensitiveContains(searchText) ||
            ($0.description ?? "").localizedCaseInsensitiveContains(searchText)
        }
    }

    private func fetchRecipes(append: Bool = false) async {
        isLoading = true
        do {
            var path = "/recipes?limit=20&page=\(page)"
            if let category = selectedCategory {
                path += "&category=\(category.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? category)"
            }
            let response: RecipesResponse = try await APIClient.shared.get(path: path)
            if append {
                recipes += response.recipes
            } else {
                recipes = response.recipes
            }
            // Use pagination to determine if more pages exist
            if let pagination = response.pagination {
                hasMore = page < pagination.pages
            } else {
                hasMore = response.recipes.count >= 20
            }
        } catch {
            if !append { recipes = [] }
        }
        isLoading = false
    }
}

// MARK: - Supporting Views

struct FilterChip: View {
    let title: String
    let isSelected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(.subheadline)
                .fontWeight(isSelected ? .semibold : .regular)
                .foregroundStyle(isSelected ? .white : .primary)
                .padding(.horizontal, 16)
                .padding(.vertical, 8)
                .background(isSelected ? Color("AccentPink") : Color(.systemGray6))
                .clipShape(Capsule())
        }
    }
}

struct RecipeListRow: View {
    let recipe: Recipe

    var body: some View {
        HStack(spacing: 12) {
            RoundedRectangle(cornerRadius: 10)
                .fill(Color("AccentGreen").opacity(0.12))
                .frame(width: 64, height: 64)
                .overlay {
                    Image(systemName: "fork.knife")
                        .foregroundStyle(Color("AccentGreen"))
                }

            VStack(alignment: .leading, spacing: 4) {
                Text(recipe.name)
                    .font(.headline)
                    .lineLimit(1)

                HStack {
                    if let category = recipe.category {
                        Text(category)
                            .font(.caption)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 2)
                            .background(Color("AccentPink").opacity(0.1))
                            .foregroundStyle(Color("AccentPink"))
                            .clipShape(Capsule())
                    }

                    if let difficulty = recipe.difficulty {
                        Text("难度 \(difficulty)")
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                    }
                }

                Text(recipe.description ?? "")
                    .font(.caption)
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
        .shadow(color: .black.opacity(0.05), radius: 3, y: 2)
    }
}

#Preview {
    NavigationStack {
        RecipeListView()
    }
}
