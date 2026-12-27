import Foundation

/// The only two things to set before giving the app to anyone.
enum Config {
    /// The live website. The app and the site share accounts, classes and data.
    /// "http://localhost:3000" works in the simulator while `npm start` runs.
    static let site = URL(string: ProcessInfo.processInfo.environment["QUOTIENT_SITE"] ?? "http://localhost:3000")!

    /// Firebase console → Project settings → Your apps → add an iOS app with this
    /// app's bundle ID → CLIENT_ID in GoogleService-Info.plist. It is public, not
    /// a secret. While empty, the app offers email sign-in only.
    static let googleClientID = ""
}
