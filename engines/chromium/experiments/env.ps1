# Environment for Orb's Chromium test build. Applies to the calling process only;
# nothing is written to the user's or the system's settings.
# Everything large goes to one folder: $env:ORB_BUILD, or C:\orb-build.
$ErrorActionPreference = 'Stop'
$Root    = $env:ORB_BUILD ? $env:ORB_BUILD : 'C:\orb-build'
$Engine  = Split-Path -Parent $PSScriptRoot
$Version = (Get-Content "$Engine\VERSION").Trim()
$Depot   = "$Root\depot_tools"
$Src     = "$Root\chromium\src"
$Logs    = "$Root\logs"
New-Item -ItemType Directory -Force $Logs, "$Root\tmp", "$Root\cache" | Out-Null

$env:Path = "$Depot;$env:Path"
$env:DEPOT_TOOLS_WIN_TOOLCHAIN = '0'          # use the installed Visual Studio
$env:vs2026_install = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\18\BuildTools"
$env:DEPOT_TOOLS_METRICS = '0'                # no usage reports to Google
$env:DEPOT_TOOLS_COLLECT_METRICS = '0'
$env:GIT_CONFIG_GLOBAL = "$PSScriptRoot\gitconfig"   # leaves the user's git settings alone
$env:GIT_TERMINAL_PROMPT = '0'
$env:CIPD_CACHE_DIR = "$Root\cache\cipd"
$env:VPYTHON_VIRTUALENV_ROOT = "$Root\cache\vpython"
$env:TEMP = $env:TMP = "$Root\tmp"
$env:PYTHONUTF8 = '1'

# Everything started from here inherits this, so the PC stays usable.
(Get-Process -Id $PID).PriorityClass = 'BelowNormal'

function Write-Log($Text) {
    $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $Text"
    Write-Host $line
    Add-Content "$Logs\steps.log" $line
}

# Runs one step, repeats it after network errors, and records how long it took.
# Every step can be run again after an interruption.
function Invoke-Step($Name, [scriptblock]$Action, $Tries = 1) {
    for ($i = 1; $i -le $Tries; $i++) {
        Write-Log "START $Name (try $i of $Tries)"
        $watch = [Diagnostics.Stopwatch]::StartNew()
        $global:LASTEXITCODE = 0
        & $Action 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath "$Logs\$Name.log" -Append | Out-Null
        $code = $LASTEXITCODE
        Write-Log "END $Name exit=$code minutes=$([math]::Round($watch.Elapsed.TotalMinutes, 1)) freeGB=$([math]::Round((Get-Item $Root).PSDrive.Free / 1GB, 1))"
        if ($code -eq 0) { return }
        if ($i -lt $Tries) { Start-Sleep -Seconds (30 * $i) }
    }
    throw "$Name failed, see $Logs\$Name.log"
}
