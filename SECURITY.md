# Security

## Reporting a vulnerability

Do not report security problems in public issues or discussions. Use GitHub's [private report form](https://github.com/DavidNiessen/orb-browser/security/advisories/new) instead.

Describe what you found, how to reproduce it, and what an attacker could do with it. You will get a confirmation within three days, and credit in the release that fixes the problem if you want it.

Please keep the problem private until a fix is available.

## Supported versions

Orb has not published a version yet. Reports about this repository, its workflows and the plan are welcome already.

From the first release on, security fixes go into the newest version of each channel.

## What matters most

Orb will hold people's passwords, sessions and history, so these areas come first:

- **Updates and releases.** Anything that could make Orb install something the project did not publish, including changes to the workflows in this repository.
- **The browser's own interface.** A website, extension, theme or mod that gains the interface's rights, or that hides or imitates the site address, a permission question or a warning.
- **Isolation.** Any way around Chromium's sandbox or site isolation that Orb's changes make possible.
- **Files from outside.** Imports, shared setups, themes, mods and filter lists are treated as hostile.
- **Stored data.** Passwords, passkeys, sync data and private windows.
- **Privacy.** A connection that Orb makes by itself and does not list.

The [security plan](docs/plan/security-and-updates.md) explains the protection behind each of these.

## Problems in Chromium

If a problem also occurs in Chrome, report it [to Chromium](https://www.chromium.org/Home/chromium-security/reporting-security-bugs/). The fix then reaches every browser that uses it, including Orb.
