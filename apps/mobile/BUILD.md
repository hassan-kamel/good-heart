# Mobile Android APK (Gradle + GitHub Releases)

Release APKs are built on GitHub Actions with `expo prebuild` and the Android
Gradle toolchain. There is no EAS cloud build and no `EXPO_TOKEN`.

The app makes no network requests, so there is nothing to configure: no API URL
and no secrets beyond Android release signing.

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

The key is what keeps people's data. Android installs an update over the old
app, database included, only when both are signed with the same key. A new key
forces an uninstall, and an uninstall deletes the database. Back up the `.jks`
file and its password in a password manager, and never generate a new one for
an app that is already out.

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore ~/good-heart-upload.jks \
  -alias good-heart-upload -keyalg RSA -keysize 2048 -validity 10000
```

Store it as repository secrets (`gh secret set` prompts for values you omit).
PKCS12 keystores use the store password for the key too.

```bash
base64 -i ~/good-heart-upload.jks | gh secret set ANDROID_KEYSTORE_BASE64
gh secret set ANDROID_KEY_ALIAS --body good-heart-upload
gh secret set ANDROID_KEYSTORE_PASSWORD
gh secret set ANDROID_KEY_PASSWORD
```

## GitHub Release (automated)

Push a semver tag. Workflow **Android APK Release** runs prebuild + Gradle for
`arm64-v8a` and `armeabi-v7a`, signs with the release keystore, and attaches
`qalb-saleem.apk` to a GitHub Release for that tag:

```bash
git tag v0.2.0
git push origin v0.2.0
```

## Test APK (no release)

Pull requests that change `.github/workflows/android-release.yml` build the same
APK, signed with the template debug key, and upload it as the `qalb-saleem-test-apk`
workflow artifact (kept 7 days). Once the workflow is on `main`, run it by hand
for any branch:

```bash
gh workflow run android-release.yml --ref <branch>
```

## iOS (unsigned IPA)

Workflow **iOS IPA Release** runs on a macOS runner: `expo prebuild`, `pod install`, then an
unsigned Release archive, zipped as `qalb-saleem-unsigned.ipa` and attached to the release. No
Apple account or secret is needed; people sign the IPA themselves to sideload it.

To build it on a Mac (Xcode and CocoaPods installed):

```bash
npm ci --include=dev
npx turbo run build --filter=@good-heart/mobile^...
cd apps/mobile
npx expo prebuild --platform ios --clean --no-install
cd ios
LANG=en_US.UTF-8 pod install
WORKSPACE=$(ls -d *.xcworkspace | head -n 1)
xcodebuild -workspace "$WORKSPACE" -scheme "${WORKSPACE%.xcworkspace}" \
  -configuration Release -sdk iphoneos CODE_SIGNING_ALLOWED=NO archive \
  -archivePath /tmp/qalb-saleem.xcarchive
```
