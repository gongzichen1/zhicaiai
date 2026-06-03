import Foundation

struct Family: Codable, Identifiable {
    let id: Int
    let name: String
    let inviteCode: String?
    let memberCount: Int?
    let recipeCount: Int?
    let role: String?
    let memberSince: String?

    enum CodingKeys: String, CodingKey {
        case id, name, role
        case inviteCode = "invite_code"
        case memberCount = "member_count"
        case recipeCount = "recipe_count"
        case memberSince = "member_since"
    }
}

struct JoinFamilyRequest: Codable {
    let inviteCode: String

    enum CodingKeys: String, CodingKey {
        case inviteCode = "invite_code"
    }
}
