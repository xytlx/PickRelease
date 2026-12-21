# PickRelease

Open the standalone **PickRelease.html** in a current Chrome or Edge browser. Select **English** in the header. No package manager, account, or browser extension is required.

1. Paste a public GitHub project URL or `owner/repo`. A release tag URL preserves the requested version. Other project links request the latest regular release.
2. Confirm the detected device or use **Change**. Click **Find my download**.
3. Review the project, filename, version and publisher before selecting a download link. Saved examples are pinned snapshots and may be older than the current release.

If GitHub is unavailable, expand **Assets** on one release page, copy its file list and use **Paste a file list**. Plain file names are matched offline. When there is no verified GitHub link, copy the suggested filename and search for it on the release page.

The tool matches filename conventions, not file contents. It cannot verify publisher identity, safety, signatures, required OS versions or software dependencies. Missing processor labels may lead to no recommendation. Supported targets include common Windows, macOS, Linux and Android formats.

## Optional extension

Extract the extension ZIP and select the folder containing `manifest.json` under **Load unpacked** in Developer mode at `edge://extensions` or `chrome://extensions`. If using the source tree, select `extension/`. Click the extension icon on a GitHub project or release. A new tab opens with the lookup. Remove the extension from the same management page.

The extension requests GitHub and GitHub API host permissions. It can fall back to public GitHub release HTML when the API is unavailable. This HTML structure may change. It does not inject scripts, read history or require a downloads permission. The standalone version uses only the public API for live lookups.

## Development

Requires Node.js 20+ for development. Run `node scripts/build.mjs`, `node --test`, and `node scripts/build.mjs --check`. Optional UI tests in `scripts/browser.cjs` use Playwright with local Chrome and Edge in temporary profiles. No application runtime libraries or remote scripts are required. See [test notes and source links](验证.md). Licensed under [MIT](../LICENSE).
