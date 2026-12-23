import Foundation
import CryptoKit
import WebKit

final class LocalSchemeHandler: NSObject, WKURLSchemeHandler {
    private enum RequestStatus: String {
        case started
        case resolving
        case resolved
        case delivering
        case cancelled
        case finished
        case failed

        var isTerminal: Bool {
            self == .cancelled || self == .finished || self == .failed
        }
    }

    private final class RequestState {
        let requestID: UInt64
        let shouldLog: Bool
        weak var task: (any WKURLSchemeTask)?
        let relativePath: String
        let resourceType: String
        var status = RequestStatus.started

        init(
            requestID: UInt64,
            shouldLog: Bool,
            task: any WKURLSchemeTask,
            relativePath: String,
            resourceType: String
        ) {
            self.requestID = requestID
            self.shouldLog = shouldLog
            self.task = task
            self.relativePath = relativePath
            self.resourceType = resourceType
        }
    }

    struct ResolvedResource {
        let url: URL
        let relativePath: String
        let mimeType: String
        let data: Data
    }

    enum ResolveError: Error {
        case invalidURL
        case rejectedHost
        case rejectedAuthority
        case rejectedPercentEncoding
        case rejectedPath
        case rejectedType
        case staleManifest
        case staleByteIdentity
        case staleShaIdentity
        case mimeMismatch
        case outsideResourceRoot
        case missingFile
        case unreadableFile
        case directory
    }

    private let webRoot: URL
    private let productManifestURL: URL?
    private var productEntries: [String: (bytes: Int, sha256: String, mimeType: String)]?
    private let stateLock = NSLock()
    private var requestStates = [ObjectIdentifier: RequestState]()
    private var nextRequestID: UInt64 = 0
    private var loggedRequestCount = 0
    private var didLogDiagnosticLimit = false
    private let maxLoggedRequests = 128

    init(webRoot: URL) {
        let root = webRoot.standardizedFileURL
        self.webRoot = root.resolvingSymlinksInPath().standardizedFileURL
        self.productManifestURL = nil
        super.init()
    }

    init(webRoot: URL, productManifestURL: URL) {
        let root = webRoot.standardizedFileURL
        self.webRoot = root.resolvingSymlinksInPath().standardizedFileURL
        self.productManifestURL = productManifestURL.standardizedFileURL
        super.init()
    }

