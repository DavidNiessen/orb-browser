# Builds and releases

Everything is checked and built on GitHub's free runners. Releases are prepared by release-please, built and signed automatically, and published after one approval.

## What is built

| System | Processors | Formats |
|---|---|---|
| Windows 10 and 11, as far as Chromium supports them | x64, ARM64 | Installer, portable archive |
| macOS, versions supported by Chromium | Apple silicon and Intel in one download | DMG |
| Linux | x64, ARM64 | deb, rpm, Flatpak, AppImage, archive |

Alpha starts with Windows x64, macOS and Linux x64. ARM64 for Windows and Linux follows in Beta. Listings in winget and the AUR are added in Beta, and Orb's own Homebrew list for macOS.

## Build machines

**Decided on December 26, 2026:** every build after the proof phase runs in GitHub Actions on the free runners. No private computer, rented server or paid runner builds Orb. Chromium is too large for one such machine, so its build is divided into many jobs. [Builds on GitHub's free runners](builds-in-ci.md) describes how, how long it takes, and what does not fit.

**The proof phase** begins on David's own computers ([order](roadmap.md#order-of-the-systems)), because experiments need many builds in a short time. A Chromium copy needs at least 100 GB of storage and 16 GB of memory, better more of both. The first full build on Windows took about 6 hours, and a small change takes under a minute ([measurements](roadmap.md#results-so-far)). These computers are never connected to the public repository, because code from strangers could then reach them.

**Safety.** Every job gets a fresh machine that is deleted afterwards. Pull requests from outside get no secrets and cannot write anything that a release uses. Signing runs separately, and build scripts have no access to it.

## Channels

| Channel | Source | Rhythm | For |
|---|---|---|---|
| Nightly | Newest state of `main` that passed the tests | Daily, if something changed | Contributors |
| Beta | `main` through a release-please pull request | About every two weeks | People who like to help |
| Stable | A `release/x.y` branch through its own release-please pull request | About every four weeks, plus security updates | Everyone |

All three can be installed side by side with separate profiles.

## release-please

David asked for [release-please](https://github.com/googleapis/release-please-action). It reads the conventional commits, keeps a pull request open with the next version and the change log, and creates the release when that pull request is merged.

### How it fits together

```mermaid
flowchart LR
  C["Conventional commits on main"] --> P["release-please keeps a beta pull request"]
  P -->|merge| T["Tag and draft release"]
  T --> B["Build, test and sign on all systems"]
  B -->|one approval| R["Published release and update server"]
  B -->|failure| X["Draft stays private, fix follows as a new version"]
  S["New Chromium version"] --> U["Automatic update pull request"]
  U --> C
```

| Part | Setting |
|---|---|
| Beta | Runs on `main` with the prerelease strategy, producing `0.8.0-beta.1`, `0.8.0-beta.2` and so on |
| Stable | Runs on `release/*` with its own configuration. The first stable version of a branch is set with `Release-As`, later ones count up by themselves |
| Draft first | `draft` and [`force-tag-creation`](https://cdn.jsdelivr.net/npm/release-please@17.6.1/schemas/config.json) are both on. Without the second, release-please can overlook a release that is still a draft |
| Version files | `extra-files` updates the Cargo workspace, the interface package and the file that Chromium's build reads |
| Access | GitHub's built-in token for now. Checks on release-please's pull requests wait until a maintainer clicks "Approve workflows to run". A GitHub App belonging to the project replaces it when security releases should run without that click |
| Commit check | Pull request titles are checked for the conventional format, because they become the commit on `main` |

Nightly builds do not use release-please. They carry the next version with the date.

### Version numbers

Orb has its own number, separate from Chromium's.

| Change | Commit | Effect from 1.0 |
|---|---|---|
| New feature | `feat:` | 1.4.0 to 1.5.0 |
| Correction | `fix:` | 1.4.0 to 1.4.1 |
| Security update of Chromium | `fix(chromium):` with the version and the fixed problems | 1.4.0 to 1.4.1 |
| New major version of Chromium | `feat(chromium):` | 1.4.0 to 1.5.0 |
| Setups, mods or data from older versions no longer work | `feat!:` | 1.4.0 to 2.0.0 |

The Chromium version is stored in `engines/chromium/VERSION`, shown under "About Orb", and stated in every release.

### Chromium updates

The update job opens a pull request with one of the two commit types above. After merging, release-please adds it to the next beta by itself. On the `release/*` branches, the same job brings only the security updates.

### Urgent security releases

1. The update job opens the pull request on the current `release/*` branch.
2. The shortened test set runs: start, sandbox, network, extensions, update. The long endurance run follows after publication.
3. The pull request merges by itself if all pass. This needs the GitHub App. Until then, a maintainer starts the checks and merges. release-please's own pull request on that branch also merges by itself, because it contains nothing else.
4. The signed draft is ready. One person approves, and it goes to all users at once.
5. The same change goes to `main`.

If release-please or GitHub is unavailable, a documented manual path produces the same signed files. It is practised once per quarter.

## Signing

| System | Way | Cost | Condition |
|---|---|---|---|
| macOS, not planned for now | [Apple Developer Program](https://developer.apple.com/support/enrollment/) with notarization | $99 a year | An individual's legal name is shown. An organization must be a legal entity with a D-U-N-S number |
| Windows, first choice | [SignPath Foundation](https://signpath.org/terms) | Free | Open source only. Modified upstream software is allowed under conditions that Orb may not meet, for example that upstream publishes signed builds and the fork is visible. Ask before relying on it |
| Windows, second choice | [Azure Artifact Signing](https://learn.microsoft.com/azure/artifact-signing/quickstart) | [About $10 a month](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options) | Organizations in the listed countries, including the EU. Individuals only in the US and Canada |
| Windows, third choice | A certificate from a commercial provider | Varies | Possible for individuals. The key sits in the provider's or a private hardware module |
| Linux | Orb's own key | Free | Published on the website and in the repository |

**Decided on December 26, 2026:** the holder of the Windows account is chosen before the first Alpha, and there is no Apple signing for now. Until the Windows choice is made, Windows builds use test certificates and are not offered to the public.

**Recommendation for Windows:** David's own account first. It is quick, and the current [EU guidance](https://eur-lex.europa.eu/eli/C/2026/6013) is easier on individuals than on organizations. SignPath is asked first. If it declines, a certificate from a commercial provider remains for an individual outside the US and Canada. An organization becomes worthwhile when several people carry the project or money comes in. The choice should be made at the start of Phase 2, because approvals can take time.

New Windows signatures also start without reputation, and Windows may warn early users. The website explains this honestly.

### macOS without Apple's signature

Orb can be built, tested and shared on macOS without an Apple account. It has these consequences:

| Topic | Consequence |
|---|---|
| First start | macOS blocks the app. The user has to try once, then choose [Open Anyway in the system settings](https://machow2.com/allow-apps-from-anywhere-on-mac/) and enter the password. The website shows this step by step |
| Permissions | With the simplest signature, macOS [cannot tell that a new version is the same app](https://developer.apple.com/forums/thread/795739). Permissions such as screen recording are lost after an update |
| Saved passwords | macOS may ask for access again after updates. The vault must be tested for this, so that nobody is locked out |
| Automatic updates | Protected by Orb's own update key, which does not depend on Apple. Whether macOS accepts them silently is part of the updater test in Phase 1. If not, Orb tells the user and opens the download |
| First download | Nothing on macOS confirms that it comes from Orb. The website publishes checksums and the proof of origin |
| Homebrew | Its official list [drops apps that fail Apple's check](https://brew.sh/2026/06/11/homebrew-6.0.0/). Orb would need its own list |
| Functions that need Apple's permission | Passkeys from Apple's keychain are probably not available. Orb's own vault still works |

**Reducing the effect.** Orb signs its macOS versions with a certificate of its own that never changes. macOS still blocks the first start, but may then recognize new versions as the same app. This is tested in Phase 1, on the newest macOS as well, because [macOS 27 is stricter](https://github.com/cstupi/tabletop/issues/116) about faulty signatures.

This is acceptable for testers and enthusiasts. For 1.0, which is meant for everyone, Apple signing is recommended, and it is David's decision when. Changing the signature later is one more switch for existing users, so it needs its own tested release.
