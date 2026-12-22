using System.Text;
using System.Text.Json;
using System.IO;
using System.Threading.Tasks;
using System.Windows;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

namespace BibleResearch;

public partial class MainWindow : Window
{
    private const string VirtualHost = "appassets.example";
    private const string VirtualOrigin = "https://appassets.example/";
    private static readonly string ProductDataDirectory =
        Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Aloudbibles.BibleResearch");
    private static readonly string ProfileDirectory =
        Path.Combine(ProductDataDirectory, "WebView2", "EBWebView");
    private static readonly string CheckDirectory =
        Path.Combine(ProductDataDirectory, "Diagnostics");
    private string _activeProfileDirectory = ProfileDirectory;

    public MainWindow()
    {
        InitializeComponent();
        Closed += MainWindow_Closed;
        InitializeWebViewAsync();
    }

    private async void InitializeWebViewAsync()
    {
        try
        {
            _activeProfileDirectory = ProfileDirectory;

            Directory.CreateDirectory(_activeProfileDirectory);
            Directory.CreateDirectory(CheckDirectory);

            var webRoot = Path.Combine(AppContext.BaseDirectory, "web", "dist");
            if (!Directory.Exists(webRoot) ||
                !File.Exists(Path.Combine(webRoot, "index.html")))
            {
                throw new InvalidOperationException(
                    $"Offline web resources are missing: {webRoot}");
            }

            WebView.CreationProperties = new CoreWebView2CreationProperties
            {
                UserDataFolder = _activeProfileDirectory,
            };

            await WebView.EnsureCoreWebView2Async();
            WebView.CoreWebView2.Settings.AreDevToolsEnabled = false;
            WebView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
            WebView.CoreWebView2.Settings.IsStatusBarEnabled = false;
            WebView.CoreWebView2.Settings.IsZoomControlEnabled = false;
            WebView.CoreWebView2.Settings.AreBrowserAcceleratorKeysEnabled = false;

            WebView.CoreWebView2.SetVirtualHostNameToFolderMapping(
                VirtualHost,
                webRoot,
                CoreWebView2HostResourceAccessKind.Allow);

            WebView.CoreWebView2.NavigationStarting += CoreWebView2_NavigationStarting;
            WebView.CoreWebView2.NavigationCompleted += CoreWebView2_NavigationCompleted;
            WebView.CoreWebView2.WebResourceRequested += CoreWebView2_WebResourceRequested;
            WebView.CoreWebView2.WebResourceResponseReceived += CoreWebView2_ResponseReceived;
            WebView.CoreWebView2.AddWebResourceRequestedFilter(
                "*",
                CoreWebView2WebResourceContext.All);

            AppendCheckJson(new
            {
                kind = "profile",
                activeProfileDirectory = _activeProfileDirectory,
                stableProfileDirectory = ProfileDirectory,
            });

            WebView.CoreWebView2.Navigate(VirtualOrigin + "index.html");
        }
        catch (Exception error)
        {
            ShowFatalError(error);
        }
    }

    private void CoreWebView2_NavigationStarting(
        object sender,
        CoreWebView2NavigationStartingEventArgs args)
    {
        if (!args.Uri.StartsWith(VirtualOrigin, StringComparison.Ordinal))
        {
            args.Cancel = true;
            AppendCheckJson(new
            {
                kind = "external-navigation-refused",
                uri = args.Uri,
            });
        }
    }

    private void CoreWebView2_WebResourceRequested(
        object sender,
        CoreWebView2WebResourceRequestedEventArgs args)
    {
        var external = !args.Request.Uri.StartsWith(VirtualOrigin, StringComparison.Ordinal);
        AppendCheckJson(new
        {
            kind = "request",
            uri = args.Request.Uri,
            method = args.Request.Method,
            external,
        });
    }

    private void CoreWebView2_ResponseReceived(
        object sender,
        CoreWebView2WebResourceResponseReceivedEventArgs args)
    {
        AppendCheckJson(new
        {
            kind = "response",
            uri = args.Request.Uri,
            status = args.Response.StatusCode,
            reason = args.Response.ReasonPhrase,
            contentType = args.Response.Headers.GetHeader("Content-Type"),
        });
    }

