$ErrorActionPreference = "Stop"

$repo = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$dist = Join-Path $repo "dist"
$log = "C:\Temp\brm-webview2-n1\b5-2-n1-host.jsonl"
$profile = "C:\Temp\brm-webview2-n1\profile"

$expected = @{
    "dist\fingerprint-candidates\cuvs-ui-v1\BRM_CUVS_FINGERPRINT_UI_V1.sqlite" = @{
        bytes = 17506304
        sha256 = "29698e86d86fc23ea3da722c235d4b8ea92b0a9e1b8739db87420411f28b9d15"
    }
    "dist\assets\brm-fingerprint-kjv.sqlite" = @{
        bytes = 84320256
        sha256 = "e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67"
    }
    "dist\assets\bible\CUVS\CUVS.db" = @{
        bytes = 844800
        sha256 = "d7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3"
    }
    "dist\assets\bible\CUVS\CUVS.txt" = @{
        bytes = 3159350
        sha256 = "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3"
    }
    "dist\assets\bible\KJV\KJV.db" = @{
        bytes = 866304
        sha256 = "2b94be4ffe7a22b147c494da6eabbd7fbd05493d8d3e29d29b2a49aa2d44d873"
    }
    "dist\assets\bible\KJV\KJV.txt" = @{
        bytes = 4106803
        sha256 = "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715"
    }
    "dist\assets\sql-wasm-B-9ndiyM.wasm" = @{
        bytes = 685235
        sha256 = "0dfeecda2070b36da0cd4f6afa250af9453de528a983770f85b13d5d6b667572"
    }
}

foreach ($relative in $expected.Keys) {
    $path = Join-Path $repo $relative
    $file = Get-Item $path
    $hash = (Get-FileHash $path -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($file.Length -ne $expected[$relative].bytes -or
        $hash -ne $expected[$relative].sha256) {
        throw "Resource identity mismatch: $relative"
    }
}

if (-not (Test-Path $log)) {
    throw "Host telemetry log is missing: $log"
}

$records = Get-Content $log | ForEach-Object { $_ | ConvertFrom-Json }
$externalRequests = $records |
    Where-Object { $_.kind -eq "request" -and $_.external -eq $true }
if ($externalRequests) {
    throw "External WebView2 resource request detected."
}

$candidateResponse = $records |
    Where-Object { $_.kind -eq "response" -and
        $_.uri -eq "https://appassets.example/fingerprint-candidates/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite" }
$kjvResponse = $records |
    Where-Object { $_.kind -eq "response" -and
        $_.uri -eq "https://appassets.example/assets/brm-fingerprint-kjv.sqlite" }
$oldCuvsResponse = $records |
    Where-Object { $_.kind -eq "response" -and
        $_.uri -match "brm-fingerprint-cuvs\.sqlite" }

if (-not $candidateResponse -or $candidateResponse.status -ne 200) {
    throw "CUVS UI V1 Candidate response was not verified."
}
if (-not $kjvResponse -or $kjvResponse.status -ne 200) {
    throw "KJV Native Fingerprint response was not verified."
}
if ($oldCuvsResponse) {
    throw "Old formal CUVS Fingerprint was requested."
}

Write-Output "B5.2-N1 OFFLINE HOST STATIC AND TELEMETRY VERIFICATION: PASS"
