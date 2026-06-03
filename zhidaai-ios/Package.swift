// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "zhidaai",
    platforms: [.iOS(.v16)],
    products: [
        .executable(name: "zhidaai", targets: ["zhidaai"])
    ],
    targets: [
        .executableTarget(
            name: "zhidaai",
            path: "zhidaai"
        )
    ]
)
