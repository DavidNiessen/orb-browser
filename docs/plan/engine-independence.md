# Independence from the engine

Orb ships with Chromium. Everything that makes it Orb is built so that it could later run on another engine, such as Firefox's Gecko, without being written again. This document defines the boundary, says how it is kept, and states what a switch would still cost.

## The boundary

```mermaid
flowchart TB
  UI["Orb's interface<br/>standard web technology"]
  CORE["Orb core<br/>Rust"]
  EI{{"Engine interface<br/>pages, network rules, storage, extensions"}}
  SI{{"System interface<br/>windows, menus, keys, files"}}
  A1["Chromium adapter<br/>the product"]
  A2["WebKit adapter<br/>small, runs in tests"]
  A3["Simulated engine<br/>for development and tests"]
  A4["Another engine later"]
  UI <--> CORE
  CORE <--> EI
  CORE <--> SI
  EI <--> A1 & A2 & A3
  EI -.-> A4
  SI <--> A1 & A2 & A3
```

Two interfaces are the only way through. Both are Orb's own, written in Orb's words, and an adapter translates them for one engine. The system interface is separate because Chromium also supplies the window, menus and key handling today, and another engine may not.

| Part of the engine interface | The core says | The adapter does |
|---|---|---|
| Pages | Open, show, sleep, close, go to an address | Creates the page and reports title, address, progress, sound, crash |
| Page area | Where each page sits, and how it moves there: start, end, curve, duration | Plays the movement in the engine's own graphics process |
| Network rules | A finished set of rules for blocking, cookies, links and allowed connections | Applies them inside the engine, without asking the core for each request |
| Storage | Which space, container or private window a page belongs to | Keeps cookies and site data apart |
| Questions | Nothing, it receives them | Passes on permissions, certificates, sign-ins and downloads, and carries out the answer |
| Extensions | Install, limit, switch off | Runs them, and connects their tab, bookmark and history functions to the core |
| Tools | Find, print, take a picture, read text, control media | Uses the engine's functions |
| Abilities | Asks once at start what this engine can do | Answers with a list, such as "manifest v2: yes" |

The core and the interface never ask which engine is running, only what it can do. A missing ability hides a function or explains its absence.

### What never crosses it

- Types, names, pointers, numbers or error codes of an engine.
- Engine settings, internal addresses such as `chrome://`, and its message formats.
- Decisions. An adapter carries them out and does not make them.
- Saved data that only one engine can read. The one exception is the state for restoring a page, such as its back history. It is stored separately, marked with its engine, and may be lost.

Bookmarks, history, passwords, sessions, settings and sync therefore belong to the core. Orb does not use Chromium's own versions of them, even where that would be quicker to build.

### The interface stays portable too

