import SwiftUI

struct ContentView: View {
    @StateObject private var auth = AuthService.shared
    @State private var selectedTab = 0

    var body: some View {
        Group {
            if auth.isAuthenticated {
                mainTabView
            } else {
                LoginView(auth: auth)
            }
        }
    }

    private var mainTabView: some View {
        TabView(selection: $selectedTab) {
            NavigationStack {
                HomeView()
            }
            .tabItem {
                Label("首页", systemImage: "house.fill")
            }
            .tag(0)

            NavigationStack {
                RecipeListView()
            }
            .tabItem {
                Label("菜谱", systemImage: "book.fill")
            }
            .tag(1)

            NavigationStack {
                AddRecipeView()
            }
            .tabItem {
                Label("添加", systemImage: "plus.circle.fill")
            }
            .tag(2)

            NavigationStack {
                IngredientView()
            }
            .tabItem {
                Label("食材", systemImage: "carrot.fill")
            }
            .tag(3)

            NavigationStack {
                ProfileView()
            }
            .tabItem {
                Label("我的", systemImage: "person.fill")
            }
            .tag(4)
        }
        .tint(Color("AccentPink"))
    }
}

// MARK: - Login View

struct LoginView: View {
    @ObservedObject var auth: AuthService
    @State private var nickname = ""

    var body: some View {
        NavigationStack {
            VStack(spacing: 24) {
                Spacer()

                Image(systemName: "chef.hat.fill")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 80, height: 80)
                    .foregroundStyle(Color("AccentPink"))

                Text("智爱菜谱")
                    .font(.largeTitle)
                    .fontWeight(.bold)
                    .foregroundStyle(Color("AccentPink"))

                Text("家庭菜谱，共享美味")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)

                VStack(spacing: 16) {
                    TextField("输入昵称", text: $nickname)
                        .textFieldStyle(.roundedBorder)
                        .textContentType(.nickname)
                        .autocapitalization(.none)
                }
                .padding(.horizontal, 32)

                if let errorMessage = auth.errorMessage {
                    Text(errorMessage)
                        .font(.caption)
                        .foregroundStyle(.red)
                        .padding(.horizontal, 32)
                }

                Button {
                    Task { await auth.login(nickname: nickname) }
                } label: {
                    if auth.isLoading {
                        ProgressView()
                            .tint(.white)
                            .frame(maxWidth: .infinity)
                            .padding()
                            .background(Color("AccentPink"))
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                    } else {
                        Text("登录")
                            .fontWeight(.semibold)
                            .foregroundStyle(.white)
                            .frame(maxWidth: .infinity)
                            .padding()
                            .background(Color("AccentPink"))
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                    }
                }
                .disabled(nickname.isEmpty || auth.isLoading)
                .padding(.horizontal, 32)

                Spacer()
            }
            .navigationTitle("")
        }
    }
}

#Preview {
    ContentView()
}
