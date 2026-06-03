import SwiftUI

struct RecipeDetailView: View {
    let recipe: Recipe
    @State private var isFavorited = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                // MARK: - Header Image
                RoundedRectangle(cornerRadius: 16)
                    .fill(
                        LinearGradient(
                            colors: [Color("AccentPink").opacity(0.3), Color("AccentGreen").opacity(0.2)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .frame(height: 200)
                    .overlay {
                        VStack(spacing: 8) {
                            Image(systemName: "chef.hat.fill")
                                .font(.system(size: 48))
                                .foregroundStyle(Color("AccentPink"))
                            Text(recipe.name)
                                .font(.title2)
                                .fontWeight(.bold)
                                .multilineTextAlignment(.center)
                        }
                        .padding()
                    }
                    .padding(.horizontal, 16)

                // MARK: - Category & Info
                HStack {
                    if let category = recipe.category {
                        Text(category)
                            .font(.subheadline)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 6)
                            .background(Color("AccentPink").opacity(0.1))
                            .foregroundStyle(Color("AccentPink"))
                            .clipShape(Capsule())
                    }

                    if let difficulty = recipe.difficulty {
                        HStack(spacing: 4) {
                            Image(systemName: "flame.fill")
                                .font(.caption)
                            Text("难度 \(difficulty)")
                                .font(.subheadline)
                        }
                        .foregroundStyle(.secondary)
                    }

                    if let cookTime = recipe.cookTime {
                        HStack(spacing: 4) {
                            Image(systemName: "clock.fill")
                                .font(.caption)
                            Text("\(cookTime)分钟")
                                .font(.subheadline)
                        }
                        .foregroundStyle(.secondary)
                    }

                    Spacer()

                    Button {
                        isFavorited.toggle()
                    } label: {
                        Image(systemName: isFavorited ? "heart.fill" : "heart")
                            .foregroundStyle(isFavorited ? Color("AccentPink") : .secondary)
                    }
                }
                .padding(.horizontal, 16)

                // MARK: - Description
                if let description = recipe.description, !description.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("简介")
                            .font(.headline)
                        Text(description)
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                    }
                    .padding(.horizontal, 16)
                }

                // MARK: - Ingredients
                let ingredientsList = recipe.ingredients.asArray
                if !ingredientsList.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("食材")
                            .font(.headline)

                        ForEach(ingredientsList) { ingredient in
                            HStack {
                                Text(ingredient.name)
                                    .font(.subheadline)
                                Spacer()
                                Text(ingredient.amount ?? "")
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                            }
                            .padding(.vertical, 4)
                            Divider()
                        }
                    }
                    .padding(.horizontal, 16)
                }

                // MARK: - Steps
                let stepsList = recipe.steps.asArray
                if !stepsList.isEmpty {
                    VStack(alignment: .leading, spacing: 12) {
                        Text("步骤")
                            .font(.headline)

                        ForEach(Array(stepsList.enumerated()), id: \.offset) { index, step in
                            HStack(alignment: .top, spacing: 12) {
                                Text("\(index + 1)")
                                    .font(.caption)
                                    .fontWeight(.bold)
                                    .foregroundStyle(.white)
                                    .frame(width: 24, height: 24)
                                    .background(Color("AccentGreen"))
                                    .clipShape(Circle())

                                Text(step)
                                    .font(.subheadline)
                                    .foregroundStyle(.primary)
                            }
                        }
                    }
                    .padding(.horizontal, 16)
                }

                // MARK: - Tips
                let tipsList = recipe.tips?.asArray ?? []
                if !tipsList.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("小贴士")
                            .font(.headline)

                        ForEach(tipsList, id: \.self) { tip in
                            HStack(alignment: .top, spacing: 8) {
                                Image(systemName: "lightbulb.fill")
                                    .font(.caption)
                                    .foregroundStyle(Color("AccentPink"))
                                Text(tip)
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                    .padding(.horizontal, 16)
                }
            }
            .padding(.vertical, 8)
        }
        .navigationTitle(recipe.name)
        .navigationBarTitleDisplayMode(.inline)
    }
}

#Preview {
    NavigationStack {
        RecipeDetailView(recipe: Recipe(
            id: 1,
            name: "番茄炒蛋",
            category: "荤菜",
            description: "经典家常菜，酸甜可口",
            coverImage: nil,
            difficulty: 2,
            cookTime: 20,
            ingredients: .array([
                RecipeIngredient(name: "番茄", amount: "2个"),
                RecipeIngredient(name: "鸡蛋", amount: "3个")
            ]),
            steps: .array(["番茄切块", "鸡蛋打散", "先炒鸡蛋盛出", "炒番茄出汁", "加入鸡蛋翻炒"]),
            tips: nil,
            source: nil,
            creatorId: 1,
            familyId: nil,
            rating: 0,
            nutrition: nil,
            tags: nil,
            createdAt: nil,
            updatedAt: nil
        ))
    }
}
