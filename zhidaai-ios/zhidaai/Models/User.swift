import Foundation

struct User: Codable, Identifiable {
    let id: Int
    let openid: String?
    let phone: String?
    let nickname: String?
    let avatarUrl: String?
    let role: String?
    let createdAt: String?

    enum CodingKeys: String, CodingKey {
        case id, openid, phone, nickname, role
        case avatarUrl = "avatar_url"
        case createdAt = "created_at"
    }

    /// Computed property for display name
    var displayName: String { nickname ?? "用户" }
}

struct LoginRequest: Codable {
    let code: String
    let nickname: String?
    let avatarUrl: String?

    enum CodingKeys: String, CodingKey {
        case code, nickname
        case avatarUrl = "avatarUrl"
    }
}

struct LoginResponse: Codable {
    let token: String
    let user: User
    let families: [Family]?
}

struct ProfileStats: Codable {
    let familyCount: Int?
    let recipeCount: Int?

    enum CodingKeys: String, CodingKey {
        case familyCount, recipeCount
    }
}

struct ProfileResponse: Codable {
    let user: User
    let stats: ProfileStats?
}
