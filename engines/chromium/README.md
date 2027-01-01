# Chromium

The only place in this repository for Chromium. Its source is not copied here: the pinned version is downloaded, and Orb's changes are applied to it.

| Path | Content |
|---|---|
| [`VERSION`](VERSION) | The Chromium version the patches are made for |
| [`args/`](args/) | Build settings. Those ending in `-ci` are for GitHub's runners |
| [`patches/`](patches/) | Orb's changes to Chromium's files, applied in the order of their numbers |
| [`files/`](files/) | Files of Orb's own that are built together with Chromium, at the place where they are copied to |
| [`ci/`](ci/) | Scripts that build Chromium in many jobs on GitHub's runners, see [below](#builds-on-githubs-runners) |
| [`experiments/`](experiments/) | Scripts that built and tested the browser for the [first experiments](../../docs/plan/roadmap.md#results-so-far) |

## State

These are the changes behind the experiments 0.1 to 0.5, not a finished browser. They were built and tested on Windows only. **Do not use the result for daily browsing yet:** with Google's services removed, it has no warnings about dangerous sites, no lists of revoked certificates, and no updates for itself or its extensions. Orb's replacements are planned, not built.

## Patches

Each patch states why it exists, who looks after it, where it comes from and under which licence, and whether it could be offered to Chromium. Nine of them are based on [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium). The licences are in [`NOTICE`](../../NOTICE).

| Patches | What they do |
|---|---|
| 0001 to 0015, 0017, 0018 | Remove the browser's own connections to Google, one function at a time |
| 0016 | Second barrier: the network layer stops requests to Google that the browser makes by itself and that are not on a short list |
| 0019 | Bring back manifest v2 extensions |
| 0020 | Switch off Google's built-in AI |
| 0021 | Draw the window with Orb's own page, for the experiment "Feel" |
| 0022 | Give the keyboard back to the window when a script moves the focus there |
| 0023 | Keep the window moving while the page in it is busy |
| 0024 | Do not lose keys that are pressed while the window opens |

## The window

[`files/`](files/) holds the window for the experiment "Feel": the sidebar, the command bar and the page area, as a web page in Chromium's experimental web window. On Windows it also removes the title bar, because the page has its own buttons. It is a prototype to measure movements, not the later interface, which gets its place in `ui/`. Start the browser with `--enable-features=Webium,SurfaceEmbed` to see it. Without this switch, Chromium's own window opens.

The font is [Instrument Sans](https://github.com/Instrument/instrument-sans), licensed under the [SIL Open Font License](files/chrome/browser/resources/webui_browser/orb/OFL.txt).

## Repeat the results

The scripts are for Windows. They are replaced by one tool for all systems in [phase 1](../../docs/plan/roadmap.md#phase-1-foundation).

**Needed:** Git, Node.js 24, PowerShell 7, Visual Studio Build Tools 2026 with C++, MFC and ATL, and the Windows SDK 10.0.28000 with its debugging tools. Plan 50 GB of storage, and a night for the first build.

Everything large goes to `C:\orb-build`, or to the folder in the environment variable `ORB_BUILD`. The scripts change no settings of the system or of Git. Each step can be started again after an interruption.

```powershell
cd engines/chromium/experiments
.\fetch.ps1                      # Chromium's source and tools
.\patch.ps1                      # Orb's patches, on a new branch
.\build.ps1 prepare              # build settings
.\build.ps1 full                 # the first build
.\copy-app.ps1 C:\orb-build\app  # a copy to test, without the build files
```

Later changes to the source are built with `.\build.ps1 change`.

These steps make a build for experiments, which is quick to change but slow to start. With `-Release`, they make one like a finished browser, in `out\Release`. Use it to measure speed. It needs the normal `prepare` to have run once, 15 GB more storage and another 4 hours:

```powershell
.\build.ps1 prepare -Release
.\build.ps1 full -Release
```

### Silence

```powershell
.\silence.ps1 -Name hour -App C:\orb-build\app -Minutes 60 -Extra '--enable-features=OrbReportOnly'
```

It starts two copies with new profiles, muted and on an invisible desktop, and leaves them alone. One writes down its own connections, the other has to use a recorder outside the browser. At the end both open a website, which proves that the recorders work. The results are in `C:\orb-build\silence\hour`.

### Extensions

```powershell
node serve.js pages              # test pages, in a window of its own

$env:ORB_ARG = 'eimadpbcbfnmbkopoojfekhnkhdbieeh:dark'
.\step.ps1 -App C:\orb-build\app -Name dark-reader -Script ext-test.js
```

The first part of `ORB_ARG` is the extension's identifier in the Chrome Web Store, the second the test in [`ext-cases.js`](experiments/ext-cases.js). The script presses the store's own install button. Some tests depend on websites and on the extension's current version, so they can need changes later.

The original uBlock Origin is no longer in the store. Unpack its release for Chromium and load it from there:

```powershell
$env:ORB_EXTRA = '--load-extension=C:\path\to\uBlock0.chromium'
.\step.ps1 -App C:\orb-build\app -Name ublock -Script ublock.js
```

### Feel

```powershell
node serve.js pages              # test pages, in a window of its own

$env:ORB_EXTRA = '--enable-features=Webium,SurfaceEmbed'
$env:ORB_VISIBLE = '1'           # frames only reach a real screen in its own pace
.\step.ps1 -App C:\orb-build\app -Name frames -Script frames.js
```

It opens 22 tabs, with a deliberately heavy page in front, and runs every movement three times. Leave the PC alone meanwhile. The table shows how evenly the window's frames reached the screen. `ORB_TABS` and `ORB_ROUNDS` change the numbers.

### Start

```powershell
.\start.ps1 -Out C:\orb-build\start -Sets @{
    chromium = @{ App = 'C:\orb-build\app'; Extra = '' }
    orb      = @{ App = 'C:\orb-build\app'; Extra = '--enable-features=Webium,SurfaceEmbed,WebUIBundledCodeCache' }
}
```

It starts both windows in turn, on an invisible desktop, with a profile that has been used before. From the moment a window appears, it types a digit into it every 10 ms. The digits end up in the address of a search, which shows how many of them arrived. The network is cut off meanwhile. `-Tabs 100` brings back 100 saved tabs at every start.

To compare with Chrome, use the build in `C:\orb-build\chromium\src\out\Release` and [Chrome for Testing](https://googlechromelabs.github.io/chrome-for-testing/), which Google publishes for measurements. It runs from its own folder and leaves an installed Chrome alone. The build for experiments is split into hundreds of files and starts much later.

## Builds on GitHub's runners

These workflows come from the [trial of builds in CI](../../docs/plan/builds-in-ci.md#the-trial). They build unchanged Chromium, still without Orb's patches, and are started by hand by someone who may write to this repository:

```shell
gh workflow run engine-trial-linux.yml      # about 5 hours
gh workflow run engine-trial-windows.yml    # about 12 hours
gh workflow run engine-trial-macos.yml      # as soon as there are free Macs
```

The finished package is the artifact `result` of the run and is kept for 14 days. The parts in between are kept for 3 days. Until then, another build can use them:

| Setting | Meaning |
|---|---|
| `-f version=156.0.8078.149` | Another released version than the one in `VERSION` |
| `-f parts_run=<number>` | Use the finished parts of an earlier run, as a security update would |
| `-f source_run=<number>` | Windows and macOS: use the source of an earlier run and do not fetch it again |

`engine-speed.yml` compares finished packages with Chrome on the same runner. It takes the numbers of the runs that built them:

```shell
gh workflow run engine-speed.yml -f linux_run=<number> -f windows_run=<number> -f macos_run=<number>
```

A build uses up to eight machines for hours. Start one only when its result is needed.
