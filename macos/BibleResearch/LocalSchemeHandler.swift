import Foundation
import WebKit

final class LocalSchemeHandler: NSObject, WKURLSchemeHandler {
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
        case outsideResourceRoot
        case missingFile
        case unreadableFile
        case directory
    }

    private let webRoot: URL
    private let stateLock = NSLock()
    private var cancelledTasks = Set<ObjectIdentifier>()
    private var finishedTasks = Set<ObjectIdentifier>()

    init(webRoot: URL) {
        let root = webRoot.standardizedFileURL
        self.webRoot = root.resolvingSymlinksInPath().standardizedFileURL
        super.init()
    }

    func webView(_ webView: WKWebView,
                 start urlSchemeTask: any WKURLSchemeTask) {
        let requestURL = urlSchemeTask.request.url
        print("M1CE_SCHEME_REQUEST url=\(requestURL?.absoluteString ?? "<nil>")")

        guard let requestURL = requestURL else {
            finishFailure(
                urlSchemeTask,
                phase: "INVALID_REQUEST_URL",
                error: nsError(URLError(.badURL))
            )
            return
        }

        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            guard let self = self else {
                let error = NSError(
                    domain: "BibleResearch.LocalScheme",
                    code: 1,
                    userInfo: [NSLocalizedDescriptionKey: "Handler released"]
                )
                DispatchQueue.main.async {
                    urlSchemeTask.didFailWithError(error)
                }
                return
            }

            do {
                let resource = try self.resolveResource(for: requestURL)
                DispatchQueue.main.async { [weak self] in
                    guard let self = self else { return }
                    guard self.beginDelivery(for: urlSchemeTask) else { return }

                    let response = URLResponse(
                        url: resource.url,
                        mimeType: resource.mimeType,
                        expectedContentLength: resource.data.count,
                        textEncodingName: "utf-8"
                    )

                    guard self.beginCallback(for: urlSchemeTask) else { return }
                    urlSchemeTask.didReceive(response)
                    guard self.beginCallback(for: urlSchemeTask) else { return }
                    urlSchemeTask.didReceive(resource.data)
                    guard self.beginCallback(for: urlSchemeTask) else {
                        return
                    }

                    guard self.claimFinished(for: urlSchemeTask) else {
                        return
                    }
                    urlSchemeTask.didFinish()
                    print(
                        "M1CE_SCHEME_FILE_SERVED " +
                        "relativePath=\(resource.relativePath) " +
                        "mime=\(resource.mimeType) " +
                        "bytes=\(resource.data.count)"
                    )
                }
            } catch {
                let phase: String
                if let resolveError = error as? ResolveError {
                    phase = String(describing: resolveError).uppercased()
                } else {
                    phase = "READ_FAILED"
                }
                DispatchQueue.main.async { [weak self] in
                    guard let self = self else { return }
                    self.finishFailure(
                        urlSchemeTask,
                        phase: phase,
                        error: self.nsError(error)
                    )
                }
            }
        }
    }

    func webView(_ webView: WKWebView,
                 stop urlSchemeTask: any WKURLSchemeTask) {
        let id = ObjectIdentifier(urlSchemeTask)
        stateLock.lock()
        if !finishedTasks.contains(id) {
            cancelledTasks.insert(id)
        }
        stateLock.unlock()
        print("M1CE_SCHEME_TASK_CANCELLED")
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

        var isReadable = false
        if let values = try? resolvedTarget.resourceValues(
            forKeys: [.isReadableKey, .isRegularFileKey]
        ) {
            isReadable = values.isReadable == true
            if values.isRegularFile != true {
                throw ResolveError.unreadableFile
            }
        }
        guard isReadable,
              FileManager.default.isReadableFile(atPath: resolvedTarget.path) else {
            throw ResolveError.unreadableFile
        }

        guard let data = try? Data(contentsOf: resolvedTarget, options: .mappedIfSafe) else {
            throw ResolveError.unreadableFile
        }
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
        return NSError(
            domain: "BibleResearch.LocalScheme",
            code: 100,
            userInfo: [NSLocalizedDescriptionKey: error.localizedDescription]
        )
    }

    private func beginDelivery(for task: any WKURLSchemeTask) -> Bool {
        let id = ObjectIdentifier(task)
        stateLock.lock()
        defer { stateLock.unlock() }
        if cancelledTasks.contains(id) || finishedTasks.contains(id) {
            return false
        }
        return true
    }

    private func beginCallback(for task: any WKURLSchemeTask) -> Bool {
        beginDelivery(for: task)
    }

    private func claimFinished(for task: any WKURLSchemeTask) -> Bool {
        let id = ObjectIdentifier(task)
        stateLock.lock()
        if cancelledTasks.contains(id) || finishedTasks.contains(id) {
            stateLock.unlock()
            return false
        }
        finishedTasks.insert(id)
        stateLock.unlock()
        return true
    }

    private func finishFailure(
        _ task: any WKURLSchemeTask,
        phase: String,
        error: NSError
    ) {
        let id = ObjectIdentifier(task)
        stateLock.lock()
        if cancelledTasks.contains(id) || finishedTasks.contains(id) {
            stateLock.unlock()
            return
        }
        finishedTasks.insert(id)
        stateLock.unlock()
        print("M1CE_SCHEME_REQUEST_REJECTED phase=\(phase)")
        task.didFailWithError(error)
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