    func webView(_ webView: WKWebView,
                 start urlSchemeTask: any WKURLSchemeTask) {
        let requestURL = urlSchemeTask.request.url
        let (relativePath, resourceType) = diagnosticResource(for: requestURL)
        let (state, isNewRequest) = registerRequest(
            urlSchemeTask,
            relativePath: relativePath,
            resourceType: resourceType
        )
        guard isNewRequest else {
            emit(
                "M1CE_SCHEME_DELIVERY_SUPPRESSED",
                state: state,
                status: currentStatus(for: state).rawValue,
                reason: "duplicateStart"
            )
            return
        }
        emit("M1CE_SCHEME_START", state: state, status: "started")

        guard let requestURL = requestURL else {
            let error = nsError(URLError(.badURL))
            emit(
                "M1CE_SCHEME_RESOLVE_FAIL",
                state: state,
                status: "started",
                reason: "invalidURL",
                error: error
            )
            DispatchQueue.main.async { [self] in
                finishFailure(urlSchemeTask, state: state, reason: "invalidURL", error: error)
            }
            return
        }

        guard beginResolution(state) else {
            emit(
                "M1CE_SCHEME_DELIVERY_SUPPRESSED",
                state: state,
                status: currentStatus(for: state).rawValue,
                reason: "cancelledBeforeResolve"
            )
            return
        }
        emit("M1CE_SCHEME_RESOLVE_STARTED", state: state, status: "resolving")
        DispatchQueue.global(qos: .userInitiated).async { [self] in
            do {
                let resource = try resolveResource(for: requestURL)
                let resolvedStatus = markResolved(state)
                emit(
                    "M1CE_SCHEME_RESOLVE_OK",
                    state: state,
                    status: resolvedStatus.rawValue,
                    fields: [
                        "mime": resource.mimeType,
                        "bytes": String(resource.data.count),
                        "encoding": "utf-8"
                    ]
                )
                DispatchQueue.main.async { [self] in
                    guard beginDelivery(for: state) else {
                        emit(
                            "M1CE_SCHEME_DELIVERY_SUPPRESSED",
                            state: state,
                            status: currentStatus(for: state).rawValue,
                            reason: "deliveryNotAllowed"
                        )
                        return
                    }
                    emit(
                        "M1CE_SCHEME_DELIVERY_STARTED",
                        state: state,
                        status: "delivering"
                    )

                    let response = URLResponse(
                        url: resource.url,
                        mimeType: resource.mimeType,
                        expectedContentLength: resource.data.count,
                        textEncodingName: "utf-8"
                    )

                    guard beginCallback(for: state, stage: "response") else { return }
                    urlSchemeTask.didReceive(response)
                    emit("M1CE_SCHEME_RESPONSE_SENT", state: state, status: "delivering")

                    guard beginCallback(for: state, stage: "data") else { return }
                    urlSchemeTask.didReceive(resource.data)
                    emit(
                        "M1CE_SCHEME_DATA_SENT",
                        state: state,
                        status: "delivering",
                        fields: ["bytes": String(resource.data.count)]
                    )

                    guard claimFinished(state) else {
                        emit(
                            "M1CE_SCHEME_DELIVERY_SUPPRESSED",
                            state: state,
                            status: currentStatus(for: state).rawValue,
                            reason: "terminalBeforeFinish"
                        )
                        return
                    }
                    urlSchemeTask.didFinish()
                    emit(
                        "M1CE_SCHEME_DELIVERY_FINISHED",
                        state: state,
                        status: "finished",
                        fields: [
                            "mime": resource.mimeType,
                            "bytes": String(resource.data.count)
                        ]
                    )
                    emit(
                        "M1CE_SCHEME_FILE_SERVED",
                        state: state,
                        status: "finished",
                        fields: [
                            "mime": resource.mimeType,
                            "bytes": String(resource.data.count)
                        ]
                    )
                }
            } catch {
                let nativeError = nsError(error)
                let reason = resolveFailureReason(error)
                emit(
                    "M1CE_SCHEME_RESOLVE_FAIL",
                    state: state,
                    status: currentStatus(for: state).rawValue,
                    reason: reason,
                    error: nativeError
                )
                DispatchQueue.main.async { [self] in
                    finishFailure(
                        urlSchemeTask,
                        state: state,
                        reason: reason,
                        error: nativeError
                    )
                }
            }
        }
    }

    func webView(_ webView: WKWebView,
                 stop urlSchemeTask: any WKURLSchemeTask) {
        let id = ObjectIdentifier(urlSchemeTask)
        stateLock.lock()
        guard let state = requestStates[id], state.task != nil else {
            stateLock.unlock()
            return
        }
        let shouldCancel = !state.status.isTerminal
        if shouldCancel {
            state.status = .cancelled
        }
        let status = state.status
        stateLock.unlock()
        if shouldCancel {
            emit(
                "M1CE_SCHEME_TASK_CANCELLED",
                state: state,
                status: status.rawValue
            )
        } else {
            emit(
                "M1CE_SCHEME_DELIVERY_SUPPRESSED",
                state: state,
                status: status.rawValue,
                reason: "stopAfterTerminal"
            )
        }
    }

