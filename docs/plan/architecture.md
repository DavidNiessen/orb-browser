# Architecture

Orb is Chromium's engine, a Rust core that holds everything specific to Orb, and an interface written in TypeScript and CSS. This document says where each piece of code lives and which rules keep the browser fast, maintainable and portable to phones and other engines.

## Layers

```mermaid
flowchart TB
  UI["Interface: TypeScript and CSS<br/>window, tabs, command bar, settings, first run"]
  CORE["Orb core: Rust<br/>spaces, settings, themes, actions, search, blocking, sync"]
  BRIDGE["Chromium adapter: C++ and Rust<br/>thin connection to the engine"]
  ENGINE["Chromium<br/>pages, extensions, graphics, sandbox, network"]
  UI <-->|typed messages| CORE
  CORE <-->|engine and system interface| BRIDGE
  BRIDGE <--> ENGINE
```

| Layer | Owns | Must not |
|---|---|---|
| Interface | Drawing, motion, input | Hold the only copy of any data, make decisions the core should make, or use anything that exists only in Chromium |
| Orb core | All state and rules that make Orb what it is | Mention Chromium, a window system or an operating system interface |
| Adapter | Translating between the core and one engine | Contain product logic |
| Chromium | Everything about web pages | Be changed where an existing extension point will do |

