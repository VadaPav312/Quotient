import SwiftUI

@main
struct QuotientApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) private var delegate
    var body: some Scene { WindowGroup { RootView().preferredColorScheme(.light) } }
}

final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ app: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }
    /// Tapping a reminder opens that assignment.
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        guard let id = response.notification.request.content.userInfo["id"] as? String else { return }
        await MainActor.run { Tabs.shared.openAssignment(id) }
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound] }
}

enum Tab: String, CaseIterable, Identifiable {
    case home, learn, practice, board, more
    var id: String { rawValue }
    var title: String { ["home": "Home", "learn": "Learn", "practice": "Practice", "board": "Whiteboard", "more": "More"][rawValue]! }
    var symbol: String { ["home": "house", "learn": "square.grid.2x2", "practice": "pencil.line", "board": "scribble.variable", "more": "ellipsis"][rawValue]! }
    var path: String { ["home": "/dashboard", "learn": "/learn", "practice": "/practice", "board": "/whiteboard"][rawValue] ?? "/" }
}

/// One web page per tab, made the first time it's needed.
@MainActor @Observable
final class Tabs {
    static let shared = Tabs()
    var selected: Tab = .home
    @ObservationIgnored private var pages: [String: WebPage] = [:]
    @ObservationIgnored private var user: String?

    func page(_ path: String) -> WebPage {
        if let p = pages[path] { return p }
        let p = WebPage(path: path)
        pages[path] = p
        return p
    }
    /// Someone signed in or out on one page: the others must not keep showing the old account.
    func userChanged(to id: String, on page: WebPage) {
        defer { user = id }
        guard let user, user != id else { return }
        for p in pages.values where p !== page { p.restart() }
        if id.isEmpty { Reminders.clear() }
    }
    func openAssignment(_ id: String) {
        selected = .home
        var c = URLComponents()
        c.path = "/assignment"
        c.queryItems = [URLQueryItem(name: "id", value: id)]
        page(Tab.home.path).open(c.string ?? Tab.home.path)
    }
}

struct RootView: View {
    @State private var tabs = Tabs.shared
    @State private var xray = ProcessInfo.processInfo.arguments.contains("-xray") // opens straight to it, for demos
    var body: some View {
        TabView(selection: $tabs.selected) {
            ForEach(Tab.allCases) { tab in
                Group { if tab == .more { MoreView() } else { NavigationStack { WebScreen(page: tabs.page(tab.path), title: tab.title).toolbar { if tab == .board { ToolbarItem(placement: .topBarTrailing) { Button("X-ray homework", systemImage: "camera.viewfinder") { xray = true } } } } } } }
                    .tabItem { Label(tab.title, systemImage: tab.symbol) }
                    .tag(tab)
            }
        }
        .tint(.primary)
        .fullScreenCover(isPresented: $xray) { XRayView() }
    }
}

struct MoreView: View {
    private let tools = [("Tests", "timer", "/tests"), ("Flashcards", "rectangle.on.rectangle", "/flashcards"), ("Calculator", "function", "/calculator"), ("Import a worksheet", "doc.viewfinder", "/import"), ("Live class", "bolt", "/live"), ("See why it's wrong", "eye", "/why")]
    private let about = [("Account", "person.crop.circle", "/account"), ("Privacy", "hand.raised", "/privacy"), ("Terms", "doc.text", "/terms")]
    var body: some View {
        NavigationStack {
            List {
                Section { rows(tools) }
                Section { rows(about) }
            }
            .scrollContentBackground(.hidden)
            .background(Color("Paper"))
            .navigationTitle("More")
        }
    }
    private func rows(_ items: [(String, String, String)]) -> some View {
        ForEach(items, id: \.2) { name, symbol, path in
            NavigationLink { WebScreen(page: Tabs.shared.page(path), title: name) } label: { Label(name, systemImage: symbol).padding(.vertical, 4) }
        }
    }
}

struct WebScreen: View {
    let page: WebPage
    let title: String
    var body: some View {
        ZStack {
            Color("Paper").ignoresSafeArea()
            WebView(page: page).opacity(page.failed ? 0 : 1)
            if page.failed {
                ContentUnavailableView { Label("Can't connect", systemImage: "wifi.slash") } description: { Text("Check your internet connection.") } actions: { Button("Try again") { page.restart() }.buttonStyle(.borderedProminent).foregroundStyle(.white) }
            } else if page.loading { ProgressView() }
        }
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if page.canGoBack { ToolbarItem(placement: .topBarLeading) { Button("Back", systemImage: "arrow.uturn.backward") { page.web.goBack() } } }
        }
        .sheet(item: Binding(get: { page.shared }, set: { page.shared = $0 })) { ShareSheet(url: $0.url) }
    }
}

struct ShareSheet: UIViewControllerRepresentable {
    let url: URL
    func makeUIViewController(context: Context) -> UIActivityViewController { UIActivityViewController(activityItems: [url], applicationActivities: nil) }
    func updateUIViewController(_ vc: UIActivityViewController, context: Context) {}
}
