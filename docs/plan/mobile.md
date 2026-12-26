# Ready for phones

Desktop ships first. iOS and Android follow after 1.0, and the desktop version is built so that they can reuse most of what makes Orb Orb.

## The rules on each system

| | iOS | Android |
|---|---|---|
| Engine | Apple's WebKit almost everywhere. Other engines are allowed only in the [European Union](https://developer.apple.com/support/alternative-browser-engines) and [Japan](https://developer.apple.com/support/alternative-browser-engines-jp), as a separate app for that region with strict tests. Mozilla said in November 2026 that [nobody has shipped one](https://machineherald.io/article/2026-11/23-nearly-three-years-after-apple-opened-ios-to-non-webkit-engines-mozilla-says-none-has-shipped-because-the-terms-are-unworkable/) | Free choice. Orb can use Chromium |
| Plan for Orb | WebKit everywhere | The same Chromium fork as on the desktop |
| Interface | Native (SwiftUI) | Native (Jetpack Compose) |
| Shared | The Rust core through [UniFFI](https://github.com/mozilla/uniffi-rs), the tool Mozilla uses for the same purpose | The same |

A web-based interface like on the desktop is not planned for phones. Native parts feel right there and start faster.

## Extensions

| System | State in December 2026 | Expectation for Orb |
|---|---|---|
| iOS | Since iOS 18.4, WebKit offers [an interface for web extensions](https://developer.apple.com/documentation/webkit/wkwebextensioncontroller.md) to other browsers. A Brave engineer describes [basic manifest v3 extensions as possible](https://piunikaweb.com/2026/09/11/brave-ios-safari-extensions-support/), with limits on background scripts and no central store | A few checked extensions at best. Blocking is built in |
| Android | Chromium is adding extensions to its [desktop Android version](https://chromium.googlesource.com/chromium/src/+/main/extensions/docs/buildflags.md), for manifest v3 only. Phones are not mentioned. Independent projects show it can work | Manifest v3 later, v2 not planned |

No promise about extensions on phones is made before a prototype exists.

## What this means for the desktop version now

1. **The core knows no engine.** Only the adapter under `engines/chromium/` may mention Chromium. [Automatic checks](engine-independence.md#kept-by-checks-not-by-good-intentions) enforce it.
2. **The core builds for phones from the start.** The normal checks compile it for iOS and Android and run its tests in an emulator, from Phase 1 on.
3. **A second engine keeps the boundary honest.** A small test program connects the core and the desktop interface to WebKit, first in Phase 0 and then on every change. It shows a space with tabs and is never published.
4. **No saved data assumes an engine.** Tabs, history and settings use Orb's own format. Chromium's internal state is stored separately and may be lost.
5. **Sync expects several kinds of devices.** It works offline, loads only what a phone needs, and keeps information it does not understand.
6. **Layouts exist per kind of device** inside the same setup. Unknown parts are kept, not deleted.
7. **No function exists only on hover or right-click.** Every function is a named action that a touch gesture can start.
8. **Memory and battery** are measured for the core on its own.

## What a phone shows differently

| Concept | Shared | On the phone |
|---|---|---|
| Spaces, folders, pinned tabs, archive | Data and rules | Swipe between spaces, tab list from the bottom |
| Look | One light and the same named values | Larger touch targets, the phone's text size |
| Command bar | Search and actions | Pull up the orb, within reach of the thumb |
| Actions and sequences | Names and results | Touch gestures and the share menu |
| Split view and link preview | Saved groups stay intact | One page at a time |

## Order of work

Phones start after sync, because that is their main benefit:

1. iOS and Android companions: spaces, tabs, send to device, sync.
2. Complete browsers with blocking, passwords, look and widgets.
3. Extensions where the systems allow them.

Accounts for the App Store and Google Play, and a macOS machine for iOS builds, come with step 1.
