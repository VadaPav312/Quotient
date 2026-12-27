import SwiftUI
import WebKit

struct SharedFile: Identifiable { let id = UUID(); let url: URL }

/// A page of the site inside the app, plus what the page can ask the phone to do.
@MainActor @Observable
final class WebPage: NSObject {
    let path: String
    private(set) var loading = true
    private(set) var failed = false
    private(set) var canGoBack = false
    var shared: SharedFile?
    @ObservationIgnored private(set) var web: WKWebView!
    @ObservationIgnored private var watch: NSKeyValueObservation?
    @ObservationIgnored private var downloads: [ObjectIdentifier: URL] = [:]

    init(path: String) {
        self.path = path
        super.init()
        let c = WKWebViewConfiguration()
        c.applicationNameForUserAgent = "QuotientApp/1"
        c.allowsInlineMediaPlayback = true
        // Before the first paint: hides the site's own menu and routes printing here.
        c.userContentController.addUserScript(WKUserScript(source: "document.documentElement.classList.add('in-app');window.print=()=>webkit.messageHandlers.app.postMessage({type:'print'});window.quotientGoogle=\(Config.googleClientID.isEmpty ? "false" : "true");", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let proxy = Handler(self)
        c.userContentController.addScriptMessageHandler(proxy, contentWorld: .page, name: "app")
        web = WKWebView(frame: .zero, configuration: c)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = path != Tab.board.path // drawing must not swipe pages
        web.isOpaque = false
        web.backgroundColor = UIColor(named: "Paper")
        web.scrollView.backgroundColor = UIColor(named: "Paper")
        #if DEBUG
        web.isInspectable = true
        #endif
        watch = web.observe(\.canGoBack) { [weak self] w, _ in MainActor.assumeIsolated { self?.canGoBack = w.canGoBack } }
        if ![Tab.board.path].contains(path) {
            let r = UIRefreshControl()
            r.addAction(UIAction { [weak self] _ in self?.web.reload(); r.endRefreshing() }, for: .valueChanged)
            web.scrollView.refreshControl = r
        }
        open(path)
    }

    func open(_ path: String) {
        guard let url = URL(string: path, relativeTo: Config.site) else { return }
        failed = false; loading = true
        web.load(URLRequest(url: url))
    }
    func restart() { open(path) }

    static func isOurs(_ url: URL?) -> Bool { url?.scheme == Config.site.scheme && url?.host() == Config.site.host() && url?.port == Config.site.port }

    /// Messages from the site's own pages. Anything else is refused.
    fileprivate func handle(_ m: WKScriptMessage) async throws -> Any? {
        guard m.frameInfo.isMainFrame, Self.isOurs(m.frameInfo.request.url), let b = m.body as? [String: Any], let type = b["type"] as? String else { return nil }
        switch type {
        case "user": Tabs.shared.userChanged(to: b["id"] as? String ?? "", on: self)
        case "feel": UINotificationFeedbackGenerator().notificationOccurred(b["ok"] as? Bool == true ? .success : .error)
        case "google": return try await GoogleSignIn.shared.idToken(from: web.window)
        case "due": await Reminders.set(b["items"] as? [[String: Any]] ?? [])
        case "print":
            let p = UIPrintInteractionController.shared
            p.printFormatter = web.viewPrintFormatter()
            p.present(animated: true)
        default: break
        }
        return nil
    }
    fileprivate func fail(_ error: Error) {
        let e = error as NSError
        loading = false
        // Cancelled, or turned into a download: not a connection problem.
        if e.code == NSURLErrorCancelled || (e.domain == "WebKitErrorDomain" && e.code == 102) { return }
        failed = true
    }
}

/// Keeps the web view from holding on to the page.
private final class Handler: NSObject, WKScriptMessageHandlerWithReply {
    private weak var page: WebPage?
    init(_ page: WebPage) { self.page = page }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        do { return (try await page?.handle(m) ?? NSNull(), nil) } catch { return (nil, (error as? AppError)?.message ?? "Sign-in didn't work. Try again in a moment.") }
    }
}
struct AppError: Error { let message: String }

extension WebPage: WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy {
        if a.shouldPerformDownload { return .download }
        guard a.targetFrame?.isMainFrame ?? true, let url = a.request.url, ["http", "https", "mailto"].contains(url.scheme) else { return .allow }
        if Self.isOurs(url) { return .allow }
        await UIApplication.shared.open(url)
        return .cancel
    }
    /// Links that open a new tab on the web open in Safari here.
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = a.request.url, ["http", "https"].contains(url.scheme) { UIApplication.shared.open(url) }
        return nil
    }
    func webView(_ w: WKWebView, didCommit n: WKNavigation!) { loading = false; failed = false }
    func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { fail(e) }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { fail(e) }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }

    // Exported grades and flashcards go to the share sheet.
    func webView(_ w: WKWebView, navigationAction: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename name: String) async -> URL? {
        let dir = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let url = dir.appending(path: name.replacingOccurrences(of: "/", with: "-"))
        downloads[ObjectIdentifier(d)] = url
        return url
    }
    func downloadDidFinish(_ d: WKDownload) { if let u = downloads.removeValue(forKey: ObjectIdentifier(d)) { shared = SharedFile(url: u) } }
}

struct WebView: UIViewRepresentable {
    let page: WebPage
    func makeUIView(context: Context) -> WKWebView { page.web }
    func updateUIView(_ v: WKWebView, context: Context) {}
}
