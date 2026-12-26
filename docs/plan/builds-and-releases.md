# Builds and releases

Everyday changes are checked on GitHub's free machines. Chromium itself needs larger ones. Releases are prepared by release-please, built and signed automatically, and published after one approval.

## What is built

| System | Processors | Formats |
|---|---|---|
| Windows 10 and 11, as far as Chromium supports them | x64, ARM64 | Installer, portable archive |
| macOS, versions supported by Chromium | Apple silicon and Intel in one download | DMG |
| Linux | x64, ARM64 | deb, rpm, Flatpak, AppImage, archive |

Alpha starts with Windows x64, macOS and Linux x64. ARM64 for Windows and Linux follows in Beta. Listings in winget and the AUR are added in Beta, and Orb's own Homebrew list for macOS.

## Build machines

GitHub's free runners have [14 GB of storage](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). Chromium needs [at least 100 GB](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/linux/build_instructions.md). Prices were read on December 26, 2026 and exclude tax.

| Option | Example | Cost | For and against |
|---|---|---|---|
| **A. Rent by the hour** | [Hetzner CCX63](https://cloudtally.eu/hetzner-cloud-prices), 48 processors, 192 GB, plus [Scaleway Mac mini M4 Pro](https://scaleway.com/en/pricing/apple-silicon) | €1.37 and €0.49 an hour, about €135 for both for three days | No commitment. Machines have to be set up by script each time |
| **B. Rent by the month** | [Hetzner AX102](https://hetzner.com/dedicated-rootserver/ax102), 16 cores, 128 GB, plus the same Mac | €259 and €335 a month, and €129 once | Always ready and keeps earlier results, so builds are faster. Orb has to look after them |
| **C. GitHub's larger runners** | [64-core Linux and Windows, 12-core Mac](https://docs.github.com/en/billing/reference/actions-runner-pricing) | $9.72, $19.32 and $4.62 an hour, also for public repositories | Least work. Needs [an organization on a paid plan](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), and costs grow with every build |
| **D. Own computers** | What David has | Electricity | Cheapest, but releases depend on one home |

**Decided for the proof phase:** D, David's own computers, beginning with Windows ([order](roadmap.md#order-of-the-systems)). The measured build times then decide between A, B and C for regular builds and releases.

**What the proof phase needs from them**

| Need | Amount |
|---|---|
| Free storage | At least 100 GB for each Chromium copy, better 200 GB |
| Memory | 16 GB at least, more makes builds clearly faster |
| Systems | First a Windows computer, which can also build for Linux in a virtual machine. Later a Mac, because macOS versions are built on macOS |
| Preparation | One script installs the tools, checks storage and memory, and records build times |

A build can occupy a computer for hours, so it is started by hand and can be paused. The computers are not connected to the public repository as build machines, because code from strangers could then reach them. If one system is missing at home, only that one is rented by the hour.

**Windows.** Chromium can be [built for Windows on Linux](https://chromium.googlesource.com/chromium/src/+/main/docs/win_cross.md), which saves a machine for test builds. According to that page crash reports do not work in such builds, so releases are built on Windows itself unless Phase 0 shows otherwise.

**Faster builds.** Chromium's build tool can use [a build service that is not Google's](https://docs.engflow.com/re/chromium/migrating-from-reclient-to-siso.html). A shared cache is added in Phase 1, once there is more than one machine.

**Safety.** Orb's own machines never run code from outside pull requests. They build only after a maintainer has reviewed and started it, in a fresh virtual machine each time. The signing step runs separately and has no access for build scripts.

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

**Decided on December 26, 2026:** the holder of the Windows account is chosen before the first Alpha, and there is no Apple signing for now. Until the Windows choice is made, Windows builds use test certificates and stay on the team's own computers.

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
