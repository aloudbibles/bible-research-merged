import AppKit
import Darwin
import Foundation
import WebKit

final class BibleResearchApp: NSObject, NSApplicationDelegate {
    private var window: NSWindow?
    private var webView: WKWebView?
    private var timeoutTimer: Timer?
    private var probeComplete = false
    private var navigationFinished = false
    private let isProbeMode = CommandLine.arguments.contains("--m1b-probe")

    func applicationDidFinishLaunching(_ notification: Notification) {
        let window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1200, height: 800),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )

        window.title = "Bible Research"
        window.center()

        let configuration = WKWebViewConfiguration()
        let webView = WKWebView(
            frame: window.contentView!.bounds,
            configuration: configuration
        )
        webView.autoresizingMask = [.width, .height]
        webView.navigationDelegate = self

        window.contentView = webView
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        self.window = window
        self.webView = webView

        if isProbeMode {
            print("M1B_GUI_SESSION_APPKIT_STARTED")
            print("M1B_NSWindow_CREATED")
            print("M1B_WKWebView_CREATED")
            startProbeTimeout()
        }

        loadBundledProbe(in: webView)
    }

    private func loadBundledProbe(in webView: WKWebView) {
        guard let htmlURL = Bundle.main.url(
            forResource: "m1b-probe",
            withExtension: "html"
        ) else {
            fail("BUNDLED_HTML_RESOURCE_MISSING")
            return
        }

        let resourcesURL = htmlURL.deletingLastPathComponent()
        print("M1B_HTML_RESOURCE_PATH=\(htmlURL.path)")
        print("M1B_READ_ACCESS_URL=\(resourcesURL.path)")

        webView.loadFileURL(htmlURL, allowingReadAccessTo: resourcesURL)
    }

    private func startProbeTimeout() {
        timeoutTimer = Timer.scheduledTimer(withTimeInterval: 30.0, repeats: false) {
            [weak self] _ in
            guard let self = self, !self.probeComplete else { return }
            self.fail("TIMEOUT_AFTER_30_SECONDS")
        }
    }

    private func pass() {
        guard isProbeMode, !probeComplete else { return }
        probeComplete = true
        timeoutTimer?.invalidate()
        timeoutTimer = nil
        print("M1B_WKWEBVIEW_PASS")
        print("M1B_APP_NORMAL_EXIT")

        DispatchQueue.main.async {
            self.window?.close()
            NSApp.terminate(nil)
        }
    }

    private func fail(_ reason: String) {
        guard isProbeMode, !probeComplete else { return }
        probeComplete = true
        timeoutTimer?.invalidate()
        timeoutTimer = nil
        print("M1B_WKWEBVIEW_FAIL")
        print("M1B_FAILURE_PHASE=\(reason)")
        DispatchQueue.main.async {
            self.window?.close()
            exit(1)
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(
        _ sender: NSApplication
    ) -> Bool {
        return true
    }
}

extension BibleResearchApp: WKNavigationDelegate {
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        navigationFinished = true
        print("M1B_NAVIGATION_DID_FINISH")

        guard isProbeMode else { return }

        webView.evaluateJavaScript(
            "document.documentElement.dataset.probe"
        ) { [weak self] result, error in
            guard let self = self else { return }

            if let error = error {
                self.fail("JS_PROBE_ERROR=\(error.localizedDescription)")
                return
            }

            guard let probe = result as? String else {
                self.fail("JS_PROBE_NOT_STRING")
                return
            }

            print("M1B_JS_PROBE_VALUE=\(probe)")
            guard probe == "BRM-M1B-LOCAL-READY" else {
                self.fail("JS_PROBE_MISMATCH")
                return
            }

            webView.evaluateJavaScript("document.readyState") {
                [weak self] result, error in
                guard let self = self else { return }

                if let error = error {
                    self.fail("JS_READY_STATE_ERROR=\(error.localizedDescription)")
                    return
                }

                guard let readyState = result as? String else {
                    self.fail("JS_READY_STATE_NOT_STRING")
                    return
                }

                print("M1B_DOCUMENT_READY_STATE=\(readyState)")
                guard readyState == "complete" else {
                    self.fail("JS_READY_STATE_NOT_COMPLETE")
                    return
                }

                self.pass()
            }
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        print("M1B_NAVIGATION_DID_FAIL=\(error.localizedDescription)")
        fail("NAVIGATION_DID_FAIL")
    }

    func webView(
        _ webView: WKWebView,
        didFailProvisionalNavigation navigation: WKNavigation!,
        withError error: Error
    ) {
        print("M1B_PROVISIONAL_NAVIGATION_DID_FAIL=\(error.localizedDescription)")
        fail("DID_FAIL_PROVISIONAL_NAVIGATION")
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        print("M1B_WEB_CONTENT_PROCESS_TERMINATED")
        fail("WEB_CONTENT_PROCESS_TERMINATED")
    }
}

let app = NSApplication.shared
let delegate = BibleResearchApp()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
