# Records what a browser contacts by itself after a first start.
# Two copies run at the same time, each with a new profile, on an invisible desktop:
#   direct: its own network log, plus the connections Windows shows for its processes
#   proxy:  every connection goes through log-proxy.js, which writes it down outside the browser
param([string] $Name, [string] $App, [double] $Minutes = 60, [int] $Port = 9470, [string] $Extra = '')
. "$PSScriptRoot\env.ps1"
. "$PSScriptRoot\hidden-desktop.ps1"
$ErrorActionPreference = 'Continue'
$dir = "$Root\silence\$Name"
if (Test-Path $dir) { throw "$dir already exists" }
New-Item -ItemType Directory $dir | Out-Null
$exe = "$App\chrome.exe"
$proxy = Start-Process node "$PSScriptRoot\log-proxy.js", $Port, "$dir\proxy.jsonl" -PassThru -WindowStyle Hidden
Start-Sleep 1
$common = "--mute-audio --no-default-browser-check --window-size=1000,700 $Extra"
$direct = Get-Process -Id ([HiddenDesktop]::Start($exe, "--user-data-dir=$dir\profile-direct --log-net-log=$dir\netlog.json $common"))
$viaProxy = Get-Process -Id ([HiddenDesktop]::Start($exe, "--user-data-dir=$dir\profile-proxy --proxy-server=127.0.0.1:$Port $common"))
Write-Log "SILENCE $Name started, $Minutes minutes"
$seen = @{}; $start = Get-Date; $end = $start.AddMinutes($Minutes)
while ((Get-Date) -lt $end -and -not $direct.HasExited) {
    $ids = @($direct.Id) + @(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($direct.Id)" | ForEach-Object ProcessId)
    foreach ($l in (netstat -ano -p tcp) + (netstat -ano -p tcpv6)) {
        $c = $l.Trim() -split '\s+'
        if ($c.Count -eq 5 -and [int]$c[4] -in $ids -and $c[2] -notmatch '^(127\.|\[::1\]|0\.0\.0\.0|\[::\])' -and -not $seen[$c[2]]) {
            $seen[$c[2]] = [int]((Get-Date) - $start).TotalSeconds
        }
    }
    Start-Sleep 2
}
# Proof that both copies could still reach the internet and that both recorders noticed it.
$idle = [int]((Get-Date) - $start).TotalSeconds
$null = [HiddenDesktop]::Start($exe, "--user-data-dir=$dir\profile-direct http://example.com/")
$null = [HiddenDesktop]::Start($exe, "--user-data-dir=$dir\profile-proxy http://example.com/")
Start-Sleep 10
"minutes: $([math]::Round(((Get-Date) - $start).TotalMinutes, 1)), direct ended early: $($direct.HasExited), proxy ended early: $($viaProxy.HasExited)" | Set-Content "$dir\state.txt"
foreach ($p in $direct, $viaProxy) {
    if ($p.HasExited) { continue }
    # A dialog in front of the window takes the first request, so ask again until the browser ends.
    $n = 0; $tries = 0
    while (-not $p.HasExited -and $tries -lt 10) { $n += [HiddenDesktop]::CloseWindows($p.Id); $null = $p.WaitForExit(3000); $tries++ }
    $ok = $p.HasExited; if (-not $ok) { Stop-Process -Id $p.Id -Force }
    "closed $n windows, ended normally: $ok" | Add-Content "$dir\state.txt"
}
Stop-Process -Id $proxy.Id
$seen.GetEnumerator() | Sort-Object Value | ForEach-Object { "$($_.Value)s $($_.Key)" } | Set-Content "$dir\windows-connections.txt"
node "$PSScriptRoot\netlog-summary.js" "$dir\netlog.json" "$Src\tools\traffic_annotation\summary\annotations.xml" | Set-Content "$dir\summary.txt"
"idle part: $idle seconds, example.com opened afterwards" | Add-Content "$dir\state.txt"
"control: direct $([bool](Select-String "$dir\summary.txt" -Pattern 'example\.com' -Quiet)), proxy $([bool](Select-String "$dir\proxy.jsonl" -Pattern 'example\.com' -Quiet))" | Add-Content "$dir\state.txt"
"crash reports: $(@(Get-ChildItem "$dir\profile-*\Crashpad\reports" -Filter *.dmp -ErrorAction Ignore).Count)" | Add-Content "$dir\state.txt"
Write-Log "SILENCE $Name done"
