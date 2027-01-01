# The build on GitHub's Windows runners: windows.ps1 source, compile or finish.
# See common.sh for the same steps on Linux.
param([Parameter(Mandatory)] [ValidateSet('source', 'compile', 'finish')] [string] $Step, [int] $Part, [int] $Parts, [int] $Round = 1, [int] $Minutes = 270)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$Work = $env:WORK
$Src = "$Work\c\src"
$Out = "$Src\out\o"
$Engine = Split-Path -Parent $PSScriptRoot
$Version = $env:CHROMIUM_VERSION ? $env:CHROMIUM_VERSION : (Get-Content "$Engine\VERSION").Trim()
$Ninja = "$Src\third_party\ninja\ninja.exe"
# The one of Windows. Others take D: for the name of a machine.
$Tar = "$env:SystemRoot\System32\tar.exe"
$env:DEPOT_TOOLS_WIN_TOOLCHAIN = '0'
$env:DEPOT_TOOLS_METRICS = '0'
$env:PYTHONUTF8 = '1'
$env:CCACHE_DIR = "$Work\ccache"
# Every machine has its own copy of the compiler with its own date, so the cache
# compares contents. The builds do not use the date and time of compiling.
$env:CCACHE_COMPILERCHECK = 'content'
$env:CCACHE_SLOPPINESS = 'time_macros'
$env:CCACHE_NOHASHDIR = '1'
$env:CCACHE_MAXSIZE = '60G'
$env:CCACHE_COMPRESSLEVEL = '3'

function Say($Text) { Write-Host "$(Get-Date -Format HH:mm:ss) $Text" }
function Test-Exit($What) { if ($LASTEXITCODE) { throw "$What failed with code $LASTEXITCODE" } }

# The large storage is not promised by GitHub, so it is checked first.
function Initialize-Machine {
    $free = [Math]::Floor((Get-Item $Work).PSDrive.Free / 1GB)
    $memory = [Math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
    Say "$free GB of storage free in $Work, $env:NUMBER_OF_PROCESSORS processors, $memory GB of memory"
    if ($free -lt 100) { throw "Only $free GB of storage are free. The build needs 100." }
    git config --global core.longpaths true
    # A few links in the source lead nowhere on Windows. As plain files they do no harm.
    git config --global core.symlinks false
    # Chromium 156 needs a newer Windows SDK than the runner has.
    $sdk = "$env:RUNNER_TEMP\winsdksetup.exe"
    Invoke-WebRequest 'https://go.microsoft.com/fwlink/?linkid=2370315' -OutFile $sdk
    $signature = Get-AuthenticodeSignature $sdk
    $found = (Get-Item $sdk).VersionInfo.ProductVersion
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'O=Microsoft Corporation') { throw 'The SDK is not signed by Microsoft' }
    if ($found -notmatch '28000\.2270') { throw "Unexpected SDK version $found" }
    $setup = Start-Process -Wait -PassThru $sdk -ArgumentList '/features + /quiet /norestart /ceip off'
    if ($setup.ExitCode -notin 0, 3010) { throw "The SDK could not be installed: $($setup.ExitCode)" }
    Say "Windows SDK $found installed"
}

function Install-Ccache {
    $name = 'ccache-4.14.4-windows-x86_64'
    $zip = "$env:RUNNER_TEMP\ccache.zip"
    Invoke-WebRequest "https://github.com/ccache/ccache/releases/download/v4.14.4/$name.zip" -OutFile $zip
    if ((Get-FileHash $zip).Hash -ne 'e3084bd3660319dd27d561edb95e33a926b11ca1617985ea50ed8a2ec24fe80e') { throw 'ccache has an unexpected fingerprint' }
    Expand-Archive $zip "$Work\bin" -Force
    $env:Path = "$Work\bin\$name;$env:Path"
    ccache --version | Select-Object -First 1
}

# Puts the parts of an earlier build into the cache, then those of the other
# machines. Both have the same names, so each has its own folder.
function Expand-Parts {
    foreach ($file in Get-ChildItem "$Work\base\cache-*.tar", "$Work\parts\cache-*.tar" -ErrorAction Ignore) {
        & $Tar -xf $file.FullName -C $Work
        Test-Exit 'Unpacking a part'
        Remove-Item $file.FullName
    }
    $null = New-Item -ItemType Directory -Force $env:CCACHE_DIR
    ccache --zero-stats | Out-Null
    $script:Before = Get-CacheFiles
    Say "$($Before.Count) files in the cache"
}

