# Arbeitsstand

Quelle: `PROJECT_SPEC.md`. `[x]` bedeutet implementiert und geprüft; technische Einschränkungen werden unter „Offen“ festgehalten.

| Phase | Aufgabe | Status | Prüfung |
|---|---|---|---|
| 1 | Initialisierung und Abhängigkeiten | [x] | npm install, Build, TypeScript |
| 2 | NgModules und vier Tabs | [x] | Build, TypeScript; keine Standalone-Komponenten |
| 3 | Modelle und SQLite | [ ] | vier Tabellen/Indizes implementiert; nativer Persistenztest fehlt |
| 4 | Protokolldecoder und Tests | [x] | bestätigtes Paket, Länge, ByteOffset, Little Endian: Vitest |
| 5 | BLE-Automatik und Wiederverbindung | [ ] | Mehrgerät-/Disconnect-Mocktests bestehen; reale Hardwaretests fehlen |
| 6 | Live-Messung | [x] | Angular-Build; Hardwaredarstellung noch ungeprüft |
| 7 | Historie und Detail | [ ] | Listen/Tagesgruppen/Filter/Notiz/Löschen/manuell vorhanden; nativer UI-Test fehlt |
| 8 | Statistik und Diagramme | [ ] | Zeiträume/Kurven/Mittelwerte vorhanden; UI-Test fehlt |
| 9 | Einstellungen und Profile | [ ] | Persistenz/Profilzuordnung, Datums-Pipe und Erststart-Assistent vorhanden; nativer UI-Test fehlt |
| 10 | Health Connect | [ ] | Plugin/Adapter/Queue und manueller Blutdruckimport implementiert; native Lese-/Schreibberechtigungs-, Import-/Sync-Tests und stabile Schreib-Record-ID fehlen |
| 11 | Export, Backup und Diagnose | [ ] | CSV/JSON/Diagnose/SQLite-Importtransaktion vorhanden; native Export-/Importtests fehlen |
| 12 | Android-Build, Tests, Dokumentation | [ ] | Build/TypeScript/27 Tests, Capacitor-Sync/Gradle-Debug-Build nach UI-Aktualisierung erfolgreich; Hardwaretests ausstehend |

## Offen

- 27 Unit-Tests bestehen (Decoder, Duplikate, Statistik, BLE-Mehrgerät/Disconnect, Sync-Profiltrennung und Import-Rückschreibsperre, Health-Import, Activity/Refresh, parametrisierte SQLite-Repository-Abfragen, PDF und Internationalisierung). Native SQLite-Persistenz und reale BLE-Verbindungen sind nicht automatisiert.
- Android-Health-Plugin ignoriert Metadaten und liefert keine Record-ID; Absturz zwischen HC-Schreiben und lokalem Statusupdate kann Duplikate verursachen.
- SQLite ist derzeit nicht verschlüsselt. Migration v1→v2 für optionale Pulswerte und eindeutige importierte Health-Connect-IDs implementiert; mit SQLite im Speicher inklusive Altzeile/NULL-Puls/Unique-Index geprüft, native Migration noch nicht geprüft.
- Blutdruckimport: Nur letzte 30 Tage, nur auf Knopfdruck und nach separater Leseberechtigung/Profilwahl; keine Pulszuordnung, keine automatische Aktualisierung gelesener Daten. Eindeutige Quellen-ID und Import-Ausschluss aus der Schreibqueue in Tests geprüft. Native Health-Connect-Lesefunktion und Migration auf bestehendem Android-Datensatz ausstehend.
- Neun Pages bieten Pull-to-refresh mit Abschluss auch nach Fehlern; Daten werden beim Ionic-View-Eintritt neu geladen. Zentrale Ladeleiste oberhalb der Tabs und Status-Toasts für Refresh, Health-Import/-Sync, Export und Speichern; Sync zeigt Erfolgs-/Fehler-/Restzähler, Import den Datensatzfortschritt nach dem Einlesen. Browser-Navigation zur Health-Connect-Seite ohne Konsolenfehler geprüft; auf Android samt Safe-Area noch visuell zu prüfen. Die neue APK ist gebaut, aber nicht auf dem Telefon installiert.
- Keine echte Hardwarebestätigung von BLE und Health Connect; Android-Debug-APK darf nicht als hardwareverifiziert gelten.

## Erweiterung: UI, Icon und PDF (Dezember 2026)

