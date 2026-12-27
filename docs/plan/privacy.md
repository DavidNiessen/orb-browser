# Privacy first

Privacy is Orb's leading principle. Every feature starts from the question of what it reveals, to whom, and whether it can work without that. Removing Google and all analytics is one part. The others are private defaults, protection against tracking by websites, and an Orb that knows nothing about its own users.

## Principles

1. **Private from the first start.** The protective setting is the default. Nobody has to find a switch to be protected.
2. **On the device first.** A function that can work locally does. If it needs a server, it sends as little as possible, and the plan says what.
3. **Orb knows nothing about its users.** No accounts are required. There are no statistics, experiments, identifiers or remote switches. The code for them is removed, not only turned off.
4. **No hidden connections.** Each connection Orb makes by itself is listed below with its reason, its recipient and its off switch.
5. **Nothing reaches Google unless the user starts it.** Exceptions are the Chrome Web Store, protected video after consent, Google as a search engine if the user picks it, and websites that use Google themselves.
6. **Honest about limits.** Where protection is weaker or costs something, Orb says so at that point.
7. **Tested, not promised.** A build that breaks these rules is not released.

### When goals conflict

| Order | Goal | Example |
|---|---|---|
| 1 | Security updates, because an unsafe browser is not private | The daily update check stays on by default |
| 2 | Privacy | No connection to a site before the user goes there, even if this would load it faster |
| 3 | Speed and stability | Protection has to meet the [speed targets](performance.md). If it does not, it is made faster, not removed |
| 4 | Compatibility of websites and extensions | A broken site gets an exception for that site, not a weaker default for all |
| 5 | Appearance and comfort | |

The user can always decide differently, for one site, one space or everywhere.

## Private by default

These settings apply without any action. Each can be loosened per site with one click on the shield beside the address.

