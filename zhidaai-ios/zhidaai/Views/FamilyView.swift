import SwiftUI

struct FamilyView: View {
    @State private var families: [Family] = []
    @State private var isLoading = false
    @State private var inviteCode = ""
    @State private var showJoinSheet = false
    @State private var joinErrorMessage: String?
    @State private var joinSuccess = false

    var body: some View {
        Group {
            if isLoading {
                ProgressView("加载中...")
            } else if families.isEmpty {
                VStack(spacing: 16) {
                    Image(systemName: "person.2.fill")
                        .font(.system(size: 48))
                        .foregroundStyle(.secondary)
                    Text("还没有加入家庭")
                        .font(.headline)
                        .foregroundStyle(.secondary)
                    Text("加入家庭后，可以和家人共享菜谱")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)

                    Button {
                        showJoinSheet = true
                    } label: {
                        Text("加入家庭")
                            .fontWeight(.semibold)
                            .foregroundStyle(.white)
                            .padding(.horizontal, 32)
                            .padding(.vertical, 12)
                            .background(Color("AccentPink"))
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                    }
                }
            } else {
                familiesList
            }
        }
        .navigationTitle("家庭")
        .toolbar {
            Button {
                showJoinSheet = true
            } label: {
                Image(systemName: "plus")
            }
        }
        .sheet(isPresented: $showJoinSheet) {
            joinFamilySheet
        }
        .task {
            await fetchFamilies()
        }
        .refreshable {
            await fetchFamilies()
        }
        .alert("加入成功", isPresented: $joinSuccess) {
            Button("好的") {}
        } message: {
            Text("已成功加入家庭")
        }
    }

    private var familiesList: some View {
        List(families) { family in
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Image(systemName: "house.fill")
                        .foregroundStyle(Color("AccentPink"))
                    Text(family.name)
                        .font(.headline)

                    if let role = family.role {
                        Spacer()
                        Text(role)
                            .font(.caption)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 2)
                            .background(Color("AccentPink").opacity(0.1))
                            .foregroundStyle(Color("AccentPink"))
                            .clipShape(Capsule())
                    }
                }

                HStack {
                    if let inviteCode = family.inviteCode {
                        HStack(spacing: 4) {
                            Image(systemName: "link")
                                .font(.caption)
                            Text("邀请码: \(inviteCode)")
                                .font(.caption)
                        }
                        .foregroundStyle(.secondary)
                    }

                    Spacer()

                    if let memberCount = family.memberCount {
                        HStack(spacing: 4) {
                            Image(systemName: "person.2.fill")
                                .font(.caption)
                            Text("\(memberCount)人")
                                .font(.caption)
                        }
                        .foregroundStyle(.secondary)
                    }

                    if let recipeCount = family.recipeCount {
                        HStack(spacing: 4) {
                            Image(systemName: "book.fill")
                                .font(.caption)
                            Text("\(recipeCount)菜谱")
                                .font(.caption)
                        }
                        .foregroundStyle(.secondary)
                    }
                }
            }
            .padding(.vertical, 4)
        }
        .listStyle(.insetGrouped)
    }

    private var joinFamilySheet: some View {
        NavigationStack {
            VStack(spacing: 20) {
                Image(systemName: "person.badge.plus")
                    .font(.system(size: 48))
                    .foregroundStyle(Color("AccentPink"))

                Text("加入家庭")
                    .font(.title2)
                    .fontWeight(.bold)

                Text("输入邀请码加入家人的菜谱空间")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)

                TextField("输入邀请码", text: $inviteCode)
                    .textFieldStyle(.roundedBorder)
                    .padding(.horizontal, 32)

                if let error = joinErrorMessage {
                    Text(error)
                        .font(.caption)
                        .foregroundStyle(.red)
                }

                Button {
                    joinFamily()
                } label: {
                    Text("加入")
                        .fontWeight(.semibold)
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .padding()
                        .background(inviteCode.isEmpty ? Color.gray : Color("AccentPink"))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                }
                .disabled(inviteCode.isEmpty)
                .padding(.horizontal, 32)

                Spacer()
            }
            .padding(.top, 40)
            .navigationTitle("加入家庭")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("取消") {
                        showJoinSheet = false
                        inviteCode = ""
                        joinErrorMessage = nil
                    }
                }
            }
        }
    }

    private func fetchFamilies() async {
        isLoading = true
        do {
            let response: FamiliesResponse = try await APIClient.shared.get(path: "/families")
            families = response.families
        } catch {
            families = []
        }
        isLoading = false
    }

    private func joinFamily() {
        Task {
            do {
                let _: EmptyResponse = try await APIClient.shared.post(
                    path: "/families/join",
                    body: JoinFamilyRequest(inviteCode: inviteCode)
                )
                showJoinSheet = false
                inviteCode = ""
                joinErrorMessage = nil
                joinSuccess = true
                await fetchFamilies()
            } catch {
                joinErrorMessage = error.localizedDescription
            }
        }
    }
}

struct FamiliesResponse: Decodable {
    let families: [Family]
}

struct EmptyResponse: Decodable {}

#Preview {
    NavigationStack {
        FamilyView()
    }
}
