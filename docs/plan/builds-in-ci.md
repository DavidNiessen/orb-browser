# Builds on GitHub's free runners

David decided that every build after the proof phase runs in GitHub Actions, on GitHub's free runners only. No build depends on a private computer, a rented server or a paid runner. This document says how Chromium fits on such small machines, how long that takes, and what does not fit.

## What the free runners offer

Read and measured on December 26, 2026. "Measured" means a test job in this repository.

| Limit | Linux | Windows | macOS |
|---|---|---|---|
| Processors and memory ([GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)) | 4, 16 GB | 4, 16 GB | Apple silicon: 3, 7 GB. Intel: 4, 14 GB |
| Storage promised | 14 GB | 14 GB | 14 GB |
| Free storage measured | 122 GB after removing unused tools | 147 GB on a second drive | 44 GB before removing anything |
| Longest job ([GitHub](https://docs.github.com/en/actions/reference/limits)) | 6 hours | 6 hours | 6 hours |
| Jobs at the same time, free account | 20 in total | 20 in total | 5 |

- **Price.** Standard runners are [free for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions), without a monthly limit on minutes.
- **Storage between jobs.** Finished parts of one build need a few gigabytes. GitHub's cache holds [10 GB for each repository](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching). GitHub's container registry is [currently free](https://docs.github.com/en/billing/concepts/product-billing/github-packages), with up to [10 GB for each part](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry), and GitHub announces changes at least a month ahead. Files of a release may have [2 GB each, without a total limit](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases).
- **Fair use.** GitHub forbids [a burden out of proportion to the benefit](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features). Orb therefore builds the engine only when the engine changed, never every night out of habit.

The large storage is what makes this possible, and GitHub does not promise it. Every build checks it first and stops with a clear message if it is missing.

## Two kinds of builds

The [boundary around the engine](engine-independence.md) decides how much has to be built. The core and the interface are separate files beside the engine, in test versions and in released ones.

| | Engine | Orb |
|---|---|---|
| Contains | Chromium, Orb's patches, the Chromium adapter | Rust core, interface, translations, mods |
| Changes | New Chromium version, patch or adapter | Most pull requests |
| Built | In many jobs, see below | In one job for each system, in minutes |
| Kept as | **Engine package**, stored in the container registry under a fingerprint of everything it was built from | Part of the installer |

**Everyday work never builds Chromium.** A pull request to the core or the interface downloads the engine package that fits, adds the new files and runs the browser with its tests. Contributors do the same on their own computers. A release that changes only Orb's part uses the engine package of the previous release and is ready within an hour or two, tests included.

The engine package used in tests is the one users get, not a similar one. Loading the core from a separate file costs a little start time. It is measured in experiment 0.5, against a version that contains everything in one file.

## Building the engine in many jobs

```mermaid
flowchart LR
  S["Source<br/>one job, packed once"] --> C1["Compile<br/>part 1"]
  S --> C2["Compile<br/>part 2"]
  S --> C3["Compile<br/>up to part N"]
  C1 & C2 & C3 --> I["Index<br/>of the whole program"]
  I --> P1["Optimize<br/>part 1"]
  I --> P2["Optimize<br/>up to part M"]
  P1 & P2 --> L["Link<br/>and pack"]
  L --> T["Tests"]
```

1. **Source.** One job fetches the pinned version without its history, applies the patches and stores the result. Every later job starts from the same files.
2. **Compile.** The list of files is divided evenly by a fixed rule. Jobs work side by side, and each stores its results under a fingerprint of its input.
3. **Index, optimize, link.** Chrome's last step optimizes the whole program at once and is far too large for these machines, see below. It is divided in the same way.
4. **Tests.** Start, sandbox, network, extensions and update, also side by side.

**Reliable by design**

| Problem | Answer |
|---|---|
| A job reaches the 6 hours | It stops itself after 5, stores what is finished, and a following job continues. No finished work is lost |
| A machine disappears or a download fails | Only that job runs again. Finished parts are found by their fingerprint |
| Stored files are missing or damaged | Each is checked by its fingerprint. A missing part is built again |
| Someone tries to slip in a changed part | Only jobs on protected branches can write to the store. Pull requests from outside can read and never write. A release accepts only parts recorded by its own jobs or by an earlier build on a protected branch |
| Everything waits for free machines | One engine build at a time. A security update stops all others and goes first |
| GitHub changes the machines | Versions are pinned, and a small weekly job checks storage, memory and tools before a release needs them |

**Windows** is built on Windows, because [versions built on Linux cannot report crashes](https://chromium.googlesource.com/chromium/src/+/main/docs/win_cross.md). Compiling its parts on Linux is kept as a way to save time. **macOS** has the smallest machines and only five at once. Both processor types can be [built on either kind of Mac and joined afterwards](https://chromium.googlesource.com/chromium/src/+/ec5bd1cc104094de4feb80c8161cd9681c7ea6f5/docs/mac_arm64.md), so the Intel runners with 14 GB take the steps that need memory, as long as GitHub offers them.

## The largest open question

Chrome gets part of its speed from optimizing the whole program in the last step (ThinLTO). Chromium's own build files plan [45 GB of memory for it on Windows, 30 GB on Linux and 20 GB elsewhere](https://chromium.googlesource.com/chromium/src/+/master/build/toolchain/concurrent_links.gni). The free runners have 16 GB or less. [Experiment 0.5](roadmap.md) measured 13.6 GB on a computer with 64 GB, with 16 threads and without debug symbols. That is close to the limit, so it still has to be tried on a runner.

| Way | Speed of Orb | Risk |
|---|---|---|
| **1. Divide the step.** Chromium has [a script for this on Windows](https://chromium.googlesource.com/chromium/src/+/main/tools/clang/scripts/remote_link.py), and its compiler [a newer method for Windows and Linux](https://llvm.org/docs/DTLTO.html). Neither was made for GitHub's runners | As planned | Has to be adapted. The index itself may still need too much memory. The newer method does not support macOS |
| **2. Use storage as extra memory** | As planned | Very slow. May not finish in 6 hours |
| **3. Leave the step out.** The second large optimization, which uses recorded real usage (PGO), stays | Slower than Chrome, by an amount that has to be measured | Low. The [target of staying within 2% of Chrome](performance.md#targets-for-10) may be missed |

They are tried in this order, for each system separately. macOS will probably need the third.

## How long it takes

**Measured** on one free Linux runner, with the settings of a released version of Chromium 156:

| Step | Result |
|---|---|
| Free space, fetch source and tools | 11 minutes, 29 GB on disk |
| Compile for 150 minutes | 23,287 of 76,726 steps, 30% |
| Memory while compiling | At most 7.5 GB of 16 |
| Storing the finished part for the next job | 0.9 GB, 25 seconds to pack |

So compiling fits, with room to spare, and passing work from job to job costs little. The last step, which optimizes the whole program, was not reached and is still open.

**Estimated** from this. The steps are not equally long, so these are ranges. Windows and macOS have not been measured.

| | Work if one machine did it alone | In parts, side by side |
|---|---|---|
| Linux x64 | 8 to 14 hours of compiling, plus the last step | 4 to 7 hours with 8 machines |
| Windows x64 | 10 to 20 hours, plus the last step | 5 to 9 hours with 8 machines |
| macOS, both processor types | 20 to 35 hours, plus the last step twice | 9 to 15 hours with 5 machines |

Source, tests and packing are included in the last column. ARM64 for Windows and Linux adds about the same again in Beta. All systems together use nearly all 20 machines of the free account, so other checks wait during that time.

### Until a security update reaches users

| Step | Time | Based on |
|---|---|---|
| Notice the new version, apply patches | Up to 1 hour | Hourly check |
| Build with kept parts | Linux and Windows 2 to 5 hours, macOS 4 to 10 hours | Estimate. Nearly all of it is the last step and the tests |
| Approve and sign | Minutes, or until someone is awake | One person |
| Reach the user | Up to a day, and a restart of Orb | Daily update check |

**In short:** an update can be published about 4 to 12 hours after Chromium's, if the patches still fit and a person is there. Without kept parts it takes up to about 18 hours, with macOS last. Most users then have it within a further day. The [target of 48 hours](security-and-updates.md#response-times) for publishing is realistic, but only the trial can confirm it. A conflict in a patch adds the time a person needs to solve it.

**What shortens it**

- **Kept parts.** A security update changes few files. Everything else is taken from the previous build of the same version line. This works only while the parts are still stored, so the parts of the last two released versions are always kept.
- **Starting early.** The update job looks for new versions every hour. Chromium offers vendors [earlier access to security information](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/faq.md) once Orb has users.
- **Large versions ahead of time.** The next major version is built from Chromium's beta, days before it is needed.
- **Each system on its own.** A finished system does not wait for the others.
- **Right of way.** All other builds stop.
- **Without rebuilding.** Some faults can be avoided by switching a function off. The signed list of security data can do that within a day, for every installed Orb, and shows it to the user.

## What does not fit

| Need | Why | Instead |
|---|---|---|
| Speed in milliseconds, 120 pictures a second, battery | Free runners share their hardware and have no real screen or graphics card | Orb and Chrome run alternately on the same runner, many times, and only the difference counts. The absolute targets are measured by hand on real computers before Alpha, Beta and 1.0. This is a test, not a build |
| 72 hours without a break | No job may run longer than 6 hours | Many runs of 5 hours each, passing on the same profile and tabs. This finds growing memory and faulty data, but not everything that shows up only after days in one piece |
| Full optimization | Memory, see above | Decided by the trial |
| The key for updates | It should not be stored at GitHub | A person signs the finished file list with a key on hardware. Nothing is built there |

## If the free runners stop being enough

GitHub can change size, limits and prices at any time. In that case nothing is switched by itself, and David decides. Known possibilities:

- **Sponsored machines.** ungoogled-chromium builds its [macOS versions on runners given by a company](https://github.com/ungoogled-software/ungoogled-chromium-macos).
- **A build service with a free level.** [BuildBuddy offers 80 Linux processors](https://www.buildbuddy.io/pricing) for small teams and open source projects, with limited data transfer. Parts for releases would then come from outside GitHub, which has to be weighed against security.
- **Paid runners for urgent security updates only.**

The build is described in scripts and not in GitHub's own format, so it can move.

## The trial

Experiment [0.10](roadmap.md#phase-0-proof) builds an installable Chromium with these steps, on free runners only, for all three systems. It begins as soon as 0.1 has shown that the source builds. It measures:

1. Total work, waiting time and storage for a complete build.
2. The same for a security update with kept parts.
3. Memory of the last step, for each of the three ways.
4. Speed of the result against Chrome.
5. How often a job fails without a fault of its own, in ten builds.

It passes if a complete build finishes without help, and a security update is ready to approve within 24 hours on every system. If not, David decides before Phase 1 between longer waiting times, fewer systems and the possibilities above.
