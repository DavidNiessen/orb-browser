# Extensions

Chrome extensions work because Orb keeps Chromium's extension system. The work is in keeping manifest v2 alive, replacing the parts that assume Google Chrome, and giving users more control than Chrome does.

## Manifest v3

Works as in Chromium. Known gaps to test one by one:

- Extensions that sign users in through Google's browser account. `chrome.identity.getAuthToken` [fails outside Google Chrome](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/api_keys.md). Sign-in through a normal web page continues to work.
- Extensions that rely on Google's push service, see [privacy.md](privacy.md#replacements).
- Extensions that draw next to Chrome's own toolbar or side panel, which Orb lays out differently.
- Extensions that use Google's built-in AI, for example to recognize a language. Orb removes it, so they see a browser without it and have to use their own way.

## Manifest v2

| Question | Answer |
|---|---|
| Does it still work? | Google removed [the remaining switches in versions 150 and 151](https://github.com/imputnet/helium/issues/1913). The ungoogled-chromium project restores support with [a patch to four files](https://github.com/ungoogled-software/ungoogled-chromium/blob/master/patches/core/ungoogled-chromium/extensions-manifestv2.patch). With it, the original uBlock Origin [works in Chromium 156](roadmap.md#results-so-far) |
| Can Orb promise it for good? | No. Google may delete the code underneath at any update |
| What protects users then? | The built-in Rust blocker. It must match uBlock Origin's default lists before 1.0 |
| Where do users get v2 extensions? | They are [gone from the Chrome Web Store](https://browserwall.org/guides/browser-extensions), so Orb needs its own source |

**Policy.** Orb supports manifest v2 as long as the patch stays small enough to maintain. If that ends, users are told at least one release in advance, and v2 extensions are switched off, never silently removed.

## Chrome Web Store

David wants to keep it, so this is an exception to removing Google. The store is an ordinary website that talks to Chromium's extension system.

| Step | How Orb handles it |
|---|---|
| Visiting the store | A page load from Google in separate storage, so the store does not see other Google cookies. Nothing is loaded before the user goes there |
| Installing | Works on the store page. Orb first asks whether the extension may read all sites or only those where the user clicks it |
| Checking for updates | Once a day, with a separate request for each extension. The check and the new packages go through Orb's relay, so Google sees neither the user's address nor which extensions belong together |
| Verifying | The store's signature on each package is checked, as in Chrome |
| If the store refuses Orb | Installing from a file always works |

The store's published agreement [is written for developers](https://developer.chrome.com/docs/webstore/program-policies/terms) and contains no rule about which browser may install. The separate terms for users still need to be read closely before the relay goes public.

## Orb's own catalogue

A small, reviewed catalogue served by Orb, first for manifest v2 extensions and later for mods, themes and setups.

- Only extensions whose licence allows redistribution, and with their authors' knowledge. uBlock Origin is the first candidate.
- Built from public source where possible, signed by Orb, with a visible history.
- A way to block a harmful extension on all installations, through the same signed list as other protection data.

## Control for users

- Allow an extension on all sites, chosen sites, or in chosen spaces.
- Off in private windows unless allowed.
- See which sites it touched and how much time and memory it uses.
- A new permission in an update pauses the extension until the user agrees.
- A crashed or slow extension never blocks the window.

## Firefox extensions, after 1.0

Both systems share much of the same interface, but [some parts differ by design](https://developer.mozilla.org/en-US/Add-ons/WebExtensions/Chrome_incompatibilities). Full support is not realistic: Orion, which tries the same on macOS, reports [about 70% coverage](https://help.kagi.com/orion/browser-extensions/macos-extensions.html).

The plan is a translation layer on top of Chromium's system, and a published list of tested extensions:

1. Load packages in Firefox's format and check Mozilla's signature.
2. Offer the `browser.*` functions with promises, and Firefox's background pages.
3. Map sidebars to Orb's side panel, and containers to Orb's containers.
4. Add missing functions in the order that popular extensions need them.

Mozilla's terms for installing from its add-on site in another browser have to be checked first.

## Compatibility testing

A fixed set of popular extensions runs on every Chromium update: content blockers, password managers, developer tools, writing helpers, page modifiers and extensions with a side panel. Alpha needs ten to pass, Beta fifty, 1.0 one hundred. The results are published.

Phones are different, see [mobile.md](mobile.md#extensions).
