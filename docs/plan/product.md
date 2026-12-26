# Product and design

> Status: written on December 26, 2026 and not yet reviewed as a whole by David. David has confirmed the look and decided on optional AI, the limits for shared themes and keeping the name for now. The list and rules under "Optional AI" and the numbers in the [list for every screen](#every-screen-has-to-pass-this-list) are proposals.

Orb is a complete, open source desktop browser for macOS, Windows and Linux. It aims for the smoothness of Arc and goes further on customization, while a new user sees only tabs and a page.

## Where Orb fits

Arc stopped working on macOS and Windows on December 22, 2026 ([key dates](https://resources.arc.net/hc/en-us/articles/44412972248471-Arc-Sunset-Key-Dates-and-What-to-Expect)). Its users are choosing a new browser now, and none of the current options combines Arc’s feel, open source, Chrome extensions and all three desktop systems.

| Browser | What it does well | The gap Orb fills |
|---|---|---|
| [Zen](https://www.opensourcealternatives.to/alternative-to/arc) | Closest to Arc in look. Open source. Spaces, folders, split view, per-site styling, Arc import, and [protected video since December 23](https://zen-browser.app/release-notes/) | Firefox extensions only, vertical tabs only |
| [Dia](https://techpp.com/2026/12/08/best-arc-browser-alternatives/) | Made by the Arc team, imports Arc data | Centred on paid AI, not presented as open source |
| [Vivaldi](https://techpp.com/2026/12/08/best-arc-browser-alternatives/) | Deepest customization today, workspaces, tiling | Many settings at once can feel overwhelming, and it lacks Arc’s calm |
| [Helium](https://techpp.com/2026/12/08/best-arc-browser-alternatives/) | Open source, private, Chrome extensions | No workspaces, sync or password manager |
| [Chrome](https://techcrunch.com/2026/04/07/chrome-is-finally-getting-vertical-tabs/) | Added vertical tabs in April 2026 | Vertical tabs alone are no longer a reason to switch |

Arc’s makers named the lesson themselves: a “novelty tax”, too much to learn for too little reward. Only 5.52% of daily users regularly used more than one Space, 4.17% used Live Folders and 0.4% used calendar previews ([letter to Arc members](https://browsercompany.substack.com/p/letter-to-arc-members-2025)). People who loved Arc still miss specific things: link previews, link routing, nested folders and tabs that clean themselves up ([discussion](https://news.ycombinator.com/item?id=50197601)).

Orb therefore has to be excellent with one space and three tabs. Everything else appears when it becomes useful.

## Principles and identity

- **Privacy leads.** Protection is on from the first start, and every feature is designed to reveal as little as possible. If privacy and another goal conflict, [this order](privacy.md#when-goals-conflict) applies.
- **Calm.** A new window shows tabs and a page. A feature that is off takes no space on screen.
- **Fast, stable and smooth.** Opening Orb, opening a tab and loading a site feel instant. Every movement can be interrupted and never makes anyone wait.
- **Plain names.** Spaces, folders, split view, link rules. No invented vocabulary to learn.
- **One system for customization.** The same value can be changed by dragging, in a panel, from the command bar or in a text file.
- **Your data is yours.** No account needed, no analytics of any kind, no Google services apart from the [listed exceptions](privacy.md), and everything can be exported.

**The identity is one source of light.** The orb is the only strongly coloured object in the window. Every other colour is derived from it, so one choice changes the whole browser and always looks right. The orb is also useful: it opens the command bar, its rim shows loading progress, and its colour tells you which space you are in.

**What Orb does not take from Arc.** No Arc name, logo, artwork, sounds, wording or colour themes. The ideas behind the features are built in Orb’s own design. The defaults differ visibly: flat tones from a single light, a round orb as the anchor, and an eclipse as the opening.

## Privacy people can see and control

Protection needs no setup and no knowledge. Whoever wants to know more goes one step deeper each time, and nobody has to. What is protected and how is in [privacy.md](privacy.md#private-by-default). This is how it appears.

| Where | What it shows | What it offers |
|---|---|---|
| Setup | The search engine, with one line on what each does with searches, and four protections that are already on | Another search engine, or one of your own |
| Shield beside the address | Whether protection is on, what was blocked, and what this page connects to | An exception for this site, permissions, forget this site |
| Command bar | “Nothing is sent until you press Enter”. If online suggestions were switched on, it names who receives the typing instead | Every privacy action by name |
| Privacy report | Trackers blocked today, and each connection Orb made itself with reason, last use and what was sent | A switch for each connection |

- **Questions from sites are neutral.** “Only this time”, “Always here” and “Don’t allow” look equally important. Closing the question means no.
- **Extensions ask too.** Installing one asks whether it may read all sites or only those where you click it.
- **No nagging.** Blocked trackers are counted in the report, never announced with a badge or a message. The counts stay on the computer, and private windows are not counted.
- **Nothing connects before setup** is finished or skipped, and Orb never loads pages in advance.
- **These displays are protected.** Themes can restyle the shield, the site controls and permission questions, but [never hide or imitate them](#the-one-boundary), make them unreadable, or give one answer more weight.

## Window and navigation

The window has two parts: the page, and one bar that holds everything else. The bar can sit left (default), right or on top.

**From top to bottom in the sidebar:** the orb and address, pinned sites, folders, today’s tabs, and the space switcher with the customize button.

**Tabs on top is a full layout.** Spaces, folders, split view and the command bar all work there. Switching layouts keeps every tab in place and animates the move.

**The command bar is the centre.** One field searches, opens addresses, switches tabs and runs every action in Orb. A feature that is hidden from view is still found here, which is what makes a calm window safe.

**How it should feel**

- The selected-tab highlight slides to the new tab in about a quarter of a second. The page itself switches at once.
- Dragging a tab moves it with the pointer, and neighbours make room. Dropping it on a page edge opens split view.
- Swiping between spaces follows the fingers, and the window’s colour blends on the way.
- A new movement takes over from the current one, so quick users never wait for an animation.
- Motion has a speed setting, and the system’s reduced-motion setting is respected everywhere.

## Features by release

Orb is planned as a finished product in three releases, Alpha, Beta and 1.0, followed by continuous development. Alpha is for daily use by enthusiasts, Beta is for people leaving another browser, and 1.0 is for everyone. “Engine” marks features that need deep work inside the Chromium fork Orb is built on.

### Tabs, spaces and windows

| Feature | What it does | Ships in |
|---|---|---|
| Vertical and horizontal tabs | Left, right or top, with collapsed and auto-hide modes | Alpha |
| Spaces | Separate sets of tabs, each with its own light and layout | Alpha |
| Pinned sites and nested folders | Permanent tabs that return to their saved address | Alpha |
| Split view | Two to four pages in any arrangement, saved as one tab | Alpha |
| Session restore and undo close | Everything comes back after a restart or crash | Alpha |
| Quick window | A small window for links opened from other apps | Beta |
| Link preview | Look at a link above the page, then keep or dismiss it | Beta |
| Tab clean-up | Unused tabs move to a searchable archive, on a schedule you choose or never | Beta |
| Link rules | Decide which space or profile a site opens in | Beta |
| Tab sleep | Idle tabs release memory | Beta, engine |
| Profiles and containers | Separate logins per space or per tab | Beta, engine |
| Tab tree, stacks and multi-select | Structure for people with hundreds of tabs | 1.0 |
| Locked spaces | Open with fingerprint, face or password | 1.0 |
| Live folders | Fill themselves from feeds, pull requests or issues | 1.0 |
| Shared folders | A folder several people can edit | After 1.0 |

### Finding and doing

| Feature | What it does | Ships in |
|---|---|---|
| Command bar | Search, addresses, tabs, history and all actions in one field | Alpha |
| Custom search engines and shortcuts | Search a site by typing its short name | Alpha |
| Keyboard shortcuts | Every action can be assigned, with conflict warnings | Alpha |
| Find in page, bookmarks, history, downloads | The basics, done fully | Alpha |
| Sequences | Several actions under one name or key | Beta |
| Mouse and trackpad gestures | Assignable to any action | Beta |
| Full-text history search | Find a page by words you remember, stored only on this device | 1.0 |
| Automations | Run a sequence when something happens, such as opening a space | 1.0 |
| Command line and scripting interface | Control Orb from other tools, with permission | After 1.0 |

### Pages and sites

| Feature | What it does | Ships in |
|---|---|---|
| Permissions, certificates, pop-ups, printing, PDF | Complete site handling | Alpha, engine |
| Site tweaks | Change colours, fonts or size of a site, hide parts of it | Beta |
| Reader mode | Clean text with adjustable type, and read aloud | Beta |
| Picture-in-picture and media controls | Control sound and video from the sidebar | Beta, engine |
| Screenshots | Area, element or whole page, with simple markup | Beta |
| Dark mode for sites | For sites that have none | Beta |
| Protected video (DRM) | Needed for major streaming services, needs a licence | 1.0, engine |
| Page translation on the device | Private translation without a server | 1.0 |
| Install sites as apps | Own window, icon and notifications | 1.0, engine |
| Notes and boards | Collect clips, links and drawings in a tab | After 1.0 |

### Extensions

| Feature | What it does | Ships in |
|---|---|---|
| Chrome extensions, manifest v3 | Install and update, popups, side panels, options | Beta, engine |
| Chrome extensions, manifest v2 | Kept working, with Orb’s own install path | Beta, engine |
| Extension control | Limit by site and by space, see what each one accesses and uses | 1.0 |
| Firefox extensions | A compatibility layer on the same system | After 1.0, engine |

Alpha already has to run one content blocker and one password manager. Without them nobody can use Orb daily.

### Privacy and security

| Feature | What it does | Ships in |
|---|---|---|
| Private windows, HTTPS first, encrypted DNS | Safe defaults | Alpha, engine |
| Tracker and ad blocking, no cookies from other sites, clean links | On from the first start, with an exception per site ([all defaults](privacy.md#private-by-default)) | Alpha, engine |
| Privacy report | Trackers blocked today, and every connection Orb makes by itself, with reason, last use and switch | Alpha |
| Fast security updates | Engine fixes shipped quickly through signed updates | Alpha, engine |
| Detailed blocking control | Own lists and rules, what was blocked on each page | Beta |
| Passwords, passkeys and autofill | Built-in vault, and works with outside managers | Beta, engine |
| Dangerous site warnings | Checked on the device against downloaded lists | Beta |
| Cookie banner handling | Declines where possible | 1.0 |
| Fingerprinting protection | On by default, with a per-site switch when a site breaks | Beta, engine |

### Optional AI

AI is part of 1.0 and switched off until someone turns it on, during setup or later. Turning it on uses a model on the computer unless the user picks a provider. While it is off, nothing of it is downloaded, loaded, shown or advertised.

| Feature | What it does | Ships in |
|---|---|---|
| Your choice of model | A model on this computer by default, or a provider with your own key. Orb runs no AI service of its own | 1.0 |
| Ask about this page | Questions and summaries for the open page, a selection or a split view | 1.0 |
| Ask across tabs | Only the tabs you pick for that question | 1.0 |
| Tidy tabs | Suggests folders and names, and changes nothing until you agree | 1.0 |
| Writing help | Rewrite, shorten or translate text in a field | 1.0 |
| Describe a change | “Make the sidebar narrower and darker” becomes a setting or site tweak you can preview and undo | 1.0 |
| Actions on websites | Carry out steps on a page, with approval | After 1.0 |

Four rules apply. If a provider is used, Orb shows before the first request who receives the text. Private windows, locked spaces and password fields are never included. AI can be turned off per space and per site. Text on a website is treated as content, not as instructions, and because no known method guarantees that, AI cannot change or start anything without approval.

**Before a model is downloaded, Orb says** how large it is, how much memory it uses while answering, that it works offline, and who made it under which licence. The download starts only after a yes. It waits for an unmetered connection, runs in the background, and can be paused or deleted at any time.

**What to expect in size.** A good small model is about 2.7 GB to download and uses nearly 4 GB of memory. One candidate is Qwen3.5-4B, which is [openly licensed under Apache 2.0 and covers many languages](https://gpuwerk.com/blog/best-small-language-models/). The final choice needs our own tests, in German too. The model is loaded for a question and released shortly after, so browsing stays fast.

| Computer (proposed limits) | What Orb offers |
|---|---|
| 16 GB of memory or more | The standard local model |
| 8 to 16 GB | A smaller local model, with a note that answers are simpler |
| Less than 8 GB, or too slow in a short test | Local AI is shown as not recommended, with the reason. A provider or no AI remain possible |

Orb never switches from the local model to a provider by itself, even if the local one fails or is too slow.

### Moving in, sync and developer tools

| Feature | What it does | Ships in |
|---|---|---|
| Arc import | Spaces, folders, pinned tabs, from the app’s local files or its exported list | Alpha |
| Import from other browsers | Chrome, Edge, Brave, Vivaldi, Firefox, Zen, Safari | Alpha basics, Beta complete |
| Web developer tools | Inspector, console, network | Alpha, engine |
| Local development bar | Appears on localhost, with viewport sizes and quick actions | Beta |
| Full export and backup | Everything in open formats | Beta |
| Encrypted sync | Tabs, spaces, settings and passwords, unreadable to the server | 1.0 |
| Send a tab to another device | Between Orb installs | 1.0 |
| iOS and Android apps | Spaces, tabs, look and passwords on the phone ([plan](mobile.md)) | After 1.0 |

Arc’s sidebar stays on the computer while Arc is installed ([status overview](https://supasidebar.com/blog/arc-browser-status-tracker)), stored as [a local file](https://github.com/ivnvxd/arc-export) on macOS. Import in the first Alpha matters because people will uninstall Arc over time.

### The product around the browser

| Part | What it covers | Ships in |
|---|---|---|
| Installers and updates | For macOS, Windows and Linux, with stable, beta and nightly channels. No Apple signing for now, so Mac users must allow Orb once [in System Settings](https://support.apple.com/en-au/102445). The download page shows how | Alpha |
| Crash reports | Stay on the computer. You can attach one to a bug report yourself | Alpha |
| [Website](website.md) and documentation | Landing and download pages, user guide, customization reference | Alpha basics, 1.0 complete |
| Community | Contribution guide, public roadmap, issue triage, security reporting | Alpha |
| Languages | All text translatable from the first commit, English and German first | Beta |
| [Marketplace](website.md#marketplace) | Find and share themes, layouts, site tweaks and mods | 1.0 |
| Managed settings | For schools and companies | After 1.0 |

## Customization as a system

“Everything is customizable” becomes a rule that can be tested. Every colour, size and speed is a named value. Every visible part is a piece that can be moved. Every function is an action that can be assigned. If something in the window breaks this rule, it is a bug.

### Three depths keep it from overwhelming anyone

| Depth | What you see | Who it is for |
|---|---|---|
| Quick panel | Light, tab position, appearance. Three controls, results visible at once | Everyone |
| Fine-tune and edit mode | Strength, corners, sizes and motion. Drag any part of the window to a new place | People who enjoy adjusting |
| Files | Readable text files with live reload, which can be kept in git | Power users and authors |

All three change the same values. A change made in the panel appears in the file, and the reverse. Each setting can be found from the command bar, shows where its value comes from, and can be undone or reset on its own.

Setup also asks how much Orb should show: Calm, Balanced or Everything. All features work in all three. The answer only decides what is visible.

### Settings follow a clear order

A more specific level overrides a broader one: Orb’s defaults, then your theme, then your own settings, then the space, then the site. One space can have tabs on top and a blue light while the rest stays as it was.

### Five building blocks

- **Look.** Colours are calculated from one light with readable contrast guaranteed. Any single value can still be overridden.
- **Layout.** The window is a tree of areas and parts such as tabs, address, spaces, clock or extension buttons. Parts can be moved, hidden or added.
- **Behaviour.** Actions, shortcuts, gestures, sequences, link rules and automations.
- **Sites.** Tweaks, zoom, permissions and blocking for each site.
- **Mods.** Small sandboxed add-ons that supply new parts or actions and must declare what they access.

**A setup is one file.** It holds look, layout and behaviour without personal data, so it can be shared, installed with a preview, and removed without a trace.

**Mods survive updates.** Zen’s documented route for deep changes is [editing a CSS file against the browser’s internals](https://docs.zen-browser.app/guides/live-editing). Orb offers named values and parts with version numbers instead. A mod that no longer fits is switched off with a message, and a safe mode always starts the plain window.

### The one boundary

The real site address, permission questions and security warnings can be moved and restyled. A theme or mod can never hide or imitate them, because a shared theme could otherwise be used for fraud. You can still change them yourself in your own settings.

## First run and startup animation

The very first launch is the one place for a long, spectacular opening. It is drawn live by the graphics card, so it is sharp on any screen and reacts to the pointer. The orb stays present through setup and answers every choice.

### First launch, about a minute with setup

**The opening, about 8 seconds, once**

- **Eclipse.** Stars fade in around a dark disc. A living corona grows out from its edge.
- **First flash.** The disc moves, and a single point of light breaks through at the rim.
- **The orb.** It appears whole, slowly turning, and runs through all of Orb’s colours while “Welcome to Orb” comes into focus.
- **Daylight.** A wave of light leaves the orb and turns the dark screen bright. The setup window rises out of it.

**The setup window, five choices**

- **Bring your things along.** Orb finds installed browsers and offers the most likely one. Small tiles fly into the orb as things are copied, and copying continues in the background.
- **Pick your light.** The new colour spreads from the point you clicked across the whole screen and over the orb. Any colour of your own works too, and light, dark or automatic is chosen on the same page.
- **Choose your search engine.** DuckDuckGo, Startpage, Brave Search, Ecosia, Google, Bing, or your own with a name and an address that contains `%s`. One line for each says what it does with searches. DuckDuckGo is selected at first ([not confirmed yet](decisions.md#assumed)). The four protections that are already on are listed below. The engine can be changed later from the command bar. Small tracker tiles fly at the orb and dissolve before they reach it.
- **Make room your way.** Tabs on the side or on top, and how much to show: Calm, Balanced or Everything. A small window in front of the orb rearranges itself with each answer.
- **Would you like AI in Orb?** “Not now” is selected. The alternatives are a model on this computer or a provider with your own key. This question appears from 1.0 on, when the AI functions exist.

**The finish.** The real window opens out of the light, already in the chosen colour and layout.

“Skip setup” is on the first screen and leads to good defaults. There is no account step and no tour. Making Orb the default browser is offered later, once it has been used for a few days.

**It still costs no time.** Orb starts fully behind the opening, any key or click skips it, and its code is unloaded afterwards. A slow computer gets a simpler version, and the reduced-motion setting goes straight to setup. A quiet sound can accompany it and stays silent if the system is muted. The opening can be played again from the command bar.

### Everyday startup

The window appears with a short, light movement of about a quarter of a second. It is part of the start time and adds nothing to it: the window is usable and accepts typing from the first frame. If starting is quicker than the movement, the movement is cut short. The full opening returns only when you ask for it. Users can choose the full opening, the short one or none, and replace the animation itself. Any key or click ends it, and pages load behind it.

### Teaching without a tour

A hint appears once, at the moment it helps. Someone who drags the same two windows side by side is told about split view. Each hint is one line beside the pointer, never a dialog, and all of them can be turned off at once.

## Every screen has to pass this list

A screen, panel or message is finished when all twelve points hold. Each pull request that changes the interface goes through them, and one missed point holds it back. Points marked “Automatic” are checked by tests, the others by a person.

| Point | Passed when | Check |
|---|---|---|
| One purpose | A new user can say within five seconds what the screen is for and what to do next | Person |
| Private by default | The selected option is the most private one that works. Anything that leaves the computer is named before it does | Person |
| All states exist | Empty, loading, working, failed, offline and very full are designed, not left over. Every error says what happened and offers a next step | Person |
| Keyboard | Everything works without a mouse. Focus is always visible, goes into what opens and returns where it came from | Automatic |
| Screen reader | Every control has a name, a role and a state, and changes are announced | Automatic, then a person |
| Readable colours | Text reaches 4.5:1 and controls 3:1, in light and dark, with every colour a user can pick and at every strength | Automatic |
| Not by colour alone | Spaces, warnings and selections also differ in shape, text or weight | Person |
| Easy to hit | Targets are at least 24 px, main actions at least 32 px. No action exists only on hover | Automatic |
| Motion explains | Movement shows where something came from or went. Everyday movements take at most 260 ms, can be interrupted, and disappear with reduced motion | Automatic, then a person |
| Instant answer | Something visible happens within 50 ms of every click or key | Automatic |
| Forgiving | Closing, moving and resetting can be undone. Orb asks before an action only if it cannot be undone | Person |
| Survives change | Holds at 200% text size, in German, in the smallest window, with tabs left, right and on top, and with 200 tabs | Automatic pictures, then a person |

**Whole tasks are tested as well.** Before Alpha, Beta, 1.0 and each later version with a changed interface, at least five people who have never used Orb set it up, import their browser, find a lost tab and allow a camera, without help. Anything two of them stumble over is fixed first. Security updates never wait for this test.

The confirmed design concept is the reference for look and behaviour. It does not prove speed, screen reader support or behaviour with hundreds of tabs. Those are checked on the first builds.

Speed and stability targets are in [performance.md](performance.md). Phones are covered in [mobile.md](mobile.md).

## Sources

Read on December 26, 2026. SupaSidebar sells a competing product, so its claims were used only where nothing better was found.

- [Arc sunset key dates](https://resources.arc.net/hc/en-us/articles/44412972248471-Arc-Sunset-Key-Dates-and-What-to-Expect), The Browser Company
- [Letter to Arc members 2025](https://browsercompany.substack.com/p/letter-to-arc-members-2025), The Browser Company
- [The Browser Company kills off Arc](https://siliconangle.com/2026/12/22/the-browser-company-kills-off-arc-despite-attracting-a-cult-following/), SiliconANGLE
- [Arc status tracker](https://supasidebar.com/blog/arc-browser-status-tracker) and [what switchers miss](https://supasidebar.com/blog/switching-from-arc-browser), SupaSidebar
- [A farewell to Arc](https://news.ycombinator.com/item?id=50197601), Hacker News
- [Zen release notes](https://zen-browser.app/release-notes/) and [live editing guide](https://docs.zen-browser.app/guides/live-editing), Zen
- [Zen 1.26b](https://www.linuxcompatible.org/story/zen-browser-126b-stable-release-reworked-split-views-lockable-spaces-and-firefox-162-upgrade), Linux Compatible
- [Open source alternatives to Arc](https://www.opensourcealternatives.to/alternative-to/arc) and [five Arc alternatives](https://techpp.com/2026/12/08/best-arc-browser-alternatives/), TechPP
- [Vivaldi’s advanced features](https://www.computerworld.com/article/4148888/8-advanced-ways-vivaldi-boosts-your-productivity.html), Computerworld
- [Chrome gets vertical tabs](https://techcrunch.com/2026/04/07/chrome-is-finally-getting-vertical-tabs/), TechCrunch
- [arc-export](https://github.com/ivnvxd/arc-export), GitHub