    func resolveResource(for url: URL) throws -> ResolvedResource {
        guard url.scheme == "brm-local" else {
            throw ResolveError.invalidURL
        }

        guard let components = URLComponents(url: url, resolvingAgainstBaseURL: false) else {
            throw ResolveError.invalidURL
        }
        guard components.host == "app" else {
            throw ResolveError.rejectedHost
        }
        guard components.user == nil,
              components.password == nil,
              components.port == nil,
              components.query == nil,
              components.fragment == nil else {
            throw ResolveError.rejectedAuthority
        }

        guard hasValidPercentEncoding(url.absoluteString) else {
            throw ResolveError.rejectedPercentEncoding
        }

        if let productManifestURL {
            let resolved = try resolveProductResource(
                for: url,
                components: components,
                manifestURL: productManifestURL
            )
            return resolved
        }

        let encodedPath = components.percentEncodedPath
        guard !encodedPath.isEmpty,
              encodedPath != "/" else {
            throw ResolveError.rejectedPath
        }
        guard let decodedPath = encodedPath.removingPercentEncoding else {
            throw ResolveError.rejectedPercentEncoding
        }
        guard !decodedPath.contains("\\"),
              !decodedPath.contains("\u{0000}") else {
            throw ResolveError.rejectedPath
        }

        let pathComponents = decodedPath
            .dropFirst(decodedPath.hasPrefix("/") ? 1 : 0)
            .split(separator: "/", omittingEmptySubsequences: false)
        guard !pathComponents.isEmpty,
              pathComponents.allSatisfy({ !$0.isEmpty }),
              pathComponents.allSatisfy({ $0 != ".." && $0 != "." }) else {
            throw ResolveError.rejectedPath
        }

        let relativePath = pathComponents.joined(separator: "/")
        let allowed =
            relativePath == "index-m1c.html" ||
            (pathComponents.count == 2 &&
             pathComponents[0] == "assets")
        guard allowed else {
            throw ResolveError.rejectedPath
        }

        guard let extensionName = URL(fileURLWithPath: relativePath)
            .pathExtension
            .lowercased()
            .nilIfEmpty,
              let mimeType = mimeType(forExtension: extensionName) else {
            throw ResolveError.rejectedType
        }
        guard extensionName == "html" || extensionName == "js" || extensionName == "css" else {
            throw ResolveError.rejectedType
        }

        let resolvedRoot = webRoot.resolvingSymlinksInPath().standardizedFileURL
        var target = resolvedRoot
        for component in pathComponents {
            target = target.appendingPathComponent(String(component), isDirectory: false)
        }
        target = target.standardizedFileURL

        let resolvedTarget = target.resolvingSymlinksInPath().standardizedFileURL
        let rootPrefix = resolvedRoot.path + "/"
        guard resolvedTarget.path.hasPrefix(rootPrefix),
              resolvedTarget.path != resolvedRoot.path else {
            throw ResolveError.outsideResourceRoot
        }

        guard FileManager.default.fileExists(atPath: resolvedTarget.path) else {
            throw ResolveError.missingFile
        }

        var isDirectory = ObjCBool(false)
        guard FileManager.default.fileExists(
            atPath: resolvedTarget.path,
            isDirectory: &isDirectory
        ) else {
            throw ResolveError.missingFile
        }
        guard !isDirectory.boolValue else {
            throw ResolveError.directory
        }

        let values = try resolvedTarget.resourceValues(
            forKeys: [.isReadableKey, .isRegularFileKey]
        )
        let isReadable = values.isReadable == true
        if values.isRegularFile != true {
            throw ResolveError.unreadableFile
        }
        guard isReadable,
              FileManager.default.isReadableFile(atPath: resolvedTarget.path) else {
            throw ResolveError.unreadableFile
        }

        let data = try Data(contentsOf: resolvedTarget, options: .mappedIfSafe)
        guard !data.isEmpty else {
            throw ResolveError.unreadableFile
        }

        return ResolvedResource(
            url: url,
            relativePath: relativePath,
            mimeType: mimeType,
            data: data
        )
    }

