# Android and AdMob

The Android wrapper uses Capacitor 9 and `@capacitor-community/admob` 9.1.0.
Run `npm run build:android` for a debug APK. This uses Google's Android test
application ID and interstitial unit ID only. `npm run build:android:release`
uses the production IDs from `admob.config.json`; do not use that build for
automated ad tests.

`admob.config.json` is the single source of truth for the publisher, Android
application IDs, test interstitial unit, and production interstitial unit.
`scripts/sync-admob-config.mjs` writes the Android debug/release string
resources from that file. The current production values were supplied by the
project owner.

The app requests UMP consent on Android before initializing Mobile Ads. Create
and publish the applicable privacy messages in AdMob's Privacy & messaging
dashboard. When UMP requires a privacy options entry point, the app exposes
“Pilihan Privasi Iklan” in Settings.

The game remains playable if consent is unavailable, an ad fails to preload,
the device is offline, or an ad fails to display. Ads are preloaded at app
startup and after each completed interstitial; one ad is attempted only after
the monthly PnL continue action.

The debug Android build is signed by the local Android debug key. Its SHA-1
must be registered with the Android OAuth client in Google Cloud if Google
login is to be enabled in the native wrapper. No release signing key is
generated or included here.

For Android login and API requests, the app uses the production Vercel API.
Capacitor's default Android WebView origin is `https://localhost`; add that
origin to the Google OAuth client's authorized JavaScript origins if Google
Identity Services accepts the WebView origin for the configured client. Guest
login and account saves use credentialed CORS with an explicit origin allowlist.
