# Decisions

This is the single list of what is decided, what is assumed until David says otherwise, and what is still open. Other documents link here instead of repeating the status.

## Decided

| Decision | By | Date |
|---|---|---|
| Orb is a Chromium fork with a Rust core | David | 2026-12-26 |
| Orb's own layer is as separate from Chromium as possible, so that a later switch to Firefox's or another engine takes much less effort ([how](engine-independence.md)) | David | 2026-12-26 |
| Desktop first (Windows, macOS, Linux), built so that iOS and Android apps can follow | David | 2026-12-26 |
| Privacy is the leading principle. It comes before speed, compatibility and comfort when they conflict ([order](privacy.md#when-goals-conflict), proposed) | David | 2026-12-26 |
| Google services and all analytics are removed. Chrome Web Store support stays | David | 2026-12-26 |
| Chrome extensions with manifest v2 and v3. Firefox extensions later | David | 2026-12-26 |
| Vertical tabs by default, horizontal tabs as a full alternative | David | 2026-12-26 |
| Speed and stability are core requirements, together with a smooth feel and customization that does not overwhelm | David | 2026-12-26 |
| Releases are automated with release-please | David | 2026-12-26 |
| AI features are part of 1.0 and off until the user turns them on. Setup offers them, and a model on the user's own computer is the default | David | 2026-12-26 |
| Shared themes and mods may restyle everything, but never hide or imitate the site address, permission questions and warnings | David | 2026-12-26 |
| Orb's own code is licensed under MPL-2.0. Changes to Orb's files stay open, and Brave's code can be reused | David | 2026-12-26 |
| Orb keeps its name for now. A full name and trademark check happens before the first public release. At least [one Windows browser](https://www.softpedia.com/get/Internet/Browsers/Orb-Browser.shtml) is already called Orb Browser | David | 2026-12-26 |
| The proof phase is built on David's own computers. It starts on a Windows computer, a Mac follows later ([order](roadmap.md#order-of-the-systems)) | David | 2026-12-26 |
| Every build after the proof phase runs in CI, on GitHub's free runners only. No private computers, rented servers or paid runners ([how](builds-in-ci.md)) | David | 2026-12-26 |
| No Apple signing for now, without a date ([consequences](builds-and-releases.md#macos-without-apples-signature)) | David | 2026-12-26 |
| The website with landing, download, documentation and marketplace pages runs on GitHub Pages at `orb.niessen.dev` | David | 2026-12-26 |
| The look of the design concept: one light source, round orb, calm window. It is refined until the interface is as good as it can be ([list for every screen](product.md#every-screen-has-to-pass-this-list), numbers proposed) | David | 2026-12-26 |
| Setup lets the user choose the search engine | David | 2026-12-26 |
| A complete long-term product is planned, not a proof of concept | David | 2026-12-26 |

## Open

These need David. Work that does not depend on them continues with the recommendation.

| # | Question | Recommendation | Needed before |
|---|---|---|---|
| O3 | Who holds the Windows signing account? | David decided on 2026-12-26 to choose this before the first Alpha. Recommended then: David's own account first, an organization later if needed ([details](builds-and-releases.md#signing)) | Start of Phase 2, because approvals take time |

## Assumed

Reasonable defaults that are easy to change. They stand unless David objects.

| Default | Reason |
|---|---|
| Dangerous-site warnings use lists stored on the device, not Google Safe Browsing | Fits the instruction to remove Google. It protects less than Google's service, see [privacy.md](privacy.md#dangerous-site-warnings) |
| DuckDuckGo is the search engine that setup preselects, and the one used when setup is skipped. David decided that setup offers the choice, but has not confirmed the preselection | The private option is the default everywhere, and setup needs one decision less |
| Every interface change passes twelve points, and five new users test each version with a changed interface | Turns "as perfect as possible" into something that can be checked. The numbers are proposals |
| Absolute speed is measured by hand on real computers before Alpha, Beta and 1.0. Free runners compare Orb with Chrome only relatively | They have no real screen and vary too much ([details](builds-in-ci.md#what-does-not-fit)) |
| Linux versions are first built and tried in a virtual Linux on the Windows computer | No separate Linux computer is planned yet. Speed on Linux is measured on a real one later |
| WebKit on macOS is the permanent test engine, and Gecko gets one limited trial in Phase 0 | WebKit is the cheapest second engine and is needed for iPhones. Gecko is the most likely alternative |
| Orb does not connect to pages in advance | Privacy before speed, see [trade-offs](privacy.md#trade-offs) |
| Website push while a site is closed is off until Orb runs its own push service | The alternative is a permanent connection to Google |
| Protected video is downloaded only after the user agrees | The component is Google's and closed source |
| Contributors sign off commits (DCO) and sign no contributor agreement | Lower barrier. It also means the licence cannot easily be changed later |
| The repository moves to a GitHub organization before the first public Alpha | Needed for teams and larger GitHub runners. GitHub redirects the old address |
| Orb asks for no money and shows no ads or paid placements during Alpha and Beta | Keeps legal duties and privacy promises simple |

## Recording later decisions

From Phase 1, each technical decision that is costly to reverse gets a short record in `docs/adr/`, numbered and dated, with context, decision and consequences. The engine choice becomes the first one.