- [x] Eigenes SVG-App-Icon und adaptive Android-/Legacy-Mipmap-Ressourcen generiert (`npm run icons`).
- [x] Dunkles Default-Theme mit hellen Texten, Akzenten, Glass-Karten, responsiven Übersichten und beibehaltenem Light-/Systemmodus.
- [x] Mehrseitiger A4-PDF-Bericht mit Kennzahlen, Filteranbindung, Datentabelle, optionalen Notizen, Seitenzahlen und rein lokalem Export.
- [x] Build, TypeScript und 21 Unit-Tests einschließlich PDF-Seitengröße/Paginierung geprüft; Browseransichten und PDF-Vorschau kontrolliert.
- [x] Finaler Produktionsbuild, TypeScript, 21 Tests, Capacitor-Sync und Android-Debug-Build erfolgreich.
- [ ] Die neue APK auf einem Gerät installieren und PDF-Freigabe/Lesbarkeit auf realer Hardware prüfen (`adb devices` zeigte beim Abschluss kein verbundenes Gerät).
- [x] Farbwelt auf warme Korall-, Rosé- und Bernsteintöne umgestellt; SYS/DIA/Puls sind in Karten, Historie, Diagrammen und PDF getrennt eingefärbt. Icon und Hell-/Systemmodus ebenfalls angepasst; Farben bedeuten keine medizinische Einstufung.
- [x] PDF um Vektor-Verlaufsdiagramm vor der Tabelle, Legende, getrennte Blutdruck-/Pulsskalen und das App-Icon im Kopf aller Seiten ergänzt; lange und einzelne Verläufe sowie Icon-Einbettung in Tests geprüft.
- [x] Sechs Laufzeitsprachen (de/en/fr/it/es/cs), lokal gespeicherte Sprachwahl, lokalisierte Seiten/Dialoge/Statusmeldungen/Datums- und Zahlenformate sowie Unicode-PDF-Berichte mit lokal eingebetteter Schrift implementiert. Tschechisches PDF mit Sonderzeichen visuell geprüft; Sprachwechsel und Persistenz im Browser getestet.
- [ ] Sprachwechsel, Dialogkontrast und PDF-Teilen auf realem Android-Gerät nach Installation der aktualisierten APK prüfen.

## Veröffentlichungsvorbereitung (Dezember 2026)

