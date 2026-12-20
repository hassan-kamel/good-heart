# Mobile Android APK (Gradle + GitHub Releases)

Release APKs are built on GitHub Actions with `expo prebuild` and the Android
Gradle toolchain. There is no EAS cloud build and no `EXPO_TOKEN`.

The baked API origin is `https://sidq-api-at5o.onrender.com`
(`EXPO_PUBLIC_API_URL` in the workflow, also `extra.apiUrl` in `app.json`).

## Web tester (Render)

`@good-heart/mobile` exports a static Expo Router site (`expo export --platform web`)
and serves it with `scripts/serve-web.mjs` on `0.0.0.0:$PORT`. Render service
`sidq-web` in `render.yaml` uses that path. Point `EXPO_PUBLIC_API_URL` at the
live API and allowlist the web origin in API `BETTER_AUTH_TRUSTED_ORIGINS`.
The static server also sends CSP / frame / referrer / permissions headers;
`EXPO_PUBLIC_API_URL` is added to CSP `connect-src` at serve time.

```bash
npx turbo run build --filter=@good-heart/mobile
EXPO_PUBLIC_API_URL=https://sidq-api-at5o.onrender.com \
  npm run serve:web --workspace=@good-heart/mobile
```

## Local checks

```bash
npm ci --include=dev
npx turbo run build --filter=@good-heart/mobile^...
npx turbo run typecheck --filter=@good-heart/mobile
cd apps/mobile && npx expo-doctor
```

## Manual APK (local)

Requires JDK 17 and the Android SDK.

```bash
npm ci --include=dev
npx turbo run build --filter=@good-heart/mobile^...
cd apps/mobile
EXPO_PUBLIC_API_URL=https://sidq-api-at5o.onrender.com \
  npx expo prebuild --platform android --clean
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
```

The APK lands at `android/app/build/outputs/apk/release/app-release.apk`.
Without injected signing flags, the Expo template signs the release build with
its debug key, so it installs for sideload testing and bundles the JS.

Do not hand out `assembleDebug` APKs: they load JS from Metro and show an error
screen on a phone with no dev server.

## Required release signing (GitHub secrets)

`v*` tag releases require all four **repository** secrets under
Settings → Secrets and variables → Actions. The workflow checks them first and
fails closed if any are missing; it never publishes a debug-signed APK to
GitHub Releases. Local Mac `assembleRelease` without injected signing still
uses the Expo template debug key (sideload only).

| Secret                      | Purpose                             |
| --------------------------- | ----------------------------------- |
| `ANDROID_KEYSTORE_BASE64`   | Base64-encoded `.jks` / `.keystore` |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password                   |
| `ANDROID_KEY_ALIAS`         | Key alias                           |
| `ANDROID_KEY_PASSWORD`      | Key password                        |

**Owner action (Hassan):** create the upload keystore once, store it outside
the repo with an offline backup, then set the four `ANDROID_KEYSTORE_*`
Actions secrets before any `v*` tag. Until those secrets exist, tag builds
fail on purpose. Prefer local Mac prebuild + Gradle for day-to-day APKs;
Actions is the backup path for GitHub Releases.

Create an upload key once (keytool prompts for the password and owner name).
Every future update must be signed with the same key; losing it means testers
uninstall and reinstall.

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore ~/sidq-upload.jks \
  -alias sidq-upload -keyalg RSA -keysize 2048 -validity 10000
```

Store it as repository secrets (`gh secret set` prompts for values you omit).
PKCS12 keystores use the store password for the key too.

```bash
base64 -i ~/sidq-upload.jks | gh secret set ANDROID_KEYSTORE_BASE64
gh secret set ANDROID_KEY_ALIAS --body sidq-upload
gh secret set ANDROID_KEYSTORE_PASSWORD
gh secret set ANDROID_KEY_PASSWORD
```

## GitHub Release (automated)

Push a semver tag. Workflow **Android APK Release** runs prebuild + Gradle for
`arm64-v8a` and `armeabi-v7a`, signs with the release keystore, and attaches
`sidq.apk` to a GitHub Release for that tag:

```bash
git tag v0.2.0
git push origin v0.2.0
```

## Test APK (no release)

Pull requests that change `.github/workflows/android-release.yml` build the same
APK, signed with the template debug key, and upload it as the `sidq-test-apk`
workflow artifact (kept 7 days). Once the workflow is on `main`, run it by hand
for any branch:

```bash
gh workflow run android-release.yml --ref <branch>
```
