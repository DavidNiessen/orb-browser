# Website

Orb gets one website with four parts: landing, download, documentation and marketplace. They live at `orb.niessen.dev` on GitHub Pages, and share one design and the same privacy rule as the browser. There are no analytics on any page.

| Part | Purpose | First version | Complete |
|---|---|---|---|
| Landing | Show in a few seconds what Orb is and how it feels | Alpha | 1.0 |
| Download | The right file, and a safe first start | Alpha | Beta |
| Documentation | Help for users, theme and mod authors, and contributors | Alpha | 1.0 |
| Marketplace | Find, preview, install and share themes, layouts, site tweaks and mods | 1.0 | After 1.0 |

The website is prepared in Phase 1 and goes online with the first Alpha, after the [name check](decisions.md#decided). If the name changes, the new address forwards from the old one.

| Address | Part |
|---|---|
| `orb.niessen.dev/` | Landing |
| `orb.niessen.dev/download/` | Download |
| `orb.niessen.dev/docs/` | Documentation |
| `orb.niessen.dev/marketplace/` | Marketplace |

## Rules for every page

- **No analytics.** No visitor counting, cookies, tracking pixels, outside fonts or embedded videos. The same automatic test that checks the browser's connections checks that the pages load nothing from elsewhere.
- **Fast.** Ready-made pages that work without JavaScript. Script is added only where it helps, such as search and previews. Speed is checked before each change is merged.
- **For everyone.** WCAG 2.2 AA, light and dark, English and German, usable on a phone.
- **The same look as Orb.** The pages use the browser's named colours and movements, so the website is a first impression of the product.
- **Honest.** Limits, known problems and warnings are stated where people decide, not hidden in the documentation.

## Landing page

1. The orb opening, drawn live, short, and still for people who prefer less motion.
2. One sentence on what Orb is, and a download button for the visitor's system.
3. Things to try on the page: change the light, move the tabs from the side to the top.
4. Speed against Chrome, from the public nightly measurements.
5. Privacy in plain words, with the list of connections Orb makes.
6. Moving from another browser.
7. Source code, licence, how to take part.

Before the first Alpha there is no download, so no page asks for an email address.

## Download page

- Recognizes the system in the browser itself. All versions for all systems stay visible.
- Stable first. Beta and nightly are explained in one line each.
- Requirements, file size, version, date and what is new.
- Checksums, Orb's signature and the proof of origin, with one copyable command to check them.
- Instructions for the first start. On macOS this covers [allowing Orb in the system settings](builds-and-releases.md#macos-without-apples-signature), because there is no Apple signature for now.
- Package sources for Linux and winget, and Orb's own Homebrew list.
- Older versions, with a warning about their security.

The page is filled from the release data that release-please creates, so it is never updated by hand. Files come from GitHub Releases.

## Documentation

| Area | Content | First in |
|---|---|---|
| User guide | First steps, moving from another browser, every feature, keyboard shortcuts, solving problems | Alpha, grows with each feature |
| Customization | Every named value, part and action, setup files, examples | Alpha |
| Privacy and security | All connections, AI, policy, reporting problems | Alpha |
| Theme and mod authors | Tutorial, reference of the mod interface, rules of the marketplace | 1.0 |
| Contributors | Building, architecture, decisions, tests | Phase 1, in the repository |

- The text lives in `docs/` next to the code. A new feature is finished only with its documentation.
- Lists of values, actions, connections and mod functions are generated from the code.
- Search runs in the browser without an outside service. Each page shows which Orb version it describes.
- The help inside Orb opens the same pages.

## Marketplace

The marketplace is Orb's own place for themes, layouts, site tweaks, sequences and mods. Chrome extensions still come from the Chrome Web Store. The only extensions here are the few manifest v2 ones from [Orb's catalogue](extensions.md#orbs-own-catalogue), in a section of their own.

### For users

- Browse by type, colour, layout and author, or search.
- Live preview on the page. One click opens Orb, shows the change on the real window, and asks before keeping it.
- Each entry lists what it changes and, for mods, what it can access. Removing it leaves no trace.
- The same marketplace can be browsed inside Orb and from the command bar.

### For authors

- Export a setup from Orb and send it in as a pull request to a public marketplace repository. No separate account system is needed. An upload form can follow after 1.0.
- Automatic checks for format, size, licence, readable contrast and access rights.
- Themes and layouts are published after passing the checks and a short look by a person. Mods are always reviewed by a person, and so are updates that ask for more access.
- An open licence is required. Everything is free, there are no paid positions.

### Safety

- Every version is signed by Orb. The browser refuses changed files.
- The [limits for shared themes and mods](decisions.md#decided) apply: security displays cannot be hidden or imitated.
- Entries can be reported. Harmful ones are removed and switched off in installed browsers through the signed protection list.

### How it works on GitHub Pages

GitHub Pages only delivers finished files. The marketplace is planned around that:

| Function | Without a server |
|---|---|
| Browsing and pages for each entry | Built in advance from the marketplace repository whenever an entry is accepted |
| Search and filters | A small index that the page loads and searches in the browser. Split into parts if it grows |
| Preview | The page applies the look to a drawn Orb window |
| Publishing | A pull request. GitHub runs the checks, a person approves, the website is built again |
| Installing | A link that Orb opens. The browser loads the signed package, checks it and asks |
| Updates in Orb | A signed list of versions, fetched as a file |
| Large packages | Stored in GitHub Releases, not on the website |

**What does not fit** on GitHub Pages, and would need a server later:

- Uploading through a form, author accounts, ratings, comments and download numbers.
- Private reports. Until then, ordinary problems go to a public GitHub form, and security problems through GitHub's private reporting. Both need a GitHub account, so an email address is offered as well once one exists.
- Search across a very large number of entries, probably several thousand.
- Selling anything. GitHub does not allow Pages for [sites that mainly serve sales](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

None of this is needed for 1.0. If it is wanted later, it becomes a small separate service, and the pages stay where they are.

### Without analytics

There are no download numbers and no recommendations based on behaviour. Entries are sorted by date, by name or by a selection made by people. Ratings are left out at first, because they need accounts and protection against abuse.

## Technology and hosting

| Topic | Plan |
|---|---|
| Code | `website/` in this repository, so a feature, its documentation and its page change together |
| Building | A generator for ready-made pages. Astro is the first candidate, confirmed with the first page |
| Hosting | GitHub Pages at `orb.niessen.dev`. It allows [1 GB per site and about 100 GB of traffic a month](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Program files do not count, because they come from GitHub Releases. If installed browsers load the marketplace list too often for this limit, the list moves to Orb's update server |
| Visitor addresses | Orb collects nothing, but any host sees the addresses of visitors. The privacy page names the host and links to its rules |
| Preview | Every pull request that changes the website offers a preview as a downloadable build |
| Failure | The browser keeps working without the website. Updates use a separate server |

Legal pages, such as a privacy policy and the operator information that some countries require, are checked before the website goes online.
