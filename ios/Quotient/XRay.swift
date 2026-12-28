@preconcurrency import AVFoundation
import PhotosUI
import SwiftUI
import Vision

/// X-ray your homework: point the camera at a page of math. Vision follows the
/// page in every frame, so once the work is checked, the mistake boxes stay
/// pinned to the paper as the phone moves.
struct XRayView: View {
    @State private var model = XRay()
    @State private var photo: PhotosPickerItem?
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            GeometryReader { geo in
                ZStack {
                    if let f = model.fake { Image(uiImage: f).resizable().scaledToFill().frame(width: geo.size.width, height: geo.size.height).clipped() } else if let still = model.still { Image(uiImage: still).resizable().scaledToFit().frame(width: geo.size.width, height: geo.size.height) } else { CameraPreview(session: model.session) }
                    Overlay(model: model, size: geo.size)
                }
                .onAppear { model.view = geo.size }
                .onChange(of: geo.size) { _, s in model.view = s }
            }
            .ignoresSafeArea()
            VStack {
                HStack {
                    Button("Close", systemImage: "xmark") { dismiss() }.labelStyle(.iconOnly).padding(12).background(.ultraThinMaterial, in: Circle())
                    Spacer()
                    PhotosPicker(selection: $photo, matching: .images) { Image(systemName: "photo").padding(12).background(.ultraThinMaterial, in: Circle()) }.accessibilityLabel("Choose a photo")
                }
                Spacer()
                Text(model.message).font(.subheadline.weight(.medium)).multilineTextAlignment(.center).padding(.horizontal, 16).padding(.vertical, 10).background(.ultraThinMaterial, in: Capsule())
                Button { Task { model.lines.isEmpty ? await model.check() : model.reset() } } label: {
                    HStack { if model.busy { ProgressView().tint(.white) }; Text(model.busy ? "Reading your work" : model.lines.isEmpty ? "Check this page" : "Check another") }
                        .font(.headline).frame(maxWidth: .infinity).padding(.vertical, 16)
                }
                .foregroundStyle(.white).background(Color(red: 0.17, green: 0.27, blue: 0.96), in: RoundedRectangle(cornerRadius: 14)).disabled(model.busy || !model.ready)
            }
            .padding()
            .foregroundStyle(.white)
        }
        .statusBarHidden()
        .task { await model.start() }
        .onDisappear { model.stop() }
        .onChange(of: photo) { _, p in Task { if let d = try? await p?.loadTransferable(type: Data.self), let i = UIImage(data: d) { model.use(i) } } }
        .sheet(item: $model.picked) { line in NavigationStack { LineView(line: line) }.presentationDetents([.fraction(0.78), .large]) }
    }
}

struct WorkLine: Identifiable {
    let id: Int
    let work, status, comment, before: String
    let box: CGRect // on the page, 0 to 1, from its top left corner
}

private struct Overlay: View {
    let model: XRay
    let size: CGSize
    var body: some View {
        if let page = model.corners(in: size) {
            ZStack {
                Path { $0.addLines(page); $0.closeSubpath() }.stroke(.white.opacity(model.lines.isEmpty ? 0.9 : 0.35), style: StrokeStyle(lineWidth: 2.5, dash: [9, 7]))
                ForEach(model.lines.filter { $0.status != "ok" }) { line in
                    let c = model.place(line.box, on: page), red = line.status == "error" ? Color.red : .orange
                    Path { $0.addLines(c); $0.closeSubpath() }.fill(red.opacity(0.16))
                    Path { $0.addLines(c); $0.closeSubpath() }.stroke(red, style: StrokeStyle(lineWidth: 4, lineJoin: .round))
// Later lines are usually wrong because of the first slip, so only that one gets the button.
                    if line.id == model.lines.first(where: { $0.status == "error" })?.id ?? line.id {
                        Button { model.picked = line } label: { Label("See why", systemImage: "eye").font(.subheadline.bold()).padding(.horizontal, 12).padding(.vertical, 8).background(red, in: Capsule()).foregroundStyle(.white) }
                            .position(x: min(max(c[1].x, c[2].x) - 30, size.width - 64), y: min(c[0].y, c[1].y) - 12)
                    }
                }
            }
        }
    }
}

