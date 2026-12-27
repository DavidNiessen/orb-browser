# The plan for Orb

Orb will be an open source desktop browser for Windows, macOS and Linux that is calm, smooth, and changeable in every detail without overwhelming anyone. It puts privacy first and uses Chromium's engine without Google's services, a Rust core and an interface of its own.

This is the plan for the complete product. Only [first experiments](roadmap.md#results-so-far) exist so far.

## In short

- **Privacy first.** The protective setting is the default. There are no analytics, trackers are blocked from the first Alpha, and every connection Orb makes by itself is listed with its reason and an off switch, and tested on each build. The Chrome Web Store stays as a stated exception.
- **Fast and stable.** Orb is measured against Chrome every night, and changes that slow it down are not merged.
- **Everything can be changed.** Three depths, from a panel with three controls to text files, always change the same values.
- **Chrome extensions, v2 and v3.** Firefox extensions follow after 1.0.
- **Updates before features.** Nothing is published until engine updates reach users by themselves.
- **Not tied to Chromium.** Orb's core and interface work behind a fixed boundary, checked with a second engine on every change. A later switch would still be a large project, but not a new browser.
- **Phones later, but prepared now.** The same boundary makes an iPhone version possible, where Apple requires its own engine almost everywhere.

## Limits that cannot be planned away

- The engine is C++. Orb's own logic is Rust.
- Manifest v2 works as long as Google leaves enough of its code in Chromium.
- Web pages cannot render faster than in Chrome in themselves. Orb gains speed through blocking, sleeping tabs and a quick interface.
- Protected video needs Google's approval.
- Without Google Safe Browsing, warnings about new phishing sites come later.

## Documents

| Document | Answers |
|---|---|
| [Roadmap](roadmap.md) | What happens in which order, and when is a phase finished? |
| [Product and design](product.md) | What can Orb do, and how does it look and feel? |
| [Architecture](architecture.md) | How is it built, and where does each part live? |
| [Independence from the engine](engine-independence.md) | How is Orb kept separate from Chromium, and what would a switch still cost? |
| [Speed and stability](performance.md) | How fast must it be, and how is that ensured? |
| [Extensions](extensions.md) | How do Chrome and Firefox extensions work? |
| [Privacy first](privacy.md) | How are users protected, what does Orb send, what replaces Google, what does it cost? |
| [Security and updates](security-and-updates.md) | How do users stay safe? |
| [Builds and releases](builds-and-releases.md) | Which formats, which channels, how does release-please fit in? |
| [Builds in CI](builds-in-ci.md) | How does Chromium fit on GitHub's free runners, how long does it take, and what does not fit? |
| [Phones](mobile.md) | What must be right now so that iOS and Android can follow? |
| [Website](website.md) | What do the landing, download, documentation and marketplace pages contain? |
| [GitHub setup](github-setup.md) | What does the repository need as a public project? |
| [Decisions](decisions.md) | What is decided, and what does David still have to choose? |

Facts about other products, prices and rules were checked on December 26, 2026 and link to their source. Everything about Orb's own speed, effort and compatibility is a target until Phase 0 has measured it.
