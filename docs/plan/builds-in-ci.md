# Builds on GitHub's free runners

David decided that every build after the proof phase runs in GitHub Actions, on GitHub's free runners only. No build depends on a private computer, a rented server or a paid runner. This document says how Chromium fits on such small machines, how long that takes, and what does not fit. It was tried from December 28, 2026 to January 1, 2027, see [the result](#the-trial).

## What the free runners offer

Read and measured on December 26, 2026. "Measured" means a test job in this repository.

| Limit | Linux | Windows | macOS |
|---|---|---|---|
| Processors and memory ([GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)) | 4, 16 GB | 4, 16 GB | Apple silicon: 3, 7 GB. Intel: 4, 14 GB |
| Storage promised | 14 GB | 14 GB | 14 GB |
| Free storage measured | 122 GB after removing unused tools | 206 GB on a second drive, 147 GB in the first test | 44 GB before removing anything, more than 70 GB afterwards |
| Longest job ([GitHub](https://docs.github.com/en/actions/reference/limits)) | 6 hours | 6 hours | 6 hours |
| Jobs at the same time, free account | 20 in total | 20 in total | 5 |

- **Price.** Standard runners are [free for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions), without a monthly limit on minutes.
- **Storage between jobs.** Finished parts of one build need a few gigabytes. GitHub's cache holds [10 GB for each repository](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching). GitHub's container registry is [currently free](https://docs.github.com/en/billing/concepts/product-billing/github-packages), with up to [10 GB for each part](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry), and GitHub announces changes at least a month ahead. Files of a release may have [2 GB each, without a total limit](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases).
- **Between the jobs of one build,** the trial used GitHub's artifacts. They have no limit in public repositories and are deleted after three days. Parts that have to last longer, for the next security update, belong in the container registry.
- **Free Macs are often missing.** GitHub cancels a job if it finds no machine within 15 minutes. That happened to about half of all macOS jobs in the trial, and never to one on Linux or Windows. Five at once were never available, usually three.
- **Machines differ.** Two runners of the same kind can differ in speed by up to 1.9 times. Every limit needs room for that.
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
  C1 & C2 & C3 --> A["Compile again<br/>only what is missing"]
  A --> L["Optimize, link<br/>and pack"]
  L --> T["Tests"]
```

1. **Source.** One job fetches the pinned version without its history, applies the patches and stores the result. Every later job starts from the same files.
2. **Compile.** The list of files is divided by a fixed rule. Jobs work side by side, and each stores its results under a fingerprint of its input, with [ccache](https://ccache.dev).
3. **Compile again.** Windows and macOS need more than 6 hours for some parts. A second round continues where the first had to stop, and takes over parts that got no machine. Linux does not need it.
4. **Optimize, link, pack.** The last job collects all parts and runs the normal build. More than 99.9% of the files are there already. It then optimizes the whole program at once. That fits on one machine, see below.
5. **Tests.** Start, sandbox, network, extensions and update, also side by side. They were not part of the trial.

**How to divide the files**

- **By the name of the file,** not by its place in the list. Otherwise one new file moves all others to another machine, and the parts kept from the last build no longer fit.
- **What needs a large tool first goes to one machine.** Part of the code is written by programs that have to be compiled before. In the first attempt, several machines each compiled all of V8 for this. Keeping these files together made a security update an hour faster.
- **About 4,500 of 9,900 files are compiled by every machine,** because everything else depends on them. More machines than eight would therefore help little.

**Reliable by design**

| Problem | Answer |
|---|---|
| A job reaches the 6 hours | It stops itself after 4.5 to 5, stores what is finished, and a following job continues. No finished work is lost |
| A download stands still | It has a time limit and starts again, up to three times. Without this, one Linux build of the trial was lost |
| A machine disappears, or there is none | Another round compiles the missing part. On macOS, the source and the last step are tried again by themselves, with a pause before each try |
| Stored files are missing or damaged | Each is checked by its fingerprint. A missing part is built again |
| Someone tries to slip in a changed part | Only jobs on protected branches can write to the store. Pull requests from outside can read and never write. A release accepts only parts recorded by its own jobs or by an earlier build on a protected branch |
| Everything waits for free machines | One engine build at a time. A security update stops all others and goes first |
| GitHub changes the machines | Versions are pinned, and a small weekly job checks storage, memory and tools before a release needs them |

**Windows** is built on Windows, because [versions built on Linux cannot report crashes](https://chromium.googlesource.com/chromium/src/+/main/docs/win_cross.md). Compiling its parts on Linux is kept as a way to save time. **macOS** has the smallest machines, and GitHub often has none at all. Both processor types can be [built on either kind of Mac and joined afterwards](https://chromium.googlesource.com/chromium/src/+/ec5bd1cc104094de4feb80c8161cd9681c7ea6f5/docs/mac_arm64.md). The trial built only the version for Apple silicon. Intel needs about the same again.

**Windows needs a detour for the cache.** ccache refuses to store anything that is compiled with options of the form `/clang:…`, which Chromium uses everywhere. The trial tells ccache to ignore these options and adds a list of all their combinations to the fingerprint instead. If the list changes, everything is compiled again. One gap remains: a file that moves from one listed combination to another is not noticed. That is acceptable for a trial and not for a release. Phase 1 needs a proper solution, best as a change offered to ccache.

## The largest open question

**Answered: the last step fits on all three systems, without dividing it and without giving up speed.**

Chrome gets part of its speed from optimizing the whole program in the last step (ThinLTO). Chromium's own build files plan [45 GB of memory for it on Windows, 30 GB on Linux and 20 GB elsewhere](https://chromium.googlesource.com/chromium/src/+/master/build/toolchain/concurrent_links.gni). Without debug symbols, and with only the few threads of a runner, it needs far less:

| | Linux | Windows | macOS |
|---|---|---|---|
| Memory of the runner | 16 GB | 16 GB | 7 GB |
| Largest process in the last step | 10.6 to 13.0 GB | 9.3 GB | 3.8 to 4.5 GB |
| Storage used as extra memory | 0.6 to 2.8 GB | Not measured, at most 13.0 GB of memory in use | None |
| Time for the last step alone | 25 to 37 minutes | 34 to 42 minutes | 46 minutes |

Three ways had been prepared in case it did not fit: dividing the step, using storage as extra memory, and leaving the step out. None is needed, and they stay as a reserve. Linux is the closest to its limit. If a later version of Chromium needs more, the first answer there is more storage as extra memory, which already worked in small amounts.

## How long it takes

**Measured** in the trial, with the settings of a released version, for one processor type on each system. Waiting for machines is included.

| | Linux x64 | Windows x64 | macOS, Apple silicon |
|---|---|---|---|
| Machines side by side | 8 | 8 | 5 wanted, 3 to 4 available |
| Fetch and pack the source | 16 to 23 minutes | 26 to 31 minutes | 28 minutes |
| Compile | 2 to 4 hours | 9 hours, in two rounds | 14 hours, in three rounds |
| Collect, optimize, link, pack | 68 to 93 minutes | 2 hours 38 minutes | 2 hours 6 minutes |
| **Complete build** | **5 hours, to 5 hours 16 minutes** | **12 hours 13 minutes** | **17 hours, and 5 hours in which no Mac was free** |
| Work of all machines together | 21 to 23 hours | 57 hours | 29 hours |
| Stored between the jobs | 14 to 15 GB, about half of it the source | 16 GB | 14 GB |
| Finished package | 115 MB | 121 MB | 154 MB |

Tests come on top, as does the second processor type: Intel on macOS, and ARM64 for Windows and Linux in Beta. Each of them needs about the same again. All systems together use nearly all 20 machines of the free account, so other checks wait during that time.

### Until a security update reaches users

The trial built 156.0.8078.149 with the parts kept from 156.0.8078.159. The two are 141 changes in 396 files apart. Building backwards makes no difference for the time.

| Step | Time | Based on |
|---|---|---|
| Notice the new version, apply patches | Up to 1 hour | Hourly check |
| Build with kept parts | Linux 4 hours 8 minutes, Windows 10 hours 55 minutes, macOS 8 hours 40 minutes, and 21 hours in which no Mac was free or the job waited for a person | Measured, without tests |
| Approve and sign | Minutes, or until someone is awake | One person |
| Reach the user | Up to a day, and a restart of Orb | Daily update check |

**Kept parts help less than hoped.** Only 53% to 63% of the files could be taken from the last build. A few of the changes were in files that nearly all others include. An update that touches none of these would be faster, but the plan must not count on it.

**In short:** on Linux and Windows an update is built 4 to 11 hours after it appears. On macOS it takes 9 hours if enough Macs are free, and that is not certain. Most users then have it within a further day. The [target of 48 hours](security-and-updates.md#response-times) for publishing is realistic. A conflict in a patch adds the time a person needs to solve it.

**What shortens it**

- **Kept parts.** What an update does not touch is taken from the previous build of the same version line, see above. This works only while the parts are still stored, so the parts of the last two released versions are always kept.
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
| The key for updates | It should not be stored at GitHub | A person signs the finished file list with a key on hardware. Nothing is built there |

## If the free runners stop being enough

GitHub can change size, limits and prices at any time. In that case nothing is switched by itself, and David decides. Known possibilities:

- **Sponsored machines.** ungoogled-chromium builds its [macOS versions on runners given by a company](https://github.com/ungoogled-software/ungoogled-chromium-macos).
- **A build service with a free level.** [BuildBuddy offers 80 Linux processors](https://www.buildbuddy.io/pricing) for small teams and open source projects, with limited data transfer. Parts for releases would then come from outside GitHub, which has to be weighed against security.
- **Paid runners for urgent security updates only.**

The build is described in scripts and not in GitHub's own format, so it can move.

## The trial

Experiment [0.10](roadmap.md#phase-0-proof) built an installable Chromium 156.0.8078.159 with these steps, on free runners only, for all three systems. It was to pass if a complete build finishes without help, and a security update is ready to approve within 24 hours on every system.

**Result: passed on Linux and Windows on December 31, 2026. Not passed yet on macOS.**

On macOS everything can be built, but not reliably without help. Both the complete build and the security update found no Mac for their last job and waited until a person started it again. The update was therefore ready only after more than 24 hours. Meanwhile the build tries again by itself. Whether that is enough has to be shown by another complete build and another update without help.

| Question | Answer |
|---|---|
| Time, work and storage of a complete build | [Measured](#how-long-it-takes) |
| The same for a security update | [Measured](#until-a-security-update-reaches-users) |
| Memory of the last step | [It fits everywhere](#the-largest-open-question). The three ways around it were not needed |
| Speed against Chrome | Within the [target of 2%](performance.md#targets-for-10) on Linux and Windows. Not certain on macOS, see below |
| Failures without a fault of the build | See below |

**Speed.** The built browser and Chrome for Testing 156.0.8078.80 ran in turn on the same runner. The numbers say how much slower (-) or faster (+) the built browser is.

| | Speedometer 3.1 | JetStream 3 |
|---|---|---|
| Linux, three measurements | -1.7%, -0.5%, -1.7% | 0.0%, -0.5%, +0.6% |
| Windows, two measurements | -1.2%, -0.6% | +0.9%, -0.2% |
| macOS, two measurements | -3.5%, -0.7% | -3.9%, -2.1% |

On Linux and Windows the built browser is within the target. **On macOS the question stays open.** From one round to the next, the same browser was often 10% to 20% faster or slower there, against at most 2% in the newest measurements on Linux and Windows. The second measurement had twice as many rounds. Compared in pairs, it gives -0.6% for Speedometer, give or take 3.5%, and +3.1% for JetStream, give or take 5.8%. That neither proves a difference nor rules one out. The build uses the same settings for speed as on the other systems. An answer needs a real Mac.

**Failures** in 14 builds, five each on Linux and Windows and four on macOS:

- **Four without a fault of the build.** One download on Linux stood still. Three times, macOS had no machine when one was needed.
- **Two through mistakes in the scripts,** both on Windows. First the parts were divided badly and ran out of time. Later the new parts of an update overwrote the kept ones, because both had the same names. Both are fixed.
- **No finished work was lost** in the three cases on macOS. The build continued from the stored parts.

**What the trial does not show**

- It built Chromium **without Orb's patches**. They touch few files, so times and memory should hardly change. The divided build with the patches is part of [phase 1](roadmap.md#phase-1-foundation).
- No signatures, no tests of the browser beyond start and speed, and one processor type for each system.
- The Extended Stable line has moved from version 156 to 160 meanwhile. The pinned version gets no more security updates and has to be raised before Phase 1 begins.

The workflows can be [started by hand](../../engines/chromium/README.md#builds-on-githubs-runners).
