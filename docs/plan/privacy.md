# Removing Google and all analytics

Orb never reports what anyone does with it, and Chromium's connections to Google are removed. Three functions can still reach Google, and only when the user chooses them: the Chrome Web Store, protected video and, as on any browser, websites that use Google themselves.

## Rules

1. No usage statistics, experiments, identifiers or remote switches. The code is removed, not only turned off.
2. No connection to Google that the user did not start.
3. Every connection Orb makes by itself goes to Orb's servers, appears in the list below, sends no identifier and can be switched off.
4. Orb's servers keep no logs of addresses, and their code is in this repository.
5. A test proves rules 2 and 3 on every build.

## What is removed

- Usage metrics, crash uploads, network error reporting and speed reports.
- Experiments that Google controls remotely. Orb loses Google's remote switch for faulty features, so it must be able to ship a fix quickly.
- Google account sign-in in the browser, Chrome Sync and everything built on them.
- Google's AI features, shopping, new tab contents, promotions and default search partnerships.
- Reporting of visited or typed addresses for suggestions, spelling, translation or page ranking.
- Advertising functions such as Topics, Protected Audience and attribution reporting, where they still exist.
- Google's keys, updater and push connection.

## Replacements

| Function | In Chromium | In Orb | What is lost |
|---|---|---|---|
| Chrome Web Store | Google | Kept. The store loads only when visited, update checks go through Orb's relay ([details](extensions.md#chrome-web-store)) | Nothing for the user. Google still sees store visits |
| Browser updates | Google's servers | Orb's update server, signed | Nothing |
| Security data, such as revoked certificates | Google's component service | Fetched by Orb's server and passed on unchanged with the original signature | Nothing |
| Dangerous-site warnings | Google Safe Browsing | Lists checked on the device | New phishing sites are recognized later |
| Website push while a site is closed | Google's push service | Orb's own push service, planned on Mozilla's Rust server [autopush-rs](https://github.com/mozilla-services/autopush-rs). Off until then | Notifications arrive only while the site is open. Sites and extensions built only for Google's service will not work |
| Location | Google | The operating system's location service, after asking | Less accurate on some computers |
| Spelling | Dictionaries from Google | Dictionaries from Orb's server, checking on the device | Nothing |
| Translation | Google Translate | On the device, planned on Mozilla's [Bergamot](https://firefox-source-docs.mozilla.org/toolkit/components/translations/resources/03_bergamot.html) engine | Fewer languages, slightly lower quality |
| Address suggestions | Google | Local history. Online suggestions from the chosen search engine only when switched on | Fewer suggestions at first |
| Sync | Google account | Orb's own encrypted sync. Google [closed its sync to other browsers](https://blog.chromium.org/2021/01/limiting-private-api-availability-in.html?m=0) anyway | Nothing |
| Protected video | Widevine, preinstalled | Offered when a site asks, downloaded from Google after consent | An additional question once |
| Encrypted DNS | Automatic with known providers | Upgrades the user's own provider, or a provider chosen in the settings | Nothing |

### Optional AI

Google's AI features are removed. Orb's own are part of 1.0 and off until the user turns them on, during setup or later. The default is a model that runs on the user's computer, so page contents do not leave it. [How it runs](architecture.md#local-ai)

- While they are off, no AI code or model is loaded and nothing connects to an AI service. The network test covers this.
- Switching to an outside provider is a separate choice with the user's own key. Orb then sends requests directly to the chosen provider and never through Orb's servers.
- Before the first use of an outside provider, Orb shows what leaves the computer. Page contents are sent only when the user asks for something about that page.
- Private windows, locked spaces and password fields are never included. AI can be turned off per space and per site.

### Dangerous-site warnings

This is the one place where removing Google makes users less safe, so it is stated openly.

| Option | Protection | Privacy |
|---|---|---|
| **Lists on the device (planned)** | Known malware and phishing. New sites are recognized later. The gap to Google has not been measured yet | Nothing about visited pages leaves the computer |
| Google Safe Browsing through Orb's relay, by choice | Best | Google sees shortened fingerprints of some addresses, but not who asked |
| Nothing | None | Same as the first |

The plan is the first option, on by default. Candidate sources include [Phishing.Database](https://github.com/Phishing-Database/Phishing.Database) (MIT). Before Beta, detection and false alarms are measured against Chrome. If the gap is large, the second option is offered to users as a clearly labelled choice. Google allows its free service [for non-commercial use only](https://developers.google.com/safe-browsing/reference/Appropriate.Usage).

## Connections Orb makes by itself

| Connection | Contains | When |
|---|---|---|
| Browser update | Version, system, processor type, channel | Daily |
| Security data and certificates | Version of each list | Daily |
| Blocking and dangerous-site lists | Version of each list | Daily |
| Extension updates | Identifiers and versions of installed extensions, through the relay | Every few hours, only if extensions are installed |
| Dictionaries and translation models | Language | Once, when needed |
| Local AI model and its updates | Name and version of the model | Only after the user turned AI on |
| Encrypted sync | Encrypted data | Only when switched on |

Switching off browser updates or security data shows a clear warning.

## Reusing existing work

| Source | Licence | Use |
|---|---|---|
| [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium) | BSD-3-Clause for the project | Main source of patches. Some patches come from other projects, so each one's origin and licence is checked before it is taken |
| [Brave](https://github.com/brave/brave-core/blob/master/LICENSE) | MPL-2.0 | Reusable with its notices, because Orb uses the same licence |
| [Helium](https://github.com/imputnet/helium#license) | GPL-3.0 | Learn from it, do not copy |

Orb does not take over ungoogled-chromium as a whole. That project replaces Google's addresses throughout the source with invalid ones. This would also break the Web Store that Orb keeps, and it hides new connections instead of removing them. Orb uses build settings and targeted patches to remove functions, and an allowlist in the network layer as a second barrier.

## Proving it

- Every build runs through first start, an hour idle, daily tasks and closing, while all traffic is recorded. Any connection that is not on the list fails the build.
- A new Chromium version is compared with the previous one for new addresses and new background services before it is merged.
- The list of connections in the user documentation is generated from the same file as the test, so it cannot become outdated.
- Anyone can repeat the test with one command.

A privacy policy in plain language is published before the first Alpha.
