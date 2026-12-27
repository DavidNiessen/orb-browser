# Starts the changed browser for a test, muted and on an invisible desktop, with
# the second barrier on and a profile of its own in <Out>\<Name>.
# $env:ORB_EXTRA adds switches. With $env:ORB_VISIBLE the window appears on the
# normal desktop, because Windows only shows frames in its real pace there.
# DevTools' protocol listens on port 9334.
param([Parameter(Mandatory)] [string] $App, [Parameter(Mandatory)] [string] $Name, [Parameter(Mandatory)] [string] $Out, [string] $Url = 'about:blank')
. "$PSScriptRoot\env.ps1"
. "$PSScriptRoot\hidden-desktop.ps1"
$dir = (New-Item -ItemType Directory -Force "$Out\$Name").FullName

# Downloads of the test go into its own folder, not into the user's.
if (-not (Test-Path "$dir\profile")) {
    $null = New-Item -ItemType Directory -Force "$dir\profile\Default", "$dir\downloads"
    @{
        download = @{ default_directory = "$dir\downloads"; prompt_for_download = $false }
        savefile = @{ default_directory = "$dir\downloads" }
    } | ConvertTo-Json | Set-Content "$dir\profile\Default\Preferences"
}
$switches = @(
    '--mute-audio', '--no-first-run', '--no-default-browser-check', '--window-size=1200,900'
    '--remote-debugging-port=9334', '--enable-unsafe-extension-debugging', '--enable-logging'
    "--log-net-log=$dir\netlog.json", "--user-data-dir=$dir\profile", $env:ORB_EXTRA, $Url
) -join ' '
$exe = (Resolve-Path "$App\chrome.exe").Path
$id = $env:ORB_VISIBLE ? (Start-Process $exe $switches -PassThru).Id : [HiddenDesktop]::Start($exe, $switches)
"$id" | Set-Content "$dir\pid.txt"
# This process keeps the invisible desktop open. Commands arrive as files.
Add-Type -TypeDefinition @'
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text;
public static class Win {
  delegate bool Enum(IntPtr w, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct R { public int l, t, r, b; }
  [DllImport("user32", CharSet = CharSet.Unicode)] static extern IntPtr OpenDesktopW(string n, int f, bool i, uint a);
  [DllImport("user32")] static extern bool EnumDesktopWindows(IntPtr d, Enum f, IntPtr l);
  [DllImport("user32")] static extern int GetWindowThreadProcessId(IntPtr w, out int pid);
  [DllImport("user32")] static extern bool IsWindowVisible(IntPtr w);
  [DllImport("user32", CharSet = CharSet.Unicode)] static extern int GetWindowTextW(IntPtr w, StringBuilder s, int n);
  [DllImport("user32", CharSet = CharSet.Unicode)] static extern int GetClassNameW(IntPtr w, StringBuilder s, int n);
  [DllImport("user32")] static extern bool GetWindowRect(IntPtr w, out R r);
  [DllImport("user32")] static extern bool PostMessageW(IntPtr w, uint m, IntPtr a, IntPtr b);
  [DllImport("user32")] static extern bool SetThreadDesktop(IntPtr d);
  [DllImport("user32")] static extern bool PrintWindow(IntPtr w, IntPtr dc, uint f);
  public static IntPtr Desk = OpenDesktopW("OrbTests" + System.Diagnostics.Process.GetCurrentProcess().Id, 0, false, 0x10000000);
  public static List<string> List(int pid) { var o = new List<string>(); EnumDesktopWindows(Desk, (w, l) => { int p; GetWindowThreadProcessId(w, out p); if (p == pid && IsWindowVisible(w)) { var s = new StringBuilder(200); var c = new StringBuilder(200); GetWindowTextW(w, s, 200); GetClassNameW(w, c, 200); R r; GetWindowRect(w, out r); o.Add(w.ToInt64() + "|" + c + "|" + s + "|" + (r.r - r.l) + "x" + (r.b - r.t)); } return true; }, IntPtr.Zero); return o; }
  public static void Click(long w, int x, int y) { var h = new IntPtr(w); var p = new IntPtr((y << 16) | (x & 0xffff)); PostMessageW(h, 0x200, IntPtr.Zero, p); System.Threading.Thread.Sleep(150); PostMessageW(h, 0x201, new IntPtr(1), p); System.Threading.Thread.Sleep(80); PostMessageW(h, 0x202, IntPtr.Zero, p); }
  public static void Key(long w, int k) { var h = new IntPtr(w); PostMessageW(h, 0x100, new IntPtr(k), IntPtr.Zero); System.Threading.Thread.Sleep(60); PostMessageW(h, 0x101, new IntPtr(k), new IntPtr(unchecked((int)0xC0000001))); }
}
'@
Remove-Item "$dir\cmd.ps1", "$dir\out.txt" -ErrorAction Ignore
while (Get-Process -Id $id -ErrorAction Ignore) {
    if (Test-Path "$dir\cmd.ps1") {
        Start-Sleep -Milliseconds 200
        $c = Get-Content "$dir\cmd.ps1" -Raw; Remove-Item "$dir\cmd.ps1"
        try { Invoke-Expression $c 2>&1 | Out-String | Set-Content "$dir\out.txt" } catch { "$_" | Set-Content "$dir\out.txt" }
    }
    Start-Sleep -Milliseconds 300
}
