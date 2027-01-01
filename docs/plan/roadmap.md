# Roadmap

Orb is built in six phases. Each ends with conditions that can be checked, and the next begins only when they are met. Only a few parts of Phase 1 [start earlier](#order-of-the-systems). There are no dates yet: Phase 0 measures how long builds and Chromium updates take, and dates based on anything else would be invented.

```mermaid
flowchart LR
  P0["0 Proof"] --> P1["1 Foundation"] --> P2["2 Alpha"] --> P3["3 Beta"] --> P4["4 Version 1.0"] --> P5["5 After 1.0"]
  P4 --> M["Phones"]
```

| Phase | Result | Public |
|---|---|---|
| 0 Proof | Evidence that the riskiest assumptions hold | No |
| 1 Foundation | An empty but real browser that builds, updates and stays private by itself | Source only. Nightly builds become public with Alpha, after the name check |
| 2 Alpha | A browser that enthusiasts can use daily, with import from other browsers | Yes |
| 3 Beta | Everything needed to leave another browser | Yes |
| 4 Version 1.0 | Finished for everyone, reviewed from outside | Yes |
| 5 After 1.0 | Phones, Firefox extensions, shared folders, organizations | Yes |

Features per release are listed in [product.md](product.md#features-by-release). This document gives the order of the work and what each part depends on.

## Phase 0: Proof

Small experiments, thrown away afterwards. Together they answer whether Orb should be built as planned.

| # | Experiment | Passed when | Needs |
|---|---|---|---|
| 0.1 | **Build.** Compile unchanged Chromium, on Windows first | It starts on each system. Build times are recorded | None |
| 0.2 | **Silence.** Remove Google's services and record all traffic for an hour | No connection to Google, and the Web Store still installs an extension | 0.1 |
| 0.3 | **Extensions.** uBlock Origin on manifest v2 and ten popular v3 extensions | All eleven do their main job | 0.1 |
| 0.4 | **Feel.** Sidebar with rounded, animated page area as a web interface | Full frame rate on one mid-range laptop per system | 0.1 |
| 0.5 | **Start.** The same window from click to typing, compared with Chrome | Under 0.5 seconds, or a clear way to get there | 0.4 |
| 0.6 | **Rust.** A small core controls that sidebar | State lives in Rust only | 0.4 |
| 0.7 | **Second engine.** The same core and the same sidebar run in a WebKit window on macOS | No Chromium code needed, and nothing in the core or sidebar changed for it. The first version of the [engine interface](engine-independence.md#the-boundary) is written down | 0.6 |
| 0.8 | **Upkeep.** Move everything to the next Chromium version | Hours recorded, limit for the project set | 0.2 to 0.6 |
| 0.9 | **Firefox's engine.** The same core and sidebar with one Gecko page on one system, within a fixed number of days | Always counts as done when the time is up. The result is a list of what the interface lacks, and a first estimate of a switch | 0.7 |
| 0.10 | **Builds in CI.** An installable Chromium for all three systems, divided into many jobs on GitHub's free runners ([trial](builds-in-ci.md#the-trial)) | A complete build finishes without help, and a security update is ready to approve within 24 hours on every system | 0.1 on Windows |

### Order of the systems

| Round | System | Experiments | What it allows |
|---|---|---|---|
| 1 | Windows, on David's computer | All. 0.7 needs macOS but not Chromium, so it runs on GitHub's free Mac machines. They show that it works, not how fast it is | The decision below for Windows, and the parts of Phase 1 that belong to no system: 1.1 to 1.3 |
| 2 | Linux, first in a virtual machine on the same computer | 0.1 to 0.3 there. 0.4 and 0.5 on a real Linux computer, because a virtual one says nothing about speed | The same for Linux |
| 3 | macOS, on David's Mac | 0.1 to 0.5 | The same for macOS |

Experiment 0.10 runs beside these rounds, because it needs none of these computers. It starts early, since every later release depends on it.

Rounds 2 and 3 can change places. Phase 0 is finished, and the window (1.5) begins, only when all three systems have passed. Otherwise a weakness of one system would be found after the window has been built around the others.

**Decision at the end.** If 0.1 or 0.8 fails, the engine choice is reopened. If 0.10 fails, David decides how Orb is built before Phase 1 begins. If 0.4 or 0.5 fails, the interface technology is reconsidered. If 0.7 fails, the boundary is redesigned before Phase 1, because it is hard to add later. The result is written down and published.

In parallel: basic GitHub files, application for protected video, checks of name and video patents, and refining the confirmed look.

### Results so far

The changes to Chromium, the build settings and the test scripts behind these results are in [`engines/chromium/`](../../engines/chromium/README.md).

**0.1 on Windows: passed on December 27, 2026.** Unchanged Chromium 156.0.8078.159, the current [Extended Stable](security-and-updates.md) version, compiles without changes. The finished browser starts, loads a local page and runs its scripts, with WebGL available. Linux and macOS follow in their rounds.

Measured on a desktop computer with 8 cores, 16 threads, 64 GB of memory and an SSD. It was used for other things at the same time, and the build gave way to them. The processor time therefore says more than the duration: divided by 16, it gives the shortest time possible on this computer.

| Build | Files compiled | Duration | Processor time | Most memory used |
|---|---|---|---|---|
| Everything | 47,700 | 6 hours 18 minutes, breaks not counted | 47.5 hours | 18 GB |
| Nothing changed | 0 | 5 seconds | None | Under 1 GB |
| One source file changed | 1 | 36 to 37 seconds, 3 runs | Under 1 minute | 6 GB |
| A header used by 218 files changed | 218 | 4 to 11 minutes, 3 runs | 43 to 50 minutes | 18 GB |
| A header used by 1,169 files changed | 1,169 | 27 minutes, 1 run | 2 hours 40 minutes | 16 GB |

- **Storage:** 47 GB for the source with its tools and the finished build, of which the build is 21 GB.
- **Settings:** optimized, few debug symbols, and divided into many libraries (`is_component_build`). This suits experiments, because a small change links only the libraries it touches. The largest link step, `chrome.dll`, took 12 seconds and 5.4 GB of memory.
- **Not measured:** a version as it would be released. It is linked as a whole and optimized once more, which needs far more memory. Experiment 0.10 measured it ([result](builds-in-ci.md#the-largest-open-question)).

**What follows from this:** a full build fits into a night, and most tries in the next experiments take less than a minute to build. Orb's changes should stay in files of their own and leave widely used headers alone. That keeps these times short, and it also makes the move to a new Chromium version easier.

**0.2 on Windows: passed on December 27, 2026.** With Google's services removed, the browser made no connection at all by itself in an hour, and it installs uBlock Origin Lite from the Chrome Web Store. The unchanged browser was recorded in the same way for comparison.

| One hour without use | Unchanged Chromium | With the changes |
|---|---|---|
| On the welcome screen of a first start | 8 of Google's servers | None |
| With a window and the new tab page | 12 of Google's servers | None |

- **How it was recorded:** each time by two copies with new profiles. One wrote down its own connections, and Windows was asked for them too. The other had to use a recorder outside the browser. Afterwards both opened a website, which proved that the network and the recorders worked.
- **What remains:** at the start, the browser looks for a proxy server under the local name `wpad`, like unchanged Chromium. No connection followed.
- **What was changed:** 29 files in 19 small changes, 8 of them based on ungoogled-chromium's patches. Building them took 18 minutes, later corrections less than 2.
- **Second barrier:** the network layer also stops the browser's own requests to Google unless they are on a short list for the store. During the hours it only reported, so the silence comes from the removal itself. For the store it was active.
- **Installing from the store:** the browser itself asks Google for the extension's icon and package, and nothing else. In two timed runs each, it took 15 to 18 seconds with and without the changes.
- **Not covered yet:** daily use, such as typing addresses, downloads or many websites, and tasks that run less than once an hour. With extensions installed, the browser asks Google for their updates at later starts, naming each extension. The second barrier stops this, so they get no updates until Orb's [relay](extensions.md#chrome-web-store) exists. Google Safe Browsing is gone, but its [replacement](privacy.md#dangerous-site-warnings) is not built.

**What follows from this:** removal by function works, and the store does not stand in its way. The tests have to run for a full hour and in several situations: the lists of Safe Browsing were first fetched only after a few minutes, and the new tab page contacts servers that the welcome screen does not.

**0.3 on Windows: passed on December 27, 2026.** The original uBlock Origin, built for manifest v2, and ten extensions from the Chrome Web Store all do their main job. They ran in the browser from 0.2, with the second barrier active.

| Extension | Version | What was checked |
|---|---|---|
| uBlock Origin, manifest v2 | 1.78.2 | Loads its filter lists, blocks trackers, replaces Google's ad scripts with harmless ones and hides an ad box. On two real websites it stopped 7 and 18 requests |
| uBlock Origin Lite | 2026.1223.54 | Blocks three trackers on a test page |
| Dark Reader | 4.9.138 | Turns a white page dark |
| Vimium | 2.4.2 | Scrolls by keyboard and shows letters on links |
| Tampermonkey | 5.5.1 | Installs a script, which then changes a page |
| Stylus | 2.4.18 | Installs a style, which then changes a page |
| SingleFile | 1.50.0 | Saves a page as one file |
| GoFullPage | 8.13 | Takes a picture of a page that is longer than the window |
| React Developer Tools | 8.0.1 | Adds its panels to the developer tools and shows a page's components |
| SponsorBlock | 6.1.6 | Skips a sponsored part of a YouTube video |
| Obsidian Web Clipper | 1.8.5 | Reads a page into its form, in its popup and in the side panel |

- **Manifest v2:** it came back with ungoogled-chromium's patch, which fits this version. It changes 4 files, and building it took half a minute. uBlock Origin was loaded from a folder, because it is no longer in the store.
- **Built-in AI removed:** LanguageTool asks Chromium's built-in AI for the language of a text. The test build then failed an internal check on closing and forgot that the extension was installed. With the built-in AI switched off for websites and extensions, this no longer happened.
- **Second barrier corrected:** it had stopped a script that YouTube loads in the background, because the browser fetches such scripts on behalf of the website. Requests of this kind are now allowed.
- **Only partly checked:** Bitwarden opens, but needs an account. LanguageTool puts its button into a text field, but checks text only after its terms are accepted. Harper, another writing helper, marks mistakes.
- **Not covered yet:** weeks of daily use, updates of extensions, signing in through an extension, and Orb's own window. A YouTube page stopped once on an internal check of the test build, before the barrier was corrected. It did not happen again in seven more visits, and its cause is not known.
- **Still silent:** another recorded hour with the changed browser, with a normal window and no extensions installed, showed no connection by itself. The second barrier only reported during that hour and had nothing to report.

**What follows from this:** manifest v2 can be part of Orb for now, at little cost. The barrier must tell the browser's own requests from those it makes for a website, so it needs tests with real websites and not only silent hours.

**0.4 on Windows: open, only the laptop is missing.** A prototype of the window with the [confirmed look](product.md#principles-and-identity) runs as a web page around real tabs. On a desktop computer with a very strong graphics card, all movements but one are smooth or nearly smooth at 120 Hz, even next to a very heavy page. The experiment asks for a mid-range laptop, so it is not passed yet.

| Movement, 22 tabs open, heavy page in front | New frames per second | Longest gap | Frames missed at 120 Hz |
|---|---|---|---|
| Hide the sidebar | 320 | 11 ms | 0 of 83 |
| Show the sidebar | 325 | 7 ms | 0 of 85 |
| Hide it and turn back halfway | 330 | 12 ms | 0 of 126 |
| Hidden sidebar comes back as a card, and leaves | 333 | 11 ms | 0 of 146 |
| Open split view | 339 | 9 ms | 0 of 73 |
| Close split view | 229 | 20 ms | 2 of 74 |
| Open and close the command bar | 358 | 8 ms | 0 of 89 |
| Change the space, and back | 360 | 11 ms | 0 of 163 |
| Drag a tab | 323 | 19 ms | 4 of 176 |
| Resize the sidebar | 99 | 20 ms | 25 of 185 |

- **How it was measured:** three rounds in a window that filled a screen with 1920 × 1080 pixels and 360 frames per second, while nobody used the computer. Only frames that changed the window itself count, not those of the page inside it. Repeated runs differ a little: a single gap can appear in a movement that had none before. In a smaller window on an invisible desktop, resizing missed 53 of 188 frames, and the other movements were about the same. The heavy page has 600 cards, draws in every frame and keeps its own thread half busy.
- **First reaction:** the first changed frame followed 7 to 38 ms after the command. Going back to a space with many tabs took 51 ms, and up to 78 ms in other runs.
- **What had to change in Chromium:** each time an embedded page was moved, the window waited for a new picture of it. Next to the heavy page, hiding the sidebar then showed only 144 frames per second and missed almost a third of the frames at 120 Hz. Now only a new size asks for a new picture, and the window does not wait for it. A second change gives the keyboard back to the window when the command bar opens.
- **Resizing is the exception:** the window's page has to be laid out anew with every step, which the graphics process cannot do alone. A step takes about 10 ms. This test build runs extra checks that a finished version does not have, so the real value is lower, but not known.
- **First movement of a new profile:** one gap of up to 50 ms, because the graphics driver prepares its effects then. After a restart it was gone.
- **Fewer processor cores:** with 2 of 8 cores, on the invisible desktop, all movements but dragging and resizing missed at most one frame.
- **Not covered yet:** a mid-range laptop with built-in graphics, folders, pinned sites, tabs at the top, themes, and the place for extensions.

**What follows from this:** on fast hardware, a web page can be the window. Movements that only shift finished pictures stay smooth next to a busy page. Movements that change sizes need care: the page area takes on its new size once, at the start or at the end. The graphics effects should be prepared before the first movement, which belongs to the start experiment (0.5).

**0.5 on Windows: passed on December 28, 2026.** The window from 0.4 accepts typing 0.20 seconds after the start and is complete after 0.48 seconds, about as fast as Chrome. This was measured with a version built like a finished browser, on the same desktop computer.

| Middle value of 11 starts (9 with saved tabs), browser used before | Orb's window | Chromium's own window | Chrome |
|---|---|---|---|
| Window appears and accepts typing | 0.20 s | 0.24 s | 0.23 s |
| Everything is drawn | 0.48 s | 0.47 s | 0.48 s |
| With 100 saved tabs: window appears | 0.27 s | 0.25 s | 0.24 s |
| With 100 saved tabs: everything is drawn | 0.47 s | 0.46 s | 0.46 s |

- **How it was measured:** the three browsers took turns on an invisible desktop, without a network. Chrome was version 159 of [Chrome for Testing](https://googlechromelabs.github.io/chrome-for-testing/), which Google publishes for measurements. From the moment a window appeared, a digit was typed into it every 10 ms.
- **Typing:** in the final measurement every digit arrived, also with 100 saved tabs. Chromium normally drops keys until a page has drawn its first picture. Orb now collects them and hands them to the command bar. With saved tabs, Chrome gives the keys to the page in front instead, so only Orb's typing could be checked there.
- **Text was lost at first:** with 100 saved tabs, one start lost part of the text and one lost all of it. Two faults were found and fixed: the browser can ask for the address field by itself, which cleared the command bar, and it could open the bar before the first keys were handed over, which attached them to the old address. Both were shown directly in the window. That they caused those two starts is likely, but not proven. The second loss did not come back in 54 further starts, even before its fix, and the 9 starts of the final measurement lost nothing either.
- **Saved tabs:** the window first connected all 100 tabs to their pages at once. That started 111 page processes, used 4.4 GB of memory and delayed the picture to 0.70 seconds. Now a tab is connected when it is shown for the first time, and 2 page processes start at first. Other pages then wake one after the other, as in Chrome.
- **Title bar:** Windows drew a second title bar above the window, which the pictures of the page alone had not shown. It is gone, and the free areas of the sidebar move the window instead.
- **White flash:** a film of the real window showed that it turned white for about 0.03 seconds before it was drawn, when it opened with saved tabs. Measurements alone had not shown it. The page now starts in the window's own color. Checked in dark mode, in three films.
- **What takes the time:** the window's page is ready after about 0.3 seconds. The rest is mostly the graphics driver, which needs about 0.25 seconds to start. Chrome waits for it too.
- **The first starts are slower:** the graphics effects are prepared once and then saved. Without them, everything was drawn after 1 second, and in Chrome after 0.75 seconds.
- **The page of the window** is one precompiled file inside the program, as [planned](performance.md#how-each-target-is-reached).
- **0.4 again with this version:** resizing the sidebar, the weak point of the test build, missed no frame at 120 Hz in the second of two runs, on the invisible desktop. The other movements missed none either, except closing the split view (5 of 52, with one gap of 47 ms). In the first run, right after the first start, there were single gaps of up to 53 ms.
- **Building it** took 4 hours and 41 hours of processor time, and 14 GB of storage. The last step, which optimizes the whole program, took 10 minutes with 16 threads and 13.6 GB of memory, without debug symbols. That is far less than the [45 GB that Chromium plans for it](builds-in-ci.md#the-largest-open-question).
- **Not covered yet:** a mid-range laptop, the first start after switching the computer on, and Orb's own core in Rust, which will add work to the start. The planned comparison between [a core in a separate file and one inside the program](builds-in-ci.md) needs that core and is still open.

**What follows from this:** a web page as the window does not make the start slower. The effects should be prepared during installation or the first run, so that the first starts are fast as well. A picture of the window from the last time can fill the moment until everything is drawn.

**0.10: passed on Linux and Windows on December 31, 2026. Not passed yet on macOS.** GitHub's free runners build an installable Chromium for all three systems, divided into many jobs. The last step, which optimizes the whole program, was the largest open question. It fits into the memory of the free machines on every system.

| | Linux | Windows | macOS |
|---|---|---|---|
| Complete build | 5 hours, to 5 hours 16 minutes | 12 hours 13 minutes | 17 hours, and 5 hours in which no Mac was free |
| Security update | 4 hours 8 minutes | 10 hours 55 minutes | 8 hours 40 minutes, and 21 hours of waiting |

- **The weak point is macOS.** Often no free Mac is available, and GitHub then cancels the job after 15 minutes. The last job of both the build and the update had to be started again by a person. The build now tries again by itself, and has to show that this is enough.
- **Kept parts help less than hoped.** Only 53% to 63% of an update could be taken from the build before.
- **Speed:** within 2% of Chrome on Linux and Windows, as planned. GitHub's Macs are too uneven to tell, so macOS has to be measured on a real Mac.

How it was measured, all numbers and the failures are in [Builds in CI](builds-in-ci.md#the-trial).

## Phase 1: Foundation

| # | Work package | Depends on |
|---|---|---|
| 1.1 | Remaining GitHub setup ([checklist](github-setup.md#checklist-of-settings)), extended with each new part | None |
| 1.2 | Tool that fetches, patches, builds and tests with one command each, engine packages, and the divided build for all three systems | 0.1, 0.10 |
| 1.3 | Core workspace with `orb-model`, `orb-store`, `orb-settings`, `orb-actions`, `orb-look`, compiled for desktop and phones | 0.6, 0.7 |
| 1.4 | Engine and system interface, Chromium adapter, simulated engine, WebKit test program, and the [checks of the boundary](engine-independence.md#kept-by-checks-not-by-good-intentions) | 1.3, 0.9 |
| 1.5 | Window, layout tree, motion system, protected security displays | 1.4 |
| 1.6 | Removal of Google and analytics, allowlist, one list of all connections, network and identifier tests | 0.2 |
| 1.7 | Update server, updater on Windows and macOS (there without Apple's signature), package repositories for Linux | 1.2 |
| 1.8 | release-please, release build, three channels, signing step with test certificates | 1.1, 1.7 |
| 1.9 | Automatic Chromium updates | 1.2, 0.8 |
| 1.10 | Speed tests: comparison with Chrome on free runners, a script for measuring on real computers, graphs | 1.2 |
| 1.11 | Threat model, privacy policy, recorded decisions | 1.4 |
| 1.12 | Translation system, accessibility checks, automatic tests for the [list for every screen](product.md#every-screen-has-to-pass-this-list) | 1.5 |
| 1.13 | Website: design, build and checks for all pages, contributor documentation. Not online yet ([plan](website.md)) | 1.1 |

**Finished when**

- A new Chromium security version reaches an installed test browser on all three systems without anyone writing code.
- The network test and all speed targets for start, tabs and frames pass every night for two weeks.
- A new contributor can change the core or the interface by following the guide, without building Chromium.
- All checks of the engine boundary pass without exceptions, and the WebKit test program runs on every pull request.

## Phase 2: Alpha

For enthusiasts. Complete in its basics, not yet in its comfort.

| # | Work package | Depends on |
|---|---|---|
| 2.1 | Tabs, spaces, pinned sites, nested folders, split view, session restore | 1.5 |
| 2.2 | Vertical and horizontal layout, collapsed and automatic hiding | 1.5 |
| 2.3 | Command bar with local search, search shortcuts and all actions | 1.3, 2.1 |
| 2.4 | Bookmarks, history, downloads, find in page, printing, PDF, permissions, certificates | 1.5 |
| 2.5 | Quick panel, fine-tuning, settings files with live reload, shortcuts | 1.3, 1.5 |
| 2.6 | First launch: live-drawn opening, setup with its first four choices (import, light, search engine with the protections, layout), simpler version for slow computers. Everyday startup animation | 2.2, 2.7, 2.9 |
| 2.7 | Import from other browsers: spaces, folders and pinned tabs completely, the rest in its basics | 2.1 |
| 2.8 | Basic extension support: Web Store, one blocker and one password manager fully, ten tested extensions | 0.3, 1.6 |
| 2.9 | [Private defaults](privacy.md#private-by-default): tracker and ad blocking, no cookies from other sites, clean links, HTTPS first, encrypted DNS, private windows, exceptions per site, shield and privacy report | 1.6 |
| 2.10 | Installers, bug forms, local crash reports | 1.8, 2.11 |
| 2.11 | Windows signing account and first signed release, begun at the start of the phase. macOS versions stay without Apple's signature, with clear instructions ([consequences](builds-and-releases.md#macos-without-apples-signature)) | O3, 1.8 |
| 2.12 | [Landing page](website.md#landing-page) and [download page](website.md#download-page), with instructions for the first start on each system | 1.13, 2.10, 2.11 |
| 2.13 | [Documentation](website.md#documentation): user guide, customization reference, privacy and security | 1.13, 2.1 to 2.9 |

**Finished when**

- Five people, not only David, have used it as their main browser for two weeks.
- Five people who had never seen Orb complete setup, import, finding a lost tab and allowing a camera without help. The same test is repeated before Beta and 1.0.
- The privacy tests pass: no connection outside the list, none at all with every switch off, and no identifier.
- Import works with real data from other browsers on all three systems, including spaces and folders.
- Session data has never been lost in tests, including pulled plugs.
- The last three security updates arrived within the [response times](security-and-updates.md#response-times).
- The name and trademark check is done, and the video formats are cleared. Nothing public is released before that.

## Phase 3: Beta

For people who want to leave another browser completely.

| # | Work package | Depends on |
|---|---|---|
| 3.1 | Extensions v3 and v2 complete, Orb's catalogue for v2, fifty tested extensions | 2.8 |
| 3.2 | Detailed blocking control, own lists, protection against fingerprinting | 2.9 |
| 3.3 | Dangerous-site warnings, measured against Chrome | 1.6 |
| 3.4 | Passwords, passkeys, autofill, and outside password managers | 1.11 |
| 3.5 | Profiles and containers | 2.1 |
| 3.6 | Quick window, link preview, link rules, tab clean-up | 2.1 |
| 3.7 | Sleeping tabs | 1.10, 2.1 |
| 3.8 | Edit mode: move every part of the window. Sequences and gestures | 2.5 |
| 3.9 | Site tweaks, reader, dark mode for sites, screenshots, media controls | 2.4 |
| 3.10 | Bar for local development | 2.4 |
| 3.11 | Import from all browsers, export and backup | 2.7 |
| 3.12 | Orb's push service | 1.6, 1.7 |
| 3.13 | English and German complete, screen readers checked, ARM64 versions, more package sources | 1.12 |
| 3.14 | Download page complete with all channels and package sources. Website in English and German. Formats and checks of the [marketplace](website.md#marketplace) tested with invited authors | 2.12, 3.8 |

**Finished when**

- Every function in Alpha and Beta passes on all three systems, without known data loss or security problems.
- The 72-hour endurance run passes for four releases in a row.
- Fifty extensions and the 200 most used sites work, with published exceptions.
- Two people can make a release.

## Phase 4: Version 1.0

| # | Work package | Depends on |
|---|---|---|
| 4.1 | Encrypted sync, own server or hosted, and sending tabs between devices | 1.3, 3.4 |
| 4.2 | Mods with a stable interface | 3.8 |
| 4.3 | Protected video | Approval by Google |
| 4.4 | Tab tree, stacks, locked spaces, live folders | 3.6 |
| 4.5 | Automations | 3.8 |
| 4.6 | Full-text history, translation on the device | 2.3 |
| 4.7 | Sites as apps | 3.5 |
| 4.8 | Extension control per site and space, one hundred tested extensions | 3.1 |
| 4.9 | Decline cookie banners, Oblivious HTTP with a partner for extension updates | 3.2 |
| 4.10 | Outside review of security, privacy, sync and AI functions, repairs | 3.4, 4.1, 4.2, 4.13 |
| 4.11 | Decision on regular stable Chromium | 1.9 |
| 4.12 | Complete [documentation](website.md#documentation) for users, theme and mod authors, and contributors. Final landing page | All |
| 4.13 | Optional AI: offer in setup, local model by default, providers by choice, model comparison ([technology](architecture.md#local-ai), [rules](privacy.md#optional-ai)) | 1.11, 2.3, 2.6 |
| 4.14 | [Marketplace](website.md#marketplace) for themes, layouts, site tweaks and mods, on the website and inside Orb | 3.14, 4.2 |

**Finished when**

- All [targets for speed and stability](performance.md#targets-for-10) pass, compared with Chrome.
- The outside review has no open serious findings.
- With AI off, the network test finds no AI connection. With the local model answering, no page content leaves the computer and the speed targets hold.
- The marketplace is open, and a harmful entry can be switched off in installed browsers within a day.
- Setups and mods have a stable, documented format with a promise of compatibility.
- Security updates were on time for three months.
- Nothing in the window breaks the rule that every value, part and action can be changed.

Protected video depends on Google. If approval is missing, 1.0 ships without it and says so.

## Phase 5: After 1.0

In this order, unless users clearly need something else:

1. Phones ([plan](mobile.md)).
2. Firefox extensions, starting with a tested list ([plan](extensions.md#firefox-extensions-after-10)).
3. Shared folders.
4. Command line and scripting.
5. Notes and boards.
6. Managed settings for schools and companies.

## Always running

These are never finished and take priority over new features:

- Chromium and security updates.
- Speed, stability and network tests.
- Answering reports and reviewing contributions.
- Compatibility of sites and extensions.
- Keeping the number of patches small and the engine boundary intact. Other engines are looked at again once a year.

## If there is less capacity than planned

Cut in this order: number of features, then number of package formats, then release rhythm. Security updates, privacy defaults, speed and the feel of the window are never cut. If security updates can no longer be guaranteed, users are told early and shown how to export everything.
