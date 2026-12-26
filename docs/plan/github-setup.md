# GitHub setup

The basic setup was done on December 26, 2026. The rest is added in Phase 0 and Phase 1, when there is something for it to work on. The checklist at the end shows the state.

## State on December 26, 2026

The repository is public, under MPL-2.0, with `main` as its default branch. Community files, forms, the first checks and release-please come with [pull request 3](https://github.com/DavidNiessen/orb-browser/pull/3). It also adds `docs/releasing.md`, which describes how releases work today and which parts follow later.

## Files

| File | Content |
|---|---|
| `LICENSE`, `NOTICE` | MPL-2.0, and the notices of reused projects |
| `README.md` | What Orb is, a picture, download, build instructions, links. Extended with each phase |
| `CONTRIBUTING.md` | Real commands, how the code fits together, a walkthrough for a first change to the core, the interface and a theme |
| `CODE_OF_CONDUCT.md` | Contributor Covenant 2.1, with a private contact that exists |
| `SECURITY.md` | Private reporting, supported versions, what matters most in a browser |
| `SUPPORT.md` | Where to ask what, and what response to expect |
| `GOVERNANCE.md` | Who decides, how someone becomes a maintainer. Before Beta |
| `.github/ISSUE_TEMPLATE/` | Forms for bugs, broken websites, extension problems, features. Blank issues off, security reports redirected |
| `.github/PULL_REQUEST_TEMPLATE.md` | What changes, why, how it was checked, effect on speed, privacy and accessibility. From Phase 1 also the [list for every screen](product.md#every-screen-has-to-pass-this-list), for changes to the interface |
| `.github/CODEOWNERS` | David for everything at first, later by area |
| `.github/dependabot.yml` | Weekly, grouped by Cargo, npm and GitHub Actions |
| `.gitattributes`, `.editorconfig` | Line endings, generated files, formatting |
| `docs/adr/` | Recorded technical decisions |

## Workflows

| Workflow | Runs | Purpose |
|---|---|---|
| `ci` | Every pull request, free runners | Format, lint, tests for core, interface and tools on all three systems. Core benchmarks. [Checks of the engine boundary](engine-independence.md#kept-by-checks-not-by-good-intentions) |
| `patches` | Changes in `engines/chromium/` | Every patch applies, has its header, and the count is reported |
| `pull-request` | Every pull request | Conventional title, sign-off. The owner and bots are exempt from the sign-off |
| `engine-build` | A changed engine, patch or adapter, after a maintainer has agreed | Builds and tests the engine package in [many jobs](builds-in-ci.md) |
| `browser-build` | Every pull request that changes core or interface, and `main` | Adds Orb's part to the engine package, end-to-end and network tests |
| `nightly` | Daily, if something changed | Orb's part with the newest engine package, comparison with Chrome, nightly channel |
| `chromium-update` | Several times a day | Notices new Chromium versions, opens the pull request |
| `release-please` | `main` and `release/*` | Release pull requests, tags and draft releases |
| `release-build` | New release tag | Build, test, sign, list of components, proof of origin, waits for approval |
| `security` | Weekly and on pull requests | Code scanning, dependency and licence check, workflow check |
| `website` | Changes in `website/` and `docs/`, and each release | Links, speed, accessibility, no outside connections, publishing |

Workflows get only the rights they need, and actions from others are pinned to an exact commit.

## Rules for branches

| Branch | Rule |
|---|---|
| `main` | Changes only by pull request, required checks, linear history, no force push. One approval as soon as there is a second maintainer |
| `release/*` | The same. Only fixes and Chromium security updates |
| Tags `v*` | Never changed or deleted. They can be limited to a release app once there is one |

Pull requests are merged as one commit with the pull request's title, which release-please reads. Merged branches are deleted.

The `release` environment needs approval by a person and is the only place with access to signing.

## Organizing the work

- **Milestones** for each phase in the [roadmap](roadmap.md), with one issue per work package and smaller issues below.
- **Project board** with the views Now, By area, Roadmap.
- **Labels:** `type:` bug, feature, docs, maintenance. `area:` core, interface, engine, extensions, privacy, speed, sync, packaging, website, mobile. `system:` windows, macos, linux. `priority:` urgent, high, normal, low. Plus `good first issue`, `help wanted`, `needs reproduction`, `broken website`, `blocked upstream`.
- **Discussions** with Announcements, Ideas, Help, and Show your setup.
- **Triage:** new reports are looked at within three working days from Alpha on.

## Website

The website has landing, download, documentation and marketplace pages, without tracking or cookies. It runs on GitHub Pages at `orb.niessen.dev`. See the [website plan](website.md).

## Checklist of settings

Done:

- [x] Default branch renamed to `main`
- [x] Description and topics
- [x] Only squash merging, with the title of the pull request. Merged branches are deleted
- [x] Private vulnerability reporting, Dependabot alerts and security updates
- [x] Only listed actions, pinned to an exact commit
- [x] Discussions, labels, and a milestone for each phase
- [x] GitHub Pages with publishing from a workflow, and `orb.niessen.dev` as the address. Nothing is published there yet

Next:

- [ ] Rules for `main` and `release/*`, confirmed by David's passkey, then rules for version tags
- [ ] Merge pull request 3, so that the checks Links, Workflows, Title and Sign-off exist
- [ ] Require HTTPS for `orb.niessen.dev` once the certificate is ready, and verify the domain in GitHub

Phase 1:

- [ ] Code scanning, with the first code
- [ ] Project board, one issue per work package
- [ ] `release` environment with approval, with the signing step
- [ ] Release app, needed only for [urgent releases without an extra click](builds-and-releases.md#urgent-security-releases)
- [ ] Preview image of 1280 × 640, with the final look
- [ ] Organization, and moving the repository there. Check the name first. The `CNAME` record of `orb.niessen.dev` has to change with it
- [ ] Two-factor sign-in required in the organization
- [ ] GitHub Sponsors, only if David wants it. It has to be checked against the [legal points](security-and-updates.md#legal-points-to-check-before-public-releases)