    private void CoreWebView2_NavigationCompleted(
        object sender,
        CoreWebView2NavigationCompletedEventArgs args)
    {
        if (!args.IsSuccess)
        {
            ShowFatalError(new InvalidOperationException(
                $"Navigation failed: WebErrorStatus={args.WebErrorStatus}"));
            return;
        }
        _ = RunOfflineResourceCheckAsync(WebView.CoreWebView2);
    }

    private async Task RunOfflineResourceCheckAsync(CoreWebView2 core)
    {
        try
        {
            var cryptoResult = await core.ExecuteScriptAsync(
                "JSON.stringify({ isSecureContext, cryptoSubtle: !!globalThis.crypto?.subtle })");
            AppendCheckJson(new
            {
                kind = "webcrypto-check",
                result = cryptoResult,
            });
        }
        catch (Exception error)
        {
            AppendCheckJson(new
            {
                kind = "webcrypto-check-error",
                error = error.ToString(),
            });
        }

        const string script = """
            (async () => {
              const paths = [
                "/",
                "/assets/bible/bundled-library-index.json",
                "/assets/bible/bundled/bibles.sqlite",
                "/assets/bible/CUVS/CUVS.db",
                "/assets/bible/CUVS/CUVS.txt",
                "/assets/bible/KJV/KJV.db",
                "/assets/bible/KJV/KJV.txt",
                "/fingerprint-candidates/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite",
                "/assets/brm-fingerprint-kjv.sqlite",
                "/assets/sql-wasm-B-9ndiyM.wasm"
              ];
              const out = {
                isSecureContext,
                cryptoSubtle: !!globalThis.crypto?.subtle,
                resources: []
              };
              for (const path of paths) {
                try {
                  const response = await fetch(path, { cache: "no-store" });
                  const bytes = await response.arrayBuffer();
                  let sha256 = null;
                  if (globalThis.crypto?.subtle) {
                    const digest = await crypto.subtle.digest("SHA-256", bytes);
                    sha256 = Array.from(new Uint8Array(digest))
                      .map(v => v.toString(16).padStart(2, "0")).join("");
                  }
                  out.resources.push({
                    path,
                    status: response.status,
                    contentType: response.headers.get("content-type"),
                    bytes: bytes.byteLength,
                    sha256
                  });
                } catch (error) {
                  out.resources.push({ path, error: String(error) });
                }
              }
              try {
                const response = await fetch("/__brm_n1_missing_resource__", { cache: "no-store" });
                out.missingResource = {
                  status: response.status,
                  contentType: response.headers.get("content-type"),
                  bodyPrefix: (await response.text()).slice(0, 80)
                };
              } catch (error) {
                out.missingResource = { error: String(error) };
              }
              return JSON.stringify(out);
            })()
            """;

        try
        {
            var result = await core.ExecuteScriptAsync(script);
            AppendCheckJson(new
            {
                kind = "offline-resource-check",
                result,
            });
        }
        catch (Exception error)
        {
            AppendCheckJson(new
            {
                kind = "offline-resource-check-error",
                error = error.ToString(),
            });
        }
    }

    private void MainWindow_Closed(object? sender, EventArgs args)
    {
        try
        {
            WebView.Dispose();
        }
        catch
        {
            // Cleanup failure remains visible through process exit diagnostics.
        }
    }

    private void ShowFatalError(Exception error)
    {
        var panel = new System.Windows.Controls.StackPanel
        {
            Margin = new Thickness(24),
        };
        panel.Children.Add(new System.Windows.Controls.TextBlock
        {
            Text = "Bible Research Host Prototype failed",
            FontSize = 20,
        });
        panel.Children.Add(new System.Windows.Controls.TextBlock
        {
            Text = error.ToString(),
            TextWrapping = TextWrapping.Wrap,
        });
        Content = panel;
    }

    private void AppendCheckJson(object value)
    {
        try
        {
            var line = JsonSerializer.Serialize(value);
            var path = Path.Combine(CheckDirectory, "b5-2-windows-host.jsonl");
            File.AppendAllText(path, line + Environment.NewLine, Encoding.UTF8);
        }
        catch
        {
            // Test logging failure must remain explicit in the UI/process.
        }
    }
}