private struct LineView: View {
    let line: WorkLine
    @State private var page: WebPage
    init(line: WorkLine) {
        self.line = line
        var c = URLComponents()
        c.path = "/why"
        c.queryItems = [URLQueryItem(name: "before", value: line.before), URLQueryItem(name: "after", value: line.work), URLQueryItem(name: "only", value: "1")]
        // "+" must be written out, or the site reads it as a space.
        c.percentEncodedQuery = c.percentEncodedQuery?.replacingOccurrences(of: "+", with: "%2B")
        _page = State(initialValue: WebPage(path: c.string ?? "/why"))
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(line.comment.replacingOccurrences(of: "$", with: "")).padding()
            WebView(page: page)
        }
        .navigationTitle("See why it's wrong").navigationBarTitleDisplayMode(.inline)
    }
}

@MainActor @Observable
final class XRay: NSObject {
    var lines: [WorkLine] = []
    var picked: WorkLine?
    private(set) var still: UIImage?
    private(set) var fake: UIImage? // stands in for the camera in the simulator
    private(set) var busy = false
    private(set) var message = "Fit the page in the picture"
    var view = CGSize.zero
    private var quad: [CGPoint]? // the page's corners in the frame, 0 to 1, clockwise from top left
    private var frameSize = CGSize(width: 1080, height: 1920)
    @ObservationIgnored let session = AVCaptureSession()
    @ObservationIgnored private let work = DispatchQueue(label: "xray")
    @ObservationIgnored private let eye = Eye()
    var ready: Bool { quad != nil }

