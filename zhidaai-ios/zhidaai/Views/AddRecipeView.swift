import SwiftUI

struct AIRecipeResponse: Decodable {
    let success: Bool
    let recipe: Recipe
}

struct AddRecipeView: View {
    @State private var inputText = ""
    @State private var generatedRecipe: Recipe?
    @State private var isGenerating = false
    @State private var errorMessage: String?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                // MARK: - Header
                VStack(alignment: .leading, spacing: 8) {
                    Label("AI 智能生成菜谱", systemImage: "sparkles")
                        .font(.title2)
                        .fontWeight(.bold)
                        .foregroundStyle(Color("AccentPink"))

                    Text("描述你想做的菜，AI 帮你生成完整菜谱")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                .padding(.horizontal, 16)

                // MARK: - Input
                VStack(alignment: .leading, spacing: 8) {
                    Text("描述菜谱")
                        .font(.headline)

                    TextEditor(text: $inputText)
                        .frame(minHeight: 120)
                        .padding(8)
                        .background(Color(.systemGray6))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                        .overlay(
                            RoundedRectangle(cornerRadius: 12)
                                .stroke(Color("AccentPink").opacity(0.3), lineWidth: 1)
                        )
                        .overlay(alignment: .topLeading) {
                            if inputText.isEmpty {
                                Text("例如：红烧排骨，糖醋里脊，或者随便描述你想吃的...")
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                                    .padding(12)
                                    .allowsHitTesting(false)
                            }
                        }

                    // MARK: - Quick Tags
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(["红烧排骨", "番茄炒蛋", "麻婆豆腐", "清蒸鱼", "宫保鸡丁"], id: \.self) { tag in
                                Button {
                                    inputText = tag
                                } label: {
                                    Text(tag)
                                        .font(.caption)
                                        .padding(.horizontal, 12)
                                        .padding(.vertical, 6)
                                        .background(Color("AccentPink").opacity(0.1))
                                        .foregroundStyle(Color("AccentPink"))
                                        .clipShape(Capsule())
                                }
                            }
                        }
                    }
                }
                .padding(.horizontal, 16)

                // MARK: - Generate Button
                Button {
                    generateRecipe()
                } label: {
                    HStack {
                        if isGenerating {
                            ProgressView()
                                .tint(.white)
                        } else {
                            Image(systemName: "sparkles")
                        }
                        Text(isGenerating ? "AI 生成中..." : "AI 生成菜谱")
                            .fontWeight(.semibold)
                    }
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .padding()
                    .background(
                        isGenerating ? Color.gray : Color("AccentPink")
                    )
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }
                .disabled(inputText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || isGenerating)
                .padding(.horizontal, 16)

                if let errorMessage = errorMessage {
                    Text(errorMessage)
                        .font(.caption)
                        .foregroundStyle(.red)
                        .padding(.horizontal, 16)
                }

                // MARK: - Preview
                if let recipe = generatedRecipe {
                    VStack(alignment: .leading, spacing: 12) {
                        HStack {
                            Text("生成结果")
                                .font(.headline)
                            Spacer()
                            Image(systemName: "checkmark.circle.fill")
                                .foregroundStyle(Color("AccentGreen"))
                        }

                        // Title
                        Text(recipe.name)
                            .font(.title3)
                            .fontWeight(.semibold)

                        Text(recipe.description ?? "")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)

                        // Ingredients
                        let ingredientsList = recipe.ingredients.asArray
                        if !ingredientsList.isEmpty {
                            Text("食材")
                                .font(.subheadline)
                                .fontWeight(.medium)
                                .padding(.top, 4)

                            ForEach(ingredientsList) { ingredient in
                                HStack {
                                    Text(ingredient.name)
                                        .font(.caption)
                                    Spacer()
                                    Text(ingredient.amount ?? "")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                            }
                        }

                        // Steps
                        let stepsList = recipe.steps.asArray
                        if !stepsList.isEmpty {
                            Text("步骤")
                                .font(.subheadline)
                                .fontWeight(.medium)
                                .padding(.top, 4)

                            ForEach(Array(stepsList.enumerated()), id: \.offset) { index, step in
                                HStack(alignment: .top, spacing: 8) {
                                    Text("\(index + 1).")
                                        .font(.caption)
                                        .fontWeight(.bold)
                                        .foregroundStyle(Color("AccentGreen"))
                                    Text(step)
                                        .font(.caption)
                                }
                            }
                        }

                        // Confirm Button
                        Button {
                            saveRecipe()
                        } label: {
                            Text("确认保存")
                                .fontWeight(.semibold)
                                .foregroundStyle(.white)
                                .frame(maxWidth: .infinity)
                                .padding()
                                .background(Color("AccentGreen"))
                                .clipShape(RoundedRectangle(cornerRadius: 12))
                        }
                        .padding(.top, 8)
                    }
                    .padding(16)
                    .background(Color(.systemBackground))
                    .clipShape(RoundedRectangle(cornerRadius: 16))
                    .shadow(color: .black.opacity(0.08), radius: 6, y: 3)
                    .padding(.horizontal, 16)
                }
            }
            .padding(.vertical, 8)
        }
        .navigationTitle("新增菜谱")
    }

    private func generateRecipe() {
        isGenerating = true
        errorMessage = nil
        generatedRecipe = nil

        Task {
            do {
                let body = ["text": inputText.trimmingCharacters(in: .whitespacesAndNewlines)]
                let response: AIRecipeResponse = try await APIClient.shared.post(
                    path: "/recipes/ai-generate",
                    body: body
                )
                generatedRecipe = response.recipe
            } catch {
                errorMessage = error.localizedDescription
            }
            isGenerating = false
        }
    }

    private func saveRecipe() {
        guard generatedRecipe != nil else { return }
        // Recipe already saved by AI generation endpoint
        generatedRecipe = nil
        inputText = ""
    }
}

#Preview {
    NavigationStack {
        AddRecipeView()
    }
}
