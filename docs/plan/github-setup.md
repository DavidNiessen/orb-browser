# GitHub setup

This is work to do, not something already done. Each item is created in Phase 0 or Phase 1 with its own pull request. Settings that only David can change are listed at the end.

## State on December 26, 2026

The repository is public. Before planning it was empty. Secret scanning and push protection are on. The licence, MPL-2.0, was added with this plan. There is no description, no protection of the default branch, and no workflow.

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
| `.github/PULL_REQUEST_TEMPLATE.md` | What changes, why, how it was checked, effect on speed, privacy and accessibility |
| `.github/CODEOWNERS` | David for everything at first, later by area |
| `.github/dependabot.yml` | Weekly, grouped by Cargo, npm and GitHub Actions |
| `.gitattributes`, `.editorconfig` | Line endings, generated files, formatting |
| `docs/adr/` | Recorded technical decisions |

## Workflows

| Workflow | Runs | Purpose |
|---|---|---|
| `ci` | Every pull request, free runners | Format, lint, tests for core, interface and tools on all three systems. Core benchmarks |
| `patches` | Changes in `chromium/` | Every patch applies, has its header, and the count is reported |
| `commit-format` | Every pull request | Conventional title, sign-off |
| `browser-build` | Started by a maintainer, or for `main` | Full build on Orb's machines, end-to-end and network tests |
| `nightly` | Daily | Build, all speed targets, nightly channel |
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
| Tags `v*` | Created only by the release app, never changed |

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

## Settings only David can change

Phase 0, before outside contributions:

- [ ] About: description, website, 5 to 10 topics
- [ ] Rename `master` to `main`
- [ ] Rules for branches and tags as above
- [ ] Merging: only squash, title from the pull request, delete merged branches
- [ ] Security: private vulnerability reporting, Dependabot alerts and updates, code scanning
- [ ] Actions: read-only by default, approval for all first-time contributors, only approved actions

Phase 1:

- [ ] Create an organization and move the repository there. Check the name first
- [ ] Two-factor sign-in required in the organization
- [ ] Install the release app and store its key
- [ ] Create the `release` environment with approval
- [ ] GitHub Pages: publish from the workflow, set `orb.niessen.dev`, require HTTPS
- [ ] At the DNS provider of `niessen.dev`: a `CNAME` record from `orb` to the GitHub Pages address of the repository's owner. Set after the move to an organization, because the address changes with it
- [ ] Verify the domain in GitHub, so that nobody else can use it
- [ ] Discussions, project board, preview image of 1280 × 640
- [ ] GitHub Sponsors, only if David wants it. It has to be checked against the [legal points](security-and-updates.md#legal-points-to-check-before-public-releases)

David said that the browser on David's computer can be used for this. Each setting is shown before it is changed.
