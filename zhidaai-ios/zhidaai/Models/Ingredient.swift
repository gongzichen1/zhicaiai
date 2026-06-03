import Foundation

struct Ingredient: Codable, Identifiable {
    let id: Int
    let userId: Int?
    let familyId: Int?
    let name: String
    let category: String
    let quantity: String
    let unit: String
    let createdAt: String?
    let updatedAt: String?

    enum CodingKeys: String, CodingKey {
        case id, name, category, quantity, unit
        case userId = "user_id"
        case familyId = "family_id"
        case createdAt = "created_at"
        case updatedAt = "updated_at"
    }
}

struct CreateIngredientRequest: Codable {
    let name: String
    let category: String
    let quantity: String
    let unit: String
}

enum IngredientCategory: String, CaseIterable, Codable {
    case vegetable = "蔬菜"
    case meat = "肉类"
    case seafood = "海鲜"
    case fruit = "水果"
    case seasoning = "调味料"
    case other = "其他"

    var icon: String {
        switch self {
        case .vegetable: return "🥬"
        case .meat: return "🥩"
        case .seafood: return "🦐"
        case .fruit: return "🍎"
        case .seasoning: return "🧂"
        case .other: return "📦"
        }
    }
}