Chromium draws Orb's window today, so the interface could become tied to it without anyone noticing. Firefox's own window is also [made with HTML, CSS and JavaScript](https://source.firefox.dev/docs/browser/overview.html), so the approach fits both.

- Only web standards that work in Chromium, Gecko and WebKit. No functions that exist only inside Chromium's own pages.
- One small module connects the interface to its surroundings. It carries messages to the core, marks where pages go, and handles moving the window. Nothing else may know what lies underneath.
- The interface is built with its own tools, not with Chromium's build system.
- Themes, mods and site tweaks use Orb's named values and parts, so they would survive a switch.
- It runs in an ordinary browser against the simulated engine. This also makes daily work on it much faster.

## Kept by checks, not by good intentions

| Check | Finds | Runs |
|---|---|---|
| Dependencies of the Rust crates | A core crate that depends on an adapter | Every pull request |
| Search outside `engines/` | Engine names in code, internal addresses, imports and message formats | Every pull request |
| Rules for the interface | Functions outside the shared web standards, and access past the connecting module | Every pull request |
| Interface tests in three engines | Differences between Chromium, Firefox and WebKit, using [Playwright](https://playwright.dev/docs/browsers) | Every pull request |
| Core and interface with the simulated engine | Anything that secretly needs Chromium | Every pull request |
| One common test set for all adapters | An adapter that behaves differently from the definition | Simulated engine and WebKit on every pull request, Chromium with each full build |
| Size of the Chromium adapter and number of patches | Product logic that moves into the wrong place | Reported on every pull request |

None of these except the full build needs Chromium, so they are quick and run on ordinary GitHub machines. An exception needs a recorded decision with a plan to remove it.

**A second engine that really runs.** WebKit on macOS is the permanent counterpart, because it is available as a system component and the iPhone app needs it anyway. A small program shows Orb's real interface and real pages in it. It is never published. An interface that only one engine ever uses would follow that engine without anyone noticing.

## Which engine could follow

| Engine | State in December 2026 | Consequence |
|---|---|---|
| Gecko (Firefox) | The most likely alternative. Mozilla offers an embeddable version [only for Android](https://astrohacker.com/blog/2026-07-12-why-gecko-is-the-hard-one). A small project shows [pages, two logins and uBlock Origin in its own Linux window](https://github.com/subculture-collective/foxcult/issues/85) without the Firefox program, based on 82 patches from another project | Two ways: embed it like that project, or fork Firefox and replace its window with Orb's, similar to what Zen does. Phase 0 tries it |
| WebKit | Embeddable on macOS and iOS, with a [port for Linux devices](https://webkit.org/wpe/). A maintained way to use it in a Windows browser has not been found | Test engine on the desktop, product on iPhones |
| Servo | Written in Rust and available as a library. Its monthly versions [count as breaking changes](https://servo.org/blog/2026/05/31/april-in-servo/) | Too early. Looked at again once a year |

## What a switch would still cost

The boundary protects what belongs to Orb. It cannot make engines equal, and a switch would remain a large project. How large is unknown until Phase 0 has tried it.

| Part | In a switch to Gecko |
|---|---|
| Spaces, tabs, command bar, settings, look, sync, passwords, import, AI | Stay |
| Interface, themes, mods | Stay, after visual checks and small corrections |
| Bookmarks, history, sessions, settings of the users | Stay. Open pages are loaded again |
| Blocking lists and their logic, connection list, privacy tests | Stay. How the rules are applied inside the engine is written again |
| Update server, website, marketplace | Stay |
| Adapter | Written again |
| Privacy patches, removal of the vendor's services, fingerprinting protection | Started again. Gecko has its own services to remove and its own protections to build on |
| Chrome extensions and the Web Store | Largely lost. Firefox extensions take their place, including manifest v2, which [Mozilla keeps](https://blog.mozilla.org/addons/2024/03/13/manifest-v3-manifest-v2-march-2024-update/). Extensions and their data have to be installed and set up again |
| Cookies and logins on websites | Cookies can probably be moved, other site data mostly not. Users sign in again on some sites |
| Protected video | A new application and test |
| Builds, installers, automatic engine updates | The process stays, the build and patch steps are new |
| Speed, compatibility and security tests | The tests stay, all results have to be reached again |

The Chrome Web Store and Chrome extensions are requirements today, so a switch would also be a decision about the product and not only about technology.

## What independence costs now

| Cost | Answer |
|---|---|
| Bookmarks, history, passwords and sync have to be built, although Chromium has them | Accepted. Most of them differ in Orb anyway, and Chromium's sync is tied to Google |
| Every message is translated once more | Few and small messages. Nothing crosses the boundary for each network request, frame or scroll |
| Movements shared by sidebar and page need care | They are described once and played by the engine's graphics process |
| The newest functions of one engine cannot be used in the interface | Accepted until the other engines have them |
| A second adapter and more tests | The WebKit program stays small and covers only what the common test set needs |

The boundary's share of each [speed target](performance.md#targets-for-10) is measured. If it costs too much somewhere, the message is made larger or moved, but the boundary is not bypassed. Web pages themselves do not pass through it, so their speed is that of the engine.

If independence and an essential Chromium function conflict, the function may use a Chromium-only ability, declared in the list of abilities. Chrome extensions are the main case.
