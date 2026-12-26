# PickRelease 0.2.0 verification

Run these commands from the source root with Node.js 24. The browser test also needs Playwright, Edge and Chrome installed separately.

```text
node scripts/build.mjs
node --test test/network.test.mjs test/project.test.mjs test/select.test.mjs
node tests/workspace.cjs
```

The standalone workflow is checked locally on Windows with desktop Edge and Chrome. It covers a first launch in English, language switching, a repeat visit, a working example, narrower desktop windows and unavailable preference storage. No macOS device was used. The unpacked extension has separate checks. They do not assert store approval or compatibility with all browser policies.

Use separate test data. Verify a downloaded file against SHA256SUMS.txt and keep the original input until you have checked the output. Older testing notes describe the versions named there.
