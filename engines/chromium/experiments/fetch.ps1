# Downloads depot_tools and the pinned Chromium version. Safe to run again.
. "$PSScriptRoot\env.ps1"
$ErrorActionPreference = 'Continue'   # native tools write progress to stderr

if (-not (Test-Path "$Depot\.git")) {
    Invoke-Step 'depot-tools' { git clone https://chromium.googlesource.com/chromium/tools/depot_tools.git $Depot } 3
}
if (-not (Test-Path "$Depot\python3_bin_reldir.txt")) {
    Invoke-Step 'bootstrap' { cmd /c "$Depot\gclient.bat" --version } 3
}
$env:DEPOT_TOOLS_UPDATE = '0'         # keep the tools fixed for the measurement
Write-Log "depot_tools $(git -C $Depot rev-parse HEAD)"

New-Item -ItemType Directory -Force "$Root\chromium" | Out-Null
Set-Content "$Root\chromium\.gclient" @'
solutions = [
  {
    "name": "src",
    "url": "https://chromium.googlesource.com/chromium/src.git",
    "managed": False,
    "custom_deps": {},
    "custom_vars": {},
  },
]
'@
if (-not (Test-Path "$Src\.git")) {
    git init -q $Src
    git -C $Src remote add origin https://chromium.googlesource.com/chromium/src.git
}
git -C $Src rev-parse -q --verify "refs/tags/$Version^{commit}" *> $null
if ($LASTEXITCODE -ne 0) {
    Invoke-Step 'fetch-src' { git -C $Src fetch --progress --depth 1 origin "+refs/tags/${Version}:refs/tags/$Version" } 5
}
Invoke-Step 'checkout-src' { git -C $Src checkout -f --detach "refs/tags/$Version" }
Set-Location "$Root\chromium"
Invoke-Step 'sync-deps' { cmd /c "$Depot\gclient.bat" sync --no-history --nohooks -D --jobs 8 } 5
Write-Log 'DONE fetch'
