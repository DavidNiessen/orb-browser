// Waits for the window of a process on another desktop and types into it by
// messages to this one window. Returns what happened when, in milliseconds since
// the process was created.
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class StartKeys {
  delegate bool Enum(IntPtr w, IntPtr l);
  [DllImport("user32", CharSet = CharSet.Unicode)] static extern IntPtr OpenDesktopW(string n, int f, bool i, uint a);
  [DllImport("user32")] static extern bool EnumDesktopWindows(IntPtr d, Enum f, IntPtr l);
  [DllImport("user32")] static extern int GetWindowThreadProcessId(IntPtr w, out int pid);
  [DllImport("user32")] static extern bool IsWindowVisible(IntPtr w);
  [DllImport("user32", CharSet = CharSet.Unicode)] static extern int GetClassNameW(IntPtr w, StringBuilder s, int n);
  [DllImport("user32")] static extern bool PostMessageW(IntPtr w, uint m, IntPtr a, IntPtr b);
  [DllImport("user32")] static extern uint MapVirtualKeyW(uint c, uint t);
  [DllImport("winmm")] static extern int timeBeginPeriod(int ms);
  [DllImport("winmm")] static extern int timeEndPeriod(int ms);

  static void Key(IntPtr w, int vk) {
    long l = 1 | (MapVirtualKeyW((uint)vk, 0) << 16);
    PostMessageW(w, 0x100, (IntPtr)vk, (IntPtr)l);
    PostMessageW(w, 0x101, (IntPtr)vk, (IntPtr)(l | 0xC0000000L));
  }

  // One digit every 10 ms, counting up from `digit`, for `settle` ms after the
  // window appeared. Then Enter.
  public static string Type(string desktop, int pid, int settle, int digit) {
    timeBeginPeriod(1);
    var born = Process.GetProcessById(pid).StartTime.ToUniversalTime();
    Func<double> now = () => (DateTime.UtcNow - born).TotalMilliseconds;
    var desk = OpenDesktopW(desktop, 0, false, 0x10000000);
    var win = IntPtr.Zero;
    while (win == IntPtr.Zero && now() < 30000) {
      EnumDesktopWindows(desk, (w, l) => {
        int p;
        GetWindowThreadProcessId(w, out p);
        if (p != pid || !IsWindowVisible(w)) return true;
        var s = new StringBuilder(99);
        GetClassNameW(w, s, 99);
        if (s.ToString() != "Chrome_WidgetWin_1") return true;
        win = w;
        return false;
      }, IntPtr.Zero);
      Thread.Sleep(1);
    }
    var shown = now();
    var first = 0.0;
    var sent = 0;
    while (now() < shown + settle) {
      while (now() < shown + sent * 10) Thread.Sleep(1);
      if (sent == 0) first = now();
      Key(win, 0x30 + (digit + sent) % 10);
      sent++;
    }
    Thread.Sleep(300);
    Key(win, 0x0D);
    timeEndPeriod(1);
    var c = System.Globalization.CultureInfo.InvariantCulture;
    var unix = (born - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc)).TotalMilliseconds;
    return string.Format(c, "{{\"born\":{0:F2},\"window\":{1:F1},\"first\":{2:F1},\"sent\":{3}}}", unix, shown, first, sent);
  }
}