| Protection | Default | First in | Possible cost |
|---|---|---|---|
| Trackers and ads | Blocked with built-in lists | Alpha | A site may refuse to load or miss a part |
| Cookies from other sites | Blocked. Storage is separate for each website | Alpha | Some embedded sign-ins and comments need an exception |
| Tracking parts in links, tracking redirects | Removed or skipped | Alpha | Rarely, a link stops working |
| Address of the previous page | Only the website's name is sent to other sites | Alpha | Hardly any |
| "Do not sell or share" signal (Global Privacy Control) | Sent | Alpha | None |
| HTTPS | Always tried first, with a warning before an unencrypted page | Alpha | One more click on old sites |
| DNS | Encrypted when the user's provider supports it | Alpha | None |
| Local network addresses in video calls | Hidden | Alpha | Some calls inside company networks need an exception |
| Loading pages in advance | Off. A connection starts only when a link is pressed or an address is confirmed | Alpha | Pages can start slightly later than in Chrome |
| Suggestions while typing | Local only | Alpha | No online suggestions until switched on |
| Search engine | Chosen by the user in setup from a list with a line on what each does with searches, or added by address. DuckDuckGo, a private one, is selected at first ([not confirmed yet](decisions.md#assumed)) | Alpha | Results can differ from Google's |
| Camera, microphone, location, notifications | Asked each time, or remembered on request. Notification questions stay quiet | Alpha | Fewer automatic permissions |
| Fingerprinting | Values used for recognition are slightly changed for each website and session | Beta | A few sites behave oddly |
| Cookie banners | Declined where possible | 1.0 | Some banners still appear |

**Fingerprinting** has one level, not several. Brave gave up its strict level because it [broke websites, was used by fewer than 0.5% and made those users easier to recognize](https://brave.com/privacy-updates/28-sunsetting-strict-fingerprinting-mode/). Its default approach, slightly changed values, is the model, and its code can be reused under MPL-2.0. No browser can prevent fingerprinting completely.

**Customization must not make users recognizable.** Themes, layouts and fonts of the Orb window are never visible to websites. Orb identifies itself to websites like an ordinary Chromium browser.

**Private windows** leave no history, cookies or index on the computer, and extensions and AI are off in them. They do not hide the user from websites, employers or internet providers, and Orb says this in the window.

**Data on the computer.** History, archive, and the search index can be limited in time or cleared on closing. Spaces can be locked. Passwords are encrypted with a key held by the operating system. Crash reports stay on the computer and can contain page contents, so Orb shows a warning before one is attached to a report.

## What is removed

- Usage metrics, crash uploads, network error reporting and speed reports.
- Experiments that Google controls remotely. Orb loses Google's remote switch for faulty features, so it must be able to ship a fix quickly.
- Google account sign-in in the browser, Chrome Sync and everything built on them.
- Google's AI features, shopping, new tab contents, promotions and default search partnerships.
- Reporting of visited or typed addresses for suggestions, spelling, translation or page ranking.
- Advertising functions in the engine. Google has [retired Topics, Protected Audience and attribution reporting](https://privacysandbox.google.com/blog/update-on-plans-for-privacy-sandbox-technologies), and any remaining or new ones are removed.
- Google's keys, updater and push connection.
- Taking over extensions that other programs registered for Google Chrome. Chromium asks Google about each of them, which tells Google which of these programs are installed.

## Replacements

| Function | In Chromium | In Orb | What is lost |
|---|---|---|---|
| Chrome Web Store | Google | Kept. The store loads only when visited and in separate storage, so that it does not see other Google cookies. Update checks go through Orb's relay ([details](extensions.md#chrome-web-store)) | Nothing for the user. Google still sees store visits. Extensions bought or limited to an account need a sign-in there |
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

Any server sees the internet address of whoever contacts it. "Content" lists what is sent beyond that. No connection contains an identifier, and none is made before setup is finished or skipped.

| Connection | Reason | Content | When | Switch, and what happens without it |
|---|---|---|---|---|
| Browser update | Security fixes | Version, system, processor type, channel | Daily | Can be turned off, with a clear warning. The user then updates by hand |
| Security data and certificates | Recognize withdrawn certificates and harmful extensions | Version of each list | Daily | Can be turned off, with a clear warning |
| Blocking and dangerous-site lists | Keep protection current | Version of each list | Daily | Can be turned off. Old lists stay in use |
| Extension updates | Security fixes for extensions | Identifier and version of each extension, one request each, through the relay | Daily, only with extensions installed | For all or for single extensions |
| Marketplace updates | New versions of installed mods and themes | Nothing. The complete list is fetched and compared on the device | Daily, only with such items installed | For all or for single items |
| Dictionaries and translation models | Check spelling and translate on the device | Language | Once, when needed | Function stays off |
| Local AI model | Answer on the device | Name and version of the model | Only after AI was turned on | Off by default |
| Encrypted sync | Same data on several devices | Encrypted data | Only when turned on | Off by default, or on the user's own server |
| Push service | Notifications while a site is closed | A random address for each site | Only after the first site was allowed | Off by default |

The [privacy report](product.md#privacy-people-can-see-and-control) shows all of them with their switches, the last time each was used and what was sent. A single switch turns off everything that is optional.

### What Orb's servers know

- **Addresses are not stored.** Orb's servers do not write visitors' addresses to logs or disk. Their code and settings are public in this repository.
- **Extension updates.** The relay learns which extension is asked for, but not which ones belong together, because it stores nothing that would connect the requests. Google sees only the relay.
- **Better separation before 1.0.** With [Oblivious HTTP](https://www.rfc-editor.org/rfc/rfc9458.html), one server sees the address and another the request, and [neither sees both](https://support.mozilla.org/sv/kb/ohttp-explained). It works only if the two are run by different organizations, so Orb needs a partner. Extension updates and dangerous-site data come first.
- **Hosts outside Orb.** Browser downloads and updates come from GitHub Releases, and the website from GitHub Pages. GitHub therefore sees the addresses of those who download. This is the price of a free project without a large download service of its own. It is stated in the privacy policy and reconsidered before 1.0.

### Sync

- Off by default, without an email address or name. A device creates a key, and others join by scanning a code.
- Everything is encrypted on the device: tabs, spaces, history, settings, passwords. The server cannot read or recover it. Whoever loses all devices and the recovery key loses the synced data.
- The server still sees when a device syncs and roughly how much. Sizes are rounded and requests grouped to reveal less.
- Anyone can run their own server.

## Reusing existing work

| Source | Licence | Use |
|---|---|---|
| [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium) | BSD-3-Clause for the project | Main source of patches. Some patches come from other projects, so each one's origin and licence is checked before it is taken |
| [Brave](https://github.com/brave/brave-core/blob/master/LICENSE) | MPL-2.0 | Reusable with its notices, because Orb uses the same licence |
| [Helium](https://github.com/imputnet/helium#license) | GPL-3.0 | Learn from it, do not copy |

Orb does not take over ungoogled-chromium as a whole. That project replaces Google's addresses throughout the source with invalid ones. This would also break the Web Store that Orb keeps, and it hides new connections instead of removing them. Orb uses build settings and targeted patches to remove functions, and an allowlist in the network layer as a second barrier.

## Proving it

- **Unexpected connections.** Every build runs through first start, an hour of idling, daily tasks and closing, while all traffic is recorded outside the browser. Any connection that is not on the list, or that contains something not on the list, fails the build. The same test runs with every switch off and must find no connection at all.
- **Proof that the test sees something.** Every recording ends with a page that has to appear in it. A recording without that page counts as failed, not as silent.
- **New engine versions** are compared with the previous one for new addresses, background services and website functions that help tracking, before they are merged.
- **Protection.** Test pages check blocking, cookies, link cleaning, storage separation and fingerprinting on every build. The 200 most used sites are checked for breakage.
- **Identifiers.** Two fresh installations must send the same content. A difference points to a hidden identifier.
- **One source.** The privacy report, the documentation and the test all use the same list of connections, so none can become outdated.
- **Repeatable.** Anyone can run the test with one command.
- **From outside.** The review before 1.0 covers privacy as well as security.

Each pull request states its effect on privacy. A new connection or a new kind of stored data needs a recorded decision. A privacy policy in plain language is published before the first Alpha.

## Trade-offs

| Conflict | Choice | What it costs |
|---|---|---|
| Speed and loading in advance | No connections before the user decides | Chrome can be faster on pages it guessed correctly. Blocking wins this back on most sites with ads. The comparison with Chrome shows both |
| Websites and strict protection | Strong defaults, exceptions per site | Some sites need one click. Orb never reports broken sites by itself; the user can |
| Chrome Web Store | Kept, in separate storage | Google sees which extension pages are visited and installed |
| Extensions in general | At installation Orb asks whether an extension may read all sites or only those where the user clicks it. Neither is preselected | One more question. An extension with full access can still see everything, and Orb says so |
| Dangerous-site warnings | Lists on the device, not Google's service | New phishing sites are recognized later |
| No analytics | Kept without exception | Orb does not learn about crashes or unused features unless people report them |
| Daily update check | On by default | A server sees an address once a day |
