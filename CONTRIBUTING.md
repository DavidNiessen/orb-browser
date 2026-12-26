# Contributing to Orb

Thanks for wanting to help. Orb is in its planning phase, so there is no browser code to build yet. This guide covers what is possible today, and grows with the code.

## What helps right now

- **Read [the plan](docs/plan/README.md) and question it.** Wrong facts, missing risks and better options are all useful. Open an [idea](https://github.com/DavidNiessen/orb-browser/issues/new?template=feature.yml) or start a [discussion](https://github.com/DavidNiessen/orb-browser/discussions).
- **Correct the documents.** Small corrections can go straight into a pull request.
- **Share experience** with Chromium forks, browser extensions, Arc, or packaging on Windows, macOS and Linux.

Open an issue before you start on anything larger than a correction, so that nobody works on something that is already decided or planned differently. [decisions.md](docs/plan/decisions.md) lists what is decided and what is still open.

Do not report security problems in an issue. [SECURITY.md](SECURITY.md) describes the private way.

## What lives where

| Path | Content |
|---|---|
| `docs/plan/` | The plan: product, architecture, roadmap, decisions |
| `docs/releasing.md` | How versions and releases are made |
| `.github/workflows/` | Automated checks and the release pipeline |
| `.github/lint/` | Pinned versions of the tools that check the workflows |
| `release-please-config.json`, `.release-please-manifest.json` | Settings and current version for releases |

[architecture.md](docs/plan/architecture.md) describes where the browser's code will go.

## Privacy comes first

Orb is built around the privacy of the people who use it, and every change is reviewed for it before anything else. A change is not merged if it:

- collects usage data, even anonymously or only when someone agrees,
- opens a connection that is not listed and explained, or
- sends more than the feature needs, or keeps it longer than needed.

If a feature cannot work without a new connection, describe in the issue what is sent, to whom, and what happens when the user says no. [privacy.md](docs/plan/privacy.md) has the details.

## Checks

Every pull request runs [these checks](.github/workflows/ci.yml). You can run them yourself first.

Links between documents, with [lychee](https://lychee.cli.rs/):

```bash
lychee --offline --include-fragments --no-progress .
```

Workflow files, with Python 3.11 or newer:

```bash
python -m pip install --require-hashes -r .github/lint/requirements.txt
actionlint
zizmor .github
```

## Commits and pull requests

1. Fork the repository and create a branch from `main`.
2. Keep a pull request to one change.
3. Give the pull request a title in the [Conventional Commits](https://www.conventionalcommits.org/) format, such as `docs(plan): correct the macOS signing cost`. Pull requests are merged as a single commit with that title, and the release notes are built from it.
4. Sign off every commit with `git commit -s`.
5. Fill in the template, and make sure the checks pass.

| Type | Use it for |
|---|---|
| `feat` | Something new for users |
| `fix` | A correction users notice |
| `perf` | A speed improvement |
| `docs`, `test`, `refactor`, `build`, `ci`, `chore` | Everything users do not notice |
| `revert` | Taking back an earlier change |

Add `!` after the type, as in `feat!:`, when setups, mods or data from older versions stop working.

### Why the sign-off

With `git commit -s` you add a `Signed-off-by` line with your name and email address. It states that you wrote the change or may pass it on, as described in the [Developer Certificate of Origin](https://developercertificate.org/). Orb uses it instead of a contributor agreement. The line is public, so use an address you are happy to publish.

If you forgot it, `git rebase --signoff origin/main` adds it to all commits of your branch.

## Licence

Orb is licensed under the [Mozilla Public License 2.0](LICENSE). Your contribution is licensed under the same terms.
