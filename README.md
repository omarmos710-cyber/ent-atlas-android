# ENT Atlas (Android)

Personal ENT head & neck anatomy study app. Offline Android app built automatically by GitHub Actions.

**Install:** open the [latest release](https://github.com/omarmos710-cyber/ent-atlas-android/releases/latest), download `ENT-Atlas.apk` on your phone and open it.

Sources: ENT Steps Anatomy, Dr. Sameh Doss handout, Gray's Atlas of Anatomy (2nd ed.) and Dr. Mohamed El-Fiky's Mini Atlas of Anatomy Part V. Theatre: figures from Myers & Snyderman, Operative Otolaryngology, 3rd ed.

Private: contains copyrighted handout figures for personal study only. Keep this repository private.

- Signing (since 1.0.339): `apksigner` with key rotation (`tools/sign_apk.sh`). The old key hands over to the new key through `signing/lineage.bin` (public certificates only, kept in the repository). The two key files are **not** in the repository: the build reads them from repository secrets:
  - `SIGNING_KEYSTORE_B64` (base64 of `ent-atlas.jks`) + `SIGNING_PASSWORD`
  - `NEW_SIGNING_KEYSTORE_B64` (base64 of `ent-companion-2.p12`) + `NEW_SIGNING_PASSWORD`

  The real keys sign only a push to `main` (the release) or a build you start yourself (Actions → Build APK → Run workflow, e.g. on a branch to test on your phone). Pull-request builds are signed with a throw-away key: they check the signing path but can't be installed over the real app. Each build also attaches the APK as a plain file (no zip) for phone downloads.

  Never create another key, or phones will refuse the update. Android 9 (API 28) is the minimum: older phones don't understand the hand-over.
- Version: `versionCode` grows with build time (it never restarts, even in a fork); `versionName` and the release tag are `1.0.<run number>`.
- PDFs are not inside the APK. The Android app downloads each one from the web version the first time it is opened and keeps it (`PDF_SITE` in `MainActivity.java`).
- Only the three newest releases are kept; the build removes older ones.

- Web app: `app/src/main/assets/www/`
  - `index.html`: the page shell only; `css/app.css` its styles
  - `js/data.js`: the anatomy, imaging and question data (tools read and write it); `js/app.js`: the app code
  - `js/errlog.js`: the problems log (More → Problems log); report caught errors with `globalThis.logErr?.(e)` instead of an empty `catch`
  - figures are WebP (`fig2/`, `im/`, `clinic/fig/`, `theatre/basics/img/`)
  - no inline scripts: the website's Content-Security-Policy (`web/_headers`) forbids them
- Android wrapper: `app/src/main/java/com/omar/entatlas/MainActivity.java`
- Build: `.github/workflows/build.yml` (`./gradlew :app:assembleRelease`; the wrapper is checksum-pinned and validated). Checks: `.github/workflows/checks.yml`: the search and sync tests, content checks, Android lint, and `tools/test_ui.js`, which opens every screen of the app in a headless browser with the site's security policy and fails on any error.
- The page carries its Content-Security-Policy as a `<meta>` tag too (`index.html`), because the Android app is served without HTTP headers; keep it in step with `web/_headers`.

## iPhone / web version (Cloudflare Workers)

- Build command: `mkdir -p dist && cp -r app/src/main/assets/www/. dist/ && cp -r web/. dist/`
- Build output directory: `dist`

Clinical library: original study summaries drawing on Dhingra's Diseases of Ear, Nose & Throat and K. J. Lee's Essential Otolaryngology.
