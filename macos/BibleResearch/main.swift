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
    private var schemeHandler: LocalSchemeHandler?
    private var m1CPollingActive = false
    private var m1CEPollingActive = false
    private var m1DPollingActive = false
    private var m2B1PollingActive = false
    private var screenshotTimer: Timer?
    private var screenshotProcess: Process?
    private var m1CDiagnosticStartTime: Date?
    private var m1CDiagnosticSnapshotPhases = Set<String>()
    private let isProbeMode = CommandLine.arguments.contains("--m1b-probe")
    private let isM1CProbeMode = CommandLine.arguments.contains("--m1c-probe")
    private let isM1CEProbeMode = CommandLine.arguments.contains("--m1ce-probe")
    private let isM1DScreenshotProbeMode = CommandLine.arguments.contains("--m1d-screenshot-probe")
    private let isM2B1ProductProbeMode = CommandLine.arguments.contains("--m2b1-product-probe")
    private let m2B1ScreenshotPath: String? = CommandLine.arguments
        .first(where: { $0.hasPrefix("--m2b1-screenshot-path=") })?
        .split(separator: "=", maxSplits: 1)
        .dropFirst()
        .first
        .map(String.init)
    private let m2B1ResultPath: String? = CommandLine.arguments
        .first(where: { $0.hasPrefix("--m2b1-result-path=") })?
        .split(separator: "=", maxSplits: 1)
        .dropFirst()
        .first
        .map(String.init)
    private let m2B1TimelinePath: String? = CommandLine.arguments
        .first(where: { $0.hasPrefix("--m2b1-timeline-path=") })?
        .split(separator: "=", maxSplits: 1)
        .dropFirst()
        .first
        .map(String.init)
    private let m2B1LfsStatePath: String? = CommandLine.arguments
        .first(where: { $0.hasPrefix("--m2b1-lfs-state-path=") })?
        .split(separator: "=", maxSplits: 1)
        .dropFirst()
        .first
        .map(String.init)
    private var m2B1ContentRuleInstalled = false
    private var m2B1AppKitStarted = false
    private var m2B1NavigationStarted = false
    private var m2B1PageReady = false
    private var m2B1JavaScriptReady = false
    private var m2B1CssReady = false
    private var m2B1KeyResourcesLoaded = false
    private var m2B1DocumentReadyState: String?
    private var m2B1DocumentURL: String?
    private var m2B1VisibleTextLength = 0
    private var m2B1WindowWasVisible = false
    private var m2B1SnapshotWidth = 0
    private var m2B1SnapshotHeight = 0
    private var m2B1ExternalNavigationAttempts: [String] = []
    private var m2B1Readiness: [String: Any] = [:]
    private var m2B1FailureReason: String?
    private var m2B1JavaScriptEvaluationError: String?
    private var m2B1Finalizing = false
    private var m2B1SnapshotAttempted = false
    private var m2B1SnapshotFailure: [String: Any]?
    private var m2B1LastReadinessFingerprint: String?
    private var m2B1LastReadinessSummaryAt = Date.distantPast
    private var m2B1LatestReadinessSnapshot: [String: Any] = [:]
    private var m2B1ReadinessOutcome = "NOT_STARTED"
    private let m1DScreenshotPath: String? = CommandLine.arguments
        .first(where: { $0.hasPrefix("--m1d-screenshot-path=") })?
        .split(separator: "=", maxSplits: 1)
        .dropFirst()
        .first
        .map(String.init)

    func applicationDidFinishLaunching(_ notification: Notification) {
        if isM2B1ProductProbeMode {
            m2B1AppKitStarted = true
            m2B1LatestReadinessSnapshot = [
                "pageReady": false,
                "navigationVisible": false,
                "scriptureReady": false,
                "jsReady": false,
                "cssReady": false,
                "keyResourcesLoaded": false,
                "reactRootExists": false,
                "reactRootMounted": false,
                "reactRootVisible": false,
                "visibleTextLength": 0,
                "leftPaneExists": false,
                "rightPaneExists": false,
                "leftWork": NSNull(),
                "rightWork": NSNull(),
                "leftChapter": NSNull(),
                "rightChapter": NSNull(),
                "leftVerseCount": 0,
                "rightVerseCount": 0,
                "javascriptErrorCount": 0,
                "consoleErrorCount": 0,
                "resourceFailureCount": 0,
                "externalNetworkAttemptCount": 0,
                "sqliteResources": [],
                "wasmResources": [],
                "databaseInitializationErrorVisible": false,
                "unsatisfiedConditions": [
                    "pageReady",
                    "navigationVisible",
                    "scriptureReady",
                    "jsReady",
                    "cssReady",
                    "reactRootVisible",
                    "keyResourcesLoaded",
                ],
            ]
            recordM2B1Timeline("nsApplicationDidFinishLaunching", details: [
                "applicationActivationPolicy": NSApp.activationPolicy.rawValue,
                "processIdentifier": ProcessInfo.processInfo.processIdentifier,
            ])
            print("M2B1_NSAPPLICATION_DID_FINISH_LAUNCHING=true")
        }
        let window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1200, height: 800),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )

        window.title = "Bible Research"
        window.center()

        let configuration = WKWebViewConfiguration()
        if isM2B1ProductProbeMode {
            configuration.websiteDataStore = .nonPersistent()
        }
        if isM1CEProbeMode || isM1DScreenshotProbeMode || isM2B1ProductProbeMode {
            guard let webRoot = Bundle.main.resourceURL?
                .appendingPathComponent("web", isDirectory: true) else {
                if isM1DScreenshotProbeMode {
                    print("M1D_WKWEBVIEW_FAIL")
                    print("M1D_FAILURE_PHASE=BUNDLED_M1D_RESOURCE_MISSING")
                } else if isM2B1ProductProbeMode {
                    print("M2B1_WKWEBVIEW_FAIL")
                    print("M2B1_FAILURE_PHASE=BUNDLED_M2B1_RESOURCE_MISSING")
                } else {
                    print("M1CE_WKWEBVIEW_FAIL")
                    print("M1CE_FAILURE_PHASE=BUNDLED_M1CE_RESOURCE_MISSING")
                }
                DispatchQueue.main.async {
                    exit(1)
                }
                return
            }
            guard m2B1ExternalNavigationAttempts.isEmpty else {
                failM2B1("EXTERNAL_NAVIGATION_ATTEMPTED")
                return
            }
            let handler: LocalSchemeHandler
            if isM2B1ProductProbeMode {
                guard let manifestURL = Bundle.main.resourceURL?
                    .appendingPathComponent("BRM-MACOS-M2B0-WEB-ASSET-IDENTITY-V1.json"),
                      FileManager.default.fileExists(atPath: manifestURL.path) else {
                    print("M2B1_WKWEBVIEW_FAIL")
                    print("M2B1_FAILURE_PHASE=BUNDLED_M2B1_MANIFEST_MISSING")
                    DispatchQueue.main.async {
                        exit(1)
                    }
                    return
                }
                handler = LocalSchemeHandler(
                    webRoot: webRoot,
                    productManifestURL: manifestURL
                )
            } else {
                handler = LocalSchemeHandler(webRoot: webRoot)
            }
            configuration.setURLSchemeHandler(handler, forURLScheme: "brm-local")
            schemeHandler = handler
            if isM2B1ProductProbeMode {
                let source = """
                window.__M2B1_JS_ERRORS = [];
                window.__M2B1_CONSOLE_ERRORS = [];
                window.__M2B1_RESOURCE_FAILURES = [];
                window.__M2B1_NETWORK_ATTEMPTS = [];
                const __m2b1NetworkURL = value => {
                  try {
                    const raw = typeof value === 'string' ? value : value.url;
                    return new URL(raw, location.href);
                  } catch (_) {
                    return new URL(String(value), location.href);
                  }
                };
                const __m2b1LocalOnly = (value, kind) => {
                  const url = __m2b1NetworkURL(value);
                  if (url.protocol === 'brm-local:') return true;
                  window.__M2B1_NETWORK_ATTEMPTS.push(kind + ':' + url.href);
                  return false;
                };
                const __m2b1Fetch = window.fetch.bind(window);
                window.fetch = function(input, init) {
                  if (!__m2b1LocalOnly(input, 'fetch')) {
                    return Promise.reject(new Error('External fetch blocked by M2B1 GUI probe.'));
                  }
                  return __m2b1Fetch(input, init);
                };
                const __m2b1XhrOpen = XMLHttpRequest.prototype.open;
                XMLHttpRequest.prototype.open = function(method, url, ...rest) {
                  if (!__m2b1LocalOnly(url, 'xhr')) {
                    throw new Error('External XHR blocked by M2B1 GUI probe.');
                  }
                  return __m2b1XhrOpen.call(this, method, url, ...rest);
                };
                const __m2b1WebSocket = window.WebSocket;
                if (__m2b1WebSocket) {
                  window.WebSocket = new Proxy(__m2b1WebSocket, {
                    construct(target, args) {
                      if (!__m2b1LocalOnly(args[0], 'websocket')) {
                        throw new Error('External WebSocket blocked by M2B1 GUI probe.');
                      }
                      return Reflect.construct(target, args);
                    }
                  });
                }
                const __m2b1ConsoleError = console.error.bind(console);
                console.error = function(...args) {
                  window.__M2B1_CONSOLE_ERRORS.push(args.map(value => {
                    try {
                      return typeof value === 'string' ? value : JSON.stringify(value);
                    } catch (_) {
                      return String(value);
                    }
                  }).join(' '));
                  __m2b1ConsoleError(...args);
                };
                window.addEventListener('error', function(event) {
                  window.__M2B1_JS_ERRORS.push(String(event && event.message ? event.message : event));
                  if (event && event.target && event.target !== window) {
                    window.__M2B1_RESOURCE_FAILURES.push(String(event.target.src || event.target.href || event.target.id || event.message || 'resource'));
                  }
                });
                window.addEventListener('unhandledrejection', function(event) {
                  window.__M2B1_JS_ERRORS.push(String(event && event.reason ? event.reason : 'unhandledrejection'));
                });
                """
                configuration.userContentController.addUserScript(
                    WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true)
                )
            }
        }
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
        if isM2B1ProductProbeMode {
            m2B1WindowWasVisible = window.isVisible
                && window.occlusionState.contains(.visible)
            recordM2B1Timeline("appKitWindowAndWebViewCreated", details: [
                "windowCreated": true,
                "windowIsVisible": window.isVisible,
                "windowOcclusionVisible": window.occlusionState.contains(.visible),
                "windowWidth": window.frame.width,
                "windowHeight": window.frame.height,
                "windowNumber": window.windowNumber,
                "webViewCreated": true,
                "webViewWidth": webView.frame.width,
                "webViewHeight": webView.frame.height,
            ])
            print("M2B1_NSWindow_STATE visible=\(window.isVisible) occlusionVisible=\(window.occlusionState.contains(.visible)) width=\(window.frame.width) height=\(window.frame.height) windowNumber=\(window.windowNumber)")
            print("M2B1_WKWebView_STATE width=\(webView.frame.width) height=\(webView.frame.height)")
        }

        if isProbeMode {
            print("M1B_GUI_SESSION_APPKIT_STARTED")
            print("M1B_NSWindow_CREATED")
            print("M1B_WKWebView_CREATED")
            startProbeTimeout()
        }

        if isM1CProbeMode {
            print("M1C_GUI_SESSION_APPKIT_STARTED")
            print("M1C_WKWEBVIEW_CREATED")
            startM1CTimeout()
        }

        if isM1CEProbeMode {
            print("M1CE_GUI_SESSION_APPKIT_STARTED")
            print("M1CE_WKWEBVIEW_CREATED")
            startM1CETimeout()
        }

        if isM1DScreenshotProbeMode {
            print("M1D_GUI_SESSION_APPKIT_STARTED")
            print("M1D_NSWindow_CREATED")
            print("M1D_WKWebView_CREATED")
            startM1DTimeout()
        }

        if isM2B1ProductProbeMode {
            print("M2B1_GUI_SESSION_APPKIT_STARTED")
            print("M2B1_NSWindow_CREATED")
            print("M2B1_WKWebView_CREATED")
            startM2B1Timeout()
        }

        if isM2B1ProductProbeMode {
            installM2B1ExternalRequestBlocker(in: configuration) { [weak self, weak webView] in
                guard let self = self, let webView = webView else { return }
                self.loadBundledProbe(in: webView)
            }
        } else {
            loadBundledProbe(in: webView)
        }
    }

    private func installM2B1ExternalRequestBlocker(
        in configuration: WKWebViewConfiguration,
        completion: @escaping () -> Void
    ) {
        guard let store = WKContentRuleListStore.default() else {
            failM2B1("CONTENT_RULE_LIST_STORE_UNAVAILABLE")
            return
        }
        let identifier = "brm-m2b1-gui1-no-network-\(UUID().uuidString)"
        let rules = """
        [
          {"trigger":{"url-filter":"^https?://"},"action":{"type":"block"}}
        ]
        """
        store.compileContentRuleList(
            forIdentifier: identifier,
            encodedContentRuleList: rules
        ) { [weak self] ruleList, error in
            DispatchQueue.main.async {
                guard let self = self, !self.probeComplete else { return }
                guard let ruleList = ruleList, error == nil else {
                    self.failM2B1("CONTENT_RULE_LIST_COMPILE_FAILED")
                    return
                }
                configuration.userContentController.add(ruleList)
                self.m2B1ContentRuleInstalled = true
                print("M2B1_EXTERNAL_HTTP_BLOCK_RULE_INSTALLED")
                print("M2B1_EPHEMERAL_WEBKIT_PROFILE=ACTIVE")
                completion()
            }
        }
    }

    private func loadBundledProbe(in webView: WKWebView) {
        if isM2B1ProductProbeMode {
            guard let webRoot = Bundle.main.resourceURL?
                .appendingPathComponent("web", isDirectory: true),
                  let entryURL = URL(string: "brm-local://app/index.html"),
                  let screenshotPath = m2B1ScreenshotPath,
                  !screenshotPath.isEmpty else {
                failM2B1("BUNDLED_M2B1_RESOURCE_OR_ARGUMENT_MISSING")
                return
            }
            var isDirectory = ObjCBool(false)
            guard FileManager.default.fileExists(
                atPath: webRoot.path,
                isDirectory: &isDirectory
            ), isDirectory.boolValue else {
                failM2B1("M2B1_RESOURCE_DIRECTORY_MISSING")
                return
            }
            guard FileManager.default.fileExists(
                atPath: webRoot.appendingPathComponent("index.html").path
            ) else {
                failM2B1("M2B1_ENTRY_FILE_MISSING")
                return
            }
            print("M2B1_SCREENSHOT_PATH=\(screenshotPath)")
            print("M2B1_HTML_RESOURCE_PATH=\(webRoot.appendingPathComponent("index.html").path)")
            print("M2B1_READ_ACCESS_URL=\(webRoot.path)")
            print("M2B1_ENTRY_URL=\(entryURL.absoluteString)")
            webView.load(URLRequest(url: entryURL))
            return
        }

        if isM1DScreenshotProbeMode {
            guard let webRoot = Bundle.main.resourceURL?
                .appendingPathComponent("web", isDirectory: true),
                  let entryURL = URL(string: "brm-local://app/index-m1c.html") else {
                failM1D("BUNDLED_M1D_RESOURCE_MISSING")
                return
            }

            var isDirectory = ObjCBool(false)
            guard FileManager.default.fileExists(
                atPath: webRoot.path,
                isDirectory: &isDirectory
            ), isDirectory.boolValue else {
                failM1D("M1D_RESOURCE_DIRECTORY_MISSING")
                return
            }

            guard FileManager.default.fileExists(
                atPath: webRoot.appendingPathComponent("index-m1c.html").path
            ) else {
                failM1D("M1D_ENTRY_FILE_MISSING")
                return
            }

            guard let screenshotPath = m1DScreenshotPath, !screenshotPath.isEmpty else {
                failM1D("SCREENSHOT_PATH_MISSING")
                return
            }

            print("M1D_SCREENSHOT_PATH=\(screenshotPath)")
            print("M1D_HTML_RESOURCE_PATH=\(webRoot.appendingPathComponent("index-m1c.html").path)")
            print("M1D_READ_ACCESS_URL=\(webRoot.path)")
            webView.load(URLRequest(url: entryURL))
            return
        }

        if isM1CEProbeMode {
            guard let webRoot = Bundle.main.resourceURL?
                .appendingPathComponent("web", isDirectory: true),
                  let entryURL = URL(string: "brm-local://app/index-m1c.html") else {
                failM1CE("BUNDLED_M1CE_RESOURCE_MISSING")
                return
            }

            var isDirectory = ObjCBool(false)
            guard FileManager.default.fileExists(
                atPath: webRoot.path,
                isDirectory: &isDirectory
            ), isDirectory.boolValue else {
                failM1CE("M1CE_RESOURCE_DIRECTORY_MISSING")
                return
            }

            guard FileManager.default.fileExists(
                atPath: webRoot.appendingPathComponent("index-m1c.html").path
            ) else {
                failM1CE("M1CE_ENTRY_FILE_MISSING")
                return
            }

            print("M1CE_HTML_RESOURCE_PATH=\(webRoot.appendingPathComponent("index-m1c.html").path)")
            print("M1CE_READ_ACCESS_URL=\(webRoot.path)")
            webView.load(URLRequest(url: entryURL))
            return
        }

        if isM1CProbeMode {
            guard let webRoot = Bundle.main.resourceURL?
				.appendingPathComponent("web", isDirectory: true) else {
                failM1C("BUNDLED_M1C_RESOURCE_MISSING")
                return
            }
			
			let htmlURL = webRoot.appendingPathComponent("index-m1c.html")

            guard FileManager.default.fileExists(atPath: htmlURL.path) else {
                failM1C("M1C_ENTRY_FILE_MISSING")
                return
            }

            var isDirectory: ObjCBool = false
            guard FileManager.default.fileExists(atPath: webRoot.path, isDirectory: &isDirectory),
                  isDirectory.boolValue else {
                failM1C("M1C_RESOURCE_DIRECTORY_MISSING")
                return
            }

            print("M1C_HTML_RESOURCE_PATH=\(htmlURL.path)")
            print("M1C_READ_ACCESS_URL=\(webRoot.path)")
            webView.loadFileURL(htmlURL, allowingReadAccessTo: webRoot)
            return
        }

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

    private func startM1CTimeout() {
        timeoutTimer = Timer.scheduledTimer(withTimeInterval: 30.0, repeats: false) {
            [weak self] _ in
            guard let self = self, !self.probeComplete else { return }
            self.failM1C("TIMEOUT_AFTER_30_SECONDS")
        }
    }

    private func startM1CETimeout() {
        timeoutTimer = Timer.scheduledTimer(withTimeInterval: 30.0, repeats: false) {
            [weak self] _ in
            guard let self = self, !self.probeComplete else { return }
            self.failM1CE("TIMEOUT_AFTER_30_SECONDS")
        }
    }

    private func startM1DTimeout() {
        timeoutTimer = Timer.scheduledTimer(withTimeInterval: 30.0, repeats: false) {
            [weak self] _ in
            guard let self = self, !self.probeComplete else { return }
            self.failM1D("TIMEOUT_AFTER_30_SECONDS")
        }
    }

    private func startM2B1Timeout() {
        timeoutTimer = Timer.scheduledTimer(withTimeInterval: 45.0, repeats: false) {
            [weak self] _ in
            guard let self = self, !self.probeComplete else { return }
            self.failM2B1("TIMEOUT_AFTER_45_SECONDS")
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

    private func passM1C() {
        guard isM1CProbeMode, !probeComplete else { return }
        probeComplete = true
        m1CPollingActive = false
        timeoutTimer?.invalidate()
        timeoutTimer = nil
        print("M1C_WKWEBVIEW_PASS")
        print("M1C_APP_NORMAL_EXIT")

        DispatchQueue.main.async {
            self.window?.close()
            NSApp.terminate(nil)
        }
    }

    private func passM1CE() {
        guard isM1CEProbeMode, !probeComplete else { return }
        probeComplete = true
        m1CEPollingActive = false
        timeoutTimer?.invalidate()
        timeoutTimer = nil
        print("M1CE_WKWEBVIEW_PASS")
        print("M1CE_APP_NORMAL_EXIT")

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

    private func failM1C(_ reason: String) {
        guard isM1CProbeMode, !probeComplete else { return }
        probeComplete = true
        m1CPollingActive = false
        timeoutTimer?.invalidate()
        timeoutTimer = nil
        print("M1C_WKWEBVIEW_FAIL")
        print("M1C_FAILURE_PHASE=\(reason)")
        DispatchQueue.main.async {
            self.window?.close()
            exit(1)
        }
    }

    private func failM1CE(_ reason: String) {
        guard isM1CEProbeMode, !probeComplete else { return }
        probeComplete = true
        m1CEPollingActive = false
        timeoutTimer?.invalidate()
        timeoutTimer = nil
        print("M1CE_WKWEBVIEW_FAIL")
        print("M1CE_FAILURE_PHASE=\(reason)")
        DispatchQueue.main.async {
            self.window?.close()
            exit(1)
        }
    }

    private func passM1D() {
        guard isM1DScreenshotProbeMode, !probeComplete else { return }
        guard let screenshotPath = m1DScreenshotPath, !screenshotPath.isEmpty else {
            failM1D("SCREENSHOT_PATH_MISSING")
            return
        }
        guard let window = window, window.isVisible, window.occlusionState.contains(.visible) else {
            failM1D("WINDOW_NOT_VISIBLE")
            return
        }

        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        print("M1D_WINDOW_VISIBLE")
        print("M1D_WINDOW_ON_SCREEN windowNumber=\(window.windowNumber)")

        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { [weak self] in
            guard let self = self, !self.probeComplete else { return }
            self.captureM1DScreenshot(to: screenshotPath)
        }
    }

    private func failM1D(_ reason: String) {
        guard isM1DScreenshotProbeMode, !probeComplete else { return }
        probeComplete = true
        m1DPollingActive = false
        screenshotTimer?.invalidate()
        screenshotTimer = nil
        timeoutTimer?.invalidate()
        timeoutTimer = nil
        screenshotProcess?.terminate()
        screenshotProcess = nil
        print("M1D_WKWEBVIEW_FAIL")
        print("M1D_SCREENSHOT_FAIL")
        print("M1D_FAILURE_PHASE=\(reason)")
        DispatchQueue.main.async {
            self.window?.close()
            exit(1)
        }
    }

    private func passM2B1() {
        guard isM2B1ProductProbeMode, !probeComplete else { return }
        m2B1ReadinessOutcome = "READY"
        beginM2B1DiagnosticFinalization(reason: nil, takeSnapshot: true)
    }

    private func failM2B1(_ reason: String) {
        guard isM2B1ProductProbeMode, !probeComplete else { return }
        m2B1ReadinessOutcome = reason.contains("TIMEOUT") ? "TIMEOUT" : "ERROR"
        beginM2B1DiagnosticFinalization(reason: reason, takeSnapshot: true)
    }

    private func beginM2B1DiagnosticFinalization(reason: String?, takeSnapshot: Bool) {
        guard isM2B1ProductProbeMode, !probeComplete, !m2B1Finalizing else { return }
        m2B1Finalizing = true
        m2B1PollingActive = false
        if let reason {
            m2B1FailureReason = reason
        }
        timeoutTimer?.invalidate()
        timeoutTimer = nil
        screenshotTimer?.invalidate()
        screenshotTimer = nil
        recordM2B1Timeline(
            reason == "TIMEOUT_AFTER_45_SECONDS" ? "readinessTimeoutFinalSnapshot" : "diagnosticFinalizationStarted",
            details: [
                "readinessOutcome": m2B1ReadinessOutcome,
                "failureReason": optionalJSONValue(m2B1FailureReason),
                "unsatisfiedConditions": m2B1LatestReadinessSnapshot["unsatisfiedConditions"] as? [String] ?? [],
                "readiness": m2B1LatestReadinessSnapshot,
            ]
        )
        if takeSnapshot, let webView, let screenshotPath = m2B1ScreenshotPath,
           !screenshotPath.isEmpty, !m2B1SnapshotAttempted {
            takeM2B1DiagnosticSnapshot(webView, to: screenshotPath)
        } else {
            finishM2B1Diagnostic()
        }
    }

    private func takeM2B1DiagnosticSnapshot(_ webView: WKWebView, to path: String) {
        m2B1SnapshotAttempted = true
        let windowVisible = window?.isVisible == true
            && window?.occlusionState.contains(.visible) == true
        m2B1WindowWasVisible = windowVisible
        let snapshotConfiguration = WKSnapshotConfiguration()
        snapshotConfiguration.rect = webView.bounds
        recordM2B1Timeline("diagnosticSnapshotRequested", details: [
            "label": "DIAGNOSTIC_SNAPSHOT",
            "stage": "WKWebView.takeSnapshot",
            "windowVisible": windowVisible,
            "width": webView.bounds.width,
            "height": webView.bounds.height,
        ])
        print("M2B1_DIAGNOSTIC_SNAPSHOT_REQUESTED label=DIAGNOSTIC_SNAPSHOT method=WKWebView.takeSnapshot windowVisible=\(windowVisible) width=\(webView.bounds.width) height=\(webView.bounds.height)")
        webView.takeSnapshot(with: snapshotConfiguration) { [weak self] image, error in
            DispatchQueue.main.async {
                guard let self = self, !self.probeComplete else { return }
                if let error {
                    let nsError = error as NSError
                    self.m2B1SnapshotFailure = [
                        "stage": "WKWebView.takeSnapshot",
                        "errorDomain": nsError.domain,
                        "errorCode": nsError.code,
                        "errorDescription": nsError.localizedDescription,
                    ]
                    self.recordM2B1Timeline("diagnosticSnapshotFailed", details: self.m2B1SnapshotFailure ?? [:])
                    print("M2B1_DIAGNOSTIC_SNAPSHOT_FAILED stage=WKWebView.takeSnapshot errorDomain=\(nsError.domain) errorCode=\(nsError.code) description=\(nsError.localizedDescription)")
                    self.finishM2B1Diagnostic()
                    return
                }
                guard let image else {
                    self.m2B1SnapshotFailure = [
                        "stage": "WKWebView.takeSnapshot",
                        "errorDescription": "WebKit returned no image and no error",
                    ]
                    self.recordM2B1Timeline("diagnosticSnapshotFailed", details: self.m2B1SnapshotFailure ?? [:])
                    print("M2B1_DIAGNOSTIC_SNAPSHOT_FAILED stage=WKWebView.takeSnapshot image=nil error=nil")
                    self.finishM2B1Diagnostic()
                    return
                }
                self.saveM2B1DiagnosticSnapshot(image, to: path)
            }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 5.0) { [weak self] in
            guard let self = self, !self.probeComplete, self.m2B1Finalizing,
                  self.m2B1SnapshotFailure == nil,
                  self.m2B1SnapshotWidth == 0 else { return }
            self.m2B1SnapshotFailure = [
                "stage": "WKWebView.takeSnapshot",
                "errorDescription": "No snapshot callback was observed within 5 seconds",
                "webKitErrorObserved": false,
            ]
            self.recordM2B1Timeline("diagnosticSnapshotCallbackTimeout", details: self.m2B1SnapshotFailure ?? [:])
            print("M2B1_DIAGNOSTIC_SNAPSHOT_FAILED stage=WKWebView.takeSnapshot callbackTimeoutSeconds=5")
            self.finishM2B1Diagnostic()
        }
    }

    private func saveM2B1DiagnosticSnapshot(_ image: NSImage, to path: String) {
        guard let tiff = image.tiffRepresentation,
              let bitmap = NSBitmapImageRep(data: tiff),
              let png = bitmap.representation(using: .png, properties: [:]),
              let decodedPNG = NSBitmapImageRep(data: png) else {
            m2B1SnapshotFailure = [
                "stage": "PNG encoding",
                "errorDescription": "NSImage could not be encoded and decoded as PNG",
                "imageWidthPoints": image.size.width,
                "imageHeightPoints": image.size.height,
            ]
            recordM2B1Timeline("diagnosticSnapshotFailed", details: m2B1SnapshotFailure ?? [:])
            print("M2B1_DIAGNOSTIC_SNAPSHOT_FAILED stage=PNG_ENCODING imageWidthPoints=\(image.size.width) imageHeightPoints=\(image.size.height)")
            finishM2B1Diagnostic()
            return
        }
        m2B1SnapshotWidth = decodedPNG.pixelsWide
        m2B1SnapshotHeight = decodedPNG.pixelsHigh
        do {
            let url = URL(fileURLWithPath: path)
            try FileManager.default.createDirectory(
                at: url.deletingLastPathComponent(),
                withIntermediateDirectories: true
            )
            try png.write(to: url, options: .atomic)
            recordM2B1Timeline("diagnosticSnapshotSaved", details: [
                "label": "DIAGNOSTIC_SNAPSHOT",
                "fileName": url.lastPathComponent,
                "pixelWidth": m2B1SnapshotWidth,
                "pixelHeight": m2B1SnapshotHeight,
                "byteCount": png.count,
            ])
            print("M2B1_DIAGNOSTIC_SNAPSHOT_SAVED label=DIAGNOSTIC_SNAPSHOT fileName=\(url.lastPathComponent) width=\(m2B1SnapshotWidth) height=\(m2B1SnapshotHeight) bytes=\(png.count)")
        } catch {
            let nsError = error as NSError
            m2B1SnapshotFailure = [
                "stage": "PNG file write",
                "errorDomain": nsError.domain,
                "errorCode": nsError.code,
                "errorDescription": nsError.localizedDescription,
                "pixelWidth": m2B1SnapshotWidth,
                "pixelHeight": m2B1SnapshotHeight,
            ]
            recordM2B1Timeline("diagnosticSnapshotFailed", details: m2B1SnapshotFailure ?? [:])
            print("M2B1_DIAGNOSTIC_SNAPSHOT_FAILED stage=PNG_FILE_WRITE errorDomain=\(nsError.domain) errorCode=\(nsError.code) description=\(nsError.localizedDescription) width=\(m2B1SnapshotWidth) height=\(m2B1SnapshotHeight)")
        }
        finishM2B1Diagnostic()
    }

    private func finishM2B1Diagnostic() {
        guard !probeComplete else { return }
        let window = self.window
        m2B1WindowWasVisible = window?.isVisible == true
            && window?.occlusionState.contains(.visible) == true
        let timelineWritten = recordM2B1Timeline("diagnosticFinalized", details: [
            "readinessOutcome": m2B1ReadinessOutcome,
            "failureReason": optionalJSONValue(m2B1FailureReason),
            "snapshotAttempted": m2B1SnapshotAttempted,
            "snapshotWidth": m2B1SnapshotWidth,
            "snapshotHeight": m2B1SnapshotHeight,
        ])
        let resultWritten = writeM2B1Result(status: timelineWritten
            ? "M2B1_GUI_DIAGNOSTIC_COMPLETE"
            : "M2B1_GUI_DIAGNOSTIC_INCOMPLETE")
        probeComplete = true
        print("M2B1_GUI_DIAGNOSTIC_STATUS=\(resultWritten && timelineWritten ? "M2B1_GUI_DIAGNOSTIC_COMPLETE" : "M2B1_GUI_DIAGNOSTIC_INCOMPLETE")")
        print("M2B1_READINESS_OUTCOME=\(m2B1ReadinessOutcome)")
        print("M2B1_UNSATISFIED_CONDITIONS=\((m2B1LatestReadinessSnapshot["unsatisfiedConditions"] as? [String] ?? []).joined(separator: ","))")
        DispatchQueue.main.async {
            self.window?.close()
            if resultWritten && timelineWritten {
                NSApp.terminate(nil)
            } else {
                exit(1)
            }
        }
    }

    @discardableResult
    private func recordM2B1Timeline(_ event: String, details: [String: Any]) -> Bool {
        guard let timelinePath = m2B1TimelinePath, !timelinePath.isEmpty else { return false }
        var record = details
        record["timestamp"] = ISO8601DateFormatter().string(from: Date())
        record["event"] = event
        guard JSONSerialization.isValidJSONObject(record),
              let data = try? JSONSerialization.data(withJSONObject: record, options: [.sortedKeys]),
              let line = String(data: data, encoding: .utf8) else { return false }
        do {
            let url = URL(fileURLWithPath: timelinePath)
            try FileManager.default.createDirectory(
                at: url.deletingLastPathComponent(),
                withIntermediateDirectories: true
            )
            if !FileManager.default.fileExists(atPath: timelinePath) {
                FileManager.default.createFile(atPath: timelinePath, contents: nil)
            }
            let handle = try FileHandle(forWritingTo: url)
            defer { try? handle.close() }
            try handle.seekToEnd()
            try handle.write(contentsOf: Data((line + "\n").utf8))
            return true
        } catch {
            print("M2B1_TIMELINE_WRITE_FAILED errorDomain=\((error as NSError).domain) errorCode=\((error as NSError).code)")
            return false
        }
    }

    private func writeM2B1Result(status: String) -> Bool {
        guard let resultPath = m2B1ResultPath, !resultPath.isEmpty else { return false }
        let window = self.window
        let resourceStates = schemeHandler?.diagnosticSnapshot() ?? []
        let resourcePaths = resourceStates.map { $0["relativePath"] ?? "" }
        let handlerDeliveredSQLite = resourceStates.contains {
            ($0["resourceType"] == "sqlite") && ($0["status"] == "finished")
        }
        let handlerDeliveredWasm = resourceStates.contains {
            ($0["resourceType"] == "wasm") && ($0["status"] == "finished")
        }
        var result: [String: Any] = [
            "schemaVersion": 1,
            "status": status,
            "guiPass": false,
            "run": [
                "id": optionalJSONValue(ProcessInfo.processInfo.environment["GITHUB_RUN_ID"]),
                "commitSha": optionalJSONValue(ProcessInfo.processInfo.environment["GITHUB_SHA"]),
                "branch": optionalJSONValue(ProcessInfo.processInfo.environment["GITHUB_REF_NAME"]),
            ],
            "page": "brm-local://app/index.html",
            "diagnosticSnapshotLabel": "DIAGNOSTIC_SNAPSHOT",
            "screenshotMethod": "WKWebView.takeSnapshot",
            "guiSessionAvailable": ProcessInfo.processInfo.environment["BRM_GUI_SESSION_AVAILABLE"] == "true",
            "appKitStarted": m2B1AppKitStarted,
            "windowCreated": window != nil,
            "windowVisible": m2B1WindowWasVisible,
            "window": [
                "visible": window?.isVisible ?? false,
                "occlusionVisible": window?.occlusionState.contains(.visible) ?? false,
                "width": window?.frame.width ?? 0,
                "height": window?.frame.height ?? 0,
                "windowNumber": window?.windowNumber ?? 0,
            ],
            "webViewCreated": webView != nil,
            "navigationStarted": m2B1NavigationStarted,
            "navigationDidFinish": navigationFinished,
            "documentReadyState": m2B1DocumentReadyState ?? "not-ready",
            "documentURL": m2B1DocumentURL ?? "not-ready",
            "javascriptReady": m2B1JavaScriptReady,
            "cssLoaded": m2B1CssReady,
            "keyResourcesLoaded": m2B1KeyResourcesLoaded,
            "externalRequestsBlocked": m2B1ContentRuleInstalled,
            "externalNavigationAttempts": m2B1ExternalNavigationAttempts.count,
            "pageReady": m2B1PageReady,
            "profile": "WKWebsiteDataStore.nonPersistent",
            "nativeUIAutomation": "not-used",
            "interactions": "not-tested-homepage-only",
            "readinessOutcome": m2B1ReadinessOutcome,
            "readiness": m2B1LatestReadinessSnapshot,
            "unsatisfiedConditions": (m2B1LatestReadinessSnapshot["unsatisfiedConditions"] as? [String]) ?? [],
            "handlerResources": resourceStates,
            "handlerResourcePaths": resourcePaths,
            "handlerDeliveredSQLite": handlerDeliveredSQLite,
            "handlerDeliveredWasm": handlerDeliveredWasm,
            "sqliteResourceRequested": resourcePaths.contains { $0.lowercased().hasSuffix(".sqlite") || $0.lowercased().hasSuffix(".db") },
            "wasmResourceRequested": resourcePaths.contains { $0.lowercased().hasSuffix(".wasm") },
            "databaseInitializationErrorVisible": m2B1LatestReadinessSnapshot["databaseInitializationErrorVisible"] as? Bool ?? false,
            "snapshotWidth": m2B1SnapshotWidth,
            "snapshotHeight": m2B1SnapshotHeight,
            "snapshotAttempted": m2B1SnapshotAttempted,
            "snapshotStatus": m2B1SnapshotFailure == nil
                ? (m2B1SnapshotWidth > 0 && m2B1SnapshotHeight > 0 ? "SAVED" : "NOT_SAVED")
                : "FAILED",
        ]
        if let failureReason = m2B1FailureReason {
            result["failureReason"] = failureReason
        }
        if let snapshotFailure = m2B1SnapshotFailure {
            result["snapshotFailure"] = snapshotFailure
        }
        if let javaScriptError = m2B1JavaScriptEvaluationError {
            result["javaScriptEvaluationError"] = javaScriptError
        }
        if let screenshotPath = m2B1ScreenshotPath {
            result["screenshotFileName"] = URL(fileURLWithPath: screenshotPath).lastPathComponent
        }
        if let lfsStatePath = m2B1LfsStatePath,
           let lfsData = try? Data(contentsOf: URL(fileURLWithPath: lfsStatePath)),
           let lfsState = try? JSONSerialization.jsonObject(with: lfsData) {
            result["lfsAndAssetState"] = lfsState
        } else {
            result["lfsAndAssetState"] = NSNull()
        }
        do {
            let data = try JSONSerialization.data(
                withJSONObject: result,
                options: [.prettyPrinted, .sortedKeys]
            )
            let resultURL = URL(fileURLWithPath: resultPath)
            try FileManager.default.createDirectory(
                at: resultURL.deletingLastPathComponent(),
                withIntermediateDirectories: true
            )
            try data.write(to: resultURL, options: .atomic)
            print("M2B1_RESULT_JSON_CREATED=\(resultURL.lastPathComponent)")
            return true
        } catch {
            print("M2B1_RESULT_JSON_WRITE_FAILED=\(error.localizedDescription)")
            return false
        }
    }

    private func optionalJSONValue(_ value: String?) -> Any {
        guard let value else { return NSNull() }
        return value
    }

    private func pngUInt32(from data: Data, at offset: Int) -> UInt32? {
        guard offset >= 0, offset + 4 <= data.count else { return nil }
        return (UInt32(data[offset]) << 24)
            | (UInt32(data[offset + 1]) << 16)
            | (UInt32(data[offset + 2]) << 8)
            | UInt32(data[offset + 3])
    }

    private func captureM1DScreenshot(to screenshotPath: String) {
        guard let window = window, window.isVisible, window.occlusionState.contains(.visible) else {
            failM1D("WINDOW_NOT_VISIBLE_BEFORE_CAPTURE")
            return
        }

        let screenshotURL = URL(fileURLWithPath: screenshotPath)
        let directory = screenshotURL.deletingLastPathComponent()
        do {
            try FileManager.default.createDirectory(
                at: directory,
                withIntermediateDirectories: true
            )
        } catch {
            failM1D("SCREENSHOT_DIRECTORY_CREATE_FAILED")
            return
        }

        try? FileManager.default.removeItem(at: screenshotURL)

        let capture = Process()
        capture.executableURL = URL(fileURLWithPath: "/usr/sbin/screencapture")
        capture.arguments = [
            "-x",
            "-l",
            String(window.windowNumber),
            screenshotPath
        ]

        screenshotProcess = capture
        screenshotTimer = Timer.scheduledTimer(withTimeInterval: 10.0, repeats: false) {
            [weak self] _ in
            guard let self = self, !self.probeComplete else { return }
            self.failM1D("SCREENSHOT_CAPTURE_TIMEOUT_10_SECONDS")
        }

        capture.terminationHandler = { [weak self] process in
            DispatchQueue.main.async {
                guard let self = self, !self.probeComplete else { return }
                self.screenshotTimer?.invalidate()
                self.screenshotTimer = nil
                self.screenshotProcess = nil

                guard process.terminationStatus == 0 else {
                    self.failM1D("SCREENCAPTURE_EXIT_CODE_\(process.terminationStatus)")
                    return
                }

                guard let attributes = try? FileManager.default.attributesOfItem(
                    atPath: screenshotPath
                ), let size = attributes[.size] as? NSNumber, size.int64Value > 8 else {
                    self.failM1D("SCREENSHOT_FILE_EMPTY")
                    return
                }

                guard let data = try? Data(contentsOf: screenshotURL, options: .mappedIfSafe),
                      data.count >= 24,
                      Array(data.prefix(8)) == [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A],
                      data[12] == 0x49,
                      data[13] == 0x48,
                      data[14] == 0x44,
                      data[15] == 0x52 else {
                    self.failM1D("SCREENSHOT_NOT_VALID_PNG")
                    return
                }

                guard let width = self.pngUInt32(from: data, at: 16),
                      let height = self.pngUInt32(from: data, at: 20) else {
                    self.failM1D("SCREENSHOT_INVALID_PNG_HEADER")
                    return
                }
                guard width > 0, height > 0 else {
                    self.failM1D("SCREENSHOT_INVALID_PNG_DIMENSIONS")
                    return
                }

                print("M1D_SCREENSHOT_CREATED")
                print("M1D_SCREENSHOT_SIZE_BYTES=\(data.count)")
                print("M1D_SCREENSHOT_PNG_VALID width=\(width) height=\(height)")

                self.probeComplete = true
                self.timeoutTimer?.invalidate()
                self.timeoutTimer = nil
                print("M1D_JS_BUNDLE_LOADED")
                print("M1D_REACT_MOUNTED")
                print("M1D_CSS_LOADED")
                print("M1D_WKWEBVIEW_PASS")
                print("M1D_PROBE_SUCCESS")
                print("M1D_APP_NORMAL_EXIT")

                DispatchQueue.main.async {
                    self.window?.close()
                    NSApp.terminate(nil)
                }
            }
        }

        do {
            try capture.run()
        } catch {
            screenshotTimer?.invalidate()
            screenshotTimer = nil
            screenshotProcess = nil
            failM1D("SCREENCAPTURE_NOT_AVAILABLE")
        }
    }

    private func startM2B1Polling(in webView: WKWebView) {
        guard isM2B1ProductProbeMode, !probeComplete, !m2B1PollingActive else { return }
        m2B1PollingActive = true
        scheduleM2B1Poll(in: webView)
    }

    private func scheduleM2B1Poll(in webView: WKWebView) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { [weak self, weak webView] in
            guard let self = self,
                  let webView = webView,
                  self.isM2B1ProductProbeMode,
                  !self.probeComplete,
                  !self.m2B1Finalizing,
                  self.m2B1PollingActive else { return }
            let script = """
              const root = document.getElementById('root');
              const pageReady = document.readyState === 'complete';
              const mounted = !!root && root.childElementCount > 0;
              const visibleText = root ? (root.innerText || '').trim() : '';
              const textLength = visibleText.length;
              const navigation = document.querySelector('.workspace-primary-nav');
              const leftPane = document.querySelector('#left-scripture-pane');
              const rightPane = document.querySelector('#right-scripture-pane');
              const leftWork = document.querySelector('select[aria-label="Left Work"]');
              const rightWork = document.querySelector('select[aria-label="Right Work"]');
              const leftChapter = document.querySelector('select[aria-label="Left Chapter"]');
              const rightChapter = document.querySelector('select[aria-label="Right Chapter"]');
              const leftVerseCount = leftPane
                ? leftPane.querySelectorAll('.verses [data-verse-number]').length
                : 0;
              const rightVerseCount = rightPane
                ? rightPane.querySelectorAll('.verses [data-verse-number]').length
                : 0;
              const major = document.querySelector('.comparison-header');
              const navigationRect = navigation ? navigation.getBoundingClientRect() : null;
              const navigationVisible = !!navigation && !!navigationRect
                && navigationRect.width > 0 && navigationRect.height > 0
                && navigation.querySelectorAll('button').length >= 2;
              const scriptureReady = !!leftPane && !!rightPane
                && !!leftWork && leftWork.value === 'CUVS'
                && !!rightWork && rightWork.value === 'KJV'
                && !!leftChapter && !!rightChapter
                && leftVerseCount > 0 && rightVerseCount > 0;
              const rootStyle = root ? getComputedStyle(root) : null;
              const rootRect = root ? root.getBoundingClientRect() : null;
              const reactRootVisible = !!root && !!rootStyle && !!rootRect
                && rootRect.width > 0 && rootRect.height > 0
                && rootStyle.display !== 'none'
                && rootStyle.visibility !== 'hidden'
                && Number(rootStyle.opacity) > 0;
              const stylesheet = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
                .find((link) => !!link.sheet);
              const cssReady = !!stylesheet
                && getComputedStyle(document.documentElement).length > 0
                && getComputedStyle(document.body).length > 0;
              const scripts = Array.from(document.querySelectorAll('script[src]'));
              const jsReady = scripts.length > 0
                && scripts.every((script) => {
                  const entries = performance.getEntriesByType('resource')
                    .filter((entry) => entry.name === script.src);
                  return entries.length > 0;
                });
              const errors = Array.isArray(window.__M2B1_JS_ERRORS)
                ? window.__M2B1_JS_ERRORS
                : [];
              const resourceFailures = Array.isArray(window.__M2B1_RESOURCE_FAILURES)
                ? window.__M2B1_RESOURCE_FAILURES
                : [];
              const consoleErrors = Array.isArray(window.__M2B1_CONSOLE_ERRORS)
                ? window.__M2B1_CONSOLE_ERRORS
                : [];
              const networkAttempts = Array.isArray(window.__M2B1_NETWORK_ATTEMPTS)
                ? window.__M2B1_NETWORK_ATTEMPTS
                : [];
              const resourceEntries = performance.getEntriesByType('resource')
                .map((entry) => {
                  try {
                    return new URL(entry.name, document.URL).pathname;
                  } catch (_) {
                    return '';
                  }
                })
                .filter(Boolean);
              const sqliteResources = resourceEntries.filter((path) => /\.(sqlite|db)$/i.test(path));
              const wasmResources = resourceEntries.filter((path) => /\.wasm$/i.test(path));
              const keyResourcesLoaded = scriptureReady && cssReady && jsReady
                && errors.length === 0 && resourceFailures.length === 0;
              const databaseInitializationErrorVisible =
                /(?:database|sqlite|wasm).{0,40}(?:fail|error)|(?:fail|error).{0,40}(?:database|sqlite|wasm)/i
                  .test(visibleText);
              const unsatisfiedConditions = [];
              if (!pageReady) unsatisfiedConditions.push('pageReady');
              if (!navigationVisible) unsatisfiedConditions.push('navigationVisible');
              if (!scriptureReady) unsatisfiedConditions.push('scriptureReady');
              if (!jsReady) unsatisfiedConditions.push('jsReady');
              if (!cssReady) unsatisfiedConditions.push('cssReady');
              if (!reactRootVisible) unsatisfiedConditions.push('reactRootVisible');
              if (textLength < 20) unsatisfiedConditions.push('visibleTextLength>=20');
              if (!major) unsatisfiedConditions.push('comparisonHeader');
              if (!keyResourcesLoaded) unsatisfiedConditions.push('keyResourcesLoaded');
              if (errors.length > 0) unsatisfiedConditions.push('javascriptErrorCount=0');
              if (consoleErrors.length > 0) unsatisfiedConditions.push('consoleErrorCount=0');
              if (resourceFailures.length > 0) unsatisfiedConditions.push('resourceFailureCount=0');
              if (networkAttempts.length > 0) unsatisfiedConditions.push('externalNetworkAttemptCount=0');
              const snapshot = {
                pageReady,
                navigationVisible,
                scriptureReady,
                jsReady,
                cssReady,
                keyResourcesLoaded,
                reactRootExists: !!root,
                reactRootMounted: mounted,
                reactRootVisible,
                comparisonHeaderExists: !!major,
                visibleTextLength: textLength,
                leftPaneExists: !!leftPane,
                rightPaneExists: !!rightPane,
                cuvsVisible: /CUVS/i.test(visibleText),
                kjvVisible: /KJV/i.test(visibleText),
                leftWork: leftWork ? leftWork.value : null,
                rightWork: rightWork ? rightWork.value : null,
                leftChapter: leftChapter ? leftChapter.value : null,
                rightChapter: rightChapter ? rightChapter.value : null,
                leftChapterSelectionExists: !!leftChapter,
                rightChapterSelectionExists: !!rightChapter,
                leftVerseCount,
                rightVerseCount,
                javascriptErrorCount: errors.length,
                consoleErrorCount: consoleErrors.length,
                resourceFailureCount: resourceFailures.length,
                externalNetworkAttemptCount: networkAttempts.length,
                sqliteResources,
                wasmResources,
                sqliteResourceRequested: sqliteResources.length > 0,
                wasmResourceRequested: wasmResources.length > 0,
                databaseInitializationErrorVisible,
                unsatisfiedConditions,
                documentReadyState: document.readyState,
                documentURL: document.URL
              };
              snapshot.status = unsatisfiedConditions.length === 0 ? 'ready'
                : (errors.length || consoleErrors.length || resourceFailures.length || networkAttempts.length)
                  ? 'error'
                  : 'pending';
              return JSON.stringify(snapshot);
            """
            webView.callAsyncJavaScript(
                script,
                arguments: [:],
                in: nil,
                in: .page
            ) { [weak self] result in
                guard let self = self, !self.probeComplete, !self.m2B1Finalizing else { return }
                let value: Any
                switch result {
                case .failure(let error):
                    let nsError = error as NSError
                    self.m2B1JavaScriptEvaluationError = "\(nsError.domain):\(nsError.code)"
                    print("M2B1_JS_EVALUATION_ERROR domain=\(nsError.domain) code=\(nsError.code)")
                    self.failM2B1("JS_EVALUATION_ERROR")
                    return
                case .success(let result):
                    value = result
                }
                guard let text = value as? String,
                      let data = text.data(using: .utf8),
                      let values = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let status = values["status"] as? String else {
                    self.failM2B1("M2B1_POLL_RESULT_INVALID")
                    return
                }
                self.m2B1LatestReadinessSnapshot = values
                self.m2B1Readiness = values
                self.m2B1DocumentReadyState = values["documentReadyState"] as? String
                self.m2B1DocumentURL = values["documentURL"] as? String
                self.m2B1VisibleTextLength = values["visibleTextLength"] as? Int ?? 0
                self.m2B1JavaScriptReady = values["jsReady"] as? Bool == true
                self.m2B1CssReady = values["cssReady"] as? Bool == true
                self.m2B1KeyResourcesLoaded = values["keyResourcesLoaded"] as? Bool == true
                self.m2B1PageReady = values["pageReady"] as? Bool == true
                self.m2B1WindowWasVisible = self.window?.isVisible == true
                    && self.window?.occlusionState.contains(.visible) == true
                self.recordM2B1Readiness(values)
                if status == "pending" {
                    self.scheduleM2B1Poll(in: webView)
                    return
                }
                if status == "error" {
                    print("M2B1_RUNTIME_ERROR_COUNTS js=\(values["javascriptErrorCount"] as? Int ?? 0) console=\(values["consoleErrorCount"] as? Int ?? 0) resource=\(values["resourceFailureCount"] as? Int ?? 0) externalNetwork=\(values["externalNetworkAttemptCount"] as? Int ?? 0)")
                    self.failM2B1("JS_RESOURCE_OR_EXTERNAL_REQUEST_FAILURE")
                    return
                }
                guard status == "ready",
                      values["documentURL"] as? String == "brm-local://app/index.html" else {
                    self.failM2B1("M2B1_READY_ASSERTION_FAILED")
                    return
                }
                self.m2B1ReadinessOutcome = "READY"
                print("M2B1_READINESS_SNAPSHOT pageReady=true navigationVisible=true scriptureReady=true jsReady=true cssReady=true keyResourcesLoaded=true visibleTextLength=\(self.m2B1VisibleTextLength) cuvsVerses=\(values["leftVerseCount"] as? Int ?? 0) kjvVerses=\(values["rightVerseCount"] as? Int ?? 0)")
                self.passM2B1()
            }
        }
    }

    private func recordM2B1Readiness(_ values: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: values, options: [.sortedKeys]),
              let fingerprint = String(data: data, encoding: .utf8) else { return }
        let now = Date()
        let changed = fingerprint != m2B1LastReadinessFingerprint
        let summaryDue = now.timeIntervalSince(m2B1LastReadinessSummaryAt) >= 5
        guard changed || summaryDue else { return }
        m2B1LastReadinessFingerprint = fingerprint
        m2B1LastReadinessSummaryAt = now
        let event = changed ? "readinessStateChanged" : "readinessFiveSecondSummary"
        recordM2B1Timeline(event, details: ["readiness": values])
        print("M2B1_READINESS_\(changed ? "STATE_CHANGE" : "SUMMARY") \(fingerprint)")
    }

    private func startM1CEPolling(in webView: WKWebView) {
        guard isM1CEProbeMode, !probeComplete, !m1CEPollingActive else { return }
        m1CEPollingActive = true
        scheduleM1CEPoll(in: webView)
    }

    private func startM1DPolling(in webView: WKWebView) {
        guard isM1DScreenshotProbeMode, !probeComplete, !m1DPollingActive else { return }
        m1DPollingActive = true
        scheduleM1DPoll(in: webView)
    }

    private func scheduleM1DPoll(in webView: WKWebView) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { [weak self, weak webView] in
            guard let self = self,
                  let webView = webView,
                  self.isM1DScreenshotProbeMode,
                  !self.probeComplete,
                  self.m1DPollingActive else { return }

            let script = """
            (() => {
              try {
                const root = document.getElementById('root');
                const mounted = document.getElementById('m1c-react-mounted');
                const jsStatus = document.getElementById('m1c-js-status');
                const cssStatus = document.getElementById('m1c-css-status');
                if (!root || !mounted || !jsStatus || !cssStatus ||
                    window.__M1C_JS_READY !== true ||
                    window.__M1C_REACT_READY !== true) {
                  return JSON.stringify({
                    status: 'pending',
                    documentReadyState: document.readyState,
                    documentURL: document.URL
                  });
                }
                const jsStyle = getComputedStyle(mounted);
                return JSON.stringify({
                  status: 'ready',
                  documentReadyState: document.readyState,
                  documentURL: document.URL,
                  reactText: mounted.textContent,
                  jsText: jsStatus.textContent,
                  cssText: cssStatus.textContent,
                  cssDisplay: jsStyle.display,
                  cssBackground: jsStyle.backgroundColor,
                  runtimeErrors: Array.isArray(window.__M1C_DIAGNOSTIC_ERRORS)
                    ? window.__M1C_DIAGNOSTIC_ERRORS
                    : []
                });
              } catch (error) {
                return JSON.stringify({
                  status: 'error',
                  error: error && error.message ? error.message : String(error)
                });
              }
            })()
            """

            webView.evaluateJavaScript(script) { [weak self, weak webView] result, error in
                guard let self = self,
                      let webView = webView,
                      self.isM1DScreenshotProbeMode,
                      !self.probeComplete,
                      self.m1DPollingActive else { return }

                if let error = error {
                    print("M1D_DIAG_JS_EVALUATION_ERROR=\(error.localizedDescription)")
                    self.failM1D("JS_EVALUATION_ERROR")
                    return
                }

                guard let json = result as? String,
                      let data = json.data(using: .utf8),
                      let values = try? JSONSerialization.jsonObject(
                        with: data,
                        options: []
                      ) as? [String: Any],
                      let status = values["status"] as? String else {
                    self.failM1D("M1D_POLL_RESULT_NOT_JSON_OBJECT")
                    return
                }

                switch status {
                case "pending":
                    if let documentURL = values["documentURL"] as? String {
                        print("M1D_DIAG_PENDING documentURL=\(documentURL)")
                    }
                    self.scheduleM1DPoll(in: webView)

                case "error":
                    let reason = values["error"] as? String ?? "JS_POLL_ERROR"
                    print("M1D_DIAG_JS_POLL_ERROR=\(reason)")
                    self.failM1D("JS_POLL_ERROR")

                case "ready":
                    guard let reactText = values["reactText"] as? String,
                          let jsText = values["jsText"] as? String,
                          let cssText = values["cssText"] as? String,
                          let cssDisplay = values["cssDisplay"] as? String,
                          let cssBackground = values["cssBackground"] as? String,
                          let documentURL = values["documentURL"] as? String,
                          let documentReadyState = values["documentReadyState"] as? String else {
                        self.failM1D("M1D_READY_FIELDS_MISSING")
                        return
                    }

                    guard documentReadyState == "complete" else {
                        self.failM1D("DOCUMENT_NOT_COMPLETE")
                        return
                    }
                    guard documentURL.hasPrefix("brm-local://app/") else {
                        self.failM1D("M1D_UNEXPECTED_DOCUMENT_URL")
                        return
                    }
                    guard reactText == "BRM-M1C-REACT-READY" else {
                        self.failM1D("REACT_MOUNT_NOT_READY")
                        return
                    }
                    guard jsText == "BRM-M1C-JS-READY" else {
                        self.failM1D("JS_BUNDLE_NOT_READY")
                        return
                    }
                    guard cssText == "BRM-M1C-CSS-READY",
                          cssDisplay == "block",
                          cssBackground == "rgb(19, 78, 74)" else {
                        self.failM1D("CSS_NOT_APPLIED")
                        return
                    }
                    print("M1D_DOCUMENT_READY_STATE=\(documentReadyState)")
                    print("M1D_DOCUMENT_URL=\(documentURL)")
                    print("M1D_JS_BUNDLE_LOADED")
                    print("M1D_REACT_MOUNTED")
                    print("M1D_CSS_LOADED")
                    self.passM1D()

                default:
                    self.failM1D("M1D_POLL_STATUS_INVALID")
                }
            }
        }
    }

    private func scheduleM1CEPoll(in webView: WKWebView) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { [weak self, weak webView] in
            guard let self = self,
                  let webView = webView,
                  self.isM1CEProbeMode,
                  !self.probeComplete,
                  self.m1CEPollingActive else { return }

            let script = """
            (() => {
              try {
                const root = document.getElementById('root');
                const mounted = document.getElementById('m1c-react-mounted');
                const jsStatus = document.getElementById('m1c-js-status');
                const cssStatus = document.getElementById('m1c-css-status');
                if (!root || !mounted || !jsStatus || !cssStatus ||
                    window.__M1C_JS_READY !== true ||
                    window.__M1C_REACT_READY !== true) {
                  return JSON.stringify({
                    status: 'pending',
                    documentReadyState: document.readyState,
                    documentURL: document.URL
                  });
                }
                const jsStyle = getComputedStyle(mounted);
                return JSON.stringify({
                  status: 'ready',
                  documentReadyState: document.readyState,
                  documentURL: document.URL,
                  reactText: mounted.textContent,
                  jsText: jsStatus.textContent,
                  cssText: cssStatus.textContent,
                  cssDisplay: jsStyle.display,
                  cssBackground: jsStyle.backgroundColor,
                  runtimeErrors: Array.isArray(window.__M1C_DIAGNOSTIC_ERRORS)
                    ? window.__M1C_DIAGNOSTIC_ERRORS
                    : []
                });
              } catch (error) {
                return JSON.stringify({
                  status: 'error',
                  error: error && error.message ? error.message : String(error)
                });
              }
            })()
            """

            webView.evaluateJavaScript(script) { [weak self, weak webView] result, error in
                guard let self = self,
                      let webView = webView,
                      self.isM1CEProbeMode,
                      !self.probeComplete,
                      self.m1CEPollingActive else { return }

                if let error = error {
                    print("M1CE_DIAG_JS_EVALUATION_ERROR=\(error.localizedDescription)")
                    self.failM1CE("JS_EVALUATION_ERROR")
                    return
                }

                guard let json = result as? String,
                      let data = json.data(using: .utf8),
                      let values = try? JSONSerialization.jsonObject(
                        with: data,
                        options: []
                      ) as? [String: Any],
                      let status = values["status"] as? String else {
                    self.failM1CE("M1CE_POLL_RESULT_NOT_JSON_OBJECT")
                    return
                }

                switch status {
                case "pending":
                    if let documentURL = values["documentURL"] as? String {
                        print("M1CE_DIAG_PENDING documentURL=\(documentURL)")
                    }
                    self.scheduleM1CEPoll(in: webView)

                case "error":
                    let reason = values["error"] as? String ?? "JS_POLL_ERROR"
                    print("M1CE_DIAG_JS_POLL_ERROR=\(reason)")
                    self.failM1CE("JS_POLL_ERROR")

                case "ready":
                    guard let reactText = values["reactText"] as? String,
                          let jsText = values["jsText"] as? String,
                          let cssText = values["cssText"] as? String,
                          let cssDisplay = values["cssDisplay"] as? String,
                          let cssBackground = values["cssBackground"] as? String,
                          let documentURL = values["documentURL"] as? String else {
                        self.failM1CE("M1CE_READY_FIELDS_MISSING")
                        return
                    }

                    guard documentURL.hasPrefix("brm-local://app/") else {
                        self.failM1CE("M1CE_UNEXPECTED_DOCUMENT_URL")
                        return
                    }
                    guard reactText == "BRM-M1C-REACT-READY" else {
                        self.failM1CE("REACT_MOUNT_NOT_READY")
                        return
                    }
                    guard jsText == "BRM-M1C-JS-READY" else {
                        self.failM1CE("JS_BUNDLE_NOT_READY")
                        return
                    }
                    guard cssText == "BRM-M1C-CSS-READY",
                          cssDisplay == "block",
                          cssBackground == "rgb(19, 78, 74)" else {
                        self.failM1CE("CSS_NOT_APPLIED")
                        return
                    }

                    print("M1CE_JS_BUNDLE_LOADED")
                    print("M1CE_REACT_MOUNTED")
                    print("M1CE_CSS_LOADED")
                    self.passM1CE()

                default:
                    self.failM1CE("M1CE_POLL_STATUS_INVALID")
                }
            }
        }
    }

    private func startM1CPolling(in webView: WKWebView) {
        guard isM1CProbeMode, !probeComplete, !m1CPollingActive else { return }
        m1CPollingActive = true
        m1CDiagnosticStartTime = Date()
        m1CDiagnosticSnapshotPhases.removeAll()
        scheduleM1CPoll(in: webView)
    }

    private func printM1CDiagnosticSnapshot(
        values: [String: Any],
        elapsedSeconds: TimeInterval
    ) {
        let phase: String
        if elapsedSeconds < 1.0 {
            phase = "first"
        } else if elapsedSeconds < 10.0 {
            phase = "5s"
        } else if elapsedSeconds < 20.0 {
            phase = "15s"
        } else {
            phase = "28s"
        }

        guard m1CDiagnosticSnapshotPhases.insert(phase).inserted else { return }

        let snapshot = values["snapshot"] as? [String: Any] ?? [:]
        let documentReadyState = snapshot["documentReadyState"] as? String ?? "unknown"
        let documentURL = snapshot["documentURL"] as? String ?? "unknown"
        let documentBaseURI = snapshot["documentBaseURI"] as? String ?? "unknown"
        let htmlClassicMarker = snapshot["htmlClassicMarker"] as? Bool ?? false
        let moduleReadyMarker = snapshot["moduleReadyMarker"] as? Bool ?? false
        let reactReadyMarker = snapshot["reactReadyMarker"] as? Bool ?? false
        let rootExists = snapshot["rootExists"] as? Bool ?? false
        let moduleScriptSrc = snapshot["moduleScriptSrc"] as? String ?? ""
        let cssLinkHref = snapshot["cssLinkHref"] as? String ?? ""
        let styleSheetsCount = snapshot["styleSheetsCount"] as? Int ?? -1

        print(
            "M1C_DIAG_SNAPSHOT phase=\(phase) " +
            "document.readyState=\(documentReadyState) " +
            "document.URL=\(documentURL) " +
            "document.baseURI=\(documentBaseURI) " +
            "htmlClassicMarker=\(htmlClassicMarker) " +
            "moduleReadyMarker=\(moduleReadyMarker) " +
            "reactReadyMarker=\(reactReadyMarker) " +
            "rootExists=\(rootExists) " +
            "moduleScriptSrc=\(moduleScriptSrc) " +
            "cssLinkHref=\(cssLinkHref) " +
            "document.styleSheets=\(styleSheetsCount)"
        )

        if let runtimeErrors = snapshot["runtimeErrors"] as? [String],
           !runtimeErrors.isEmpty {
            for runtimeError in runtimeErrors {
                print("M1C_DIAG_RUNTIME_ERROR=\(runtimeError)")
            }
        }
    }

    private func scheduleM1CPoll(in webView: WKWebView) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { [weak self, weak webView] in
            guard let self = self,
                  let webView = webView,
                  self.isM1CProbeMode,
                  !self.probeComplete,
                  self.m1CPollingActive else { return }

            let script = """
            (() => {
              try {
                const root = document.getElementById('root');
                const mounted = document.getElementById('m1c-react-mounted');
                const jsStatus = document.getElementById('m1c-js-status');
                const cssStatus = document.getElementById('m1c-css-status');
                const moduleScript =
                  document.querySelector('script[type="module"][src="/src/m1c-probe/main.tsx"]') ||
                  document.querySelector('script[type="module"]');
                const cssLink = document.querySelector('link[rel="stylesheet"]');
                const htmlClassicMarker =
                  window.__M1C_HTML_SCRIPT_READY === true &&
                  document.documentElement.dataset.m1cHtmlClassic ===
                    'BRM-M1C-HTML-CLASSIC-RAN';
                const snapshot = {
                  documentReadyState: document.readyState,
                  documentURL: document.URL,
                  documentBaseURI: document.baseURI,
                  htmlClassicMarker,
                  moduleReadyMarker:
                    window.__M1C_MODULE_READY === true ||
                    window.__M1C_JS_READY === true,
                  reactReadyMarker: window.__M1C_REACT_READY === true,
                  rootExists: root !== null,
                  moduleScriptSrc: moduleScript?.getAttribute('src') || '',
                  cssLinkHref: cssLink?.getAttribute('href') || '',
                  styleSheetsCount: document.styleSheets.length,
                  runtimeErrors: Array.isArray(window.__M1C_DIAGNOSTIC_ERRORS)
                    ? window.__M1C_DIAGNOSTIC_ERRORS
                    : []
                };

                if (!root || !mounted || !jsStatus || !cssStatus ||
                    window.__M1C_JS_READY !== true ||
                    window.__M1C_REACT_READY !== true) {
                  return JSON.stringify({
                    status: 'pending',
                    snapshot
                  });
                }

                const jsStyle = getComputedStyle(mounted);
                return JSON.stringify({
                  status: 'ready',
                  snapshot,
                  jsReady: window.__M1C_JS_READY,
                  reactReady: window.__M1C_REACT_READY,
                  reactText: mounted.textContent,
                  jsText: jsStatus.textContent,
                  cssText: cssStatus.textContent,
                  cssDisplay: jsStyle.display,
                  cssBackground: jsStyle.backgroundColor
                });
              } catch (error) {
                const moduleScript =
                  document.querySelector('script[type="module"]');
                const cssLink = document.querySelector('link[rel="stylesheet"]');
                const root = document.getElementById('root');
                return JSON.stringify({
                  status: 'error',
                  error: error && error.message ? error.message : String(error),
                  snapshot: {
                    documentReadyState: document.readyState,
                    documentURL: document.URL,
                    documentBaseURI: document.baseURI,
                    htmlClassicMarker:
                      window.__M1C_HTML_SCRIPT_READY === true &&
                      document.documentElement.dataset.m1cHtmlClassic ===
                        'BRM-M1C-HTML-CLASSIC-RAN',
                    moduleReadyMarker:
                      window.__M1C_MODULE_READY === true ||
                      window.__M1C_JS_READY === true,
                    reactReadyMarker: window.__M1C_REACT_READY === true,
                    rootExists: root !== null,
                    moduleScriptSrc: moduleScript?.getAttribute('src') || '',
                    cssLinkHref: cssLink?.getAttribute('href') || '',
                    styleSheetsCount: document.styleSheets.length,
                    runtimeErrors: Array.isArray(window.__M1C_DIAGNOSTIC_ERRORS)
                      ? window.__M1C_DIAGNOSTIC_ERRORS
                      : []
                  }
                });
              }
            })()
            """

            webView.evaluateJavaScript(script) { [weak self, weak webView] result, error in
                guard let self = self,
                      let webView = webView,
                      self.isM1CProbeMode,
                      !self.probeComplete,
                      self.m1CPollingActive else { return }

                if let error = error {
                    print("M1C_DIAG_JS_EVALUATION_ERROR=\(error.localizedDescription)")
                    self.failM1C("JS_EVALUATION_ERROR=\(error.localizedDescription)")
                    return
                }

                guard let json = result as? String,
                      !json.isEmpty,
                      json != "undefined",
                      let data = json.data(using: .utf8),
                      let values = try? JSONSerialization.jsonObject(
                        with: data,
                        options: []
                      ) as? [String: Any],
                      let status = values["status"] as? String else {
                    self.failM1C("M1C_POLL_RESULT_NOT_JSON_OBJECT")
                    return
                }

                let elapsed = self.m1CDiagnosticStartTime.map {
                    Date().timeIntervalSince($0)
                } ?? 0
                self.printM1CDiagnosticSnapshot(
                    values: values,
                    elapsedSeconds: elapsed
                )

                switch status {
                case "pending":
                    self.scheduleM1CPoll(in: webView)

                case "error":
                    let reason = values["error"] as? String
                    if let reason = reason, !reason.isEmpty {
                        print("M1C_DIAG_JS_POLL_ERROR=\(reason)")
                        self.failM1C("JS_POLL_ERROR=\(reason)")
                    } else {
                        self.failM1C("JS_POLL_ERROR")
                    }

                case "ready":
                    guard let jsReady = values["jsReady"] as? Bool,
                          let reactReady = values["reactReady"] as? Bool,
                          let reactText = values["reactText"] as? String,
                          let jsText = values["jsText"] as? String,
                          let cssText = values["cssText"] as? String,
                          let cssDisplay = values["cssDisplay"] as? String,
                          let cssBackground = values["cssBackground"] as? String else {
                        self.failM1C("M1C_READY_FIELDS_MISSING")
                        return
                    }

                    guard jsReady == true else {
                        self.failM1C("JS_BUNDLE_NOT_READY")
                        return
                    }

                    guard reactReady == true,
                          reactText == "BRM-M1C-REACT-READY" else {
                        self.failM1C("REACT_MOUNT_NOT_READY")
                        return
                    }

                    guard jsText == "BRM-M1C-JS-READY",
                          cssText == "BRM-M1C-CSS-READY",
                          cssDisplay == "block",
                          cssBackground == "rgb(19, 78, 74)" else {
                        self.failM1C("CSS_NOT_APPLIED")
                        return
                    }
                    print("M1C_JS_BUNDLE_LOADED")
                    print("M1C_REACT_MOUNTED")
                    print("M1C_CSS_LOADED")
                    self.passM1C()

                default:
                    self.failM1C("M1C_POLL_STATUS_INVALID")
                }
            }
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(
        _ sender: NSApplication
    ) -> Bool {
        return true
    }
}

