import SwiftUI

@main
struct ZhidaaiApp: App {
    @StateObject private var auth = AuthService.shared

    init() {
        // Setup appearance
        let appearance = UITabBarAppearance()
        appearance.configureWithOpaqueBackground()
        UITabBar.appearance().standardAppearance = appearance
    }

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(auth)
                .task {
                    await auth.tryAutoLogin()
                }
        }
    }
}
