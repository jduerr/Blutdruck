# Bauen und veröffentlichen / Build and release

## Deutsch

### Voraussetzungen

- Linux, macOS oder Windows mit geeigneter Shell; Node.js **24.15+** (alternativ kompatible Node-22-Version), npm, **JDK 17+**, Android SDK **Platform 37** und zugehörige Build-Tools. `ANDROID_HOME` auf das SDK setzen oder lokal `android/local.properties` mit `sdk.dir=...` anlegen (nicht einchecken).
- Projekt vollständig herunterladen oder klonen. Für reproduzierbare Paketversionen die mitgelieferte `package-lock.json` verwenden. Android-Gradle-Wrapper liegt unter `android/`.

### Entwicklungs-APK

Vom Projektverzeichnis aus:

```sh
npm ci
npm run typecheck
npm test
npm run build
npx cap sync android
./android/gradlew -p android assembleDebug
```

Ergebnis: `android/app/build/outputs/apk/debug/app-debug.apk`. Mit angeschlossenem Testgerät: `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`. Ein Browserlauf (`npm start`) bietet kein produktives Bluetooth oder SQLite. Die APK ist **nicht** die für Play hochzuladende Release-Datei.

### GitHub-Releases: installierbare APK

Der Workflow [`android-release.yml`](.github/workflows/android-release.yml) baut für Tags der Form `v0.1.0` eine APK. Er prüft TypeScript und Tests, signiert die APK, verifiziert das erwartete Zertifikat und veröffentlicht `Blutdruck-v0.1.0.apk` unter **Releases**. Nur vertrauenswürdige Maintainer sollten Release-Tags erstellen können.

