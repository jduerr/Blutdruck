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

### Signiertes Android App Bundle (AAB)

Vor dem **ersten** Upload einen eigenen dauerhaften Upload-Schlüssel außerhalb des Repositories anlegen (z. B. mit `keytool -genkeypair -v -keystore /sicherer/ort/samico-upload.jks -alias samico-upload -keyalg RSA -keysize 3072 -validity 10000`). Den Schlüssel und die Passwörter sicher sichern; niemals in Git ablegen. Die vier Umgebungsvariablen nur in der lokalen Build-Sitzung oder als CI-Secrets setzen (keine Werte in Skripte oder Shell-History schreiben):

```sh
export SAMICO_UPLOAD_STORE_FILE=/sicherer/ort/samico-upload.jks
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

### Signed Android App Bundle

Create and back up your own permanent upload keystore **outside this repository**, e.g. with `keytool -genkeypair -v -keystore /secure/path/samico-upload.jks -alias samico-upload -keyalg RSA -keysize 3072 -validity 10000`. Supply its secrets locally or through CI secrets; do not put passwords in tracked files or shell history:

```sh
export SAMICO_UPLOAD_STORE_FILE=/secure/path/samico-upload.jks
export SAMICO_UPLOAD_STORE_PASSWORD=...
export SAMICO_UPLOAD_KEY_ALIAS=samico-upload
export SAMICO_UPLOAD_KEY_PASSWORD=...
./android/gradlew -p android bundleRelease
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`. Release tasks fail if any signing variable is missing. The `...` values are placeholders, not actual passwords. If a test key was used before, rerun the real release build with `--rerun-tasks` and verify the bundle signature before upload. Google Play App Signing uses a separate app-signing key. Increase `versionCode` in `android/app/build.gradle` for every subsequent upload and update `versionName`. The application ID cannot be changed after first publication.

## Veröffentlichung / Publication

- **App-ID:** `de.whilecoffee.bpressurenewgenmedicalsamico` (Capacitor, Gradle, native Java/Resources). Die frühere `de.samico.bpmonitor`-Debug-App ist eine **andere App**; ein Update einschließlich lokaler SQLite-Daten ist nicht möglich. / The former debug package is a **different app**; upgrades do not transfer local data.
- Vor öffentlicher Freigabe Quellcode auf Geheimnisse und reale Gesundheitsdaten prüfen. `.gitignore` schließt Build-Ausgaben und übliche Key-Dateien aus; es ist **keine** Sicherheitsprüfung. `git init`, mit `git status --short` und `git diff --cached --stat` die Auswahl prüfen, committen und selbst in ein eigenes GitHub-Repository pushen. / Audit all files before `git init`, review staging, commit and push to your own GitHub repository.
- Die lokale Datenschutzseite `src/privacypolicy.html` zusätzlich als **öffentliche, nicht editierbare HTML-Seite** unter einer dauerhaft erreichbaren HTTPS-URL hosten (z. B. GitHub Pages) und diese URL in der Play Console hinterlegen. Die lokale `file://`-Seite genügt **nicht**. / Host the local privacy policy at a stable public HTTPS HTML URL for Play; a bundled `file://` page is insufficient.
- Im Play Console Formular für **Health-Apps**, **Health Connect**, **Datensicherheit**, Berechtigungen und Zielgruppe wahrheitsgemäß ausfüllen. Bluetooth/Health-Berechtigungen begründen; keine medizinische Zulassung, Diagnostik oder verifizierte Fremdgeräte-Kompatibilität behaupten. Store-Grafiken/Beschreibung, öffentliches Support-/Kontaktangebot, eventuelle Testanforderungen und Play App Signing vorbereiten. / Complete health/data-safety declarations accurately, provide listing assets and support contact, and use Play App Signing.
- Den Hinweis aus dem README zur **vollständigen Unabhängigkeit von „newgen medicals“, „SAMICO“, „SAMICO BP“ und PEARL** auch in die öffentliche Store-Beschreibung übernehmen; diese Namen sind keine Eigenmarken des App-Urhebers. / Include the README's explicit non-affiliation notice for these third-party names in the public store listing as well.
- Android `targetSdkVersion` steht in `android/variables.gradle` auf **37** (Play verlangt seit August 2026 mindestens API 36 für neue Apps). Vor Einreichung aktuelle Play-Anforderungen, native Funktionen auf realen Geräten, signiertes AAB und Datenschutztext erneut prüfen. / Verify current Play rules, native hardware behavior and the signed bundle before submission.

Quellen / References: [Android target API policy](https://developer.android.com/google/play/requirements/target-sdk), [Android app signing](https://developer.android.com/studio/publish/app-signing), [Play health apps declaration](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en), [Play user data/privacy policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en). Die Dokumentation ist keine Zusage einer Play-Freigabe. / This guide does not guarantee Play approval.