# ccache also touches what it only reads, so changed files are told by their size.
function Get-CacheFiles {
    $files = @{}
    foreach ($file in [IO.DirectoryInfo]::new($env:CCACHE_DIR).EnumerateFiles('*', 'AllDirectories')) {
        $files["ccache/$($file.FullName.Substring($env:CCACHE_DIR.Length + 1).Replace('\', '/'))"] = $file.Length
    }
    $files
}

# Packs only what this machine has added to the cache.
function Compress-Part([string] $Name, [bool] $Complete) {
    $null = New-Item -ItemType Directory -Force "$Work\part"
    Copy-Item "$Out\.ninja_log" "$Work\part\ninja-$Name.log"
    $now = Get-CacheFiles
    [IO.File]::WriteAllLines("$Work\new.txt", [string[]]@($now.Keys | Where-Object { $Before[$_] -ne $now[$_] }))
    & $Tar -cf "$Work\part\cache-$Name.tar" -C $Work -T "$Work\new.txt"
    Test-Exit 'Packing'
    if ($Complete) { Set-Content "$Work\part\complete-$Name.txt" 'Every file of this part is compiled.' }
    Say ('Packed: {0:N1} GB' -f ((Get-Item "$Work\part\cache-$Name.tar").Length / 1GB))
}

function Expand-Source {
    Say 'Unpacking'
    $null = New-Item -ItemType Directory -Force "$Work\c"
    zstd -dc "$Work\source\source.tar.zst" | 7z x -ttar -si -bso0 -bsp0 "-o$Work\c"
    if (-not $?) { throw 'Unpacking failed' }
    Remove-Item -Recurse "$Work\source"
    New-BuildFolder
}

function New-BuildFolder {
    $null = New-Item -ItemType Directory -Force $Out
    Copy-Item "$Engine\args\windows-ci.gn" "$Out\args.gn"
    Set-Location $Src
    & "$Src\buildtools\win\gn.exe" gen out/o
    Test-Exit 'gn'
    # Without this, ccache keeps no file at all. See forwarded_options.py.
    python "$PSScriptRoot\forwarded_options.py" out/o | Set-Content "$Work\forwarded.txt"
    Test-Exit 'The list of options'
    $env:CCACHE_IGNOREOPTIONS = '/clang:*'
    $env:CCACHE_EXTRAFILES = "$Work\forwarded.txt"
}

# Runs ninja until it is done or the time is up, and notes the memory in use.
function Invoke-Ninja([string[]] $Arguments) {
    $log = "$Work\build.log"
    $process = Start-Process -PassThru -NoNewWindow $Ninja -ArgumentList (@('-C', 'out/o') + $Arguments) -RedirectStandardOutput $log -RedirectStandardError "$Work\errors.log"
    $null = $process.Handle   # Without this, the exit code is lost.
    $watch = [Diagnostics.Stopwatch]::StartNew()
    $most = 0; $largest = 0; $name = ''
    while (-not $process.WaitForExit(5000)) {
        $system = Get-CimInstance Win32_OperatingSystem
        $most = [Math]::Max($most, ($system.TotalVisibleMemorySize - $system.FreePhysicalMemory) / 1MB)
        $top = Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 1
        if ($top.WorkingSet64 -gt $largest) { $largest = $top.WorkingSet64; $name = $top.Name }
        if ($watch.Elapsed.TotalMinutes -gt $Minutes) {
            Say 'The time is up'
            taskkill /T /F /PID $process.Id | Out-Null
            $script:TimeUp = $true
            $process.WaitForExit()
        }
    }
    Get-Content $log -Tail 12 | ForEach-Object { $_.Substring(0, [Math]::Min(600, $_.Length)) } | Out-Host
    Get-Content "$Work\errors.log" -Tail 12 | Out-Host
    Say ('Ended with code {0} after {1:N0} minutes. Most memory in use {2:N1} GB, largest process {3} with {4:N1} GB' -f $process.ExitCode, $watch.Elapsed.TotalMinutes, $most, $name, ($largest / 1GB))
    ccache --show-stats --verbose | Out-Host
    $process.ExitCode
}

