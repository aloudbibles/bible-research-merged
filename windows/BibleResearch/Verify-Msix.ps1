param(
    [string]$PackagePath = "C:\Temp\brm-msix-n6d\BibleResearch-1.0.3.0-x64.msix",
    [string]$OutputRoot = "C:\Temp\brm-msix-n6d",
    [string]$PackageVersion = "1.0.3.0"
)

$ErrorActionPreference = "Stop"

$makeAppx = Get-ChildItem "C:\Program Files (x86)\Windows Kits\10\bin" -Recurse -Filter makeappx.exe -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -match "\\10\.0\.(22621|26100)\.0\\x64\\makeappx\.exe$" } |
    Sort-Object FullName -Descending |
    Select-Object -First 1 -ExpandProperty FullName
if (-not $makeAppx) { throw "MakeAppx x64 was not found." }
if (-not (Test-Path $PackagePath)) { throw "MSIX package is missing: $PackagePath" }

$unpack = Join-Path $OutputRoot "verified-layout"
Remove-Item -Path $unpack -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Path $unpack -Force | Out-Null
& $makeAppx unpack /p $PackagePath /d $unpack /o
if ($LASTEXITCODE -ne 0) { throw "MakeAppx unpack failed." }

$manifestPath = Join-Path $unpack "AppxManifest.xml"
[xml]$manifest = Get-Content $manifestPath
$ns = New-Object System.Xml.XmlNamespaceManager($manifest.NameTable)
$ns.AddNamespace("p", "http://schemas.microsoft.com/appx/manifest/foundation/windows10")
$ns.AddNamespace("uap", "http://schemas.microsoft.com/appx/manifest/uap/windows10")
$ns.AddNamespace("rescap", "http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities")

$identity = $manifest.SelectSingleNode("/p:Package/p:Identity", $ns)
if ($identity.Name -ne "Aloudbibles.BibleResearch") { throw "Identity Name mismatch." }
if ($identity.Publisher -ne "CN=E2AE7839-0E0B-4F97-B45C-344D5654144F") { throw "Publisher mismatch." }
if ($identity.Version -ne $PackageVersion) { throw "Version mismatch." }
if ($identity.ProcessorArchitecture -ne "x64") { throw "Architecture mismatch." }

$application = $manifest.SelectSingleNode("/p:Package/p:Applications/p:Application", $ns)
if (-not $application) { throw "Application entry is missing." }
if ($application.Executable -ne "BibleResearch.exe") { throw "Executable mismatch." }
if ($application.EntryPoint -ne "Windows.FullTrustApplication") { throw "Full-trust EntryPoint mismatch." }

$visualElements = $application.SelectSingleNode("uap:VisualElements", $ns)
if (-not $visualElements) { throw "MSIX VisualElements is missing." }
$visualAssetRefs = @{
    "Square44x44Logo" = $visualElements.Square44x44Logo
    "Square150x150Logo" = $visualElements.Square150x150Logo
}
$defaultTile = $visualElements.SelectSingleNode("uap:DefaultTile", $ns)
if ($defaultTile) {
    $visualAssetRefs["Square71x71Logo"] = $defaultTile.Square71x71Logo
    $visualAssetRefs["Square310x310Logo"] = $defaultTile.Square310x310Logo
    $visualAssetRefs["Wide310x150Logo"] = $defaultTile.Wide310x150Logo
}
$properties = $manifest.SelectSingleNode("/p:Package/p:Properties", $ns)
if (-not $properties) { throw "MSIX Properties is missing." }
$visualAssetRefs["StoreLogo"] = $properties.Logo
$splashScreen = $visualElements.SelectSingleNode("uap:SplashScreen", $ns)
if ($splashScreen) {
    $visualAssetRefs["SplashScreen"] = $splashScreen.Image
}

$expectedVisualDimensions = @{
    "Assets\Square44x44Logo.png" = @(44,44)
    "Assets\Square71x71Logo.png" = @(71,71)
    "Assets\Square150x150Logo.png" = @(150,150)
    "Assets\Square310x310Logo.png" = @(310,310)
    "Assets\StoreLogo.png" = @(50,50)
    "Assets\Wide310x150Logo.png" = @(310,150)
    "Assets\SplashScreen.png" = @(620,300)
}
Add-Type -AssemblyName System.Drawing
foreach ($entry in $visualAssetRefs.GetEnumerator()) {
    $relative = [string]$entry.Value
    if (-not $relative) { throw ("MSIX visual asset reference is missing: " + $entry.Key) }
    $path = Join-Path $unpack $relative
    if (-not (Test-Path $path)) { throw ("MSIX visual asset is missing: " + $relative) }
}
foreach ($relative in $expectedVisualDimensions.Keys) {
    $path = Join-Path $unpack $relative
    if (-not (Test-Path $path)) { throw ("Expected visual asset is missing: " + $relative) }
    $image = [System.Drawing.Image]::FromFile($path)
    try {
        $expected = $expectedVisualDimensions[$relative]
        if ($image.Width -ne $expected[0] -or $image.Height -ne $expected[1]) {
            throw ("Visual asset dimension mismatch: " + $relative)
        }
    } finally {
        $image.Dispose()
    }
}

