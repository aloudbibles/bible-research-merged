param(
    [string]$OutputRoot = "C:\Temp\brm-msix-n6d",
    [string]$PackageVersion = "1.0.3.0"
)

$ErrorActionPreference = "Stop"

$repo = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$project = Join-Path $PSScriptRoot "BibleResearch.csproj"
$manifest = Join-Path $PSScriptRoot "Package.appxmanifest"
$dist = Join-Path $repo "dist"
$outputRoot = $OutputRoot
$publish = Join-Path $outputRoot "publish"
$layout = Join-Path $outputRoot "layout"
$msix = Join-Path $outputRoot ("BibleResearch-" + $PackageVersion + "-x64.msix")
$log = Join-Path $outputRoot "build.log"

$makeAppx = Get-ChildItem "C:\Program Files (x86)\Windows Kits\10\bin" -Recurse -Filter makeappx.exe -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -match "\\10\.0\.(22621|26100)\.0\\x64\\makeappx\.exe$" } |
    Sort-Object FullName -Descending |
    Select-Object -First 1 -ExpandProperty FullName
$msbuild = "C:\Program Files\Microsoft Visual Studio\2022\Enterprise\MSBuild\Current\Bin\MSBuild.exe"

if (-not $makeAppx) { throw "MakeAppx x64 was not found." }
if (-not (Test-Path $msbuild)) { throw "Visual Studio 2022 Enterprise MSBuild was not found." }
if (-not (Test-Path $dist)) { throw "Default production dist directory is missing: $dist" }
if (-not (Test-Path (Join-Path $dist "index.html"))) { throw "dist/index.html is missing." }
if (-not (Test-Path $manifest)) { throw "Package.appxmanifest is missing." }

New-Item -ItemType Directory -Path $outputRoot -Force | Out-Null
Remove-Item -Path $publish -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path $layout -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path $msix -Force -ErrorAction SilentlyContinue

New-Item -ItemType Directory -Path $publish -Force | Out-Null
New-Item -ItemType Directory -Path $layout -Force | Out-Null

$exitCode = 0
try {
    & dotnet publish $project `
        --configuration Release `
        --runtime win-x64 `
        --self-contained false `
        -p:DebugType=None `
        -p:DebugSymbols=false `
        --output $publish 2>&1 | Tee-Object -FilePath $log -Append
    $exitCode = $LASTEXITCODE
    if ($exitCode -ne 0) { throw "dotnet publish failed with exit code $exitCode." }

    Copy-Item -Path (Join-Path $publish "*") -Destination $layout -Recurse -Force
    New-Item -ItemType Directory -Path (Join-Path $layout "web") -Force | Out-Null
    $packageWebRoot = Join-Path $layout "web\dist"
    New-Item -ItemType Directory -Path $packageWebRoot -Force | Out-Null
    Copy-Item -Path (Join-Path $dist "*") -Destination $packageWebRoot -Recurse -Force
    [xml]$manifestXml = Get-Content $manifest
    $manifestIdentity = $manifestXml.SelectSingleNode("/*[local-name()='Package']/*[local-name()='Identity']")
    if (-not $manifestIdentity) { throw "Package Identity is missing." }
    $manifestIdentity.SetAttribute("Version", $PackageVersion)
    $manifestXml.Save((Join-Path $layout "AppxManifest.xml"))

    $assetsSource = Join-Path $PSScriptRoot "Assets"
    if (-not (Test-Path $assetsSource)) { throw "MSIX visual assets directory is missing." }
    Copy-Item -Path $assetsSource -Destination (Join-Path $layout "Assets") -Recurse -Force

    & $makeAppx pack /d $layout /p $msix /o 2>&1 | Tee-Object -FilePath $log -Append
    $exitCode = $LASTEXITCODE
    if ($exitCode -ne 0) { throw "MakeAppx failed with exit code $exitCode." }

    Write-Output "MSIX BUILD: PASS"
    Write-Output "MSIX=$msix"
}
catch {
    Write-Output "MSIX BUILD: BLOCKED"
    Write-Output $_.Exception.Message
    exit 1
}
