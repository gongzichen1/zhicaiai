import Foundation

@MainActor
class AuthService: ObservableObject {
    static let shared = AuthService()

    @Published var currentUser: User?
    @Published var isAuthenticated: Bool = false
    @Published var isLoading: Bool = false
    @Published var errorMessage: String?

    private let api = APIClient.shared

    /// 方案C：简单昵称登录
    /// iOS 无法直接调用微信 wx.login 获取 code，因此使用昵称作为临时登录方式。
    /// 发送 { code: "ios_nickname_<nickname>", nickname: "用户输入的昵称" } 到后端。
    /// 注意：此方案需要后端支持。如果后端仅接受微信 code，则此登录方式会失败，
    /// 需要后端添加对此登录方式的支持，或者改用 Apple Sign In / 手机号验证码登录。
    func login(nickname: String) async {
        isLoading = true
        errorMessage = nil

        do {
            let response: LoginResponse = try await api.post(
                path: "/auth/login",
                body: LoginRequest(
                    code: "ios_nickname_\(nickname)",
                    nickname: nickname,
                    avatarUrl: nil
                )
            )
            api.setToken(response.token)
            currentUser = response.user
            isAuthenticated = true
        } catch {
            errorMessage = error.localizedDescription
            isAuthenticated = false
        }

        isLoading = false
    }

    func logout() {
        api.clearToken()
        currentUser = nil
        isAuthenticated = false
    }

    func fetchProfile() async {
        do {
            let response: ProfileResponse = try await api.get(path: "/profile")
            currentUser = response.user
            isAuthenticated = true
        } catch {
            if case APIError.unauthorized = error {
                logout()
            }
        }
    }

    func tryAutoLogin() async {
        guard APIClient.shared.isLoggedIn else { return }
        await fetchProfile()
    }
}
