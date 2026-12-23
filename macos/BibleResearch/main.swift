import AppKit
import WebKit

final class BibleResearchApp: NSObject, NSApplicationDelegate {
    private var window: NSWindow?
    private var webView: WKWebView?

    func applicationDidFinishLaunching(_ notification: Notification) {
        let window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1200, height: 800),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )

        window.title = "Bible Research"
        window.center()

        let webView = WKWebView(frame: window.contentView!.bounds)
        webView.autoresizingMask = [.width, .height]

        let html = """
        <!doctype html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body {
              font-family: -apple-system, sans-serif;
              background: #102d48;
              color: #f6ead3;
              padding: 48px;
            }
            h1 { font-size: 36px; }
          </style>
        </head>
        <body>
          <h1>Bible Research</h1>
          <p>macOS WKWebView Host - M1 Prototype</p>
          <p>Local HTML loaded without an external server.</p>
        </body>
        </html>
        """

        webView.loadHTMLString(html, baseURL: nil)

        window.contentView = webView
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        self.window = window
        self.webView = webView
    }

    func applicationShouldTerminateAfterLastWindowClosed(
        _ sender: NSApplication
    ) -> Bool {
        return true
    }
}

let app = NSApplication.shared
let delegate = BibleResearchApp()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
