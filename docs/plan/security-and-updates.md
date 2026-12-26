# Security and updates

A browser is only safe while it keeps up with its engine. The Browser Company gave this effort as a reason for [ending Arc](https://siliconangle.com/2026/12/22/the-browser-company-kills-off-arc-despite-attracting-a-cult-following/): in one month of 2026 it had to fix more bugs than in the whole previous year. Orb therefore publishes nothing before updates work by themselves.

## Following Chromium

Chrome releases a major version [every two weeks](https://developer.chrome.com/blog/chrome-two-week-release). The Extended Stable line changes only every eight weeks and receives security fixes in between.

| Phase | Line | Reason |
|---|---|---|
| Development to Beta | Extended Stable | A quarter of the large merges while the team is small |
| From 1.0 | Regular stable, if the measured effort allows | Chromium [recommends regular stable](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/process/release_cycle.md) where security comes first. Some complex fixes never reach Extended Stable |

The decision is made before 1.0 with real numbers. If Orb stays on Extended Stable, the user documentation says so and explains the consequence.

### Automatic update of the engine

1. A scheduled job notices a new Chromium version and opens a pull request with the new number.
2. It applies all patches. Conflicts are listed by file with the responsible person.
3. It builds, then runs the smoke, extension, network and speed tests.
4. A security update that passes everything is ready to release without manual work. A major version is always reviewed by a person.

### Response times

Counted from the moment Chromium publishes the fix.

| Severity | Target |
|---|---|
| Already used in attacks | Released within 48 hours |
| Critical or high | Within 4 days |
| Others | With the next weekly release |

Chromium offers vendors of Chromium-based products [earlier access to security information](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/faq.md). Orb applies as soon as it has users.

## Delivering updates

| System | Method |
|---|---|
| Windows | [Chromium's own updater](https://chromium.googlesource.com/chromium/src.git/+/HEAD/docs/updater/design_doc.md) under Orb's name |
| macOS | The same updater |
| Linux | Signed package repositories for Debian, Ubuntu and Fedora, and Flathub. AppImage reports new versions but cannot be relied on to update |

Chromium's updater is open source and made to be adapted. One system for Windows and macOS is easier to protect than two. A Phase 1 prototype confirms it; the fallback is Sparkle on macOS and WinSparkle on Windows.

**Rules for updates**

- Two signatures: the operating system's and Orb's own update key. On macOS there is only Orb's for now, because [Apple signing is not planned yet](builds-and-releases.md#macos-without-apples-signature). The update key lives on hardware, not in GitHub.
- Gradual release: 5%, 25%, 100%. The computer draws its own random group locally, so no identifier is sent.
- Security releases for active attacks go to everyone at once.
- Updates load in the background and apply at restart. The window shows a quiet mark. For fixes against active attacks the reminder becomes clearer over time.
- An older version is never accepted as an update. A faulty release is replaced by a newer one.

The update server is a small Rust service that answers with version information. The files come from GitHub Releases or a content network, so an outage of Orb's server does not lose downloads.

## Protecting users in the browser

- Chromium's sandbox and site isolation stay complete. A build without them is never published. On Ubuntu this needs [an AppArmor profile](https://chromium.googlesource.com/chromium/src/+/main/docs/security/apparmor-userns-restrictions.md) in the package.
- The interface has more rights than a page, so it loads only code shipped with Orb, never from the network, and shows page titles and addresses only as text.
- Mods, themes and setups are treated as hostile input.
- Text on a website can try to give instructions to an AI function. Its answers are therefore treated as untrusted text, and it cannot start an action without the user confirming it.
- The password vault is encrypted with a key held by the operating system.
- Sync is encrypted on the device before sending, and [needs no name or email address](privacy.md#sync). Its design is written down and reviewed by an outside expert before 1.0.

## Protecting the project

- Releases need approval by a person and run on machines that never execute code from outside pull requests.
- Dependencies are pinned, and checked for known problems and licences. New Rust crates need a review.
- Each release has a list of its components and a proof of which commit and workflow produced it.
- Two-factor sign-in for everyone with write access. At least two people can release, as soon as there are two.
- Problems are reported privately through GitHub. Orb confirms within three days, and credits the finder.
- An outside security review before 1.0. A threat model is written in Phase 1 and updated with each major feature.

## Legal points to check before public releases

| Topic | Why | When |
|---|---|---|
| Name and logo | Similar names exist. "Chrome" and "Chromium" logos may not be used as Orb's own | Before the first public Alpha |
| Video formats H.264, H.265 and AAC | Patents. [Chromium leaves them out by default](https://chromium.org/audio-video), but many sites need them. Decoders of the operating system may be a way | Before the first public Alpha |
| Protected video | Needs Google's approval and licence. Helium and Zen show that small browsers can get there. Apply early, launch without it | Apply in Phase 1 |
| EU Cyber Resilience Act | Under the [Commission's guidance](https://eur-lex.europa.eu/eli/C/2026/6013), free software published by an individual without monetization is generally outside the law. An organization or paid services can change that. Not legal advice | Before founding an organization or taking money |
| Terms of the Web Store and add-on sites | Relay and installs in another browser | Before Beta |
