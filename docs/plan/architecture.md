# Architecture

Orb is Chromium's engine, a Rust core that holds everything specific to Orb, and an interface written in TypeScript and CSS. This document says where each piece of code lives and which rules keep the browser fast, maintainable and portable to phones.

## Layers

```mermaid
flowchart TB
  UI["Interface: TypeScript and CSS<br/>window, tabs, command bar, settings, first run"]
  CORE["Orb core: Rust<br/>spaces, settings, themes, actions, search, blocking, sync"]
  BRIDGE["Bridge: C++ and Rust<br/>thin connection to the engine"]
  ENGINE["Chromium<br/>pages, extensions, graphics, sandbox, network"]
  UI <-->|typed messages| CORE
  CORE <-->|engine-neutral interface| BRIDGE
  BRIDGE <--> ENGINE
```

| Layer | Owns | Must not |
|---|---|---|
| Interface | Drawing, motion, input | Hold the only copy of any data, or make decisions the core should make |
| Orb core | All state and rules that make Orb what it is | Mention Chromium, a window system or an operating system interface |
| Bridge | Translating between the core and Chromium | Contain product logic |
| Chromium | Everything about web pages | Be changed where an existing extension point will do |

What cannot be Rust: the engine itself. Chromium is C++ and far larger than Orb. Orb's own logic is Rust, and Chromium supports Rust as [an ordinary language in its codebase](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/rust/README.md).

## The Rust core

A Cargo workspace of small crates. Each has one job and its own tests.

| Crate | Responsibility |
|---|---|
| `orb-model` | Windows, spaces, folders, tabs, split groups and archive, as data and rules |
| `orb-store` | Storage on disk, migrations, crash-safe session journal |
| `orb-settings` | Layered settings: defaults, theme, user, space, site. Reads and writes the text files |
| `orb-look` | Calculates every colour from one light, checks contrast, compiles a setup into one ready stylesheet |
| `orb-actions` | Registry of every named action, shortcuts, gestures, sequences and automations |
| `orb-search` | Command bar ranking, history index, search shortcuts |
| `orb-block` | Ad and tracker blocking, built on Brave's [adblock-rust](https://github.com/brave/adblock-rust) (MPL-2.0) |
| `orb-protect` | Dangerous-site lists and lookups on the device |
| `orb-import` | Arc, Chrome, Edge, Brave, Vivaldi, Firefox, Zen and Safari |
| `orb-vault` | Passwords, passkeys and autofill data |
| `orb-sync` | Encrypted sync |
| `orb-assist` | Optional AI: connection to the chosen provider or local model, loaded only when switched on |
| `orb-mods` | Permissions, versions and budgets for mods |
| `orb-engine` | The engine-neutral interface: what the core needs from any web engine |
| `orb-ffi-chromium`, `orb-ffi-mobile` | Connections to Chromium and to the phone apps |

**The most important rule:** no crate except `orb-ffi-chromium` may know that Chromium exists. An automated check on the dependency graph enforces it. This is what makes an iPhone version on Apple's WebKit possible, and it also lets the core be tested in seconds without building a browser.

**Two build systems.** Cargo builds and tests the core on its own, fast enough for ordinary GitHub runners. Chromium's own build system builds the same crates into the product, with the Rust version that Chromium ships. The core must therefore compile with Chromium's Rust version, and outside crates are reviewed before they are added.

**Where it runs.** The core runs in the browser process on its own thread, never on the thread that draws or handles input. Files from outside, such as imports, shared setups and filter lists, are parsed in Rust with size limits, and in a sandboxed process where a C or C++ library is involved.

## The interface

The window is a web page inside the browser, as in [Vivaldi](https://vivaldi.com/?p=57361). Chromium's graphics pipeline then provides animation, transparency and layering on all three systems, and a theme is ordinary CSS.

- **Framework.** Lit in the first prototype, because Chromium's own pages use it and its build tools are already there. The choice is confirmed by the feel test in Phase 0.
- **State.** The core sends small changes, and the interface draws them. It never asks for the whole state after start.
- **Motion.** Animations use only movement and opacity, which the graphics process can run without the interface's help. Page contents are placed by the compositor, so the sidebar and the page move in the same frame.
- **Security displays.** Site address, permission questions and warnings are drawn by a protected component. Themes can restyle it through a fixed list of values.
- **Frosted glass** that shows the desktop depends on the operating system, and on Linux on the desktop environment. The solid fallback is designed first.
- **Accessibility and languages.** Every part has a name, role and keyboard path, and every text can be translated from the first commit.

Chromium is building a similar mode called [Webium](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/webui_browser/webui_browser_window.h). Orb reuses what fits, but does not depend on it, because it is experimental.

## Customization in technical terms

- Settings live in readable text files (TOML) with a published schema and live reload.
- A setup is one file with look, layout and behaviour, and no personal data.
- Setups are compiled when saved, so a heavily customized Orb starts as fast as a plain one.
- Mods run in their own sandboxed process with a versioned interface, declared permissions and a time budget. They use named values and parts, never the interface's internals.
- Safe mode starts Orb with the plain window and no mods.

## Changing Chromium as little as possible

Every changed Chromium file can conflict at the next update. Vivaldi reported conflicts in [about 10% of its patched files](https://vivaldi.com/?p=441493) for one major version.

Order of preference for any change:

1. A build setting.
2. An existing extension point, such as a delegate or embedder interface.
3. A new file in Orb's own directory that replaces or wraps a class.
4. A patch to a Chromium file, as few lines as possible, usually one call into Orb's code.

Every patch file states why it exists, who looks after it, where it came from and under which licence, and whether it could be offered to Chromium. The number of patched files is reported on every update, and a rise needs a reason.

## Repository layout

| Path | Content |
|---|---|
| `core/` | The Rust workspace |
| `ui/` | The interface |
| `chromium/` | Pinned Chromium version, build settings, patches and Orb's C++ files |
| `services/` | Update server, store relay, push and sync servers |
| `packaging/` | Installers and packages for each system |
| `tools/` | One command-line tool for fetching, patching, building and testing |
| `tests/` | End-to-end, network, speed and endurance tests |
| `docs/` | Plan, decisions, user and contributor documentation |

Chromium's source is not copied into the repository. The tool fetches the pinned version and applies Orb's changes. One repository keeps a change to core, bridge and interface in a single pull request.

## Main technical risks

| Risk | Early sign | Answer |
|---|---|---|
| Updating Chromium takes too long | Hours per update rise | Fewer patches, more automation. Above the limit set in Phase 0, new features stop until it falls |
| A web-based window starts too slowly or drops frames | Feel and start tests in Phase 0 fail | Draw the first frame natively, or move the critical parts to Chromium's native interface toolkit |
| Google deletes the code manifest v2 needs | Patch grows or breaks | Built-in blocker covers the main use, see [extensions.md](extensions.md) |
| Google changes access to the Web Store | Installs fail in the daily test | Install from file, and Orb's own catalogue |
| Too few people | Security fixes arrive late | No public release before updates run mostly by themselves |
