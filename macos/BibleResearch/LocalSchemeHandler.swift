import Foundation
import CryptoKit
import WebKit

private final class MockURLSchemeTask: NSObject, WKURLSchemeTask {
    let request: URLRequest
    private(set) var receivedData = 0
    private(set) var receivedResponse = 0
    private(set) var failed = 0
    private(set) var finished = 0

    init(request: URLRequest) {
        self.request = request
    }

    func didReceive(_ response: URLResponse) {
        receivedResponse += 1
    }

    func didReceive(_ data: Data) {
        receivedData += data.count
    }

    func didFailWithError(_ error: any Error) {
        failed += 1
    }

    func didFinish() {
        finished += 1
    }
}

final class LocalSchemeHandler: NSObject, WKURLSchemeHandler {
    private typealias ResourceResolver = (URL) throws -> ResolvedResource
    private typealias CallbackDispatcher = (@escaping () -> Void) -> Void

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

    enum ResolveError: Error, Equatable {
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
    private let resourceResolver: ResourceResolver?
    private let callbackDispatcher: CallbackDispatcher
    private var productEntries: [String: (bytes: Int, sha256: String, mimeType: String)]?
    private let stateLock = NSLock()
    private var requestStates = [ObjectIdentifier: RequestState]()
    private var nextRequestID: UInt64 = 0
    private var loggedRequestCount = 0
    private var didLogDiagnosticLimit = false
    private let maxLoggedRequests = 128
    private static let trustedProductManifestSHA256 =
        "9be8ac0a1615881ad887ab4b6ca9f3f75d20ea7a04ce0e836d326b066fb1122a"

    private init(
        webRoot: URL,
        productManifestURL: URL?,
        resourceResolver: ResourceResolver?,
        callbackDispatcher: @escaping CallbackDispatcher
    ) {
        let root = webRoot.standardizedFileURL
        self.webRoot = root.resolvingSymlinksInPath().standardizedFileURL
        self.productManifestURL = productManifestURL?.standardizedFileURL
        self.resourceResolver = resourceResolver
        self.callbackDispatcher = callbackDispatcher
        super.init()
    }

    convenience init(webRoot: URL) {
        self.init(
            webRoot: webRoot,
            productManifestURL: nil,
            resourceResolver: nil,
            callbackDispatcher: Self.dispatchCallbackOnMain
        )
    }

