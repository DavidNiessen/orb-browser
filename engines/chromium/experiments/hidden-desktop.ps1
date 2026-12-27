# Starts programs on a separate, invisible Windows desktop, so that test windows
# neither appear in front of the user nor can be closed by accident.
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices; using System.Text;
public static class HiddenDesktop {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct SI { public int cb; public string r, desktop, title; public int x, y, xs, ys, xc, yc, fill, flags; public short show, r2; public IntPtr r3, i, o, e; }
  [StructLayout(LayoutKind.Sequential)] struct PI { public IntPtr hp, ht; public int pid, tid; }
  delegate bool Enum(IntPtr w, IntPtr l);
  [DllImport("user32", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr CreateDesktopW(string n, IntPtr d, IntPtr m, int f, uint a, IntPtr s);
  [DllImport("user32")] static extern bool EnumDesktopWindows(IntPtr d, Enum f, IntPtr l);
  [DllImport("user32")] static extern int GetWindowThreadProcessId(IntPtr w, out int pid);
  [DllImport("user32")] static extern bool IsWindowVisible(IntPtr w);
  [DllImport("user32")] static extern bool PostMessageW(IntPtr w, uint m, IntPtr a, IntPtr b);
  [DllImport("kernel32", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool CreateProcessW(string app, StringBuilder cmd, IntPtr a, IntPtr b, bool inh, uint f, IntPtr env, string dir, ref SI si, out PI pi);
  [StructLayout(LayoutKind.Sequential)] struct SA { public int len; public IntPtr sd; public bool inh; }
  [DllImport("advapi32", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool ConvertStringSecurityDescriptorToSecurityDescriptorW(string s, int rev, out IntPtr sd, IntPtr size);
  // Like the normal desktop, this one lets the browser's sandboxed processes start.
  static IntPtr Access() {
    var user = System.Security.Principal.WindowsIdentity.GetCurrent().User.Value; IntPtr sd;
    var sddl = "D:(A;;GA;;;" + user + ")(A;;GA;;;SY)(A;;GA;;;RC)(A;;GA;;;AC)(A;;GA;;;S-1-15-2-2)S:(ML;;NW;;;LW)";
    if (!ConvertStringSecurityDescriptorToSecurityDescriptorW(sddl, 1, out sd, IntPtr.Zero)) throw new System.ComponentModel.Win32Exception();
    var sa = new SA { len = Marshal.SizeOf(typeof(SA)), sd = sd }; var p = Marshal.AllocHGlobal(sa.len); Marshal.StructureToPtr(sa, p, false); return p;
  }
  static IntPtr desk = IntPtr.Zero; public static string Name = "OrbTests" + System.Diagnostics.Process.GetCurrentProcess().Id;
  public static int Start(string exe, string args) {
    if (desk == IntPtr.Zero) desk = CreateDesktopW(Name, IntPtr.Zero, IntPtr.Zero, 0, 0x10000000, Access());
    if (desk == IntPtr.Zero) throw new System.ComponentModel.Win32Exception();
    var si = new SI(); si.cb = Marshal.SizeOf(si); si.desktop = Name; PI pi;
    if (!CreateProcessW(exe, new StringBuilder("\"" + exe + "\" " + args), IntPtr.Zero, IntPtr.Zero, false, 0, IntPtr.Zero, null, ref si, out pi)) throw new System.ComponentModel.Win32Exception();
    return pi.pid;
  }
  public static int CloseWindows(int pid) {
    int n = 0;
    EnumDesktopWindows(desk, (w, l) => { int p; GetWindowThreadProcessId(w, out p); if (p == pid && IsWindowVisible(w)) { PostMessageW(w, 0x10, IntPtr.Zero, IntPtr.Zero); n++; } return true; }, IntPtr.Zero);
    return n;
  }
}
'@
