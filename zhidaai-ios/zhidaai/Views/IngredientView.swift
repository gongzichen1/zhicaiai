import SwiftUI

struct IngredientView: View {
    @State private var ingredients: [Ingredient] = []
    @State private var isLoading = false
    @State private var showAddSheet = false
    @State private var newName = ""
    @State private var newCategory = IngredientCategory.vegetable
    @State private var newQuantity = ""
    @State private var newUnit = "个"

    var body: some View {
        Group {
            if isLoading && ingredients.isEmpty {
                ProgressView("加载中...")
            } else if ingredients.isEmpty {
                VStack(spacing: 16) {
                    Image(systemName: "carrot.fill")
                        .font(.system(size: 48))
                        .foregroundStyle(.secondary)
                    Text("食材库存为空")
                        .font(.headline)
                        .foregroundStyle(.secondary)
                    Button {
                        showAddSheet = true
                    } label: {
                        Text("添加食材")
                            .fontWeight(.semibold)
                            .foregroundStyle(.white)
                            .padding(.horizontal, 24)
                            .padding(.vertical, 10)
                            .background(Color("AccentGreen"))
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                    }
                }
            } else {
                ingredientsList
            }
        }
        .navigationTitle("食材库存")
        .toolbar {
            Button {
                showAddSheet = true
            } label: {
                Image(systemName: "plus")
            }
        }
        .sheet(isPresented: $showAddSheet) {
            addIngredientSheet
        }
        .task {
            await fetchIngredients()
        }
        .refreshable {
            await fetchIngredients()
        }
    }

    private var ingredientsList: some View {
        List {
            ForEach(groupedIngredients.keys.sorted(), id: \.self) { category in
                Section {
                    ForEach(groupedIngredients[category] ?? []) { ingredient in
                        IngredientRow(ingredient: ingredient)
                    }
                    .onDelete { indexSet in
                        deleteIngredient(in: category, at: indexSet)
                    }
                } header: {
                    HStack {
                        if let cat = IngredientCategory(rawValue: category) {
                            Text(cat.icon)
                        }
                        Text(category)
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
    }

    private var groupedIngredients: [String: [Ingredient]] {
        Dictionary(grouping: ingredients) { $0.category }
    }

    private var addIngredientSheet: some View {
        NavigationStack {
            Form {
                Section("食材信息") {
                    TextField("名称", text: $newName)

                    Picker("分类", selection: $newCategory) {
                        ForEach(IngredientCategory.allCases, id: \.self) { cat in
                            Text("\(cat.icon) \(cat.rawValue)").tag(cat)
                        }
                    }

                    HStack {
                        TextField("数量", text: $newQuantity)
                        TextField("单位", text: $newUnit)
                    }
                }
            }
            .navigationTitle("添加食材")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("取消") {
                        showAddSheet = false
                        resetForm()
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("添加") {
                        addIngredient()
                    }
                    .disabled(newName.isEmpty || newQuantity.isEmpty)
                }
            }
        }
    }

    private func fetchIngredients() async {
        isLoading = true
        do {
            let response: IngredientsResponse = try await APIClient.shared.get(path: "/ingredients")
            ingredients = response.ingredients
        } catch {
            ingredients = []
        }
        isLoading = false
    }

    private func addIngredient() {
        Task {
            do {
                let _: Ingredient = try await APIClient.shared.post(
                    path: "/ingredients",
                    body: CreateIngredientRequest(
                        name: newName,
                        category: newCategory.rawValue,
                        quantity: newQuantity,
                        unit: newUnit
                    )
                )
                showAddSheet = false
                resetForm()
                await fetchIngredients()
            } catch {
                // Handle error silently, user can retry
            }
        }
    }

    private func deleteIngredient(in category: String, at offsets: IndexSet) {
        let items = groupedIngredients[category] ?? []
        for index in offsets {
            let ingredient = items[index]
            Task {
                let _: EmptyResponse = try await APIClient.shared.request(
                    path: "/ingredients/\(ingredient.id)",
                    method: "DELETE"
                )
                await fetchIngredients()
            }
        }
        ingredients.remove(atOffsets: offsets)
    }

    private func resetForm() {
        newName = ""
        newCategory = .vegetable
        newQuantity = ""
        newUnit = "个"
    }
}

struct IngredientRow: View {
    let ingredient: Ingredient

    var body: some View {
        HStack {
            if let cat = IngredientCategory(rawValue: ingredient.category) {
                Text(cat.icon)
                    .font(.title3)
            } else {
                Image(systemName: "circle.fill")
                    .foregroundStyle(.secondary)
            }

            VStack(alignment: .leading, spacing: 2) {
                Text(ingredient.name)
                    .font(.headline)
                Text(ingredient.category)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            Spacer()

            Text("\(ingredient.quantity)\(ingredient.unit)")
                .font(.subheadline)
                .foregroundStyle(Color("AccentGreen"))
                .fontWeight(.medium)
        }
        .padding(.vertical, 2)
    }
}

struct IngredientsResponse: Decodable {
    let ingredients: [Ingredient]
}

#Preview {
    NavigationStack {
        IngredientView()
    }
}
