import Foundation

struct Recipe: Codable, Identifiable {
    let id: Int
    let name: String
    let category: String?
    let description: String?
    let coverImage: String?
    let difficulty: Int?
    let cookTime: Int?
    let ingredients: RecipeIngredients
    let steps: RecipeSteps
    let tips: RecipeTips?
    let source: String?
    let creatorId: Int?
    let familyId: Int?
    let rating: Int?
    let nutrition: String?
    let tags: String?
    let createdAt: String?
    let updatedAt: String?

    enum CodingKeys: String, CodingKey {
        case id, name, category, description, difficulty, rating, nutrition, tags, source
        case coverImage = "cover_image"
        case cookTime = "cook_time"
        case ingredients, steps, tips
        case creatorId = "creator_id"
        case familyId = "family_id"
        case createdAt = "created_at"
        case updatedAt = "updated_at"
    }

    /// Computed property for display title
    var title: String { name }

    /// Computed property for image URL string
    var image: String? { coverImage }
}

/// Wrapper type that decodes ingredients from either a JSON string (list API) or an array (detail API)
enum RecipeIngredients: Codable {
    case string(String)
    case array([RecipeIngredient])

    var isArray: Bool {
        if case .array = self { return true }
        return false
    }

    var asArray: [RecipeIngredient] {
        switch self {
        case .string(let jsonStr):
            guard let data = jsonStr.data(using: .utf8) else { return [] }
            return (try? JSONDecoder().decode([RecipeIngredient].self, from: data)) ?? []
        case .array(let arr):
            return arr
        }
    }

    var isEmpty: Bool { asArray.isEmpty }

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if let str = try? container.decode(String.self) {
            self = .string(str)
        } else if let arr = try? container.decode([RecipeIngredient].self) {
            self = .array(arr)
        } else {
            self = .array([])
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch self {
        case .string(let str): try container.encode(str)
        case .array(let arr): try container.encode(arr)
        }
    }
}

/// Wrapper type that decodes steps from either a JSON string (list API) or an array (detail API)
enum RecipeSteps: Codable {
    case string(String)
    case array([String])

    var asArray: [String] {
        switch self {
        case .string(let jsonStr):
            guard let data = jsonStr.data(using: .utf8) else { return [] }
            return (try? JSONDecoder().decode([String].self, from: data)) ?? []
        case .array(let arr):
            return arr
        }
    }

    var isEmpty: Bool { asArray.isEmpty }

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if let str = try? container.decode(String.self) {
            self = .string(str)
        } else if let arr = try? container.decode([String].self) {
            self = .array(arr)
        } else {
            self = .array([])
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch self {
        case .string(let str): try container.encode(str)
        case .array(let arr): try container.encode(arr)
        }
    }
}

/// Wrapper type for tips (same pattern as steps)
enum RecipeTips: Codable {
    case string(String)
    case array([String])

    var asArray: [String] {
        switch self {
        case .string(let jsonStr):
            guard let data = jsonStr.data(using: .utf8) else { return [] }
            return (try? JSONDecoder().decode([String].self, from: data)) ?? []
        case .array(let arr):
            return arr
        }
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if let str = try? container.decode(String.self) {
            self = .string(str)
        } else if let arr = try? container.decode([String].self) {
            self = .array(arr)
        } else {
            self = .array([])
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch self {
        case .string(let str): try container.encode(str)
        case .array(let arr): try container.encode(arr)
        }
    }
}

struct RecipeIngredient: Codable, Identifiable {
    var id: String { name }
    let name: String
    let amount: String?

    enum CodingKeys: String, CodingKey {
        case name, amount
    }
}

enum RecipeCategory: String, CaseIterable, Codable {
    case meat = "荤菜"
    case vegetable = "素菜"
    case soup = "汤品"
    case staple = "主食"
    case dessert = "甜品"
    case other = "其他"

    var icon: String {
        switch self {
        case .meat: return "🥩"
        case .vegetable: return "🥬"
        case .soup: return "🍲"
        case .staple: return "🍚"
        case .dessert: return "🍰"
        case .other: return "🍽️"
        }
    }
}