    private func resolveProductResource(
        for url: URL,
        components: URLComponents,
        manifestURL: URL
    ) throws -> ResolvedResource {
        if productEntries == nil {
            let data = try Data(contentsOf: manifestURL, options: .mappedIfSafe)
            guard let manifest = try JSONSerialization.jsonObject(with: data) as? [String: Any],
                  manifest["sourceConfidence"] as? String == "SOURCE_PARTIAL",
                  manifest["sourceGitHead"] is NSNull,
                  manifest["totalFiles"] as? Int == 29,
                  manifest["totalBytes"] as? Int == 200788894,
                  let entries = manifest["entries"] as? [[String: Any]] else {
                throw ResolveError.staleManifest
            }

            var parsed = [String: (bytes: Int, sha256: String, mimeType: String)]()
            for entry in entries {
                guard let relativePath = entry["relativePath"] as? String,
                      let bytes = entry["bytes"] as? Int,
                      let sha256 = entry["sha256"] as? String,
                      sha256.count == 64,
                      let mimeType = productMimeType(for: relativePath),
                      isSafeManifestRelativePath(relativePath) else {
                    throw ResolveError.staleManifest
                }
                parsed[relativePath] = (bytes, sha256, mimeType)
            }
            guard parsed.count == 29 else {
                throw ResolveError.staleManifest
            }
            productEntries = parsed
        }

        guard let encodedPath = components.percentEncodedPath.removingPercentEncoding,
              !encodedPath.isEmpty,
              !encodedPath.contains("\\"),
              !encodedPath.contains("\u{0000}") else {
            throw ResolveError.rejectedPath
        }
        let relativePath = String(encodedPath.dropFirst(encodedPath.hasPrefix("/") ? 1 : 0))
        guard isSafeManifestRelativePath(relativePath),
              !relativePath.contains("%"),
              let entry = productEntries?[relativePath] else {
            throw ResolveError.rejectedPath
        }

        let resolvedRoot = webRoot.resolvingSymlinksInPath().standardizedFileURL
        var target = resolvedRoot
        for component in relativePath.split(separator: "/").map(String.init) {
            target = target.appendingPathComponent(component, isDirectory: false)
        }
        target = target.standardizedFileURL
        let resolvedTarget = target.resolvingSymlinksInPath().standardizedFileURL
        guard resolvedTarget.path.hasPrefix(resolvedRoot.path + "/"),
              resolvedTarget.path != resolvedRoot.path else {
            throw ResolveError.outsideResourceRoot
        }
        var isDirectory = ObjCBool(false)
        guard FileManager.default.fileExists(atPath: resolvedTarget.path, isDirectory: &isDirectory),
              !isDirectory.boolValue else {
            throw ResolveError.missingFile
        }
        guard !resolvedTarget.pathExtension.lowercased().isEmpty else {
            throw ResolveError.rejectedType
        }
        let data = try Data(contentsOf: resolvedTarget, options: .mappedIfSafe)
        guard data.count == entry.bytes else {
            throw ResolveError.staleByteIdentity
        }
        let digest = SHA256.hash(data: data)
        let hash = digest.map { String(format: "%02x", $0) }.joined()
        guard hash == entry.sha256 else {
            throw ResolveError.staleShaIdentity
        }
        guard productMimeType(for: relativePath) == entry.mimeType else {
            throw ResolveError.mimeMismatch
        }

        return ResolvedResource(
            url: url,
            relativePath: relativePath,
            mimeType: entry.mimeType,
            data: data
        )
    }

    private func isSafeManifestRelativePath(_ relativePath: String) -> Bool {
        guard !relativePath.isEmpty,
              !relativePath.hasPrefix("/"),
              !relativePath.contains("\\"),
              !relativePath.contains("..") else {
            return false
        }
        return !relativePath.split(separator: "/", omittingEmptySubsequences: false)
            .contains(where: { $0.isEmpty || $0 == "." || $0 == ".." })
    }

    private func productMimeType(for relativePath: String) -> String? {
        let lower = relativePath.lowercased()
        if lower.hasSuffix(".html") { return "text/html" }
        if lower.hasSuffix(".js") { return "text/javascript" }
        if lower.hasSuffix(".css") { return "text/css" }
        if lower.hasSuffix(".json") { return "application/json" }
        if lower.hasSuffix(".wasm") { return "application/wasm" }
        if lower.hasSuffix(".sqlite") || lower.hasSuffix(".db") { return "application/octet-stream" }
        if lower.hasSuffix(".txt") { return "text/plain" }
        return nil
    }

    private func hasValidPercentEncoding(_ value: String) -> Bool {
        var index = value.startIndex
        while index < value.endIndex {
            if value[index] == "%" {
                guard value.distance(from: index, to: value.endIndex) >= 3 else {
                    return false
                }
                let first = value.index(after: index)
                let second = value.index(after: first)
                let digits = value[first...second]
                for scalar in digits.unicodeScalars {
                    let character = Character(scalar)
                    guard "0123456789abcdefABCDEF".contains(character) else {
                        return false
                    }
                }
                index = value.index(after: second)
            } else {
                index = value.index(after: index)
            }
        }
        return true
    }

