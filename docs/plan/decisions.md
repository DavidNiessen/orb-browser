# Decisions

This is the single list of what is decided, what is assumed until David says otherwise, and what is still open. Other documents link here instead of repeating the status.

## Decided

| Decision | By | Date |
|---|---|---|
| Orb is a Chromium fork with a Rust core | David | 2026-12-26 |
| Desktop first (Windows, macOS, Linux), built so that iOS and Android apps can follow | David | 2026-12-26 |
| Google services and all analytics are removed. Chrome Web Store support stays | David | 2026-12-26 |
| Chrome extensions with manifest v2 and v3. Firefox extensions later | David | 2026-12-26 |
| Vertical tabs by default, horizontal tabs as a full alternative | David | 2026-12-26 |
| Speed and stability are core requirements, together with Arc's smooth feel and customization that does not overwhelm | David | 2026-12-26 |
| Releases are automated with release-please | David | 2026-12-26 |
| AI features are part of 1.0, optional and switched off until the user turns them on | David | 2026-12-26 |
| A complete long-term product is planned, not a proof of concept | David | 2026-12-26 |

## Open

These need David. Work that does not depend on them continues with the recommendation.

| # | Question | Recommendation | Needed before |
|---|---|---|---|
| O1 | Which licence covers Orb's own code? | MPL-2.0. Changes to Orb's files stay open, and code from Brave, which uses the same licence, can be reused | First product code |
| O2 | Which build machines? | Rent by the hour for the proof phase, then fix the setup with measured numbers ([costs](builds-and-releases.md#build-machines)) | Phase 0 |
| O3 | Who holds the Apple and Windows signing accounts? | David's own accounts first, an organization later if the project needs one ([details](builds-and-releases.md#signing)) | First public Alpha |
| O4 | Is the overall look right? | Continue with the concept: one light source, round orb, calm window | Phase 1 interface work |
| O6 | How far may shared themes and mods go? | They may restyle security displays, never hide or imitate them | Theme format, Phase 1 |
| O7 | Is Orb the final name? | Keep it as a working name and check it properly before anything public. At least [one Windows browser](https://www.softpedia.com/get/Internet/Browsers/Orb-Browser.shtml) is already called Orb Browser | First public Alpha |

## Assumed

Reasonable defaults that are easy to change. They stand unless David objects.

| Default | Reason |
|---|---|
| Dangerous-site warnings use lists stored on the device, not Google Safe Browsing | Fits the instruction to remove Google. It protects less than Google's service, see [privacy.md](privacy.md#dangerous-site-warnings) |
| Website push while a site is closed is off until Orb runs its own push service | The alternative is a permanent connection to Google |
| Protected video is downloaded only after the user agrees | The component is Google's and closed source |
| Contributors sign off commits (DCO) and sign no contributor agreement | Lower barrier. It also means the licence cannot easily be changed later |
| The repository moves to a GitHub organization before the first public Alpha | Needed for teams and larger GitHub runners. GitHub redirects the old address |
| The default branch is renamed from `master` to `main` before workflows are added | Matches current GitHub defaults, and costs nothing while the repository is almost empty |
| Orb asks for no money and shows no ads or paid placements during Alpha and Beta | Keeps legal duties and privacy promises simple |

## Recording later decisions

From Phase 1, each technical decision that is costly to reverse gets a short record in `docs/adr/`, numbered and dated, with context, decision and consequences. The engine choice becomes the first one.
