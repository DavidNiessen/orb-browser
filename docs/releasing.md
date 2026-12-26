# Releasing Orb

[release-please](https://github.com/googleapis/release-please) prepares releases from the titles of merged pull requests. Nothing is published without a person agreeing to it. The reasons behind this setup are in [the plan](plan/builds-and-releases.md#release-please).

## What works today

1. A pull request with a title that starts with `feat`, `fix` or `perf` is merged into `main`.
2. release-please opens a pull request named `chore(main): release …`, with the next version and the change log. It keeps that pull request up to date with every further merge.
3. GitHub holds the checks on that pull request, because a bot opened it. A maintainer starts them with **Approve workflows to run**.
4. Merging the pull request creates the version tag and a **draft** release. Only maintainers can see the draft.
5. A maintainer publishes the draft.

Other types, such as `docs` and `ci`, never start a release on their own.

**Leave the release pull request open until there is a build to offer.** The first builds follow in Phase 1. Merging it earlier creates a public tag and an empty draft.

## Versions

| Now | Merged | Next |
|---|---|---|
| No release | Anything that starts a release | `0.1.0-beta.1` |
| `0.1.0-beta.1` | `feat`, `fix`, `perf` or a breaking change | `0.1.0-beta.2` |

To choose a version yourself, put `Release-As: 0.2.0-beta.1` in the last line of the commit message when you merge.

The settings are in [`release-please-config.json`](../release-please-config.json). [`.release-please-manifest.json`](../.release-please-manifest.json) holds the current version, and only release-please changes it.

## What is added later

These parts are left out because they have nothing to work on yet.

| Part | Added with |
|---|---|
| Format, lint and tests for Rust, and Cargo updates through Dependabot | The first crate |
| The same for the interface, and npm updates | The first `package.json` |
| Version numbers in `Cargo.toml`, `package.json` and Chromium's build file, through `extra-files` | The same files |
| Check that every patch still applies | The first patch in `engines/chromium/` |
| Release build, tests, signing, list of components and proof of origin | The first build that can be installed, before the first release pull request is merged |
| `release` environment with an approval, the only place with access to signing | The signing step |
| Stable releases from `release/x.y` branches, with their own release-please settings | The first stable version |
| A GitHub App for release-please, so that its pull requests start their checks without a click | Automatic Chromium security updates |
| Nightly builds | The [engine package](plan/builds-in-ci.md#two-kinds-of-builds) |