    private func mimeType(forExtension extensionName: String) -> String? {
        switch extensionName {
        case "html":
            return "text/html"
        case "js":
            return "text/javascript"
        case "css":
            return "text/css"
        default:
            return nil
        }
    }

    private func nsError(_ error: Error) -> NSError {
        if let resolveError = error as? ResolveError {
            return NSError(
                domain: "BibleResearch.LocalScheme",
                code: resolveError.errorCode,
                userInfo: [NSLocalizedDescriptionKey: resolveError.description]
            )
        }
        if let urlError = error as? URLError {
            return urlError as NSError
        }
        return error as NSError
    }

    private func registerRequest(
        _ task: any WKURLSchemeTask,
        relativePath: String,
        resourceType: String
    ) -> (RequestState, Bool) {
        let id = ObjectIdentifier(task)
        stateLock.lock()
        let staleIDs = requestStates.compactMap {
            $0.value.task == nil ? $0.key : nil
        }
        for staleID in staleIDs {
            requestStates.removeValue(forKey: staleID)
        }
        if let existing = requestStates[id], existing.task != nil {
            stateLock.unlock()
            return (existing, false)
        }

        nextRequestID += 1
        let shouldLog = loggedRequestCount < maxLoggedRequests
        if shouldLog {
            loggedRequestCount += 1
        }
        let state = RequestState(
            requestID: nextRequestID,
            shouldLog: shouldLog,
            task: task,
            relativePath: relativePath,
            resourceType: resourceType
        )
        requestStates[id] = state
        let logLimitReached = !shouldLog && !didLogDiagnosticLimit
        if logLimitReached {
            didLogDiagnosticLimit = true
        }
        stateLock.unlock()

        if logLimitReached {
            print("M1CE_SCHEME_DIAGNOSTIC_LIMIT_REACHED limit=\(maxLoggedRequests)")
        }
        return (state, true)
    }

    private func diagnosticResource(for url: URL?) -> (String, String) {
        guard let url,
              let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
              let decodedPath = components.percentEncodedPath.removingPercentEncoding,
              !decodedPath.contains("\\"),
              !decodedPath.contains("\u{0000}") else {
            return ("<unresolved>", "unknown")
        }

        let segments = decodedPath
            .dropFirst(decodedPath.hasPrefix("/") ? 1 : 0)
            .split(separator: "/", omittingEmptySubsequences: false)
        guard segments.allSatisfy({ !$0.isEmpty && $0 != "." && $0 != ".." }) else {
            return ("<unresolved>", "unknown")
        }
        let path = segments.joined(separator: "/")
        let validAssetName: (String) -> Bool = { name in
            !name.isEmpty &&
            name.rangeOfCharacter(
                from: CharacterSet(
                    charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._-"
                ).inverted
            ) == nil
        }
        let isEntry = path == "index-m1c.html"
        let isAsset = segments.count == 2 &&
            segments[0] == "assets" &&
            validAssetName(String(segments[1]))
        guard isEntry || isAsset else {
            return ("<unresolved>", "unknown")
        }

        let ext = URL(fileURLWithPath: path).pathExtension.lowercased()
        let type: String
        switch ext {
        case "html": type = "html"
        case "js": type = "javascript"
        case "css": type = "css"
        default: type = "unknown"
        }
        return (path, type)
    }

    private func beginResolution(_ state: RequestState) -> Bool {
        stateLock.lock()
        let canResolve = state.status == .started
        if canResolve {
            state.status = .resolving
        }
        stateLock.unlock()
        return canResolve
    }

    private func markResolved(_ state: RequestState) -> RequestStatus {
        stateLock.lock()
        if state.status == .resolving {
            state.status = .resolved
        }
        let status = state.status
        stateLock.unlock()
        return status
    }

    private func beginDelivery(for state: RequestState) -> Bool {
        stateLock.lock()
        let canStart = state.status == .resolved
        if canStart {
            state.status = .delivering
        }
        stateLock.unlock()
        return canStart
    }