extension BibleResearchApp: WKNavigationDelegate {
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        if isM2B1ProductProbeMode {
            m2B1NavigationStarted = true
            let currentURL = webView.url?.absoluteString ?? "not-set"
            recordM2B1Timeline("webViewNavigationStarted", details: [
                "documentURL": currentURL,
                "windowVisible": window?.isVisible ?? false,
                "webViewWidth": webView.bounds.width,
                "webViewHeight": webView.bounds.height,
            ])
            print("M2B1_NAVIGATION_STARTED documentURL=\(currentURL)")
        }
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        if isM2B1ProductProbeMode,
           let url = navigationAction.request.url,
           url.scheme != "brm-local",
           url.absoluteString != "about:blank" {
            m2B1ExternalNavigationAttempts.append(url.scheme ?? "unknown")
            print("M2B1_EXTERNAL_NAVIGATION_BLOCKED scheme=\(url.scheme ?? "unknown")")
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        navigationFinished = true

        if isM2B1ProductProbeMode {
            let currentURL = webView.url?.absoluteString ?? "not-set"
            recordM2B1Timeline("webViewNavigationFinished", details: [
                "documentURL": currentURL,
                "windowVisible": window?.isVisible ?? false,
                "webViewWidth": webView.bounds.width,
                "webViewHeight": webView.bounds.height,
            ])
            print("M2B1_NAVIGATION_DID_FINISH documentURL=\(currentURL)")
            startM2B1Polling(in: webView)
            return
        }

        if isM1DScreenshotProbeMode {
            print("M1D_NAVIGATION_DID_FINISH")
            startM1DPolling(in: webView)
            return
        }

        if isM1CEProbeMode {
            print("M1CE_NAVIGATION_DID_FINISH")
            startM1CEPolling(in: webView)
            return
        }

        if isM1CProbeMode {
            print("M1C_NAVIGATION_DID_FINISH")
            startM1CPolling(in: webView)
            return
        }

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
        if isM2B1ProductProbeMode {
            let nsError = error as NSError
            recordM2B1Timeline("webViewNavigationFailed", details: [
                "documentURL": webView.url?.absoluteString ?? "not-set",
                "errorDomain": nsError.domain,
                "errorCode": nsError.code,
                "errorDescription": nsError.localizedDescription,
            ])
            print("M2B1_NAVIGATION_DID_FAIL domain=\(nsError.domain) code=\(nsError.code) description=\(nsError.localizedDescription)")
            failM2B1("NAVIGATION_DID_FAIL")
            return
        }
        if isM1DScreenshotProbeMode {
            print("M1D_NAVIGATION_DID_FAIL=\(error.localizedDescription)")
            failM1D("NAVIGATION_DID_FAIL")
            return
        }
        if isM1CEProbeMode {
            print("M1CE_NAVIGATION_DID_FAIL=\(error.localizedDescription)")
            failM1CE("NAVIGATION_DID_FAIL")
            return
        }
        if isM1CProbeMode {
            print("M1C_NAVIGATION_DID_FAIL=\(error.localizedDescription)")
            failM1C("NAVIGATION_DID_FAIL")
            return
        }
        print("M1B_NAVIGATION_DID_FAIL=\(error.localizedDescription)")
        fail("NAVIGATION_DID_FAIL")
    }