The layers above the adapter could later run on another engine. [Independence from the engine](engine-independence.md) defines the boundary, the checks that keep it, and what a switch would still cost.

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
| `orb-import` | Import from Chrome, Edge, Brave, Vivaldi, Firefox, Zen, Safari and others, including spaces and folders |
| `orb-vault` | Passwords, passkeys and autofill data |
| `orb-sync` | Encrypted sync |
| `orb-assist` | Optional AI: starts and stops the local model, or connects to a chosen provider. Loaded only when switched on |
| `orb-mods` | Permissions, versions and budgets for mods |
| `orb-engine` | The [engine interface](engine-independence.md#the-boundary): what the core needs from any web engine, with the common test set and the simulated engine |
| `orb-system` | The system interface: windows, menus, keys, files, stored secrets, notifications |
| `orb-ffi-mobile` | Connection to the phone apps |

**The most important rule:** no crate in this workspace may know that Chromium exists. The connection to it lives in the adapter under `engines/chromium/`. [Automated checks](engine-independence.md#kept-by-checks-not-by-good-intentions) enforce it. This is what makes another engine and an iPhone version on Apple's WebKit possible, and it also lets the core be tested in seconds without building a browser.

**Two build systems.** Cargo builds and tests the core on its own, fast enough for ordinary GitHub runners. Chromium's own build system builds the same crates into the product, with the Rust version that Chromium ships. The core must therefore compile with Chromium's Rust version, and outside crates are reviewed before they are added.

**Where it runs.** The core runs in the browser process on its own thread, never on the thread that draws or handles input. Files from outside, such as imports, shared setups and filter lists, are parsed in Rust with size limits, and in a sandboxed process where a C or C++ library is involved.

## The interface

The window is a web page inside the browser, as in [Vivaldi](https://vivaldi.com/?p=57361). Chromium's graphics pipeline then provides animation, transparency and layering on all three systems, and a theme is ordinary CSS.

- **Framework.** Lit in the first prototype, because it is small and builds on web components, a standard that all engines support. It is built with Orb's own tools, not with Chromium's. The choice is confirmed by the feel test in Phase 0.
- **State.** The core sends small changes, and the interface draws them. It never asks for the whole state after start.
- **Motion.** Animations use only movement and opacity, which the graphics process can run without the interface's help. Page contents are placed by the engine's compositor, which receives the whole movement at once, so the sidebar and the page move in the same frame. A page changes its size once, before or after the movement, and the window never waits for the page's next picture. The [feel test](roadmap.md#results-so-far) showed that both are needed.
- **Security displays.** Site address, permission questions and warnings are drawn by a protected component. Themes can restyle it through a fixed list of values.
- **Frosted glass** that shows the desktop depends on the operating system, and on Linux on the desktop environment. The solid fallback is designed first.
- **Accessibility and languages.** Every part has a name, role and keyboard path, and every text can be translated from the first commit.

Chromium is building a similar mode called [Webium](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/webui_browser/webui_browser_window.h). The adapter reuses what fits, but does not depend on it, because it is experimental.

## Customization in technical terms

- Settings live in readable text files (TOML) with a published schema and live reload.
- A setup is one file with look, layout and behaviour, and no personal data.
- Setups are compiled when saved, so a heavily customized Orb starts as fast as a plain one.
- Mods run in their own sandboxed process with a versioned interface, declared permissions and a time budget. They use named values and parts, never the interface's internals.
- Safe mode starts Orb with the plain window and no mods.

## Local AI

AI belongs to 1.0. It is off until the user turns it on, and it then uses a model on the user's own computer unless the user picks a provider.

| Part | Plan |
|---|---|
| Runtime | [llama.cpp](https://github.com/ggml-org/llama.cpp) (MIT). It uses Metal on Apple silicon, Vulkan on other graphics cards, and the processor alone as a fallback |
| Where it runs | A separate sandboxed process without network access. If it crashes or is attacked, the window and pages are not affected |
| Download | Runtime and model are not part of the installer. They are fetched from Orb's own download server, not from Google or a model website that tracks users, and only after the user agrees. Size, memory use, maker and licence are shown first. The download runs in the background after setup, can be paused and resumed, waits on metered connections, and is checked against Orb's signature |
| Start | Never at browser start. The process starts with the first question, and stops after some minutes without use or when memory is short |
| Limits | It runs with low priority. The speed targets for the window and pages also apply while it answers |
| Hardware check | Setup measures memory, storage and graphics first. It then offers the standard model, a smaller one, or advises against local AI ([proposed limits](product.md#optional-ai)) |
| No silent switch | If the local model fails or is slow, Orb says so. It never sends the question to a provider instead |
| Switching off | Stops the process and offers to delete the model |

**Model.** The candidates have an open licence and a download of [about 1.6 to 3.1 GB](https://gpuwerk.com/blog/best-small-language-models/): MiniCPM5-2B, Qwen3.5-4B and Gemma 4 E2B, all under Apache-2.0. The choice is made shortly before 1.0, because models change quickly. They are compared on Orb's own tasks in English and German, on the mid-range test laptops. The model can later be replaced without a new Orb version.

A small local model is weaker than a large online one. Orb therefore offers it for summaries, questions about a page, tidying tabs and rewriting text, and does not promise more.

## Changing Chromium as little as possible

Every changed Chromium file can conflict at the next update. Vivaldi reported conflicts in [about 10% of its patched files](https://vivaldi.com/?p=441493) for one major version.

Order of preference for any change:

1. No change: solve it in the core or the interface.
2. A build setting.
3. An existing extension point, such as a delegate or embedder interface.
4. A new file in the adapter that replaces or wraps a class.
5. A patch to a Chromium file, as few lines as possible, usually one call into Orb's code.

Every patch file states why it exists, who looks after it, where it came from and under which licence, and whether it could be offered to Chromium. The number of patched files is reported on every update, and a rise needs a reason.

## Repository layout

| Path | Content |
|---|---|
| `core/` | The Rust workspace |
| `ui/` | The interface |
| `engines/chromium/` | The only place for Chromium: pinned version, build settings, patches and the adapter |
| `engines/webkit/` | Small adapter that runs the core and interface in WebKit, for tests only |
| `services/` | Update server, store relay, push and sync servers |
| `packaging/` | Installers and packages for each system |
| `tools/` | One command-line tool for fetching, patching, building and testing |
| `tests/` | End-to-end, network, speed and endurance tests |
| `website/` | Landing, download, documentation and marketplace pages |
| `docs/` | Plan, decisions, user and contributor documentation |

Chromium's source is not copied into the repository. The tool fetches the pinned version and applies Orb's changes. One repository keeps a change to core, adapter and interface in a single pull request.

## Main technical risks

| Risk | Early sign | Answer |
|---|---|---|
| Updating Chromium takes too long | Hours per update rise | Fewer patches, more automation. Above the limit set in Phase 0, new features stop until it falls |
| A web-based window starts too slowly or drops frames | Feel and start tests in Phase 0 fail | Draw the first frame natively, or move the critical parts to Chromium's native interface toolkit |
| Google deletes the code manifest v2 needs | Patch grows or breaks | Built-in blocker covers the main use, see [extensions.md](extensions.md) |
| Google changes access to the Web Store | Installs fail in the daily test | Install from file, and Orb's own catalogue |
| Orb slowly grows into Chromium | Exceptions to the boundary, a growing adapter | Checks on every pull request and a second engine that really runs, see [engine-independence.md](engine-independence.md) |
| Too few people | Security fixes arrive late | No public release before updates run mostly by themselves |