    func start() async {
        #if DEBUG
        // The simulator has no camera: XRAY_FRAMES names a folder of pictures to play as one.
        if let dir = ProcessInfo.processInfo.environment["XRAY_FRAMES"] { await play(dir); return }
        #endif
        guard let camera = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back) else { message = "No camera here. Choose a photo instead."; return }
        guard await AVCaptureDevice.requestAccess(for: .video) else { message = "Allow the camera in Settings, or choose a photo."; return }
        guard session.inputs.isEmpty, let input = try? AVCaptureDeviceInput(device: camera) else { return }
        eye.found = { [weak self] q, size in Task { @MainActor in self?.saw(q, size) } }
        let out = AVCaptureVideoDataOutput()
        out.alwaysDiscardsLateVideoFrames = true
        out.setSampleBufferDelegate(eye, queue: work)
        session.beginConfiguration()
        session.sessionPreset = .hd1920x1080
        if session.canAddInput(input) { session.addInput(input) }
        if session.canAddOutput(out) { session.addOutput(out) }
        if let c = out.connection(with: .video), c.isVideoRotationAngleSupported(90) { c.videoRotationAngle = 90 }
        session.commitConfiguration()
        let s = session
        work.async { s.startRunning() }
    }
    #if DEBUG
    private func play(_ dir: String) async {
        let files = ((try? FileManager.default.contentsOfDirectory(atPath: dir)) ?? []).sorted().map { dir + "/" + $0 }
        guard !files.isEmpty else { message = "No pictures in \(dir)"; return }
        let auto = ProcessInfo.processInfo.environment["XRAY_CHECK"] != nil
        var n = 0
        while !Task.isCancelled {
            let f = files[n % files.count]
            if let image = UIImage(contentsOfFile: f), let cg = image.cgImage {
                let q = await Task.detached { Eye.page(in: VNImageRequestHandler(cgImage: cg)) }.value
                eye.set(CIImage(cgImage: cg)); fake = image; saw(q, CGSize(width: cg.width, height: cg.height))
            }
            n += 1
            if auto && n == 40 { Task { await check(); try? await Task.sleep(for: .seconds(6)); picked = lines.first { $0.status == "error" } } }
            try? await Task.sleep(for: .milliseconds(30))
        }
    }
    #endif
    func stop() { let s = session; work.async { s.stopRunning() } }
    func reset() { lines = []; still = nil; quad = nil; message = "Fit the page in the picture" }

    /// Smooths small jumps, so boxes don't shiver.
    private func saw(_ q: [CGPoint]?, _ size: CGSize) {
        guard still == nil else { return }
        frameSize = size
        guard let q else { return }
        if let old = quad, zip(old, q).allSatisfy({ hypot($0.x - $1.x, $0.y - $1.y) < 0.12 }) { quad = zip(old, q).map { CGPoint(x: $0.x * 0.3 + $1.x * 0.7, y: $0.y * 0.3 + $1.y * 0.7) } } else { quad = q }
        if lines.isEmpty && !busy { message = "Got the page. Hold still." }
    }
    func use(_ image: UIImage) {
        let up = UIGraphicsImageRenderer(size: image.size).image { _ in image.draw(at: .zero) }
        still = up; lines = []
        frameSize = up.size
        quad = up.cgImage.flatMap { Eye.page(in: VNImageRequestHandler(cgImage: $0)) } ?? [CGPoint(x: 0, y: 0), CGPoint(x: 1, y: 0), CGPoint(x: 1, y: 1), CGPoint(x: 0, y: 1)]
        message = "Ready to check"
    }

    // MARK: Where things are on screen
    /// The camera fills the screen and is cropped; a photo fits inside it.
    func corners(in s: CGSize) -> [CGPoint]? {
        guard let quad, s.width > 0 else { return nil }
        let a = s.width / frameSize.width, b = s.height / frameSize.height, k = still == nil ? max(a, b) : min(a, b)
        let dx = (s.width - frameSize.width * k) / 2, dy = (s.height - frameSize.height * k) / 2
        return quad.map { CGPoint(x: $0.x * frameSize.width * k + dx, y: $0.y * frameSize.height * k + dy) }
    }
    /// A box on the flat page, seen in the page's current perspective.
    func place(_ r: CGRect, on q: [CGPoint]) -> [CGPoint] {
        let (p0, p1, p2, p3) = (q[0], q[1], q[2], q[3])
        let sx = p0.x - p1.x + p2.x - p3.x, sy = p0.y - p1.y + p2.y - p3.y
        let ax = p1.x - p2.x, bx = p3.x - p2.x, ay = p1.y - p2.y, by = p3.y - p2.y, d = ax * by - bx * ay
        let g = abs(d) < 1e-9 ? 0 : (sx * by - bx * sy) / d, h = abs(d) < 1e-9 ? 0 : (ax * sy - sx * ay) / d
        return [CGPoint(x: r.minX, y: r.minY), CGPoint(x: r.maxX, y: r.minY), CGPoint(x: r.maxX, y: r.maxY), CGPoint(x: r.minX, y: r.maxY)].map { p in
            let w = g * p.x + h * p.y + 1
            return CGPoint(x: ((p1.x - p0.x + g * p1.x) * p.x + (p3.x - p0.x + h * p3.x) * p.y + p0.x) / w, y: ((p1.y - p0.y + g * p1.y) * p.x + (p3.y - p0.y + h * p3.y) * p.y + p0.y) / w)
        }
    }

    // MARK: Checking
    func check() async {
        guard let quad else { return }
        busy = true; message = "Reading every line"
        defer { busy = false }
        guard let source = still.flatMap({ CIImage(image: $0) }) ?? eye.latest(), let jpeg = flatten(source, quad) else { message = "Couldn't take the picture. Try again."; return }
        do {
            // Sent through the site's own page, so sign-in, limits and paused AI all still apply.
            let js = "const r = await fetch('/api/vision', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({task: 'whiteboard', problem: '', image: {mime: 'image/jpeg', data}})}); return await r.text();"
            let text = try await Tabs.shared.page(Tab.board.path).web.callAsyncJavaScript(js, arguments: ["data": jpeg.base64EncodedString()], contentWorld: .page) as? String ?? ""
            guard let d = try JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any] else { throw AppError(message: "The server sent something unexpected.") }
            if let e = d["error"] as? String { throw AppError(message: e) }
            let steps = d["steps"] as? [[String: Any]] ?? [], plain = { (v: Any?) in (v as? String ?? "").replacingOccurrences(of: "$", with: "") }, work = steps.map { plain($0["work"]) }
            lines = steps.enumerated().compactMap { i, s in
                guard let b = s["box"] as? [Double], b.count == 4 else { return nil }
                return WorkLine(id: i, work: work[i], status: s["status"] as? String ?? "ok", comment: s["comment"] as? String ?? "", before: i > 0 ? work[i - 1] : plain(d["problem"]), box: CGRect(x: b[1] / 1000, y: b[0] / 1000, width: (b[3] - b[1]) / 1000, height: (b[2] - b[0]) / 1000).insetBy(dx: -0.012, dy: -0.008))
            }
            let wrong = lines.filter { $0.status == "error" }.count
            message = lines.isEmpty ? "Couldn't read that. Try more light." : wrong == 0 ? "No mistakes found" : wrong == 1 ? "Found 1 mistake. Move the phone around." : "Found \(wrong) mistakes. Move the phone around."
            UINotificationFeedbackGenerator().notificationOccurred(wrong == 0 ? .success : .warning)
        } catch { message = (error as? AppError)?.message ?? "Couldn't reach the server. Check your connection." }
    }
    /// The page as if scanned: perspective removed, at most 1600 pixels.
    private func flatten(_ image: CIImage, _ q: [CGPoint]) -> Data? {
        let e = image.extent, v = q.map { CIVector(x: e.minX + $0.x * e.width, y: e.minY + (1 - $0.y) * e.height) }
        let flat = image.applyingFilter("CIPerspectiveCorrection", parameters: ["inputTopLeft": v[0], "inputTopRight": v[1], "inputBottomRight": v[2], "inputBottomLeft": v[3]])
        let k = min(1, 1600 / max(flat.extent.width, flat.extent.height)), small = flat.transformed(by: CGAffineTransform(scaleX: k, y: k))
        guard let cg = CIContext().createCGImage(small, from: small.extent) else { return nil }
        return UIImage(cgImage: cg).jpegData(compressionQuality: 0.8)
    }
}

