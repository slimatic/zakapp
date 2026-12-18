# ZakApp for Android (v1 shell)

ZakApp for Android is a thin, native Android wrapper around the ZakApp web client. It does
not bundle a separate copy of the app and it does not come with a server or an account of
its own: on first launch you enter the URL of **your own self-hosted or trusted ZakApp
instance**, and the app loads that server directly in a WebView.

Because the page is loaded from your instance's origin, the existing relative `/api` and
`/couchdb` endpoints work unchanged and no cross-origin setup is needed. All vault
encryption still happens inside the web client on the device; the shell only provides the
instance URL screen, origin lock, certificate confirmation, navigation, and basic native
plumbing described below.

## Install

Requirements: Android 8.0 (API 26) or newer.

- **GitHub Releases / F-Droid:** download and install the published APK from the project's
  GitHub Releases page or F-Droid listing. You may need to allow installing from the
  browser or file manager the first time. There is no Play Store listing in v1.
- **Build from source:** see [Build and test](#build-and-test) below.

ZakApp is licensed under AGPL-3.0. Any distributed APK must honor that license, including
offering the corresponding source.

## Connect to your own instance

1. On the first-run **Connect to ZakApp** screen, enter the instance URL, for example
   `https://zakapp.example.com` or `http://192.168.1.20:8080`.
2. Tap **Connect**. The app saves the base URL privately on the device and loads
   `{base}/`.
3. The top bar shows the connected origin together with **Reload** and **Change server**.

URL validation is strict:

- `http://` and `https://` only. `file:`, `content:`, `javascript:`, `data:`, `intent:`,
  and every other scheme are rejected.
- A host is required. Username/password (`user@host` or `user:pass@host`), query strings,
  and `#fragments` are rejected so credentials and tokens are never stored in the URL.
- An optional port and path prefix are allowed; a trailing slash is removed.
- **HTTPS is preferred.** Plain `http://` is allowed only for private, link-local, or
  loopback hosts — RFC1918 addresses, `169.254.0.0/16`, IPv6 unique-local/link-local
  (`fc00::/7`, `fe80::/10`), `127.0.0.0/8`, `::1`, `localhost`, and `.local` names — and
  only after an explicit red **Continue with HTTP** warning dialog. Public hosts over
  plain http are rejected.

The app stays on the configured origin (scheme + host + port). Other `http(s)` links open
in the system browser; unknown schemes are blocked. There are no deep links or
auto-connect intent filters in v1.

**Change server** asks for confirmation, asks the page to clear IndexedDB, Cache Storage
and service workers, clears cookies, web storage, cache, saved certificate pins, and the
stored URL, destroys the current WebView, and returns to the connect screen.

## TLS and self-signed certificates

The app never silently bypasses a certificate error.

- With a valid public certificate (Let's Encrypt, or a certificate from your private CA
  installed on the device) connections work without a prompt. Prefer a real certificate or
  a private-network HTTPS setup when you can.
- On a certificate error the app shows **Untrusted certificate** with the host and the
  certificate's SHA-256 fingerprint, and offers **Trust** or **Cancel**. Trusting stores
  that fingerprint for that host on this device.
- On a later certificate error for the same host, the connection proceeds without a prompt
  only when the fingerprint matches and the error is an untrusted CA (the self-signed
  case). Expired, not-yet-valid or hostname-mismatched certificates are blocked and show
  **Certificate changed**. Use **Change server** to clear saved pins after you have
  verified a legitimate certificate rotation.

Trust-on-first-use is a convenience for self-hosted servers, not proof of identity: the
first time you tap **Trust**, you accept whoever presented that certificate. If you are
on an untrusted network, compare the fingerprint out of band, for example:

```sh
openssl s_client -connect your-host:443 </dev/null 2>/dev/null \
  | openssl x509 -noout -fingerprint -sha256
```

## Security guardrails

- WebView JavaScript and DOM storage are enabled because the web client needs them.
- File and content access are disabled (`allowFileAccess`, `allowContentAccess`,
  `allowFileAccessFromFileURLs`, and `allowUniversalAccessFromFileURLs` are all off).
- Mixed content is never allowed; multiple windows are disabled; no
  `addJavascriptInterface` bridge is exposed.
- HTTP auth challenges are cancelled; only the configured origin loads in the WebView.
  Other `http(s)` links are handed to the system browser; unknown schemes are dropped.
- The connected origin is always shown in the native top bar so the trust boundary is
  visible.
- The manifest requests only `android.permission.INTERNET`; `allowBackup` is `false`, so
  the stored URL and certificate pins are not backed up.
- The server URL and pins live in app-private `SharedPreferences`. No credentials are
  stored by the shell. Changing the server asks the page to drop IndexedDB, Cache Storage
  and service workers, then clears cookies, web storage, cache, pins, and the stored URL.
  (A WebView profile can still retain files the page did not release; clear the app's
  storage from Android settings if you need a hard wipe.)
- Cleartext traffic is enabled in the manifest only so the app's validator can permit
  private-network `http://` after the warning above; public http URLs are rejected.
- No analytics, ads, or third-party runtime SDKs. The only build dependency outside the
  Android framework/Android Gradle Plugin is JUnit for local unit tests.
- File inputs open the system document picker (`ACTION_OPEN_DOCUMENT`); the selected
  document is passed to the page for that request.
- `http(s)` downloads are handed off to the system browser rather than written into a
  shared Downloads folder by the shell. The WebView has no push (`PushManager`) support,
  so the web app's push UI stays hidden; there are no native reminder notifications in
  v1.

## Build and test

Prerequisites: JDK 17 or newer (built and tested with JDK 25), Android SDK with platform
36 and build-tools 36. The Gradle wrapper pins Gradle 9.9.3; the Android Gradle Plugin is
9.5.3.

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
cd android
./gradlew :app:assembleDebug :app:testDebugUnitTest
```

- Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`
- Unit tests: `android/app/src/test/java/app/zakapp/android/InstanceUrlTest.kt`
  (URL validation, private-host detection, origin comparison, SHA-256 formatting).

Optional install on a connected device or emulator:

```sh
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n app.zakapp.android/.MainActivity
```

## Known limitations in v1

- **Blob downloads (PDF/CSV) are not supported.** Exports generated by the web client as
  `blob:` URLs never reach the Android `DownloadListener`; the shell does not inject a
  JavaScript bridge in v1. Use ZakApp in a regular browser for PDF/CSV exports until a
  scoped, origin-checked download bridge is added. Regular `http(s)` file downloads are
  handed off to the system browser.
- **Plain `http://` is allowed only on private networks and with a warning, but the web
  client's Web Crypto API requires a secure context.** Browsers expose `crypto.subtle`
  only on HTTPS or loopback origins, so a LAN address such as `http://192.168.1.20:8080`
  will show a Web Crypto error in the console and cannot complete the client-side
  encryption/sign-in flow with the current web build. In practice, use HTTPS for real
  instances; plain http remains useful only for local development on loopback or a
  preview server.
- **Self-signed trust is per host and first-use.** A changed certificate is blocked until
  you clear pins with **Change server**. Verify fingerprints on networks you do not
  control.
- **Session persistence follows the web client.** The web client keeps its session
  payload in `sessionStorage`, so a reload or process death can return you to the login
  screen. Rotation is handled with `configChanges` and does not reload the WebView.
- **No offline app shell.** The APK contains no bundled assets; it loads your instance
  over the network. Service-worker caching depends on the instance being served over
  trusted HTTPS (plain http cannot register one).
- **No push notifications, native reminders, widget, or share-target.** Web Push is not
  available inside a plain WebView; notification support would require a future native
  design that never puts balances or asset names in payloads.
- **One server at a time.** Switching servers clears local browser state, so accounts on
  different instances are isolated by design.
- **No deep links / App Links.** Arbitrary self-hosted hosts cannot be verified, so the
  app intentionally accepts server URLs only from the native first-run screen.
- **Debug builds only in the source tree.** Add a release signing configuration before
  publishing release APKs.

## iOS plan

**Today — use the PWA.** The existing web client already ships a standalone web app
manifest and Apple meta tags. In Safari, open your instance and choose
**Share → Add to Home Screen**. That gives you an icon, standalone window, offline shell
on HTTPS, and web push on iOS 16.4+ (HTTPS required), for any instance URL, with no app
build.

**Later — WKWebView shell.** If a native iOS wrapper is needed, it should mirror this
Android contract rather than duplicate app logic: native first-run URL entry with the
same validation rules, origin lock, certificate challenge showing host and SHA-256
fingerprint with explicit confirmation, `WKDownload` handoff for downloads, back-swipe
and safe-area handling, and the same web-side contracts for session persistence and a
scoped export-download bridge. Keeping both shells thin lets the web client remain the
single implementation of ZakApp.