1. In GitHub unter **Settings → Secrets and variables → Actions** zwei Repository-Secrets anlegen: `SAMICO_APP_KEYSTORE_BASE64` (App-Signier-Keystore als einzeiliges Base64, z. B. `base64 -w0` unter Linux) und `SAMICO_APP_KEYSTORE_PASSWORD` (Passwort des PKCS#12-Keystores). Der Alias ist `samico-app-signing`. Base64 ist keine Verschlüsselung. Keystore und Passwort auch unabhängig von GitHub sicher sichern.
2. `versionName` in [`android/app/build.gradle`](android/app/build.gradle) auf die gewünschte Version setzen und `versionCode` für jedes Update erhöhen. Die Codes für GitHub und Play gemeinsam fortführen. Diese Änderung mitsamt Workflow committen und pushen.
3. Den Tag auf dem vorgesehenen Commit erstellen und pushen, z. B. `git tag -a v0.1.0 -m "Blutdruck 0.1.0"` und `git push origin v0.1.0`. Der Tag muss zur `versionName` passen. Der Workflow erstellt den GitHub-Release nach erfolgreicher Prüfung.

Falls GitHub beim Tag-Push keinen Lauf anlegt, unter **Actions → Android Release → Run workflow** den vorhandenen Tag angeben.

Lokal kann mit denselben unten gezeigten Gradle-Variablen und `./android/gradlew -p android assembleRelease` eine APK gebaut werden. Dafür den **App-Signierschlüssel** verwenden; Ergebnis: `android/app/build/outputs/apk/release/app-release.apk`.

### iOS-App (Xcode, nur macOS)

Ein iOS-Build ist **nur auf macOS mit Xcode** möglich; unter Linux/Windows kann das iOS-Projekt zwar erzeugt und synchronisiert (`npx cap sync ios`), aber nicht gebaut werden. Alle Plugins werden über Swift Package Manager eingebunden, CocoaPods ist nicht nötig.

```sh
npm ci
npm run build
npx cap sync ios
open ios/App/App.xcodeproj
```

In Xcode: Ziel **App** → **Signing & Capabilities** → Team wählen (für Geräte-Tests genügt eine kostenlose Apple-ID; die Bundle-ID `de.whilecoffee.bpressurenewgenmedicalsamico` muss in deinem Account eindeutig sein). iPhone anschließen, als Laufziel wählen, **Run** (⌘R). Auf dem Gerät das Developer-Profil unter **Allgemein → VPN & Geräteverwaltung** vertrauen. Für Distribution **Product → Archive** verwenden.

Hinweise:

- Bluetooth-Berechtigungstext ist in `ios/App/App/Info.plist` hinterlegt (`NSBluetoothAlwaysUsageDescription`); das Scanning läuft wie unter Android nur im Vordergrund.
- **Health Connect ist Android-only.** Auf iOS melden Synchronisation und Import absichtlich „nicht verfügbar“; eine HealthKit-Anbindung existiert nicht und wird auch nicht behauptet.
- Der iOS-Build wurde unter Linux vorbereitet und per `npx cap sync ios` geprüft, aber **nicht in Xcode gebaut und nicht auf einem Gerät getestet**. Vor einer Verwendung auf iOS selbst bauen und prüfen.

### Google Play und F-Droid

- **Google Play:** Bei der Ersteinrichtung von Play App Signing den vorhandenen **App-Signierschlüssel** sicher importieren, wenn sich GitHub- und Play-Installationen gegenseitig aktualisieren lassen sollen. Voraussetzung sind dieselbe App-ID und bei Updates ein höherer `versionCode`. Für den Upload des AAB empfiehlt sich ein **separater Upload-Schlüssel**. Google prüft damit den Upload und signiert die ausgelieferte App mit dem App-Signierschlüssel. Der GitHub-Workflow veröffentlicht nur die APK.
- **F-Droid:** Wenn F-Droid selbst signiert, sind direkte Updates zwischen diesem Build und GitHub/Play nicht möglich. Die gleiche Signatur ist grundsätzlich über [reproduzierbare Upstream-Builds](https://f-droid.org/docs/Reproducible_Builds/) möglich. Reproduzierbarkeit und die Aufnahme in den F-Droid-Katalog sind für dieses Projekt noch nicht geprüft.

### Signiertes Android App Bundle (AAB) für Play

Vor dem ersten Upload einen separaten dauerhaften Upload-Schlüssel außerhalb des Repositories anlegen (z. B. mit `keytool -genkeypair -v -keystore /sicherer/ort/samico-upload.p12 -alias samico-upload -keyalg RSA -keysize 3072 -validity 10000`). Die vier Umgebungsvariablen nur in der lokalen Build-Sitzung oder als CI-Secrets setzen (keine Werte in Skripte oder Shell-History schreiben):

```sh
export SAMICO_UPLOAD_STORE_FILE=/sicherer/ort/samico-upload.p12
export SAMICO_UPLOAD_STORE_PASSWORD=...
export SAMICO_UPLOAD_KEY_ALIAS=samico-upload
export SAMICO_UPLOAD_KEY_PASSWORD=...
./android/gradlew -p android bundleRelease
```

Ergebnis: `android/app/build/outputs/bundle/release/app-release.aab`. Release-Tasks verweigern den Build, wenn eine Signaturvariable fehlt. Die `...`-Werte sind Platzhalter, keine gültigen Passwörter. Falls zuvor mit einem Testschlüssel gebaut wurde, den echten Release-Build mit `--rerun-tasks` ausführen und die AAB-Signatur vor dem Upload prüfen. Den Upload-Key nicht mit dem Google-Play-App-Signing-Schlüssel verwechseln. Für den nächsten Upload `versionCode` in `android/app/build.gradle` **erhöhen** und `versionName` anpassen; die App-ID nach dem ersten Play-Upload nicht mehr ändern.

## English

### Prerequisites

- Linux, macOS or Windows with a suitable shell; Node.js **24.15+** (or a compatible Node 22 release), npm, **JDK 17+**, Android SDK **Platform 37** and matching build tools. Set `ANDROID_HOME` or create an untracked `android/local.properties` with `sdk.dir=...`.
- Clone/download the whole project. Keep `package-lock.json` for reproducible npm package versions. The Gradle wrapper is in `android/`.

### Debug APK

Run the same commands from the repository root:

```sh
npm ci
npm run typecheck
npm test
npm run build
npx cap sync android
./android/gradlew -p android assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`. Install on a connected test device with `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`. Browser development (`npm start`) cannot access production Bluetooth or SQLite. **Do not upload the debug APK to Play.**

### GitHub releases: installable APK

The [Android Release workflow](.github/workflows/android-release.yml) builds, signs and verifies the APK when a tag such as `v0.1.0` is pushed. It publishes `Blutdruck-v0.1.0.apk` under **Releases**. Only trusted maintainers should be able to create release tags.

1. In **Settings → Secrets and variables → Actions**, add the repository secrets `SAMICO_APP_KEYSTORE_BASE64` (the PKCS#12 app-signing keystore as single-line Base64) and `SAMICO_APP_KEYSTORE_PASSWORD`. The key alias is `samico-app-signing`. Keep a secure backup of both the keystore and its password outside GitHub.
2. Update `versionName` and increase `versionCode` in [`android/app/build.gradle`](android/app/build.gradle). Keep a single increasing sequence of version codes across GitHub and Play. Commit and push, then create and push a matching tag on the intended commit, e.g. `git tag -a v0.1.0 -m "Blutdruck 0.1.0"` and `git push origin v0.1.0`.

If the tag push does not start a run, select **Actions → Android Release → Run workflow** and enter the existing tag.

For a local APK, use the Gradle variables below with the **app-signing key** and run `./android/gradlew -p android assembleRelease`. The output is `android/app/build/outputs/apk/release/app-release.apk`.

### iOS app (Xcode, macOS only)

An iOS build requires **macOS with Xcode**; on Linux/Windows the iOS project can be created and synced (`npx cap sync ios`) but not built. All Capacitor plugins are integrated through Swift Package Manager — CocoaPods is not needed.

```sh
npm ci
npm run build
npx cap sync ios
open ios/App/App.xcodeproj
```

In Xcode: select the **App** target → **Signing & Capabilities** → choose your Team (a free Apple-ID account is sufficient for device testing; the bundle identifier `de.whilecoffee.bpressurenewgenmedicalsamico` must be unique within your account). Connect an iPhone, select it as the run destination and press **Run** (⌘R). On the device, trust the developer profile under **Settings → General → VPN & Device Management**. For distribution use **Product → Archive**.

Notes:

- The Bluetooth usage description is configured in `ios/App/App/Info.plist` (`NSBluetoothAlwaysUsageDescription`); scanning runs in the foreground only, same as on Android.
- **Health Connect is Android-only.** On iOS, synchronization and import deliberately report “unavailable”; no HealthKit integration exists and none is claimed.
- The iOS project was prepared and synced on Linux but **has not been built in Xcode or tested on a device**. Build and verify it yourself before relying on it.

### Google Play and F-Droid

- **Google Play:** When first setting up Play App Signing, import the existing **app-signing key** for compatibility with the GitHub APK. Cross-channel updates also require the same application ID and a higher `versionCode`. Use a separate **upload key** to sign the AAB sent to Play; Google signs the distributed package with the app-signing key. The GitHub workflow publishes the APK only.
- **F-Droid:** If F-Droid signs the APK with its own key, it cannot update installations from GitHub or Play in place, or vice versa. [Reproducible upstream builds](https://f-droid.org/docs/Reproducible_Builds/) can preserve the upstream signature; reproducibility and catalog admission have yet to be verified.

### Signed Android App Bundle for Play

Create and back up a separate upload keystore **outside this repository**, e.g. with `keytool -genkeypair -v -keystore /secure/path/samico-upload.p12 -alias samico-upload -keyalg RSA -keysize 3072 -validity 10000`. Supply its secrets locally or through CI secrets; do not put passwords in tracked files or shell history:

```sh
export SAMICO_UPLOAD_STORE_FILE=/secure/path/samico-upload.p12
export SAMICO_UPLOAD_STORE_PASSWORD=...
export SAMICO_UPLOAD_KEY_ALIAS=samico-upload
export SAMICO_UPLOAD_KEY_PASSWORD=...
./android/gradlew -p android bundleRelease
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`. Release tasks fail if any signing variable is missing. The `...` values are placeholders, not actual passwords. If a test key was used before, rerun the real release build with `--rerun-tasks` and verify the bundle signature before upload. Google Play App Signing uses a separate app-signing key. Increase `versionCode` in `android/app/build.gradle` for every subsequent upload and update `versionName`. The application ID cannot be changed after first publication.

## Veröffentlichung / Publication

- **App-ID:** `de.whilecoffee.bpressurenewgenmedicalsamico` (Capacitor, Gradle, native Java/Resources). Die frühere `de.samico.bpmonitor`-Debug-App ist eine **andere App**; ein Update einschließlich lokaler SQLite-Daten ist nicht möglich. / The former debug package is a **different app**; upgrades do not transfer local data.
- Vor öffentlicher Freigabe Quellcode auf Geheimnisse und reale Gesundheitsdaten prüfen. `.gitignore` schließt Build-Ausgaben und übliche Key-Dateien aus; es ist **keine** Sicherheitsprüfung. Mit `git status --short` und `git diff --cached --stat` die Auswahl vor Commit und Push prüfen. / Audit all files and review staging before committing and pushing.
- Die lokale Datenschutzseite `src/privacypolicy.html` zusätzlich als **öffentliche, nicht editierbare HTML-Seite** unter einer dauerhaft erreichbaren HTTPS-URL hosten (z. B. GitHub Pages) und diese URL in der Play Console hinterlegen. Die lokale `file://`-Seite genügt **nicht**. / Host the local privacy policy at a stable public HTTPS HTML URL for Play; a bundled `file://` page is insufficient.
- Im Play Console Formular für **Health-Apps**, **Health Connect**, **Datensicherheit**, Berechtigungen und Zielgruppe wahrheitsgemäß ausfüllen. Bluetooth/Health-Berechtigungen begründen; keine medizinische Zulassung, Diagnostik oder verifizierte Fremdgeräte-Kompatibilität behaupten. Store-Grafiken/Beschreibung, öffentliches Support-/Kontaktangebot, eventuelle Testanforderungen und Play App Signing vorbereiten. / Complete health/data-safety declarations accurately, provide listing assets and support contact, and use Play App Signing.
- Den Hinweis aus dem README zur **vollständigen Unabhängigkeit von „newgen medicals“, „SAMICO“, „SAMICO BP“ und PEARL** auch in die öffentliche Store-Beschreibung übernehmen; diese Namen sind keine Eigenmarken des App-Urhebers. / Include the README's explicit non-affiliation notice for these third-party names in the public store listing as well.
- Android `targetSdkVersion` steht in `android/variables.gradle` auf **37** (Play verlangt seit August 2026 mindestens API 36 für neue Apps). Vor Einreichung aktuelle Play-Anforderungen, native Funktionen auf realen Geräten, signiertes AAB und Datenschutztext erneut prüfen. / Verify current Play rules, native hardware behavior and the signed bundle before submission.

Quellen / References: [Android target API policy](https://developer.android.com/google/play/requirements/target-sdk), [Android app signing](https://developer.android.com/studio/publish/app-signing), [Play health apps declaration](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en), [Play user data/privacy policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en). Die Dokumentation ist keine Zusage einer Play-Freigabe. / This guide does not guarantee Play approval.
