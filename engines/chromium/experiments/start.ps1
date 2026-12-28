# Measures how long the browser takes from its start to the first typed letter.
# It starts the browser again and again on an invisible desktop, with a profile
# that has been used before, and types digits into the window from the moment it
# appears. What arrived is read from the address that the digits then open.
#   start.ps1 -Out C:\orb-build\start -Runs 5 -Sets @{ native = @{ App = '...'; Extra = '' }; orb = @{ ... } }
# Every round starts with another digit, because a tab brought back from the start
# before contains digits too.
# -Tabs 100 opens 100 small local pages in round 0, and every later start brings
# them back. The network is cut off, so nothing that is typed leaves the computer.
param([Parameter(Mandatory)] [hashtable] $Sets, [Parameter(Mandatory)] [string] $Out, [int] $Runs = 5, [int] $Settle = 1500, [string] $Url = '', [int] $Tabs = 0)
. "$PSScriptRoot\hidden-desktop.ps1"
Add-Type -Path "$PSScriptRoot\start-keys.cs"
$null = New-Item -ItemType Directory -Force $Out
# After ten rounds the digits repeat, and the command bar would switch to the tab
# that already shows them.
if ($Tabs -and $Runs -gt 9) { throw 'With -Tabs, at most 9 runs' }
$results = "$Out\runs.jsonl"
Remove-Item $results -ErrorAction Ignore
# Round 0 creates and warms up the profile and is not counted. The sets take
# turns, so that other work on the computer affects all of them alike.
foreach ($round in 0..$Runs) {
    foreach ($name in $Sets.Keys | Sort-Object) {
        $set = $Sets[$name]
        $open = $Url
        if ($Tabs) {
            $page = ([Uri] "$PSScriptRoot\pages\tab.html").AbsoluteUri
            $open = $round ? '--restore-last-session' : (1..$Tabs | ForEach-Object { "$page`?$_" }) -join ' '
        }
        $switches = @(
            '--mute-audio', '--no-first-run', '--no-default-browser-check', '--window-size=1200,900', '--remote-debugging-port=9334'
            '--host-resolver-rules="MAP * ~NOTFOUND"', "--user-data-dir=$Out\$name", $set.Extra, $open
        ) -join ' '
        $id = [HiddenDesktop]::Start((Resolve-Path "$($set.App)\chrome.exe").Path, $switches)
        $keys = [StartKeys]::Type([HiddenDesktop]::Name, $id, $Settle, $round % 10)
        # Prepared shaders are only saved some seconds after they were used. Without
        # them every start would count like the very first one.
        if (-not $round) { Start-Sleep 12 }
        node "$PSScriptRoot\start-read.js" $name $round $keys $results $Tabs | Add-Content $results
        $p = Get-Process -Id $id -ErrorAction Ignore
        for ($k = 0; $p -and -not $p.HasExited -and $k -lt 8; $k++) { $null = [HiddenDesktop]::CloseWindows($id); $null = $p.WaitForExit(2000) }
        if ($p -and -not $p.HasExited) { "$name did not end"; Stop-Process -Id $id }
    }
}
node "$PSScriptRoot\start-summary.js" $results
