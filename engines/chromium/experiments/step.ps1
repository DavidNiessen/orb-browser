# Runs one test: starts the browser, runs a node script against it and closes it.
# Results and the profile go to <Out>\<Name>. With the same name, the next run
# continues with that profile. $env:ORB_ARG is handed on to the script.
param(
    [Parameter(Mandatory)] [string] $App, [Parameter(Mandatory)] [string] $Name, [Parameter(Mandatory)] [string] $Script,
    [string] $Out, [string] $Url = 'about:blank', [int] $Wait = 12
)
. "$PSScriptRoot\env.ps1"
if (-not $Out) { $Out = "$Root\tests" }
$dir = (New-Item -ItemType Directory -Force "$Out\$Name").FullName
Remove-Item "$dir\cmd.ps1" -ErrorAction Ignore

$info = [Diagnostics.ProcessStartInfo]@{ FileName = 'pwsh'; CreateNoWindow = $true }
'-NoProfile', '-File', "$PSScriptRoot\browser.ps1", '-App', $App, '-Out', $Out, '-Name', $Name, '-Url', $Url |
    ForEach-Object { $info.ArgumentList.Add($_) }
$browser = [Diagnostics.Process]::Start($info)
Start-Sleep $Wait
node (Resolve-Path $Script).Path $dir.Replace('\', '/') $env:ORB_ARG

# A dialog in front of the window takes the first request, so ask again until the browser ends.
Set-Content "$dir\close.tmp" @'
$p = Get-Process -Id ([int](Get-Content "$dir\pid.txt"))
for ($k = 0; -not $p.HasExited -and $k -lt 8; $k++) { $env:ORB_VISIBLE ? $p.CloseMainWindow() : [HiddenDesktop]::CloseWindows($p.Id) | Out-Null; $null = $p.WaitForExit(3000) }
"ended $($p.HasExited)"
'@
Move-Item "$dir\close.tmp" "$dir\cmd.ps1"
$null = $browser.WaitForExit(30000)
"closed: $($browser.HasExited)"
Select-String "$dir\profile\chrome_debug.log" -Pattern 'FATAL|ORB|crashed|anifest' -ErrorAction Ignore |
    Select-Object -First 6 | ForEach-Object { $_.Line.Substring(0, [math]::Min(220, $_.Line.Length)) }
