# Samico BP Monitor

Lokale App für Messungen von **SAMICO BP** (Newgen Medicals/Pearl GRA-14924-919) – für **Android** (APK-Release) und **iOS** (Build aus dem Quellcode mit Xcode, siehe [Bauanleitung für iOS](#ios-build-mit-xcode)). Die BLE-Paketinterpretation ist vorläufig und wurde bisher nur an einer realen Messung bestätigt. Keine medizinische Diagnose.

> **Wichtiger Hinweis zu Marken und Unabhängigkeit:** „newgen medicals“, „SAMICO“ und „SAMICO BP“ sind Marken- bzw. Produktbezeichnungen Dritter und **haben nichts mit dem Urheber und Entwickler dieser App zu tun**. Diese App wurde unabhängig von Johannes Dürr – whileCoffee Software Development entwickelt. Weder der Urheber noch diese App sind mit den Inhabern dieser Bezeichnungen oder mit PEARL verbunden, von ihnen beauftragt, unterstützt oder offiziell autorisiert. Die Namen werden ausschließlich zur Identifikation des Blutdruckmessgeräts und seiner Bluetooth-Kennung verwendet.
>
> **Trademark and independence notice:** “newgen medicals”, “SAMICO” and “SAMICO BP” are third-party brand or product names and **are not associated with the author or developer of this app**. Johannes Dürr – whileCoffee Software Development developed this app independently. Neither the author nor the app is affiliated with, commissioned, endorsed or officially authorized by the owners of those names or by PEARL. The names are used solely to identify the blood-pressure monitor and its Bluetooth identifier.

**Autor / Urheber:** Johannes Dürr – whileCoffee Software Development. Der eigene Quellcode steht unter der [MIT-Lizenz](LICENSE); bei Weitergabe müssen der Urheberrechts- und Lizenzhinweis erhalten bleiben. Lizenzen eingebundener Pakete und Schriften gelten separat (siehe [LICENSE-INFO.md](LICENSE-INFO.md)).

**English:** An independent, local companion app for the newgen medicals GRA-14924-919 advertising as “SAMICO BP”, for **Android** (APK release) and **iOS** (source build with Xcode). BLE decoding is provisional and based on one observed measurement. Not intended for medical diagnosis. Source code is MIT-licensed with preservation of the copyright and license notice. [Build instructions in English](BUILD.md#english) · [Device compatibility](#gerät-und-kompatibilität--device-compatibility).

## Einblicke / Screenshots

Browser-Vorschau der tatsächlichen App-Oberfläche in mobiler Breite (Deutsch, dunkles Design, **ohne echte Mess- oder Patientendaten**). Dies sind **keine Android-Hardwaretests**; Bluetooth und SQLite stehen in dieser Browseransicht nicht produktiv zur Verfügung. / Browser previews of the real app UI at mobile width (German, dark theme, **no real readings or patient data**). These are **not Android device tests**; production Bluetooth and SQLite are unavailable in the browser.

| Messung / Monitor | Historie / History | Auswertung / Statistics | Einstellungen / Settings |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/monitor.png" alt="Messungsübersicht ohne gespeicherte Messung, mit gekennzeichnetem Entwicklungsmodus" width="210"> | <img src="docs/screenshots/history.png" alt="Leere Historie mit Filter und PDF-Bericht" width="210"> | <img src="docs/screenshots/statistics.png" alt="Auswertung ohne gespeicherte Messungen" width="210"> | <img src="docs/screenshots/settings.png" alt="Einstellungen mit Bluetooth und deutscher Sprachauswahl" width="210"> |

## Gerät und Kompatibilität / Device compatibility

- **Zielgerät / Target:** newgen medicals **GRA-14924-919**, ein Oberarm-Blutdruckmessgerät für iPhone/Android. Das [Herstellerangebot](https://www.newgen-medicals.com/de_CH/newgen-medicals-Ober-GRA-14924-919.shtml) und die [Bedienungsanleitung](https://manualslib.de/manual/1070485/Newgen-Medicals-Gra-14924.html) belegen Modell und App-Anbindung. Die in diesem Projekt beobachtete BLE-Kennung lautet **„SAMICO BP“** (siehe `BLUETOOTH_PROTOCOL.md`).
- **Mögliche, nicht bestätigte Kandidaten / Possible, unverified candidates:** weitere Geräte, die als „SAMICO BP…“ werben **und** denselben GATT-Service `FFF0`, Notify-Characteristic `FFF4` und das beobachtete Paketformat verwenden. Das ist eine technische Voraussetzung, **keine Kompatibilitätszusage**. Auch andere Exemplare oder Firmwarestände des Zielmodells müssen geprüft werden.
- **Nicht als kompatibel nachgewiesen / Not verified:** beispielsweise das ebenfalls per Bluetooth/App angebundene [newgen medicals OB-325 (JX7060)](https://pearl.de/a-JX7060-5209.shtml). Die Produktseite belegt Bluetooth, aber nicht das SAMICO-Protokoll. Weder dieses Modell noch beliebige Bluetooth-Blutdruckmessgeräte werden von der App als kompatibel behauptet oder pauschal unterstützt.

Nur ein 10-Byte-Rohpaket wurde an einer echten Messung verglichen. Für neue Geräte sind BLE-Name, GATT-UUIDs, Paketlayout und mehrere echte Messungen separat zu validieren; **als ungültig erkannte** Pakete werden nicht als Messungen gespeichert. / Only one real 10-byte sample has been checked. Validate any candidate with real measurements before relying on its readings.

## Bluetooth-Protokoll / Bluetooth protocol

**Beobachtung, kein vollständiger Herstellerstandard / Observation, not a complete manufacturer specification:** Die folgenden UUIDs und Byte-Positionen stammen aus dem Projekt und **einem** mit einer realen Messung verglichenen Paket. Andere Firmwarestände und Pakettypen sind nicht bestätigt.

1. Im Vordergrund scannt die App ohne Service-Filter (der Service muss nicht im Advertising-Paket stehen). Kandidaten heißen `SAMICO BP…` oder haben eine bereits bekannte Geräte-ID. Nach Verbindung prüft sie per GATT den Service **`0000fff0-0000-1000-8000-00805f9b34fb`** und die Notify-fähige Characteristic **`0000fff4-0000-1000-8000-00805f9b34fb`**. Erst dann abonniert sie Notifications auf FFF4. Optional liest sie den Batterie-Service `180F` mit Level-Characteristic `2A19`. Sie schreibt **keine** unbekannten Steuerbefehle auf FFF1/FFF3 und führt keinen Hintergrund-Scan aus.
2. Der aktuelle Decoder nimmt ausschließlich Notifications mit **genau 10 Bytes** und plausiblen Zahlenwerten an. Alle Zahlenfelder werden als vorzeichenlose **16-Bit-Little-Endian-Werte** gelesen (niederwertiges Byte zuerst). Beispiel einer beobachteten Notification: `0C-00-94-00-58-00-00-00-4C-00`.

   | Byte-Offset | Beispiel | Aktuelle Interpretation | Sicherheit |
   |:--|:--|:--|:--|
   | 0–1 | `0C-00` | Rohwert `0x000C` | Bedeutung **unbekannt** (kein bestätigter Nachrichtentyp) |
   | 2–3 | `94-00` | Systolisch: `0x0094` = **148 mmHg** | in einer Messung bestätigt |
   | 4–5 | `58-00` | Diastolisch: `0x0058` = **88 mmHg** | in einer Messung bestätigt |
   | 6–7 | `00-00` | Rohwert `0x0000` | Bedeutung **unbekannt** |
   | 8–9 | `4C-00` | Puls: `0x004C` = **76/min** | in einer Messung bestätigt |

3. Die Plausibilitätsgrenzen des Decoders sind SYS 40–300, DIA 20–200 und Puls 20–250; DIA darf SYS nicht übersteigen. Das ist **nur eine technische Eingangsprüfung**, keine medizinische Bewertung. Pakete mit anderer Länge oder unplausiblen Werten landen in der Diagnose statt in der Messdatenbank. **Wichtig:** Für die unbekannten Felder gibt es noch keine zusätzliche Validierung; ein anderes 10-Byte-Paket mit plausiblen Zahlen *könnte* fälschlich als Messung interpretiert werden. Mehr Hardwaredaten sind nötig, bevor sich weitere Pakettypen zuverlässig unterscheiden lassen.
4. Bei Annahme speichert die App die vollständigen Rohbytes zusammen mit den abgeleiteten Werten und dem **Zeitpunkt des Empfangs** (keine bestätigte Geräteuhr). Identische Rohpakete desselben Geräts und derselben Verbindung werden innerhalb des standardmäßigen 12-Sekunden-Fensters nicht erneut gespeichert; dadurch könnten zwei tatsächlich getrennte, identische Messungen in diesem Fenster zusammenfallen. Health Connect wird nur nach gesonderter Freigabe und Profilzuordnung verwendet.

**English summary:** Foreground scanning finds `SAMICO BP…` candidates, then verifies GATT service FFF0 and a notifying FFF4 characteristic before subscribing. One observed ten-byte notification suggests unsigned little-endian 16-bit SYS at offsets 2–3, DIA at 4–5 and pulse at 8–9. Offsets 0–1 and 6–7 have **unknown meaning**. The app preserves raw bytes, applies technical plausibility limits and a per-device/session duplicate window, and records the reception time. Other plausible-looking ten-byte packets may be misread; compatibility and complete decoding are **not verified**. See [BLUETOOTH_PROTOCOL.md](BLUETOOTH_PROTOCOL.md) and [`decodeSamico`](src/app/core/services/samico-protocol.service.ts).

## Voraussetzungen und Installation

- Sobald ein Release veröffentlicht ist, gibt es die installierbare Android-APK unter [GitHub Releases](https://github.com/jduerr/Blutdruck/releases).
- [Bauanleitung auf Deutsch und Englisch](BUILD.md), einschließlich GitHub-APK und Play-Store-AAB.
- Node.js 24.15+ (oder kompatible Node-22-Version), npm, JDK 17+ und Android SDK mit Plattform 37.
- `npm ci`; `npm run build`; `npx cap sync android`; `cd android && ./gradlew assembleDebug`.
- APK: `android/app/build/outputs/apk/debug/app-debug.apk`. Auf dem Android-Gerät z. B. mit `adb install -r android/app/build/outputs/apk/debug/app-debug.apk` installieren.
- Entwicklung: `npm start`; Tests: `npm test`; TypeScript: `npm run typecheck`. Browser hat keinen produktiven SQLite-/BLE-Zugriff. Nur im Development-Build kann eine **nicht gespeicherte** Testanzeige erzeugt werden.

### iOS-Build mit Xcode

iOS builds require **macOS with Xcode** (16 or newer recommended); they cannot be produced on Linux or Windows. The iOS project is committed under `ios/` and uses Swift Package Manager for all Capacitor plugins — no CocoaPods needed.

```sh
npm ci
npm run build
npx cap sync ios
open ios/App/App.xcodeproj
```

Then in Xcode:

1. Select the **App** target → **Signing & Capabilities** and set your **Team** (a free Apple-ID account is enough for device testing; the bundle identifier `de.whilecoffee.bpressurenewgenmedicalsamico` must be unique in your account, otherwise change it in both Xcode and `capacitor.config.ts` and re-run `npx cap sync ios`).
2. Connect an iPhone, select it as the run destination and press **Run** (⌘R). On the device trust the developer profile under **Settings → General → VPN & Device Management**.
3. For a distributable build use **Product → Archive**.

Notes for iOS:

- **Bluetooth:** The app asks for Bluetooth permission on first scan (`NSBluetoothAlwaysUsageDescription` is configured in `ios/App/App/Info.plist`). BLE scanning runs in the foreground only, same as on Android.
- **Health Connect is Android-only.** On iOS the synchronization and import features report “not available” by design; no HealthKit integration exists or is claimed.
- The iOS build has **not been verified on a real device or in a real Xcode build** — the project was prepared and synced on Linux. Please treat iOS as experimental until you have built and tested it yourself.

## Anleitung für Nutzer / User guide

1. **Beim ersten Start das Standardprofil einrichten:** Im Assistenten den eigenen Namen oder ein Pseudonym eingeben und **Als Standardprofil speichern** wählen. Das Profil bleibt in der lokalen App-Datenbank; ein Google- oder Samsung-Konto ist dafür nicht nötig. Unter **Einstellungen → Profile verwalten** lassen sich später weitere Profile anlegen und das Standardprofil ändern. Ein Messgerät wird separat zugeordnet.
2. **Messgerät verbinden und zuordnen:** Bluetooth einschalten, Android-Berechtigungen für Bluetooth-Scan/Verbindung erteilen, das Gerät in Reichweite einschalten und eine Messung durchführen. Im Tab **Messung** bei Bedarf **Automatik starten** oder **Erneut suchen** wählen. Nach Erkennung unter **Einstellungen → Bekannte Geräte** das Gerät öffnen, im Feld **Profil** das zuvor angelegte **persönliche Profil** auswählen und **Speichern**. Geräte werden **nicht automatisch** einer Person zugeordnet; bei mehreren Nutzern nur das eindeutig eigene Gerät zuweisen. Die Zuordnung gilt für neue Messungen, nicht rückwirkend für bereits unzugeordnet gespeicherte Werte.
3. **Werte kontrollieren:** SYS, DIA und Puls mit dem Display des Messgeräts vergleichen – die BLE-Interpretation basiert bisher nur auf einem bestätigten Paket. **Historie** enthält gespeicherte Messungen, Filter und PDF-Bericht, **Auswertung** zeigt Verläufe und Mittelwerte. Ein PDF/CSV/JSON-Export wird nur durch eine eigene Aktion ausgelöst; beim Teilen entscheidet der Nutzer über die Ziel-App.
4. **Optional Health Connect aktivieren:** Erst wenn Profil und Gerät zugeordnet sind: **Einstellungen → Synchronisation verwalten** öffnen. Prüfen, ob **Verfügbar: Ja** angezeigt wird (Health Connect auf älteren Android-Versionen ggf. installieren/aktualisieren; ab Android 14 im System integriert). **Berechtigungen anfordern** antippen und **Schreibrechte für Blutdruck und Puls/Herzfrequenz** erlauben. Unter **Persönliches Profil** genau das eigene lokale Profil auswählen. Erst danach **Automatische Synchronisierung** einschalten. **Jetzt synchronisieren** kann vorhandene, bereits diesem Profil zugeordnete Messungen erneut zur Verarbeitung vormerken. Ein Wechsel des Profils schaltet die Freigabe wieder aus.

5. **Optional aus Health Connect importieren:** Unter **Einstellungen → Synchronisation verwalten → Blutdruck importieren** gesondert die **Leseberechtigung für Blutdruck** erteilen, das lokale **Zielprofil für Import** auswählen und **Letzte 30 Tage importieren** antippen. Der Import ist manuell und unabhängig vom Schalter für die ausgehende Synchronisierung. Nur Blutdruck mit Datum und Quellen-ID wird lokal übernommen; bereits importierte IDs und Einträge aus dieser App werden übersprungen. Health Connect liefert im Blutdruckdatensatz keinen Puls: In der App steht deshalb „–“ statt eines erfundenen Werts. Importierte Messungen werden nicht an Health Connect zurückgeschrieben. Ein lokal gelöschter Import kann beim nächsten Import erneut erscheinen. Ältere Daten als 30 Tage und nachträgliche Änderungen an Health-Connect-Einträgen werden derzeit nicht synchronisiert.

**Aktuelle Anzeige:** Jede Seite lädt beim Öffnen neu und lässt sich durch Herunterziehen aktualisieren. Laufende Vorgänge zeigen eine schmale Leiste unmittelbar über den Tabs; Health-Connect-Import und -Übertragung zeigen ihren jeweiligen Bearbeitungsstand und danach Erfolgs-, Fehler- und Restzahlen. Export und Aktualisierung melden Abschluss oder Fehler per Toast. Beim reinen Lesen aus Health Connect sowie beim Vorbereiten eines Exports ist die Dauer unbekannt; dafür zeigt die Leiste bewusst keinen erfundenen Prozentwert an.

**Wichtig:** Ohne Schritt 4 schreibt die App **nichts an Health Connect**. Auch danach sind unzugeordnete Messungen, Daten anderer Profile und reine Testanzeigen ausgeschlossen. Ein erfolgreicher Status bedeutet lediglich, dass Health Connect den Schreibaufruf bestätigt hat; er bestätigt **nicht** die Darstellung in Google Fit oder Samsung Health. Native BLE- und SQLite-Funktionen gibt es in der nativen App (Android und iOS), nicht in der Browser-Vorschau. Health Connect sowie die damit verbundenen Schritte 4 und 5 sind **nur auf Android** verfügbar; auf iOS melden sie bewusst „nicht verfügbar“, eine HealthKit-Anbindung existiert nicht.

### Google Fit oder Samsung Health über Health Connect

**Datenweg:** Messgerät → Bluetooth → **lokale App-Datenbank** → *(nur nach den obigen Freigaben)* **Health Connect** → *(nur mit separater Freigabe der Dritt-App)* Google Fit bzw. Samsung Health. Die App besitzt **keine direkte Google-Fit- oder Samsung-Health-Schnittstelle** und keinen eigenen Cloud-Sync.

- **Google Fit:** Google Fit auf dem **selben Android-Gerät** öffnen. Laut [Google-Fit-Hilfe](https://support.google.com/fit/answer/12830119?hl=de) unter **Profil → Einstellungen → Health Connect** die Option **„Fit mit Health Connect synchronisieren“** aktivieren. In Health Connect unter **Verbundene Apps/App-Berechtigungen** Google Fit den benötigten **Lesezugriff für Blutdruck und Herzfrequenz** geben, sofern die installierte Version diese Datentypen anbietet. Anschließend prüfen, ob die Einträge in Health Connect vorliegen und ob Google Fit sie tatsächlich anzeigt. Google Fit kann nach Freigabe eine **eigene Kopie** der zugänglichen Daten behalten; Verarbeitung und etwaige Kontosynchronisierung richten sich nach den Regeln von Google.
- **Samsung Health:** Eine aktuelle Version auf demselben Gerät öffnen. Laut [Samsung-Health-Connect-FAQ](https://developer.samsung.com/health/health-connect-faq.html) unter **Samsung Health → Einstellungen → Health Connect → App-Berechtigungen → Samsung Health** die Verbindung einrichten und **Lesezugriff** auf die gewünschten Datentypen erteilen, soweit angeboten; Lese- und Schreibrechte sind getrennt. Danach in **Health Connect → Daten und Zugriff** prüfen, ob Blutdruck/Puls von dieser App geschrieben wurden, und in Samsung Health nachsehen, ob die Werte erscheinen. Samsung beschreibt den grundsätzlichen [Austausch über Health Connect](https://developer.samsung.com/health/blog/en/accessing-samsung-health-data-through-health-connect), aber **nicht jede App-Version übernimmt oder zeigt jeden Datentyp**. Insbesondere die Anzeige von Blutdruckwerten aus dieser App ist **nicht bestätigt**. Eine Samsung-Kontosynchronisierung ist eine gesonderte Einstellung von Samsung Health.
- **Falls nichts erscheint:** In dieser App **Verfügbar**, **Schreibrechte**, **Persönliches Profil**, **Automatische Synchronisierung** und **Offene Einträge** prüfen; anschließend in Health Connect den geschriebenen Datentyp und die Leseerlaubnis der Ziel-App kontrollieren. Fehlende Profilzuordnung am Messzeitpunkt lässt sich nicht durch nachträgliches Zuordnen des Geräts automatisch beheben. Berechtigungen können in Health Connect widerrufen und der Schalter in der App ausgeschaltet werden. Bereits in Dritt-Apps übernommene Daten werden dadurch **nicht automatisch gelöscht**.

**English quick guide:** On first launch, enter your name or a nickname in the setup assistant and select **Save as default profile**. Connect the monitor, then assign it to *your* profile under **Settings → Known devices** and save; marking a profile as default does not assign devices, and earlier unassigned readings stay unassigned. Check readings against the device display. For optional sharing, open **Settings → Manage synchronization**, grant this app Health Connect **write** permissions for blood pressure and heart rate, select your local personal profile and *then* enable automatic synchronization. For inbound import, separately grant **read blood pressure** access, select a local import profile and press **Import last 30 days**; imported readings stay local and are not written back. Blood-pressure records do not include pulse. Connect Google Fit separately in **Fit → Profile → Settings → Health Connect → Sync Fit with Health Connect**, or Samsung Health in **Samsung Health → Settings → Health Connect**; give the receiving app the applicable **read** permissions. Verify actual records in Health Connect and the receiving app. Neither app is guaranteed to display all shared data types.

### Datenschutz und Sicherheit / Privacy and safety

**Keine eigene Cloud, kein automatischer Upload:** Diese App sendet von sich aus keine Messwerte an einen Server des Entwicklers, bietet keine Benutzerkonten/Telemetrie/Werbung und synchronisiert standardmäßig keine Gesundheitsdaten. Messungen, lokale Profile und Einstellungen bleiben in SQLite bzw. Gerätespeicher; die Datenbank ist derzeit **nicht verschlüsselt**, Android-Backup ist deaktiviert. Nur durch bewusstes Aktivieren von Health Connect werden Messungen des ausgewählten Profils an die **Health-Connect-Plattform auf dem Gerät** geschrieben. Ein gesondert erlaubter und gestarteter Blutdruckimport liest Werte aus Health Connect in das gewählte lokale Profil, ohne sie zurückzuschreiben. Eine andere App kann die in Health Connect geteilten Daten nur mit gesonderter Berechtigung lesen und möglicherweise nach ihren **eigenen** Datenschutz- und Cloud-Einstellungen weitergeben. Exporte/Teilen verlassen die App nur nach ausdrücklicher Nutzeraktion. Siehe die [Datenschutzerklärung](src/privacypolicy.html).

**No developer cloud or automatic upload:** This app has no developer-operated account, telemetry or server for readings. Local data stays on the device by default. Explicit Health Connect opt-in writes selected-profile readings to the **on-device Health Connect platform**, where separately authorized third-party apps may read them and handle their own cloud sync. Export/sharing is user-initiated. The local database is **not encrypted**.

**Hinweis zu Gesundheit und Haftung:** Dies ist eine unabhängig von einem Nutzer entwickelte **Hilfs-App**, **kein als Medizinprodukt angebotenes oder medizinisch zertifiziertes Diagnose-/Therapiesystem**. Die App misst Blutdruck nicht selbst; Anzeige und BLE-Dekodierung können falsch, unvollständig oder verzögert sein. Sie ersetzt weder das Display des Messgeräts noch ärztliche Beratung, Diagnostik oder Behandlung. Medizinische Entscheidungen oder Änderungen an Medikamenten **niemals allein anhand dieser App** treffen; bei Beschwerden fachlichen Rat bzw. im Notfall Hilfe einholen. Die Software wird **ohne Gewährleistung** bereitgestellt (siehe [MIT-Lizenz](LICENSE)); für Fehler, Datenverluste oder daraus entstehende Schäden wird **nur im gesetzlich zulässigen Umfang** eine Haftung ausgeschlossen. Zwingende gesetzliche Ansprüche bleiben unberührt. Diese Hinweise sind keine Aussage über eine behördliche Einstufung oder Zulassung.

**Health and liability notice:** This independently developed helper app is **not offered as a certified medical device or diagnostic/treatment system**. It does not measure blood pressure itself and may show incorrect or incomplete values. Do not rely on it for medical or medication decisions; consult a clinician and the monitor's own display. Provided **without warranty** under the [MIT License](LICENSE); liability is excluded **to the extent permitted by applicable law**, without affecting mandatory legal rights. No regulatory classification or approval is claimed.

### PDF-Messbericht und App-Icon

Unter **Historie → PDF-Bericht** erstellt die App einen mehrseitigen DIN-A4-Bericht für die gewählten Geräte-, Profil-, Status- und Datumsfilter (unabhängig von der sichtbaren Paging-Grenze). Unter **Einstellungen → Daten & Export** wird ein Bericht aller Messungen erzeugt. Enthalten sind Durchschnitt/Minimum/Maximum von SYS, DIA und Puls, ein farblich abgestimmtes Verlaufsdiagramm mit Legende und getrennten Skalen sowie eine datierte Tabelle mit Gerät, Profil und optionalen Notizen. Das App-Icon steht im Kopf jeder Seite. Das Diagramm zeigt bei langen Verläufen höchstens 36 chronologisch ausgewählte echte Messpunkte; die Tabelle enthält weiterhin sämtliche Messungen. Der PDF-Generator arbeitet lokal auf dem Gerät; das Teilen erfolgt erst über die Android-Freigabe. Auf dem Zielgerät z. B. „In Dateien speichern“ wählen. Leere Zeiträume ergeben einen eindeutig leeren Bericht, keine erfundenen Daten.

Das App-Icon liegt als eigene Vektorgrafik in `resources/icon-master.svg`, die generierten Android-Dichten unter `android/app/src/main/res/mipmap-*`. Nach Änderungen an der SVG `npm run icons` und danach den Android-Build erneut ausführen. Die beiden Bilder aus `ArtWork/` werden beim Angular-Build als Bildschirmhintergründe für Hell und Dunkel nach `assets/backgrounds/` kopiert; die System-Einstellung folgt der Systemdarstellung. Sie füllen die App-Fläche ohne Verzerrung (`cover`), wobei auf anderen Seitenverhältnissen Bildränder abgeschnitten werden können. Getönte, weichgezeichnete Karten erhalten die Lesbarkeit vor den Bildern. Die warme Farbpalette nutzt Korallrot für SYS, Bernstein für DIA und Rosé für Puls; die Farben sind reine Unterscheidungshilfen und keine medizinische Bewertung.

### Sprache

Unter **Einstellungen → Darstellung → Sprache** stehen Deutsch (Standard), Englisch, Französisch, Italienisch, Spanisch und Tschechisch zur Auswahl. Die Auswahl wird lokal in Capacitor Preferences gespeichert und wirkt sofort auf Tabs, Seiten, Dialoge, Statusmeldungen, Diagrammbeschriftungen und PDF-Berichte. Datums- und Zahlenformate folgen der ausgewählten Sprache; zusätzlich ist ein ISO-Datumsformat wählbar. Der Bericht bettet eine lokale Unicode-Schrift (Noto Sans, SIL OFL 1.1) ein, damit auch tschechische Sonderzeichen und Notizen lesbar bleiben. Die statische Health-Connect-Datenschutzerklärung richtet sich nach der Systemsprache, weil sie außerhalb der App geöffnet wird. Gespeicherte Nutzernamen, Gerätenamen, Rohdiagnosedaten und eigene Notizen werden nicht übersetzt.

## Versionen und Datenschutz

Angular 22, Ionic 8, Capacitor 9, TypeScript 6, SQLite-Plugin 9, BLE-Plugin 9, Chart.js 4, Health-Plugin 9, pdf-lib 1.17, @pdf-lib/fontkit und lokal eingebundene Inter-Variable-Schrift. Ionic 9 hat kein `IonicModule` und ist daher für die vorgeschriebene NgModule-Architektur nicht geeignet. Kein Server, keine Telemetrie. Lokale Datenbank derzeit **nicht verschlüsselt**; Android-Backup deaktiviert. JSON/CSV/PDF-Export über die native Teilen-Funktion bewusst auslösen; Weitergabe persönlicher Gesundheitsdaten beachten. Die lokale Datenschutzerklärung steht unter `src/privacypolicy.html`.

## Einschränkungen und Hardwaretests

- BLE, Samsung Galaxy S25 Ultra, Health-Connect-Berechtigungen und Samsung-Health-Übernahme müssen mit realer Hardware geprüft werden.
- Protokoll nur anhand eines Pakets bestätigt; Pakete mit falscher Länge oder unplausiblen Zahlen werden verworfen und in der begrenzten Diagnose festgehalten. Andere 10-Byte-Pakete mit plausiblen Zahlen sind derzeit nicht sicher unterscheidbar. Kein dauerhaftes Hintergrund-Scanning.
- Health-Plugin ignoriert auf Android `metadata` und gibt beim Schreiben keine Health-Connect-ID zurück. Ein Absturz zwischen erfolgreichem Schreiben und lokalem Statusupdate kann deshalb einen Doppeleintrag erzeugen; stabile `clientRecordId` sind ohne erweiterte Bridge nicht möglich.
- JSON-Backup enthält Messungen, Geräte, Profile und Einstellungen (ohne aktivierte Health-Freigabe). Import validiert die Kerndaten, importiert SQLite-Daten in einer Transaktion und deaktiviert deren Health-Sync. Nicht alle optionalen Felder sind tiefgehend validiert.
- Datenbankmigration aktuell v1, keine verschlüsselte Speicherung; Tests zur nativen SQLite-Persistenz und zur BLE-Wiederverbindung mit mehreren physischen Geräten stehen aus.
- **iOS ist experimentell:** Das iOS-Projekt wurde unter Linux erstellt und mit `npx cap sync ios` geprüft, aber **nicht** in Xcode gebaut und **nicht** auf einem iPhone getestet. BLE-Verhalten, SQLite-Persistenz und UI auf iOS sind damit unbelegt. Health Connect/HealthKit ist auf iOS bewusst deaktiviert (siehe [iOS-Build mit Xcode](#ios-build-mit-xcode)).

Weitere Details: `ARCHITECTURE.md`, `BLUETOOTH_PROTOCOL.md`, `HEALTH_CONNECT.md`, `TASKS.md`.

## Veröffentlichung / Publishing

Die Android-App-ID ist `de.whilecoffee.bpressurenewgenmedicalsamico`. Ein Versions-Tag startet den GitHub-Workflow für die signierte APK. Vor dem ersten Play-Upload sind ein eigener sicher verwahrter Upload-Schlüssel, ein signiertes AAB, eine öffentlich erreichbare Datenschutzerklärung, Play-Console-Formulare (insbesondere Health-Apps/Health Connect und Datensicherheit), Store-Material und reale Gerätetests erforderlich. Einzelheiten zu GitHub, Google Play und F-Droid: [BUILD.md](BUILD.md).