    private func beginCallback(for state: RequestState, stage: String) -> Bool {
        stateLock.lock()
        let canContinue = state.status == .delivering
        let status = state.status
        stateLock.unlock()
        if !canContinue {
            emit(
                "M1CE_SCHEME_DELIVERY_SUPPRESSED",
                state: state,
                status: status.rawValue,
                reason: "callback_\(stage)"
            )
        }
        return canContinue
    }

    private func claimFinished(_ state: RequestState) -> Bool {
        stateLock.lock()
        let canFinish = state.status == .delivering
        if canFinish {
            state.status = .finished
        }
        stateLock.unlock()
        return canFinish
    }

    private func finishFailure(
        _ task: any WKURLSchemeTask,
        state: RequestState,
        reason: String,
        error: NSError
    ) {
        stateLock.lock()
        let canFail = !state.status.isTerminal
        if canFail {
            state.status = .failed
        }
        let status = state.status
        stateLock.unlock()
        guard canFail else {
            emit(
                "M1CE_SCHEME_DELIVERY_SUPPRESSED",
                state: state,
                status: status.rawValue,
                reason: "failureAfterTerminal_\(reason)"
            )
            return
        }

        task.didFailWithError(error)
        emit(
            "M1CE_SCHEME_DELIVERY_FAILED",
            state: state,
            status: "failed",
            reason: reason,
            error: error
        )
    }

    private func currentStatus(for state: RequestState) -> RequestStatus {
        stateLock.lock()
        let status = state.status
        stateLock.unlock()
        return status
    }

    private func emit(
        _ event: String,
        state: RequestState,
        status: String,
        reason: String? = nil,
        error: NSError? = nil,
        fields: [String: String] = [:]
    ) {
        guard state.shouldLog else { return }
        var message =
            "\(event) requestID=\(state.requestID) " +
            "relativePath=\(state.relativePath) " +
            "resourceType=\(state.resourceType) status=\(status)"
        if let reason {
            message += " reason=\(reason)"
        }
        if let error {
            message += " errorDomain=\(error.domain) errorCode=\(error.code)"
        }
        for (key, value) in fields.sorted(by: { $0.key < $1.key }) {
            message += " \(key)=\(value)"
        }
        print(message)
    }

    private func resolveFailureReason(_ error: Error) -> String {
        if let resolveError = error as? ResolveError {
            return String(describing: resolveError)
        }
        return "fileReadError"
    }