/// Finds the page in each camera frame, off the main thread.
private final class Eye: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate, @unchecked Sendable {
    var found: (([CGPoint]?, CGSize) -> Void)?
    private let lock = NSLock()
    private var frame: CIImage?
    func latest() -> CIImage? { lock.withLock { frame } }
    func set(_ i: CIImage) { lock.withLock { frame = i } }
    func captureOutput(_ o: AVCaptureOutput, didOutput b: CMSampleBuffer, from c: AVCaptureConnection) {
        guard let p = CMSampleBufferGetImageBuffer(b) else { return }
        set(CIImage(cvPixelBuffer: p))
        found?(Self.page(in: VNImageRequestHandler(cvPixelBuffer: p)), CGSize(width: CVPixelBufferGetWidth(p), height: CVPixelBufferGetHeight(p)))
    }
    static func page(in handler: VNImageRequestHandler) -> [CGPoint]? {
        var found: VNRectangleObservation?
        #if !targetEnvironment(simulator) // the simulator's copy of this model returns nonsense
        let r = VNDetectDocumentSegmentationRequest()
        try? handler.perform([r])
        found = r.results?.first
        #endif
        if (found?.confidence ?? 0) <= 0.6 {
            let r = VNDetectRectanglesRequest()
            r.minimumAspectRatio = 0.4; r.minimumSize = 0.35; r.quadratureTolerance = 30; r.minimumConfidence = 0.7
            try? handler.perform([r])
            found = r.results?.first
        }
        guard let d = found else { return nil }
        return [d.topLeft, d.topRight, d.bottomRight, d.bottomLeft].map { CGPoint(x: $0.x, y: 1 - $0.y) }
    }
}

private struct CameraPreview: UIViewRepresentable {
    let session: AVCaptureSession
    final class Screen: UIView { override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self } }
    func makeUIView(context: Context) -> Screen {
        let v = Screen(), l = v.layer as! AVCaptureVideoPreviewLayer
        l.session = session; l.videoGravity = .resizeAspectFill
        return v
    }
    func updateUIView(_ v: Screen, context: Context) {}
}