- [x] App-ID auf `de.whilecoffee.bpressurenewgenmedicalsamico` umgestellt; MIT-Lizenz/Urheberhinweis sowie zweisprachige Build- und Release-Anleitung hinzugefügt.
- [x] Release-Signatur nur mit extern bereitgestellten Upload-Schlüssel-Umgebungsvariablen konfiguriert; Schlüssel und generierte Dateien für Git ignoriert.
- [x] TypeScript, 21 Tests, Produktionsbuild, Capacitor-Sync und Android-Debug-Build nach Umstellung erfolgreich; Test-AAB mit kurzlebigem Testschlüssel gebaut und verworfen, ohne Schlüssel erwarteter Release-Abbruch. Kein echter Upload-Schlüssel oder einreichbares AAB vorhanden.
- [x] Vier datenschutzneutrale Screenshots der Browser-Oberfläche in mobiler Breite erstellt und im GitHub-README als Browser-Vorschau gekennzeichnet; zu kleine Tab-Leiste im Layout korrigiert.
- [x] Tab-Leiste nach der Layoutkorrektur erneut in Browser-Viewports 320×480, 320×650, 360×640, 430×930 und 873×1087 geprüft: vier Icons und Beschriftungen vollständig sichtbar; beim Scrollen der langen Einstellungen bleibt die Leiste am unteren Rand. Native Android-Systemleisten/Safe-Areas weiterhin ungeprüft.
- [x] Markennamen/Produktnamen und fehlende Verbindung zum Urheber zweisprachig und prominent im README und Lizenzhinweis klargestellt; BLE-Byteformat und Decoder-Grenzen im README dokumentiert.
- [x] README um Nutzeranleitung mit lokalem Pflichtprofil, expliziter Gerätezuordnung und optionalem Health-Connect-Datenweg zu Google Fit/Samsung Health ergänzt; Datenschutz, fehlenden eigenen Cloud-Upload und medizinische Grenzen/Haftungshinweis klar beschrieben.
- [x] Light-/Dark-Bilder aus `ArtWork/` als bildschirmfüllende, feste App-Hintergründe eingebunden; transparente Glassmorphism-Karten und Listen für Lesbarkeit angepasst, beide Themes im Browser visuell geprüft und README-Screenshots erneuert.
- [ ] Hintergründe inklusive Systemtheme, Querformat, langen Listen und Lesbarkeit auf realen Android-Geräten prüfen; Rechte für die Artwork-Veröffentlichung vor GitHub-/Play-Release klären.
- [ ] Vor öffentlichem GitHub-Push Repository-Inhalt auf Geheimnisse/Patientendaten prüfen und Veröffentlichungsrechte für verwendete Medien klären.
- [ ] Vor Play-Upload öffentlichen Datenschutz-Link, Health-App-/Datensicherheits-Erklärungen, Store-Material, signierten AAB-Build mit eigenem Schlüssel und reale Android-Hardwaretests abschließen; Play-Freigabe ist nicht geprüft.
- [x] Sichtbaren App-Namen auf „Blutdruck“ umgestellt (Capacitor-Konfiguration, Android-App-/Activity-Label, Browser-Titel und Monitor-Titel); App-ID unverändert. TypeScript, 27 Tests, Web-Build, Capacitor-Sync und Android-Debug-Build geprüft; APK-Label per `aapt` bestätigt. Debug-APK am 25.12.2026 per `adb install -r` erfolgreich auf SM-S938B aktualisiert, ohne App-Daten zu löschen.
- [x] GitHub-Workflow für signierte APKs aus versionierten Tags eingerichtet. TypeScript, 31 Tests, Web-Build, Capacitor-Sync, signierter Android-Release-Build und Prüfung des APK-Zertifikats lokal erfolgreich; ein abweichender Versions-Tag wurde abgelehnt. App-Signierschlüssel liegt außerhalb des Projekts.
- [x] Beide Signier-Secrets für GitHub Actions in `jduerr/Blutdruck` hinterlegt und per GitHub API geprüft.
- [x] Ersten [GitHub-Release `v0.1.0`](https://github.com/jduerr/Blutdruck/releases/tag/v0.1.0) per manuell gestartetem Release-Workflow veröffentlicht. TypeScript, 27 Tests, Web-Build, Capacitor-Sync und signierte APK erfolgreich; die öffentlich heruntergeladene APK wurde erneut gegen das erwartete Zertifikat geprüft.
- [ ] Google Play und F-Droid sind als mögliche Vertriebswege dokumentiert; kein Store-Upload und kein reproduzierbarer F-Droid-Build geprüft.

## Erweiterung: iOS-Unterstützung (Dezember 2026)

- [x] Capacitor-iOS-Platform hinzugefügt (`@capacitor/ios`, `npx cap add ios`); alle sieben Plugins (Bluetooth-Le, SQLite, App, Filesystem, Preferences, Share, Health) wurden ohne CocoaPods über Swift Package Manager registriert.
- [x] iOS-Projekt konfiguriert: `NSBluetoothAlwaysUsageDescription` und `UIRequiredDeviceCapabilities` arm64 in `Info.plist`; Bundle-ID identisch zur Android-App-ID; `npm run icons` rendert zusätzlich ein 1024×1024-iOS-App-Icon (RGB ohne Alpha, eckige Vollfläche) mit plattformunabhängigem PNG-Encoder im Skript.
- [x] `HealthConnectAdapter` absichtlich auf Android beschränkt (`Capacitor.getPlatform()`-Prüfung in allen Methoden): auf iOS meldet er „nicht verfügbar“, statt ungetestete HealthKit-Aufrufe auszulösen; HealthKit ist nicht implementiert und wird nicht behauptet. SQLite-Fehlertexte nennen jetzt Android und iOS.
- [x] TypeScript, 31 Unit-Tests, Produktionsbuild und `npx cap sync ios` erfolgreich auf Linux geprüft.
- [x] README und BUILD.md um zweisprachige Xcode/iOS-Bauanleitung ergänzt; ARCHITECTURE.md aktualisiert.
- [ ] iOS-Build in Xcode und Laufzeit auf einem echten iPhone (BLE-Scan, SQLite, UI) sind **nicht geprüft** — auf diesem Rechner (Linux) nicht möglich; iOS gilt daher als experimentell, bis selbst gebaut und getestet wurde.

## Erweiterung: Erststart-Assistent

- [x] Zweistufiger Assistent legt beim ersten Android-Start ohne vorhandene Profile ein lokales Standardprofil an. Das README beschreibt die Einrichtung; der Hinweis zur früheren App-ID ist entfernt.
- [x] TypeScript, Produktionsbuild, 31 Tests, Capacitor-Sync und Android-Debug-Build erfolgreich. Mobile Browserprüfung mit simulierter Android-Bridge: Pflichtfeld, Wiederholen nach Speicherfehler, Wechsel zur Messansicht und erneuter Start geprüft.
- [ ] Assistent bei frischer Installation auf realem Android-Gerät prüfen.

## Patch v0.2.1: Messungsdetail

- [x] Asynchron geladenen Datensatz der Detailseite als Angular-Signal bereitgestellt, damit die Ansicht beim ersten Öffnen aktualisiert wird, ohne Pull-to-refresh.
- [x] Regressionstest für erstes und erneutes Betreten der Detailseite ergänzt; TypeScript, 32 Unit-Tests, Produktionsbuild, Android-/iOS-Capacitor-Sync und Android-Debug-Build bestehen.
- [ ] Anzeige auf einem realen Android-/iOS-Gerät nach Installation prüfen; der Test simuliert den asynchronen Repository-Aufruf, nicht die native SQLite-Bridge.

## Erweiterung: Messungsdetail gestalten

- [x] Detailseite an die vorhandene App-Gestaltung angepasst: farblich getrennte SYS-/DIA-/Puls-Werte, lesbare Kontextkarte für Profil/Gerät/Quelle, eigene Notizkarte und ausklappbare Rohdaten/Sync-Diagnose statt fortlaufender Datenbankfelder. Keine medizinische Einstufung ergänzt.
- [x] Profilnamen aus dem lokalen Repository angezeigt (bei fehlendem Profilnamen die vorhandene ID, bei fehlender Zuordnung „Nicht zugeordnet“); Lade-, Nicht-gefunden- und Fehlerzustände ergänzt. Neue Texte in allen sechs App-Sprachen hinterlegt.
- [x] TypeScript, 33 Unit-Tests, Produktionsbuild, Android-Capacitor-Sync und Android-Debug-Build erfolgreich.
- [ ] Layout und Notizfunktion auf realem Gerät prüfen; der Debug-Build mit der neuen Detailansicht wurde am 26.12. per `adb install -r` installiert, eine visuelle Rückmeldung steht noch aus.

## Health-Connect-Import: Übersprungene Einträge nachvollziehbar machen

- [x] Importzähler nach eigenen, bereits importierten und ungültigen Health-Connect-Records getrennt; die Oberfläche zeigt nur aggregierte Zahlen, keine persönlichen Werte oder Quellen-IDs. Ein Test prüft den Import eines externen Blutdruck-Records neben einem bereits importierten und einem eigenen Record.
- [x] TypeScript, 34 Unit-Tests, Produktionsbuild, Android-Capacitor-Sync und Android-Debug-Build geprüft.
- [ ] Die Ursache für „Importiert: 0 · übersprungen: 7“ lässt sich ohne die neuen Zähler auf dem realen Gerät nicht sicher bestimmen. Der Debug-Build mit Aufschlüsselung wurde am 26.12. installiert; ein erneuter Import und die Rückmeldung zu den Zählern stehen aus.

## Erweiterung: 7-Tage-Heimmittel als Orientierung

- [x] Nach ausdrücklicher Nutzerfreigabe `PROJECT_SPEC.md` um eine eng begrenzte, quellenbasierte Orientierung ergänzt: NVL Hypertonie, Kapitel 3, Heimmittel-Referenz 135/85 mmHg. Keine Einordnung einzelner Messungen, keine Diagnose oder Therapieempfehlung.
- [x] `HomeBloodPressureService` berechnet pro zugeordnetem Profil aus BLE-Werten nur dann ein Mittel, wenn an sieben aufeinanderfolgenden Kalendertagen jeweils mindestens zwei Morgen- und zwei Abendwerte vorliegen; keine Mischung von Profilen, manuellen oder importierten Werten.
- [x] Auswertung zeigt den Chip „Ab/Unter 135/85“ samt Zeitraum, Bedingungen und Quelle nur bei ausgewähltem Profil; `ReportService` fügt für geeignete Profile eine Orientierungsseite zum PDF hinzu. Kein Wert wird persistiert oder an Health Connect gesendet.
- [x] TypeScript, 38 Unit-Tests, Produktionsbuild, Android-Capacitor-Sync und Android-Debug-Build bestanden. Text und gerenderte PDF-Seite mit synthetischer 7-Tage-Messreihe geprüft.
- [ ] Messbedingungen und BLE-Werte sind nicht medizinisch verifiziert; Anzeige auf Android/iOS und PDF-Ansicht auf realem Gerät noch prüfen. Das Telefon war am 26.12. beim Installationsversuch nicht mehr über ADB erreichbar; kein neuer Build auf dem Gerät installiert.

## Erweiterung: MedM-BP-CSV lokal importieren

- [x] Vom Nutzer bereitgestellte MedM-BP-CSV nur lokal auf Header, Kodierung und Feldformate geprüft; Datei und persönliche Messwerte nicht in das Repository oder synthetische Tests übernommen.
- [x] Separater Import unter Einstellungen mit expliziter Profilwahl, Vorschau/Bestätigung, Validierung aller Zeilen, SQLite-Transaktion und deterministischer Deduplizierung. MedM-Quelle und Metadaten werden kenntlich; externe Messungen bleiben aus Health-Connect-Export und BLE-Heimmittel-Orientierung ausgeschlossen.
- [x] TypeScript, 43 Unit-Tests, Produktionsbuild, Android-Capacitor-Sync und Android-Debug-Build bestanden; `git diff --check` geprüft. Die acht Zeilen der bereitgestellten Datei wurden ausschließlich lokal auf das erwartete Format und technische Wertebereiche geprüft, ohne persönliche Werte zu protokollieren.
- [ ] Auswahl und Import der Originaldatei sowie Historie/Export auf einem realen Android-Gerät prüfen; noch kein Gerätetest des MedM-Imports.