    func webView(
        _ webView: WKWebView,
        didFailProvisionalNavigation navigation: WKNavigation!,
        withError error: Error
    ) {
        if isM2B1ProductProbeMode {
            let nsError = error as NSError
            recordM2B1Timeline("webViewProvisionalNavigationFailed", details: [
                "documentURL": webView.url?.absoluteString ?? "not-set",
                "errorDomain": nsError.domain,
                "errorCode": nsError.code,
                "errorDescription": nsError.localizedDescription,
            ])
            print("M2B1_PROVISIONAL_NAVIGATION_DID_FAIL domain=\(nsError.domain) code=\(nsError.code) description=\(nsError.localizedDescription)")
            failM2B1("DID_FAIL_PROVISIONAL_NAVIGATION")
            return
        }
        if isM1DScreenshotProbeMode {
            print("M1D_PROVISIONAL_NAVIGATION_DID_FAIL=\(error.localizedDescription)")
            failM1D("DID_FAIL_PROVISIONAL_NAVIGATION")
            return
        }
        if isM1CEProbeMode {
            print("M1CE_PROVISIONAL_NAVIGATION_DID_FAIL=\(error.localizedDescription)")
            failM1CE("DID_FAIL_PROVISIONAL_NAVIGATION")
            return
        }
        if isM1CProbeMode {
            print("M1C_PROVISIONAL_NAVIGATION_DID_FAIL=\(error.localizedDescription)")
            failM1C("DID_FAIL_PROVISIONAL_NAVIGATION")
            return
        }
        print("M1B_PROVISIONAL_NAVIGATION_DID_FAIL=\(error.localizedDescription)")
        fail("DID_FAIL_PROVISIONAL_NAVIGATION")
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if isM2B1ProductProbeMode {
            recordM2B1Timeline("webContentProcessTerminated", details: [
                "documentURL": webView.url?.absoluteString ?? "not-set",
            ])
            print("M2B1_WEB_CONTENT_PROCESS_TERMINATED=true")
            failM2B1("WEB_CONTENT_PROCESS_TERMINATED")
            return
        }
        if isM1DScreenshotProbeMode {
            print("M1D_WEB_CONTENT_PROCESS_TERMINATED")
            failM1D("WEB_CONTENT_PROCESS_TERMINATED")
            return
        }
        if isM1CEProbeMode {
            print("M1CE_WEB_CONTENT_PROCESS_TERMINATED")
            failM1CE("WEB_CONTENT_PROCESS_TERMINATED")
            return
        }
        if isM1CProbeMode {
            print("M1C_WEB_CONTENT_PROCESS_TERMINATED")
            failM1C("WEB_CONTENT_PROCESS_TERMINATED")
            return
        }
        print("M1B_WEB_CONTENT_PROCESS_TERMINATED")
        fail("WEB_CONTENT_PROCESS_TERMINATED")
    }
}

if CommandLine.arguments.contains("--m1ce-handler-tests") {
    guard let webRoot = Bundle.main.resourceURL?
        .appendingPathComponent("web", isDirectory: true) else {
        print("M1CE_HANDLER_TEST_SETUP_FAIL")
        exit(1)
    }
    LocalSchemeHandler.runHandlerTests(bundleWebRoot: webRoot)
    exit(0)
}

if CommandLine.arguments.contains("--m2b1-handler-tests") {
    guard let webRoot = Bundle.main.resourceURL?
        .appendingPathComponent("web", isDirectory: true),
          let manifestURL = Bundle.main.resourceURL?
        .appendingPathComponent("BRM-MACOS-M2B0-WEB-ASSET-IDENTITY-V1.json") else {
        print("M2B1_HANDLER_TEST_SETUP_FAIL")
        exit(1)
    }
    LocalSchemeHandler.runProductHandlerTests(
        bundleWebRoot: webRoot,
        bundleManifestURL: manifestURL
    )
    exit(0)
}

let app = NSApplication.shared
let delegate = BibleResearchApp()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
