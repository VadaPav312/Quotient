import Foundation

/// The only two things to set before giving the app to anyone.
enum Config {
    /// The live website. The app and the site share accounts, classes and data.
    /// To try local changes in the simulator, use "http://localhost:3000" while `npm start` runs.
    static let site = URL(string: ProcessInfo.processInfo.environment["QUOTIENT_SITE"] ?? "https://quotientmath.vercel.app")!

    /// Firebase console → Project settings → Your apps → add an iOS app with this
    /// app's bundle ID → CLIENT_ID in GoogleService-Info.plist. It is public, not
    /// a secret. While empty, the app offers email sign-in only.
    static let googleClientID = ""
}
