import AuthenticationServices
import CryptoKit

/// Google refuses to run inside web views, so its sign-in opens in the system's
/// own sheet (OAuth with PKCE, no secret in the app). The page gets Google's
/// signed ID token and finishes exactly as it does on the web.
@MainActor
final class GoogleSignIn: NSObject, ASWebAuthenticationPresentationContextProviding {
    static let shared = GoogleSignIn()
    private weak var window: UIWindow?
    private var session: ASWebAuthenticationSession?

    func idToken(from window: UIWindow?) async throws -> String {
        guard !Config.googleClientID.isEmpty else { throw AppError(message: "Google sign-in isn't set up in the app yet. Use your email instead.") }
        self.window = window
        let scheme = Config.googleClientID.split(separator: ".").reversed().joined(separator: ".")
        let redirect = "\(scheme):/oauth2redirect", verifier = Self.random(), state = Self.random()
        let challenge = Self.base64url(Data(SHA256.hash(data: Data(verifier.utf8))))
        var c = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        c.queryItems = ["client_id": Config.googleClientID, "redirect_uri": redirect, "response_type": "code", "scope": "openid email profile", "code_challenge": challenge, "code_challenge_method": "S256", "state": state, "prompt": "select_account"].map { URLQueryItem(name: $0, value: $1) }

        let back: URL = try await withCheckedThrowingContinuation { done in
            let s = ASWebAuthenticationSession(url: c.url!, callback: .customScheme(scheme)) { url, error in
                if let url { done.resume(returning: url) } else { done.resume(throwing: AppError(message: (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin ? "cancelled" : "Could not open Google sign-in.")) }
            }
            s.presentationContextProvider = self
            session = s
            if !s.start() { s.cancel() }
        }
        let q = URLComponents(url: back, resolvingAgainstBaseURL: false)?.queryItems ?? []
        guard q.first(where: { $0.name == "state" })?.value == state, let code = q.first(where: { $0.name == "code" })?.value else { throw AppError(message: "Google sign-in was not finished.") }

        var r = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
        r.httpMethod = "POST"
        r.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        var body = URLComponents()
        body.queryItems = ["client_id": Config.googleClientID, "code": code, "code_verifier": verifier, "grant_type": "authorization_code", "redirect_uri": redirect].map { URLQueryItem(name: $0, value: $1) }
        r.httpBody = body.percentEncodedQuery?.replacingOccurrences(of: "+", with: "%2B").data(using: .utf8)
        struct Reply: Decodable { let id_token: String }
        let (data, _) = try await URLSession.shared.data(for: r)
        guard let reply = try? JSONDecoder().decode(Reply.self, from: data) else { throw AppError(message: "Google sign-in was not accepted. Try again.") }
        return reply.id_token
    }
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor { window ?? ASPresentationAnchor() }

    private static func random() -> String { base64url(Data((0..<32).map { _ in UInt8.random(in: 0...255) })) } // SystemRandomNumberGenerator is cryptographic
    private static func base64url(_ d: Data) -> String { d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "") }
}