switch ($Step) {
    'source' {
        Initialize-Machine
        Set-Location $Work
        python "$PSScriptRoot\download.py" 5 depot_tools git clone --depth 1 https://chromium.googlesource.com/chromium/tools/depot_tools.git
        Test-Exit 'depot_tools'
        $env:Path = "$Work\depot_tools;$env:Path"
        $null = New-Item -ItemType Directory -Force "$Work\c", "$Work\source"
        "solutions = [{'name': 'src', 'url': 'https://chromium.googlesource.com/chromium/src.git@$Version', 'managed': False, 'custom_vars': {'checkout_pgo_profiles': True}}]" | Set-Content "$Work\c\.gclient"
        Set-Location "$Work\c"
        Say "Fetching Chromium $Version"
        python "$PSScriptRoot\download.py" 40 src gclient sync --no-history --nohooks -j8
        Test-Exit 'Fetching the source'
        python "$PSScriptRoot\download.py" 20 - gclient runhooks
        Test-Exit 'The hooks'
        Set-Location $Src
        # V8's own profiles belong to an official build, but no hook fetches them.
        cmd /c 'vpython3 v8/tools/builtins-pgo/download_profiles.py download --depot-tools third_party/depot_tools --check-v8-revision'
        Test-Exit "V8's profiles"
        Say 'Packing'
        # Links that only Linux can read. The build does not use them.
        Remove-Item -Recurse -Force "$Src\third_party\chromium-bidi\node_modules\.bin"
        # Windows' own tar crashes on links that lead nowhere. 7-Zip reports them.
        Set-Location "$Work\c"
        7z a -ttar -so -bso0 -bsp0 '-xr!.git' source.tar src | zstd -T0 -3 -q -o "$Work\source\source.tar.zst"
        if (-not $?) { throw 'Packing failed' }   # $LASTEXITCODE would only know zstd's result.
        Say ('Packed: {0:N1} GB' -f ((Get-Item "$Work\source\source.tar.zst").Length / 1GB))

        # Two checks before eight machines start: is the work split well, and
        # does the cache return a file that was compiled before?
        Install-Ccache
        New-BuildFolder
        python "$PSScriptRoot\split.py" out/o 8
        Test-Exit 'The split'
        Get-Content "$Work\forwarded.txt"
        $env:CCACHE_LOGFILE = "$Work\ccache.log"
        $files = 'obj/third_party/zlib/zlib/adler32.obj', 'obj/third_party/re2/re2/bitstate.obj'
        foreach ($time in 1, 2) {
            foreach ($file in $files) { Remove-Item -Force "$Out\$file" -ErrorAction Ignore }
            & $Ninja -C out/o @files | Select-Object -Last 1
            Test-Exit 'The test of the cache'
        }
        ccache --show-stats
        if (-not (ccache --print-stats | Select-String '^direct_cache_hit\s+2$')) {
            Get-Content $env:CCACHE_LOGFILE | Where-Object { $_ -notmatch 'Hashing|Config:' } | Select-Object -Last 120
            throw 'The cache did not return both files'
        }
    }
    'compile' {
        Initialize-Machine
        Install-Ccache
        Expand-Parts
        Expand-Source
        $mine = @(python "$PSScriptRoot\split.py" out/o $Parts $Part)
        Test-Exit 'The split'
        Say "$($mine.Count) files"
        # The list is too long for a command, so it becomes a target of its own.
        "include build.ninja`nbuild orb_part: phony $(($mine | ForEach-Object { $_ -replace '([ :$])', '$$$1' }) -join ' ')`n" | Set-Content -NoNewline "$Out\part.ninja"
        $code = Invoke-Ninja '-f', 'part.ninja', 'orb_part'
        Compress-Part "$Part-$Round" (-not $code)
        # What is missing after the time was up is left to the next round.
        if ($code -and -not $script:TimeUp) { exit 1 }
    }
    'finish' {
        Initialize-Machine
        Install-Ccache
        Expand-Parts
        Expand-Source
        $code = Invoke-Ninja 'chrome', 'mini_installer'
        'The longest steps, in seconds:'
        Get-Content "$Out\.ninja_log" | Select-Object -Skip 1 | ForEach-Object { $f = $_ -split "`t"; [pscustomobject]@{ Seconds = [int](($f[1] - $f[0]) / 1000); File = $f[3] } } |
            Sort-Object Seconds -Descending | Select-Object -First 15 | ForEach-Object { "$($_.Seconds) $($_.File)" }
        $null = New-Item -ItemType Directory -Force "$Work\result"
        Copy-Item "$Out\.ninja_log" "$Work\result\ninja.log"
        if (Test-Path "$Out\mini_installer.exe") { Copy-Item "$Out\mini_installer.exe" "$Work\result\" }
        Get-ChildItem "$Work\result", "$Out\chrome.dll" -ErrorAction Ignore | ForEach-Object { '{0} {1:N0} MB' -f $_.Name, ($_.Length / 1MB) }
        Compress-Part 'last' (-not $code)
        if ($code) { exit 1 }
    }
}