$runFullTrust = $manifest.SelectSingleNode("/p:Package/p:Capabilities/rescap:Capability[@Name='runFullTrust']", $ns)
if (-not $runFullTrust) { throw "runFullTrust capability is missing." }

$requiredFiles = @(
    "BibleResearch.exe",
    "web\dist\index.html",
    "web\dist\fingerprint-candidates\cuvs-ui-v1\BRM_CUVS_FINGERPRINT_UI_V1.sqlite",
    "web\dist\assets\brm-fingerprint-kjv.sqlite",
    "web\dist\assets\bible\CUVS\CUVS.db",
    "web\dist\assets\bible\CUVS\CUVS.txt",
    "web\dist\assets\bible\KJV\KJV.db",
    "web\dist\assets\bible\KJV\KJV.txt"
)
foreach ($relative in $requiredFiles) {
    $path = Join-Path $unpack $relative
    if (-not (Test-Path $path)) { throw "Required package file is missing: $relative" }
}

$expected = @{
    "web\dist\fingerprint-candidates\cuvs-ui-v1\BRM_CUVS_FINGERPRINT_UI_V1.sqlite" = @{ bytes = 17506304; sha256 = "29698e86d86fc23ea3da722c235d4b8ea92b0a9e1b8739db87420411f28b9d15" }
    "web\dist\assets\brm-fingerprint-kjv.sqlite" = @{ bytes = 84320256; sha256 = "e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67" }
    "web\dist\assets\bible\CUVS\CUVS.db" = @{ bytes = 844800; sha256 = "d7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3" }
    "web\dist\assets\bible\CUVS\CUVS.txt" = @{ bytes = 3159350; sha256 = "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3" }
    "web\dist\assets\bible\KJV\KJV.db" = @{ bytes = 866304; sha256 = "2b94be4ffe7a22b147c494da6eabbd7fbd05493d8d3e29d29b2a49aa2d44d873" }
    "web\dist\assets\bible\KJV\KJV.txt" = @{ bytes = 4106803; sha256 = "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715" }
}
$expected["web\dist\assets\sql-wasm-B-9ndiyM.wasm"] = @{ bytes = 685235; sha256 = "0dfeecda2070b36da0cd4f6afa250af9453de528a983770f85b13d5d6b667572" }

foreach ($relative in $expected.Keys) {
    $path = Join-Path $unpack $relative
    $item = Get-Item $path
    $hash = (Get-FileHash $path -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($item.Length -ne $expected[$relative].bytes -or $hash -ne $expected[$relative].sha256) {
        throw "Package resource identity mismatch: $relative"
    }
}

$allFiles = Get-ChildItem $unpack -Recurse -File
foreach ($file in $allFiles) {
    $name = $file.FullName
    if ($name -match "brm-fingerprint-cuvs\.sqlite|\\JND\\|\\local-input\\|\\local-output\\|\\.git\\|b5-2-n1-host\.jsonl") {
        throw "Forbidden package content: $($file.FullName)"
    }
}

$packageHash = (Get-FileHash $PackagePath -Algorithm SHA256).Hash.ToLowerInvariant()
$packageInfo = Get-Item $PackagePath
$report = [ordered]@{
    identityName = $identity.Name
    publisher = $identity.Publisher
    version = $identity.Version
    architecture = $identity.ProcessorArchitecture
    executable = $application.Executable
    packagePath = $packagePath
    packageBytes = $packageInfo.Length
    packageSha256 = $packageHash
    packageFileCount = $allFiles.Count
    verifiedAtUtc = [DateTime]::UtcNow.ToString("o")
}
$reportPath = Join-Path $OutputRoot "package-identity-audit.json"
$report | ConvertTo-Json -Depth 4 | Set-Content -Encoding UTF8 $reportPath

Write-Output "B5.2-N3 MSIX IDENTITY AND RESOURCE AUDIT: PASS"
Write-Output ("PackageSha256=" + $packageHash)
