# Builds Chromium and measures it. Safe to run again: an interrupted full build
# continues, and its time is the sum of the "full" lines in measurements.csv.
#   prepare  downloads what the build needs and applies the build settings
#   full     the first, complete build
#   change   builds the source as it is now, for experiments
#   small, headers  measure what a small change costs, on unchanged Chromium
# -Release builds like a finished browser, in a folder of its own. It needs the
# normal "prepare" to have run once.
param([ValidateSet('prepare', 'full', 'small', 'headers', 'change')] [string] $What, [switch] $Release)
. "$PSScriptRoot\env.ps1"
$ErrorActionPreference = 'Continue'
$env:DEPOT_TOOLS_UPDATE = '0'
$Out = $Release ? "$Src\out\Release" : "$Src\out\Orb"
$Settings = $Release ? 'release' : 'experiments'
$Csv = "$Logs\measurements.csv"
Set-Location $Src

# Runs a build while sampling memory every 5 seconds.
function Measure-Build($Name) {
    $sampler = Start-ThreadJob {
        $peakUsed = 0; $peakBuild = 0; $minFree = [double]::MaxValue
        while (-not (Test-Path $using:stop)) {
            $os = Get-CimInstance Win32_OperatingSystem
            $peakUsed = [math]::Max($peakUsed, ($os.TotalVisibleMemorySize - $os.FreePhysicalMemory) / 1MB)
            $minFree = [math]::Min($minFree, $os.FreePhysicalMemory / 1MB)
            $own = Get-Process siso, ninja, clang-cl, clang, 'lld-link', rustc, python3, python, node, 'llvm*', midl, rc -ErrorAction Ignore |
                Where-Object { $_.Path -like "$using:Root*" -or $_.Path -like '*Windows Kits*' }
            $peakBuild = [math]::Max($peakBuild, ($own | Measure-Object WorkingSet64 -Sum).Sum / 1GB)
            Start-Sleep -Seconds 5
        }
        [pscustomobject]@{ PeakSystemGB = [math]::Round($peakUsed, 1); PeakBuildGB = [math]::Round($peakBuild, 1); LowestFreeGB = [math]::Round($minFree, 1) }
    }
    $free = (Get-Item $Root).PSDrive.Free
    $watch = [Diagnostics.Stopwatch]::StartNew()
    cmd /c "$Depot\autoninja.bat" -C $Out chrome 2>&1 | ForEach-Object { "$_" } | Add-Content "$Logs\build-$Name.log"
    $code = $LASTEXITCODE
    $watch.Stop()
    New-Item -ItemType File -Force $stop | Out-Null
    $mem = $sampler | Receive-Job -Wait -AutoRemoveJob
    Remove-Item $stop
    [pscustomobject]@{
        Time = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'; Build = $Name; Exit = $code
        Seconds = [math]::Round($watch.Elapsed.TotalSeconds, 1)
        PeakBuildGB = $mem.PeakBuildGB; PeakSystemGB = $mem.PeakSystemGB; LowestFreeGB = $mem.LowestFreeGB
        StorageAddedGB = [math]::Round(($free - (Get-Item $Root).PSDrive.Free) / 1GB, 1)
    } | Export-Csv $Csv -Append
    Write-Log "BUILD $Name exit=$code seconds=$([math]::Round($watch.Elapsed.TotalSeconds, 1)) peakBuildGB=$($mem.PeakBuildGB)"
    if ($code -ne 0) { throw "Build $Name failed, see $Logs\build-$Name.log" }
}
# Adds a line to a source file. In a header it goes inside the include guard.
function Add-Probe($File, $Line) {
    $text = [IO.File]::ReadAllText("$Src\$File")
    $at = if ($File -like '*.h') { $text.LastIndexOf('#endif') } else { $text.Length }
    if ($at -lt 0) { throw "No include guard in $File" }
    [IO.File]::WriteAllText("$Src\$File", $text.Insert($at, "$Line`n"))
}
$stop = "$Root\tmp\stop-sampling-$PID"

switch ($What) {
    'prepare' {
        if ($Release) {
            $from = '--gs-url-base=chromium-optimization-profiles/pgo_profiles'
            Invoke-Step 'pgo' { cmd /c "$Depot\vpython3.bat" tools/update_pgo_profiles.py --target=win64 update $from } 3
            Invoke-Step 'pgo-v8' { cmd /c "$Depot\vpython3.bat" v8/tools/builtins-pgo/download_profiles.py download --depot-tools third_party/depot_tools --check-v8-revision } 3
        } else {
            Set-Location "$Root\chromium"
            Invoke-Step 'hooks' { cmd /c "$Depot\gclient.bat" runhooks } 3
            Set-Location $Src
        }
        New-Item -ItemType Directory -Force $Out | Out-Null
        Copy-Item "$Engine\args\$Settings.gn" "$Out\args.gn"
        Invoke-Step 'gn-gen' { cmd /c "$Depot\gn.bat" gen $Out }
        Write-Log 'DONE prepare'
    }
    'full' {
        Measure-Build ($Release ? 'full-release' : 'full')
        $size = (Get-ChildItem $Out -Recurse -File -Force | Measure-Object Length -Sum).Sum / 1GB
        Write-Log "SIZE out=$([math]::Round($size, 1)) GB, src incl. out=$([math]::Round((Get-ChildItem $Src -Recurse -File -Force | Measure-Object Length -Sum).Sum / 1GB, 1)) GB"
        Write-Log 'DONE full'
    }
    'small' {
        # Real code changes, because Siso compares contents and ignores new dates alone.
        Measure-Build 'nothing-changed'
        $cases = @{ 'one-source-file' = 'chrome/browser/ui/browser.cc'; 'one-shared-header' = 'chrome/browser/ui/browser.h' }
        try {
            foreach ($i in 1..3) {
                foreach ($c in $cases.GetEnumerator()) {
                    Add-Probe $c.Value "inline constexpr int kOrbBuildProbe$($c.Key -replace '\W')$i = $i;"
                    Measure-Build $c.Key
                }
            }
        } finally { git -C $Src checkout -- $cases.Values }
        Write-Log 'DONE small'
    }
    'headers' {
        # browser.h is included by only 2 files, so these two show what a shared header costs:
        # 218 and 1,169 files depend on them (counted with "siso query deps").
        Measure-Build 'settle'
        Measure-Build 'nothing-changed'
        $small = 'chrome/browser/ui/views/frame/browser_view.h'
        $large = 'chrome/browser/ui/browser_window/public/browser_window_interface.h'
        try {
            foreach ($n in 1..3) {
                Add-Probe $small "inline constexpr int kOrbBuildProbeSmall$n = $n;"
                Measure-Build 'header-218-files'
            }
            Add-Probe $large 'inline constexpr int kOrbBuildProbeLarge = 1;'
            Measure-Build 'header-1169-files'
        } finally { git -C $Src checkout -- $small $large }
        Write-Log 'DONE headers'
    }
    'change' { Measure-Build 'change'; Write-Log 'DONE change' }
}