    static func runProductHandlerTests(
        bundleWebRoot: URL,
        bundleManifestURL: URL
    ) {
        let fileManager = FileManager.default
        let tempRoot = fileManager.temporaryDirectory
            .appendingPathComponent("brm-m2b1-handler-tests-\(UUID().uuidString)")
        let tempWeb = tempRoot.appendingPathComponent("web", isDirectory: true)
        let tempManifest = tempRoot.appendingPathComponent("manifest.json")
        let outsideFile = tempRoot.appendingPathComponent("outside.js")
        let symlinkFile = tempWeb.appendingPathComponent("escape.js")
        do {
            try fileManager.createDirectory(at: tempWeb, withIntermediateDirectories: true)
            try Data(contentsOf: bundleManifestURL).write(to: tempManifest)
            try Data([0x89]).write(to: outsideFile)
            try fileManager.createSymbolicLink(at: symlinkFile, withDestinationURL: outsideFile)
        } catch {
            print("M2B1_HANDLER_TEST_SETUP_FAIL")
            exit(1)
        }

        let manifestHandler = LocalSchemeHandler(
            webRoot: tempWeb,
            productManifestURL: tempManifest
        )
        func expectReject(_ name: String, _ url: String) {
            guard let parsed = URL(string: url) else {
                print("M2B1_HANDLER_TEST_REJECT_PASS=\(name)")
                return
            }
            do {
                _ = try manifestHandler.resolveResource(for: parsed)
                print("M2B1_HANDLER_TEST_REJECT_FAIL=\(name)")
                exit(1)
            } catch {
                print("M2B1_HANDLER_TEST_REJECT_PASS=\(name)")
            }
        }

        expectReject("non-app-host", "brm-local://other/index.html")
        expectReject("userinfo", "brm-local://user@app/index.html")
        expectReject("port", "brm-local://app:1234/index.html")
        expectReject("query", "brm-local://app/index.html?x=1")
        expectReject("fragment", "brm-local://app/index.html#x")
        expectReject("dotdot", "brm-local://app/../index.html")
        expectReject("encoded-dotdot", "brm-local://app/%2e%2e/index.html")
        expectReject("malformed-percent", "brm-local://app/assets/%ZZ.js")
        expectReject("backslash", "brm-local://app/assets%5c..%5coutside.js")
        expectReject("missing-file", "brm-local://app/assets/missing.js")
        expectReject("unlisted-file", "brm-local://app/assets/unlisted.js")
        expectReject("symlink-escape", "brm-local://app/escape.js")
        expectReject("wal", "brm-local://app/assets/test.sqlite-wal")
        expectReject("shm", "brm-local://app/assets/test.sqlite-shm")
        expectReject("bak", "brm-local://app/assets/test.bak")
        expectReject("mime-mismatch", "brm-local://app/assets/index-zomOF-W3.css")

        do {
            let actualIndex = bundleWebRoot.appendingPathComponent("index.html")
            try Data(contentsOf: actualIndex).write(
                to: tempWeb.appendingPathComponent("index.html")
            )
            let valid = try manifestHandler.resolveResource(
                for: URL(string: "brm-local://app/index.html")!
            )
            guard valid.relativePath == "index.html",
                  valid.mimeType == "text/html",
                  valid.data.count == 371 else {
                print("M2B1_HANDLER_TEST_VALID_FAIL=index")
                exit(1)
            }
            print("M2B1_HANDLER_TEST_VALID_PASS=index")
            try Data("stale".utf8).write(
                to: tempWeb.appendingPathComponent("index.html")
            )
            expectReject("stale-sha", "brm-local://app/index.html")
            try Data("stale".utf8).write(
                to: tempWeb.appendingPathComponent("stale.js")
            )
            expectReject("stale-or-unlisted", "brm-local://app/stale.js")
        } catch {
            print("M2B1_HANDLER_TEST_VALID_FAIL=index")
            exit(1)
        }

        try? fileManager.removeItem(at: tempRoot)
        print("M2B1_HANDLER_TEST_PASS")
    }

