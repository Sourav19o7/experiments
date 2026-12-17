import AppKit
import CoreMotion

final class Helper: NSObject, NSApplicationDelegate, CMHeadphoneMotionManagerDelegate {
    private let motion = CMHeadphoneMotionManager()
    private let port = CommandLine.arguments.dropFirst().compactMap(Int.init).first ?? 8770
    private var socket: URLSessionWebSocketTask?

    func applicationDidFinishLaunching(_ notification: Notification) {
        let task = URLSession.shared.webSocketTask(with: URL(string: "ws://127.0.0.1:\(port)/ws/airpods")!)
        socket = task
        task.resume()
        quitWhenServerCloses()
        start()
    }

    private func quitWhenServerCloses() {
        socket?.receive { [weak self] result in
            if case .failure = result { exit(0) }
            self?.quitWhenServerCloses()
        }
    }

    private func send(_ message: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: message),
              let text = String(data: data, encoding: .utf8) else { return }
        socket?.send(.string(text)) { error in if error != nil { exit(0) } }
    }

    private func report(_ state: String) { send(["t": "airpods", "state": state]) }

    private func start() {
        guard motion.isDeviceMotionAvailable else { return report("unsupported") }
        motion.delegate = self
        report("searching")
        motion.startDeviceMotionUpdates(to: .main) { [weak self] sample, error in
            guard let self else { return }
            if let error = error as? NSError,
               error.domain == CMErrorDomain, error.code == Int(CMErrorMotionActivityNotAuthorized.rawValue) {
                return self.report("denied")
            }
            guard let attitude = sample?.attitude else { return }
            self.send(["t": "head", "yaw": attitude.yaw, "pitch": attitude.pitch, "roll": attitude.roll])
        }
        Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] timer in
            let status = CMHeadphoneMotionManager.authorizationStatus()
            if status == .denied || status == .restricted {
                self?.report("denied")
                timer.invalidate()
            }
        }
    }

    func headphoneMotionManagerDidDisconnect(_ manager: CMHeadphoneMotionManager) { report("disconnected") }
}

let helper = Helper()
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
app.delegate = helper
app.run()
