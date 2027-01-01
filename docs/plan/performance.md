# Speed and stability

Speed and stability are core requirements, ahead of visual effects. Only security and [privacy](privacy.md#when-goals-conflict) come before them. This document is the only place for the numbers. All of them are proposals until the first builds have been measured on real machines in Phase 0.

## Targets for 1.0

Compared with current Google Chrome on the same machine, with the same pages and a comparable profile.

| Area | Target | Against Chrome |
|---|---|---|
| Start to usable window, 100 saved tabs, animation included | Under 0.5 seconds when started before | Not slower |
| First start after switching the computer on | Measured in Phase 0, then fixed | Not slower |
| New tab ready for typing | Within 50 ms | Not slower |
| Switching to a loaded tab | Within 50 ms | Not slower |
| Command bar opens | Within 50 ms of the key press | No equivalent |
| Loading websites, blocking off, Chrome without prediction | As fast as Chrome, within 2% measurement noise | Equal |
| Loading websites, blocking on | Faster on a fixed set of pages with ads | Faster |
| Speedometer | Within 2% | Equal |
| Movement | No dropped frames at the display's rate, up to 120 Hz | No equivalent |
| Memory | At most 10% above plain Chromium with the same tabs | Lower with sleeping tabs |
| Local AI, when on | Window, tab and frame targets still hold while it answers. No effect on starting | No equivalent |
| Endurance | 72 hours in total with hundreds of tabs, without a crash or growing memory | No equivalent |
| Recovery | A crashed page or extension never closes the window. After a full crash, every tab is listed again in under a second | Better |

**What to expect honestly.** Orb uses the same engine as Chrome, so pages cannot render faster in themselves. Orb can win through blocking, sleeping tabs, a fast interface and nothing running in the background that the user did not ask for.

## How each target is reached

**Start**

- Draw a correct window frame at once from a small saved snapshot, then connect the live interface.
- Accept typing from the first frame and hand it to the command bar.
- Load only the visible tab. Others appear by name and load when opened.
- Keep the interface small, precompiled and stored inside the program.
- On the very first launch, start the browser fully behind the opening, and unload the opening's code afterwards. Slow computers get a simpler version.
- Start mods, sync, updates and list downloads after the window is usable.

**Tabs**

- Keep one prepared empty page ready, so a new tab only has to be shown.
- Switch the page first and play the movement on top of it.

**Page loading**

- Release builds use Chromium's official build settings and its profile-guided optimization. Without these a Chromium fork is noticeably slower than Chrome.
- Encrypted DNS, connection reuse and caching stay on. Orb does not connect to pages in advance, because that would reveal guesses to websites. A connection starts when a link is pressed, not only when it is released. Chrome can be faster on pages it predicted correctly, so the comparison is measured with and without prediction.
- The blocker decides in microseconds and never waits for a disk or network.

**Memory**

- Idle tabs sleep according to use and memory pressure. Tabs that play sound, hold a call or contain unsaved input stay awake.
- One interface page per window, not one per part.

**Stability**

- The session is written as a journal, so a crash loses at most the last moments.
- The core and mods can fail without closing the window. Repeated failures start safe mode.
- Database changes are tested against copies of older profiles before release.

## Preventing slowdowns

| When | What runs | Where | Consequence |
|---|---|---|---|
| Every pull request | Core benchmarks counted in processor instructions, size of the interface, frame test of the interface alone | GitHub's runners | A regression above the limit blocks merging |
| Pull requests that touch the adapter, patches or start-up | Engine build, start, tab and page tests | GitHub's runners, in [many jobs](builds-in-ci.md) | The same |
| Every night | Orb and current Chrome in turn on the same machine, many times | GitHub's runners | A miss stops the build from becoming a beta |
| Before Alpha, Beta and 1.0 | All targets in absolute numbers, by hand with one script | One mid-range laptop per system | A miss stops the release |
| Every release candidate | Endurance run of 72 hours in total, in parts of 5 hours that pass on profile and tabs | GitHub's runners | A miss stops the release |

GitHub's machines vary too much for absolute times and have no real screen. They can show whether Orb is slower than Chrome or than yesterday, because both run in turn on the same machine. On macOS even that is uncertain: the [trial](builds-in-ci.md#the-trial) could not tell a difference of a few percent there. Milliseconds and 120 pictures a second need real computers ([what does not fit](builds-in-ci.md#what-does-not-fit)). Results are published as graphs on the project website.

**Without analytics** Orb cannot count crashes on users' computers. Stability therefore rests on these tests, the nightly and beta channels, and crash reports that people choose to send.

## Test types

| Type | Covers |
|---|---|
| Unit and property tests | Every core crate, especially storage, settings layers and sync conflicts |
| Fuzzing | Every parser that reads outside data: imports, setups, lists, sync messages |
| Interface tests | Components, keyboard use, screen reader names, screenshots in every tab position and in light and dark. They cover the automatic points of the [list for every screen](product.md#every-screen-has-to-pass-this-list) |
| Engine boundary | The common test set for each adapter, and the interface in Chromium, Firefox and WebKit ([checks](engine-independence.md#kept-by-checks-not-by-good-intentions)) |
| Chromium's own tests | The suites for areas that Orb patches |
| End to end | First run, import, daily tasks, extensions, updates, on all three systems |
| Web compatibility | A selection of Web Platform Tests, compared with Chrome, plus the 200 most used sites |
| Network | Every connection the browser makes by itself, see [privacy.md](privacy.md#proving-it) |
| Update | From the last three releases to the new one, including a broken download and a full disk |
| New users | At least five people who have never used Orb do whole tasks without help, before each version with a changed interface |
| Accessibility | WCAG 2.2 AA, with VoiceOver, NVDA and Orca checked by hand before each stable release |

Failing tests are fixed or the change is taken back. A test is never switched off to make a release possible.