    convenience init(webRoot: URL, productManifestURL: URL) {
        self.init(
            webRoot: webRoot,
            productManifestURL: productManifestURL,
            resourceResolver: nil,
            callbackDispatcher: Self.dispatchCallbackOnMain
        )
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
            callbackDispatcher { [self] in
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
                let resource: ResolvedResource
                if let resourceResolver {
                    resource = try resourceResolver(requestURL)
                } else {
                    resource = try resolveResource(for: requestURL)
                }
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
                callbackDispatcher { [self] in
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
                callbackDispatcher { [self] in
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
            var manifestIsDirectory = ObjCBool(false)
            guard !manifestURL.path.contains("/Library/Application Support/")
                && manifestURL.standardizedFileURL.path.hasPrefix(webRoot.deletingLastPathComponent().path + "/"),
                  FileManager.default.fileExists(
                    atPath: manifestURL.path,
                    isDirectory: &manifestIsDirectory
                  ),
                  !manifestIsDirectory.boolValue,
                  (try? manifestURL.resourceValues(forKeys: [.isSymbolicLinkKey])
                    .isSymbolicLink) != true else {
                throw ResolveError.staleManifest
            }

            let manifestData: Data
            do {
                manifestData = try Data(contentsOf: manifestURL, options: .mappedIfSafe)
            } catch {
                throw ResolveError.staleManifest
            }
            let manifestDigest = SHA256.hash(data: manifestData)
            let manifestHash = manifestDigest.map {
                String(format: "%02x", $0)
            }.joined()
            guard manifestHash == Self.trustedProductManifestSHA256 else {
                throw ResolveError.staleManifest
            }

            guard let manifest = try? JSONSerialization.jsonObject(with: manifestData) as? [String: Any],
                  manifest["schemaVersion"] as? Int == 1,
                  manifest["candidateId"] as? String ==
                    "BRM-MACOS-M2B0-WEB-ASSET-CANDIDATE-V1",
                  manifest["sourceConfidence"] as? String == "SOURCE_PARTIAL",
                  manifest["sourceGitHead"] is NSNull,
                  manifest["totalFiles"] as? Int == 29,
                  manifest["totalBytes"] as? Int == 200788894,
                  let entries = manifest["entries"] as? [[String: Any]],
                  let exclusions = manifest["exclusions"] as? [Any],
                  let unresolved = manifest["unresolvedProvenance"] as? [Any],
                  !exclusions.isEmpty,
                  !unresolved.isEmpty else {
                throw ResolveError.staleManifest
            }

            var parsed = [String: (bytes: Int, sha256: String, mimeType: String)]()
            var manifestBytes = 0
            for entry in entries {
                guard let relativePath = entry["relativePath"] as? String,
                      let bytes = entry["bytes"] as? Int,
                      let sha256 = entry["sha256"] as? String,
                      sha256.count == 64,
                      sha256.range(of: #"^[0-9a-f]{64}$"#,
                                   options: .regularExpression) != nil,
                      let mimeType = Self.productMimeType(for: relativePath),
                      !isExcludedProductPath(relativePath),
                      isSafeManifestRelativePath(relativePath) else {
                    throw ResolveError.staleManifest
                }
                guard parsed[relativePath] == nil else {
                    throw ResolveError.staleManifest
                }
                parsed[relativePath] = (bytes, sha256, mimeType)
                manifestBytes += bytes
            }
            guard entries.count == 29,
                  parsed.count == 29,
                  manifestBytes == 200788894 else {
                throw ResolveError.staleManifest
            }
            productEntries = parsed
        }

        guard hasValidPercentEncoding(url.absoluteString),
              !url.absoluteString.lowercased().contains("%25"),
              let encodedPath = components.percentEncodedPath.removingPercentEncoding,
              !encodedPath.isEmpty,
              !encodedPath.contains("%"),
              !encodedPath.contains("\\"),
              !encodedPath.contains("\u{0000}") else {
            throw ResolveError.rejectedPath
        }
        let relativePath = String(
            encodedPath.dropFirst(encodedPath.hasPrefix("/") ? 1 : 0)
        )
        guard isSafeManifestRelativePath(relativePath),
              !isExcludedProductPath(relativePath),
              let entry = productEntries?[relativePath] else {
            throw ResolveError.rejectedPath
        }

        let resolvedRoot = webRoot.resolvingSymlinksInPath().standardizedFileURL
        guard resolvedRoot.path != "/",
              !resolvedRoot.path.contains("/Library/Application Support/") else {
            throw ResolveError.outsideResourceRoot
        }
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
              !isDirectory.boolValue,
              (try? resolvedTarget.resourceValues(forKeys: [.isSymbolicLinkKey])
                .isSymbolicLink) != true else {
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
        guard Self.productMimeType(for: relativePath) == entry.mimeType else {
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

    private static func productMimeType(for relativePath: String) -> String? {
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

    private func isExcludedProductPath(_ relativePath: String) -> Bool {
        let lower = relativePath.lowercased()
        return lower.hasPrefix("jnd/")
            || lower.contains("/jnd/")
            || lower.hasSuffix("brm-fingerprint-cuvs.sqlite")
            || lower.hasSuffix(".sqlite-wal")
            || lower.hasSuffix(".sqlite-shm")
            || lower.hasSuffix(".bak")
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
        let isEntry = path == "index.html" || path == "index-m1c.html"
        let isAsset = segments.count >= 2 &&
            segments[0] == "assets" &&
            segments.allSatisfy({ validAssetName(String($0)) })
        guard isEntry || isAsset else {
            return ("<unresolved>", "unknown")
        }

        let ext = URL(fileURLWithPath: path).pathExtension.lowercased()
        let type: String
        switch ext {
        case "html": type = "html"
        case "js": type = "javascript"
        case "css": type = "css"
        case "wasm": type = "wasm"
        case "sqlite", "db": type = "sqlite"
        case "json": type = "json"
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

    private static func dispatchCallbackOnMain(_ callback: @escaping () -> Void) {
        DispatchQueue.main.async(execute: callback)
    }

    private func requestStatus(for task: any WKURLSchemeTask) -> RequestStatus? {
        stateLock.lock()
        defer { stateLock.unlock() }
        return requestStates[ObjectIdentifier(task)]?.status
    }

    private func currentStatus(for state: RequestState) -> RequestStatus {
        stateLock.lock()
        let status = state.status
        stateLock.unlock()
        return status
    }

    func diagnosticSnapshot() -> [[String: String]] {
        stateLock.lock()
        defer { stateLock.unlock() }
        return requestStates.values
            .sorted { $0.requestID < $1.requestID }
            .prefix(maxLoggedRequests)
            .map {
                [
                    "requestID": String($0.requestID),
                    "relativePath": $0.relativePath,
                    "resourceType": $0.resourceType,
                    "status": $0.status.rawValue,
                ]
            }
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
            let fixtureEntries = try fileManager.contentsOfDirectory(
                at: bundleWebRoot,
                includingPropertiesForKeys: [.isDirectoryKey, .isSymbolicLinkKey],
                options: [.skipsHiddenFiles]
            )
            for eachEntry in fixtureEntries {
                let destination = tempWeb.appendingPathComponent(eachEntry.lastPathComponent)
                var directory = ObjCBool(false)
                if fileManager.fileExists(atPath: eachEntry.path, isDirectory: &directory),
                   directory.boolValue {
                    try fileManager.copyItem(at: eachEntry, to: destination)
                } else {
                    try fileManager.copyItem(at: eachEntry, to: destination)
                }
            }
            try Data(contentsOf: bundleManifestURL).write(to: tempManifest)
            try Data([0x89]).write(to: outsideFile)
            try fileManager.createSymbolicLink(at: symlinkFile, withDestinationURL: outsideFile)
        } catch {
            print("M2B1_HANDLER_TEST_SETUP_FAIL=controlled-fixture")
            exit(1)
        }

        let manifestHandler = LocalSchemeHandler(
            webRoot: tempWeb,
            productManifestURL: tempManifest
        )
        func rawPercentInputIsRejected(_ rawURL: String) -> Bool {
            guard !rawURL.lowercased().contains("%25") else {
                return true
            }
            let bytes = rawURL.utf8
            var index = bytes.startIndex
            var decoded = [UInt8]()
            while index != bytes.endIndex {
                let byte = bytes[index]
                if byte == 0x25 {
                    guard bytes.distance(from: index, to: bytes.endIndex) >= 3 else {
                        return true
                    }
                    let firstIndex = bytes.index(after: index)
                    let secondIndex = bytes.index(after: firstIndex)
                    let first = bytes[firstIndex]
                    let second = bytes[secondIndex]
                    func hexValue(_ value: UInt8) -> UInt8? {
                        switch value {
                        case 48...57: return value - 48
                        case 65...70: return value - 55
                        case 97...102: return value - 87
                        default: return nil
                        }
                    }
                    guard let high = hexValue(first),
                          let low = hexValue(second) else {
                        return true
                    }
                    decoded.append((high << 4) | low)
                    index = bytes.index(after: secondIndex)
                } else {
                    decoded.append(byte)
                    index = bytes.index(after: index)
                }
            }
            return String(bytes: Data(decoded), encoding: .utf8) == nil
        }
        func expectRawPercentInputRejected(_ name: String, _ rawURL: String) {
            guard rawPercentInputIsRejected(rawURL) else {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=\(name)=rawPercentInputAccepted")
                exit(1)
            }
            print("M2B1_HANDLER_TEST_RAW_PERCENT_PASS=\(name)")
        }
        func expectReject(
            _ name: String,
            _ urlString: String,
            _ expected: ResolveError
        ) {
            guard let parsed = URL(string: urlString) else {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=\(name)=invalidURLNotAssertable")
                exit(1)
            }
            if let components = URLComponents(url: parsed, resolvingAgainstBaseURL: false) {
                print(
                    "M2B1_HANDLER_TEST_URL_OBSERVATION=\(name)" +
                    "|original=\(urlString)" +
                    "|absolute=\(parsed.absoluteString)" +
                    "|path=\(parsed.path)" +
                    "|percentEncodedPath=\(components.percentEncodedPath)"
                )
            } else {
                print(
                    "M2B1_HANDLER_TEST_URL_OBSERVATION=\(name)" +
                    "|original=\(urlString)" +
                    "|absolute=\(parsed.absoluteString)" +
                    "|components=nil"
                )
            }
            do {
                _ = try manifestHandler.resolveResource(for: parsed)
                print("M2B1_HANDLER_TEST_REJECT_FAIL=\(name)=unexpectedSuccess")
                exit(1)
            } catch let error as ResolveError {
                if String(describing: error) != String(describing: expected) {
                    print("M2B1_HANDLER_TEST_REJECT_FAIL=\(name)=expected:\(expected) actual:\(error)")
                    exit(1)
                }
                print("M2B1_HANDLER_TEST_REJECT_PASS=\(name)")
            } catch {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=\(name)=unexpectedErrorType:\(error)")
                exit(1)
            }
        }

        expectReject("non-app-host", "brm-local://other/index.html", .rejectedHost)
        expectReject("userinfo", "brm-local://user@app/index.html", .rejectedAuthority)
        expectReject("port", "brm-local://app:1234/index.html", .rejectedAuthority)
        expectReject("query", "brm-local://app/index.html?x=1", .rejectedAuthority)
        expectReject("fragment", "brm-local://app/index.html#x", .rejectedAuthority)
        expectReject("dotdot", "brm-local://app/../index.html", .rejectedPath)
        expectReject("encoded-dotdot", "brm-local://app/%2e%2e/index.html", .rejectedPath)
        expectReject("encoded-dotdot-upper", "brm-local://app/%2E%2E/index.html", .rejectedPath)
        expectReject("encoded-dotdot-leading-dot", "brm-local://app/.%2e/index.html", .rejectedPath)
        expectReject("encoded-dotdot-trailing-dot", "brm-local://app/%2e./index.html", .rejectedPath)
        expectRawPercentInputRejected("raw-malformed-percent-zz", "brm-local://app/assets/%ZZ.js")
        expectRawPercentInputRejected("raw-malformed-percent-trailing", "brm-local://app/assets/%")
        expectRawPercentInputRejected("raw-malformed-percent-short", "brm-local://app/assets/%2")
        expectRawPercentInputRejected("raw-malformed-percent-nonhex", "brm-local://app/assets/%G0.js")
        expectRawPercentInputRejected("raw-malformed-percent-incomplete-utf8-overlong", "brm-local://app/assets/%C0%AF.js")
        expectRawPercentInputRejected("raw-malformed-percent-incomplete-utf8-short", "brm-local://app/assets/%E2%28%A1.js")
        expectRawPercentInputRejected("raw-double-encoding", "brm-local://app/assets/%252e%252e/index.js")
        expectReject("malformed-percent", "brm-local://app/assets/%ZZ.js", .rejectedPath)
        expectReject("double-encoding", "brm-local://app/assets/%252e%252e/index.js", .rejectedPath)
        expectReject("backslash", "brm-local://app/assets%5c..%5coutside.js", .rejectedPath)
        expectReject("nul", "brm-local://app/assets/%00.js", .rejectedPath)
        do {
            let savedIndex = tempRoot.appendingPathComponent("index.saved.html")
            try fileManager.moveItem(
                at: tempWeb.appendingPathComponent("index.html"),
                to: savedIndex
            )
            expectReject("missing-file", "brm-local://app/index.html", .missingFile)
            try fileManager.moveItem(at: savedIndex, to: tempWeb.appendingPathComponent("index.html"))
        } catch {
            print("M2B1_HANDLER_TEST_SETUP_FAIL=missing-file")
            exit(1)
        }
        expectReject("unlisted-file", "brm-local://app/assets/unlisted.js", .rejectedPath)
        expectReject("directory", "brm-local://app/assets/", .rejectedPath)
        do {
            let savedIndex = tempRoot.appendingPathComponent("index.saved.html")
            try fileManager.moveItem(
                at: tempWeb.appendingPathComponent("index.html"),
                to: savedIndex
            )
            try fileManager.createSymbolicLink(
                at: tempWeb.appendingPathComponent("index.html"),
                withDestinationURL: outsideFile
            )
            expectReject("symlink-escape", "brm-local://app/index.html", .outsideResourceRoot)
            try fileManager.removeItem(at: tempWeb.appendingPathComponent("index.html"))
            try fileManager.moveItem(at: savedIndex, to: tempWeb.appendingPathComponent("index.html"))
        } catch {
            print("M2B1_HANDLER_TEST_SETUP_FAIL=symlink-escape")
            exit(1)
        }
        expectReject("wal", "brm-local://app/assets/test.sqlite-wal", .rejectedPath)
        expectReject("shm", "brm-local://app/assets/test.sqlite-shm", .rejectedPath)
        expectReject("bak", "brm-local://app/assets/test.bak", .rejectedPath)
        expectReject("mime-mismatch", "brm-local://app/assets/index-zomOF-W3.css", .rejectedPath)
        expectReject("application-support-escape",
                     "brm-local://app/../../Library/Application%20Support/escape.js",
                     .rejectedPath)

        do {
            let actualIndex = bundleWebRoot.appendingPathComponent("index.html")
            guard let sourceData = try? Data(contentsOf: actualIndex),
                  sourceData.count > 0 else {
                print("M2B1_HANDLER_TEST_SETUP_FAIL=valid-index")
                exit(1)
            }
            let manifestData = try Data(contentsOf: bundleManifestURL)
            let manifestObject = try JSONSerialization.jsonObject(with: manifestData) as! [String: Any]
            let entries = manifestObject["entries"] as! [[String: Any]]
            for entry in entries {
                guard let relativePath = entry["relativePath"] as? String,
                      let bytes = entry["bytes"] as? Int,
                      let sha256 = entry["sha256"] as? String,
                      let url = URL(string: "brm-local://app/\(relativePath)") else {
                    print("M2B1_HANDLER_TEST_VALID_FAIL=manifest-entry=url")
                    exit(1)
                }
                let valid = try manifestHandler.resolveResource(for: url)
                let actualData = try Data(contentsOf: bundleWebRoot.appendingPathComponent(relativePath))
                guard valid.relativePath == relativePath,
                      valid.data == actualData,
                      valid.data.count == bytes,
                      valid.mimeType == Self.productMimeType(for: relativePath) else {
                    print("M2B1_HANDLER_TEST_VALID_FAIL=manifest-entry=\(relativePath)")
                    exit(1)
                }
                let digest = SHA256.hash(data: valid.data)
                let hash = digest.map { String(format: "%02x", $0) }.joined()
                guard hash == sha256 else {
                    print("M2B1_HANDLER_TEST_VALID_FAIL=manifest-entry-sha=\(relativePath)")
                    exit(1)
                }
            }
            print("M2B1_HANDLER_TEST_VALID_PASS=manifest-29-files")
            print("M2B1_HANDLER_TEST_VALID_PASS=index")
            try Data(repeating: 0x41, count: sourceData.count).write(
                to: tempWeb.appendingPathComponent("index.html")
            )
            expectReject("stale-sha", "brm-local://app/index.html", .staleShaIdentity)
            try Data(contentsOf: actualIndex).write(
                to: tempWeb.appendingPathComponent("index.html")
            )
            try Data([0x00, 0x01]).write(
                to: tempWeb.appendingPathComponent("index.html")
            )
            expectReject("stale-byte", "brm-local://app/index.html", .staleByteIdentity)
        } catch {
            print("M2B1_HANDLER_TEST_VALID_FAIL=index=unexpected")
            exit(1)
        }

        do {
            let duplicateManifest = tempRoot.appendingPathComponent("duplicate.json")
            var object = try JSONSerialization.jsonObject(
                with: Data(contentsOf: bundleManifestURL)
            ) as! [String: Any]
            var entries = object["entries"] as! [[String: Any]]
            entries.append(entries[0])
            object["entries"] = entries
            object["totalFiles"] = 30
            try JSONSerialization.data(withJSONObject: object).write(to: duplicateManifest)
            let handler = LocalSchemeHandler(
                webRoot: tempWeb,
                productManifestURL: duplicateManifest
            )
            guard let url = URL(string: "brm-local://app/index.html") else {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-duplicate=invalidFixture")
                exit(1)
            }
            do {
                _ = try handler.resolveResource(for: url)
                print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-duplicate=unexpectedSuccess")
                exit(1)
            } catch let error as ResolveError {
                guard error == ResolveError.staleManifest else {
                    print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-duplicate=wrongError")
                    exit(1)
                }
                print("M2B1_HANDLER_TEST_REJECT_PASS=manifest-duplicate")
            } catch {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-duplicate=unexpectedError")
                exit(1)
            }
        } catch {
            print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-duplicate=setup")
            exit(1)
        }

        do {
            let badManifest = tempRoot.appendingPathComponent("bad-sha.json")
            var object = try JSONSerialization.jsonObject(
                with: Data(contentsOf: bundleManifestURL)
            ) as! [String: Any]
            var entries = object["entries"] as! [[String: Any]]
            entries[0]["sha256"] = "x"
            object["entries"] = entries
            try JSONSerialization.data(withJSONObject: object).write(to: badManifest)
            let handler = LocalSchemeHandler(webRoot: tempWeb, productManifestURL: badManifest)
            guard let url = URL(string: "brm-local://app/index.html") else {
                print("M2B1_HANDLER_TEST_SETUP_FAIL=bad-sha-url")
                exit(1)
            }
            do {
                _ = try handler.resolveResource(for: url)
                print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-invalid-sha=unexpectedSuccess")
                exit(1)
            } catch let error as ResolveError {
                guard error == .staleManifest else {
                    print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-invalid-sha=wrongError")
                    exit(1)
                }
                print("M2B1_HANDLER_TEST_REJECT_PASS=manifest-invalid-sha")
            } catch {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-invalid-sha=unexpectedError")
                exit(1)
            }
        } catch {
            print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-invalid-sha=setup")
            exit(1)
        }

        do {
            let badTotal = tempRoot.appendingPathComponent("bad-total.json")
            var object = try JSONSerialization.jsonObject(
                with: Data(contentsOf: bundleManifestURL)
            ) as! [String: Any]
            object["totalBytes"] = 1
            try JSONSerialization.data(withJSONObject: object).write(to: badTotal)
            let handler = LocalSchemeHandler(webRoot: tempWeb, productManifestURL: badTotal)
            guard let url = URL(string: "brm-local://app/index.html") else {
                print("M2B1_HANDLER_TEST_SETUP_FAIL=bad-total-url")
                exit(1)
            }
            do {
                _ = try handler.resolveResource(for: url)
                print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-total-mismatch=unexpectedSuccess")
                exit(1)
            } catch let error as ResolveError {
                guard error == .staleManifest else {
                    print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-total-mismatch=wrongError")
                    exit(1)
                }
                print("M2B1_HANDLER_TEST_REJECT_PASS=manifest-total-mismatch")
            } catch {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-total-mismatch=unexpectedError")
                exit(1)
            }
        } catch {
            print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-total-mismatch=setup")
            exit(1)
        }

        let missingManifestHandler = LocalSchemeHandler(
            webRoot: tempWeb,
            productManifestURL: tempRoot.appendingPathComponent("missing.json")
        )
        if let url = URL(string: "brm-local://app/index.html") {
            do {
                _ = try missingManifestHandler.resolveResource(for: url)
                print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-missing=unexpectedSuccess")
                exit(1)
            } catch let error as ResolveError {
                guard error == .staleManifest else {
                    print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-missing=wrongError")
                    exit(1)
                }
                print("M2B1_HANDLER_TEST_REJECT_PASS=manifest-missing")
            } catch {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=manifest-missing=unexpectedError")
                exit(1)
            }
        } else {
            print("M2B1_HANDLER_TEST_SETUP_FAIL=manifest-missing-url")
            exit(1)
        }

        if let url = URL(string: "brm-local://app/index.html") {
            let webView = WKWebView(frame: .zero)
            func runCancellationCase(
                _ name: String,
                resolver: @escaping ResourceResolver
            ) {
                let resolverStarted = DispatchSemaphore(value: 0)
                let releaseResolver = DispatchSemaphore(value: 0)
                let callbackCompleted = DispatchSemaphore(value: 0)
                let callbackQueue = DispatchQueue(label: "brm.m2b1.cancellation.\(name)")
                let handler = LocalSchemeHandler(
                    webRoot: tempWeb,
                    productManifestURL: tempManifest,
                    resourceResolver: { requestURL in
                        resolverStarted.signal()
                        guard releaseResolver.wait(timeout: .now() + 5) == .success else {
                            throw ResolveError.staleByteIdentity
                        }
                        return try resolver(requestURL)
                    },
                    callbackDispatcher: { callback in
                        callbackQueue.async {
                            callback()
                            callbackCompleted.signal()
                        }
                    }
                )
                let task = MockURLSchemeTask(request: URLRequest(url: url))
                handler.webView(webView, start: task)
                guard resolverStarted.wait(timeout: .now() + 5) == .success,
                      handler.requestStatus(for: task) == .resolving,
                      task.receivedResponse == 0,
                      task.receivedData == 0,
                      task.failed == 0,
                      task.finished == 0 else {
                    releaseResolver.signal()
                    print("M2B1_HANDLER_TEST_REJECT_FAIL=\(name)=resolverNotPending")
                    exit(1)
                }

                handler.webView(webView, stop: task)
                handler.webView(webView, stop: task)
                guard handler.requestStatus(for: task) == .cancelled else {
                    releaseResolver.signal()
                    print("M2B1_HANDLER_TEST_REJECT_FAIL=\(name)=notCancelled")
                    exit(1)
                }

                releaseResolver.signal()
                guard callbackCompleted.wait(timeout: .now() + 5) == .success else {
                    print("M2B1_HANDLER_TEST_REJECT_FAIL=\(name)=completionNotObserved")
                    exit(1)
                }
                guard handler.requestStatus(for: task) == .cancelled,
                      task.receivedResponse == 0,
                      task.receivedData == 0,
                      task.failed == 0,
                      task.finished == 0 else {
                    print("M2B1_HANDLER_TEST_REJECT_FAIL=\(name)=taskCallbackOccurred")
                    exit(1)
                }
                print("M2B1_HANDLER_TEST_REJECT_PASS=\(name)")
            }

            runCancellationCase("cancellation-success") { requestURL in
                ResolvedResource(
                    url: requestURL,
                    relativePath: "index.html",
                    mimeType: "text/html",
                    data: Data("cancelled fixture".utf8)
                )
            }
            runCancellationCase("cancellation-resolve-failure") { _ in
                throw ResolveError.staleByteIdentity
            }

            let resolverStarted = DispatchSemaphore(value: 0)
            let releaseResolver = DispatchSemaphore(value: 0)
            let callbackCompleted = DispatchSemaphore(value: 0)
            let callbackQueue = DispatchQueue(label: "brm.m2b1.duplicate-start")
            let resolverLock = NSLock()
            var resolverCount = 0
            let duplicateData = Data("duplicate start fixture".utf8)
            let duplicateHandler = LocalSchemeHandler(
                webRoot: tempWeb,
                productManifestURL: tempManifest,
                resourceResolver: { requestURL in
                    resolverLock.lock()
                    resolverCount += 1
                    resolverLock.unlock()
                    resolverStarted.signal()
                    guard releaseResolver.wait(timeout: .now() + 5) == .success else {
                        throw ResolveError.staleByteIdentity
                    }
                    return ResolvedResource(
                        url: requestURL,
                        relativePath: "index.html",
                        mimeType: "text/html",
                        data: duplicateData
                    )
                },
                callbackDispatcher: { callback in
                    callbackQueue.async {
                        callback()
                        callbackCompleted.signal()
                    }
                }
            )
            let duplicateTask = MockURLSchemeTask(request: URLRequest(url: url))
            duplicateHandler.webView(webView, start: duplicateTask)
            duplicateHandler.webView(webView, start: duplicateTask)
            guard resolverStarted.wait(timeout: .now() + 5) == .success,
                  duplicateHandler.requestStatus(for: duplicateTask) == .resolving,
                  duplicateTask.receivedResponse == 0,
                  duplicateTask.receivedData == 0,
                  duplicateTask.failed == 0,
                  duplicateTask.finished == 0 else {
                releaseResolver.signal()
                print("M2B1_HANDLER_TEST_REJECT_FAIL=duplicate-start=resolverNotPending")
                exit(1)
            }
            releaseResolver.signal()
            guard callbackCompleted.wait(timeout: .now() + 5) == .success else {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=duplicate-start=completionNotObserved")
                exit(1)
            }
            resolverLock.lock()
            let completedResolverCount = resolverCount
            resolverLock.unlock()
            guard completedResolverCount == 1,
                  duplicateHandler.requestStatus(for: duplicateTask) == .finished,
                  duplicateTask.receivedResponse == 1,
                  duplicateTask.receivedData == duplicateData.count,
                  duplicateTask.failed == 0,
                  duplicateTask.finished == 1 else {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=duplicate-start=unexpectedTerminalCallbacks")
                exit(1)
            }
            duplicateHandler.webView(webView, stop: duplicateTask)
            duplicateHandler.webView(webView, stop: duplicateTask)
            guard duplicateHandler.requestStatus(for: duplicateTask) == .finished,
                  duplicateTask.receivedResponse == 1,
                  duplicateTask.receivedData == duplicateData.count,
                  duplicateTask.failed == 0,
                  duplicateTask.finished == 1 else {
                print("M2B1_HANDLER_TEST_REJECT_FAIL=completed-stop=secondTerminalCallback")
                exit(1)
            }
            print("M2B1_HANDLER_TEST_REJECT_PASS=duplicate-start-finish-failure")
            print("M2B1_HANDLER_TEST_REJECT_PASS=completed-stop-idempotent")
        } else {
            print("M2B1_HANDLER_TEST_SETUP_FAIL=cancellation-url")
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