    static func runHandlerTests(bundleWebRoot: URL) {
        let fileManager = FileManager.default
        let tempRoot = fileManager.temporaryDirectory
            .appendingPathComponent("brm-m1ce-handler-tests-\(UUID().uuidString)")
        let tempWeb = tempRoot.appendingPathComponent("web", isDirectory: true)
        let tempAssets = tempWeb.appendingPathComponent("assets", isDirectory: true)
        let outsideFile = tempRoot.appendingPathComponent("outside.js")
        let symlinkFile = tempAssets.appendingPathComponent("escape.js")
        let directoryPath = tempAssets.appendingPathComponent("directory.js")

        do {
            try fileManager.createDirectory(
                at: tempAssets,
                withIntermediateDirectories: true
            )
            try Data("BRM-M1CE-TEST".utf8).write(
                to: tempWeb.appendingPathComponent("index-m1c.html")
            )
            try Data("console.log('ok')".utf8).write(
                to: tempAssets.appendingPathComponent("valid.js")
            )
            try Data("body {}".utf8).write(
                to: tempAssets.appendingPathComponent("valid.css")
            )
            try Data("outside".utf8).write(to: outsideFile)
            try fileManager.createDirectory(
                at: directoryPath,
                withIntermediateDirectories: false
            )
            try fileManager.createSymbolicLink(
                at: symlinkFile,
                withDestinationURL: outsideFile
            )
        } catch {
            print("M1CE_HANDLER_TEST_SETUP_FAIL")
            exit(1)
        }

        let handler = LocalSchemeHandler(webRoot: tempWeb)
        func expectReject(_ name: String, _ urlString: String) {
            guard let url = URL(string: urlString) else {
                print("M1CE_HANDLER_TEST_REJECT_PASS=\(name)")
                return
            }
            do {
                _ = try handler.resolveResource(for: url)
                print("M1CE_HANDLER_TEST_REJECT_FAIL=\(name)")
                exit(1)
            } catch {
                print("M1CE_HANDLER_TEST_REJECT_PASS=\(name)")
            }
        }

        do {
            let entry = try handler.resolveResource(
                for: URL(string: "brm-local://app/index-m1c.html")!
            )
            guard entry.relativePath == "index-m1c.html",
                  entry.mimeType == "text/html",
                  !entry.data.isEmpty else {
                print("M1CE_HANDLER_TEST_VALID_FAIL=index")
                exit(1)
            }
            print("M1CE_HANDLER_TEST_VALID_PASS=index")

            let js = try handler.resolveResource(
                for: URL(string: "brm-local://app/assets/valid.js")!
            )
            guard js.mimeType == "text/javascript",
                  !js.data.isEmpty else {
                print("M1CE_HANDLER_TEST_VALID_FAIL=js")
                exit(1)
            }
            print("M1CE_HANDLER_TEST_VALID_PASS=js")

            let css = try handler.resolveResource(
                for: URL(string: "brm-local://app/assets/valid.css")!
            )
            guard css.mimeType == "text/css",
                  !css.data.isEmpty else {
                print("M1CE_HANDLER_TEST_VALID_FAIL=css")
                exit(1)
            }
            print("M1CE_HANDLER_TEST_VALID_PASS=css")
        } catch {
            print("M1CE_HANDLER_TEST_VALID_FAIL")
            exit(1)
        }

        expectReject("dotdot", "brm-local://app/../outside.js")
        expectReject("encoded-dotdot", "brm-local://app/%2e%2e/outside.js")
        expectReject("non-app-host", "brm-local://other/index-m1c.html")
        expectReject("unknown-scheme", "https://app/index-m1c.html")
        expectReject("userinfo", "brm-local://user@app/index-m1c.html")
        expectReject("port", "brm-local://app:1234/index-m1c.html")
        expectReject("missing-file", "brm-local://app/assets/missing.js")
        expectReject("directory", "brm-local://app/assets/directory.js")
        expectReject("outside-type", "brm-local://app/assets/outside.txt")
        expectReject("query", "brm-local://app/index-m1c.html?x=1")
        expectReject("fragment", "brm-local://app/index-m1c.html#x")
        expectReject("malformed-percent", "brm-local://app/assets/%ZZ.js")
        expectReject("backslash", "brm-local://app/assets%5c..%5coutside.js")
        expectReject("symlink-escape", "brm-local://app/assets/escape.js")

        do {
            let actualHandler = LocalSchemeHandler(webRoot: bundleWebRoot)
            let actualEntry = try actualHandler.resolveResource(
                for: URL(string: "brm-local://app/index-m1c.html")!
            )
            guard actualEntry.relativePath == "index-m1c.html",
                  actualEntry.mimeType == "text/html",
                  !actualEntry.data.isEmpty else {
                print("M1CE_HANDLER_TEST_BUNDLE_FAIL=entry")
                exit(1)
            }
            print("M1CE_HANDLER_TEST_BUNDLE_PASS=entry")
        } catch {
            print("M1CE_HANDLER_TEST_BUNDLE_FAIL=entry")
            exit(1)
        }

        try? fileManager.removeItem(at: tempRoot)
        print("M1CE_HANDLER_TEST_PASS")
    }
}

private extension String {
    var nilIfEmpty: String? {
        isEmpty ? nil : self
    }
}

private extension LocalSchemeHandler.ResolveError {
    var errorCode: Int {
        switch self {
        case .invalidURL: return 10
        case .rejectedHost: return 11
        case .rejectedAuthority: return 12
        case .rejectedPercentEncoding: return 13
        case .rejectedPath: return 14
        case .rejectedType: return 15
        case .staleManifest: return 20
        case .staleByteIdentity: return 21
        case .staleShaIdentity: return 22
        case .mimeMismatch: return 23
        case .outsideResourceRoot: return 16
        case .missingFile: return 17
        case .unreadableFile: return 18
        case .directory: return 19
        }
    }

    var description: String {
        String(describing: self)
    }
}
