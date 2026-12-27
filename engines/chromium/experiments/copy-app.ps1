# Copies the built browser without its build files, so that a test keeps running while the next build starts.
param([string] $To)
. "$PSScriptRoot\env.ps1"; Set-Location $Src
if (Test-Path $To) { throw "$To already exists" }
New-Item -ItemType Directory $To | Out-Null
$deps = @('chrome.exe') + @(cmd /c "$Depot\gn.bat" desc out/Orb //chrome:chrome runtime_deps 2>$null | Where-Object { $_ -and $_ -notmatch '^\.\./|\.pdb$|^(ERROR|WARNING)' })
foreach ($d in $deps | Select-Object -Unique) {
    $rel = ($d -replace '^\./').TrimEnd('/'); $from = "out\Orb\$rel"
    if (-not (Test-Path $from)) { "missing $rel"; continue }
    $target = "$To\$rel"; New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
    Copy-Item $from (Split-Path $target) -Recurse -Force
}
"$([math]::Round((Get-ChildItem $To -Recurse -File | Measure-Object Length -Sum).Sum / 1GB, 2)) GB"
# The sandbox needs read access for its processes. Chromium's own script does the same for the build folder.
cmd /c "$Depot\vpython3.bat" build\win\set_appcontainer_acls.py "--dir=$To" "--stamp=$Root\tmp\acl.stamp"
"access for the sandbox: exit $LASTEXITCODE"
