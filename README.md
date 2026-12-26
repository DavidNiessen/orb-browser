# Orb

[![CI](https://github.com/DavidNiessen/orb-browser/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/DavidNiessen/orb-browser/actions/workflows/ci.yml)
[![Licence: MPL-2.0](https://img.shields.io/badge/licence-MPL--2.0-blue)](LICENSE)

Orb is a planned open source desktop browser for Windows, macOS and Linux that puts privacy first. Its look and feel are inspired by Arc, and it will combine Chromium's engine with a core written in Rust.

**There is nothing to download yet.** Orb is in its planning phase, and the next step is a set of experiments that test the riskiest parts of the plan.

## What Orb will be

- **Private first.** No analytics and no tracking of any kind, and none of Google's background services. Every connection Orb makes by itself is listed and tested. The Chrome Web Store stays available.
- **Fast and stable.** Speed is measured against Chrome, and changes that slow Orb down are not merged.
- **Calm, and yours to change.** Vertical tabs by default, horizontal tabs as a full alternative, and every detail adjustable without having to know about it first.
- **Extensions.** Chrome extensions with manifest v2 and v3. Firefox extensions follow after version 1.0.

These are goals, not finished features. [The plan](docs/plan/README.md) explains how each one is meant to work and where its limits are, and [the roadmap](docs/plan/roadmap.md) shows the order.

## Taking part

- Questions and ideas: [SUPPORT.md](SUPPORT.md) shows the right place.
- Changes: [CONTRIBUTING.md](CONTRIBUTING.md) explains how, and what helps most right now.
- Security problems: report them privately, as described in [SECURITY.md](SECURITY.md).
- Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).

## Licence

Orb's own code is licensed under the [Mozilla Public License 2.0](LICENSE). Chromium and other included projects keep their own licences.
