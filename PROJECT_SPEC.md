# Projekt: Samico BP Monitor

Du bist ein erfahrener Senior-Softwareentwickler für Ionic,
Angular, TypeScript, Capacitor und Bluetooth Low Energy.

Entwickle eine vollständige, funktionsfähige Android-App zur
automatischen Übernahme, Speicherung und Auswertung von
Blutdruckmessungen von SAMICO-Bluetooth-Blutdruckmessgeräten.

Arbeite selbstständig im aktuellen Projektverzeichnis.
Erstelle alle erforderlichen Dateien und installiere die
benötigten Abhängigkeiten.

Erstelle keine reine Demonstrationsanwendung.
Implementiere die tatsächliche Bluetooth-Kommunikation.

# 1. Technologiestack

Verbindliche Vorgaben:

- Ionic Framework mit Angular
- Angular mit klassischen NgModules
- TypeScript mit strict mode
- Capacitor für Android
- SCSS
- RxJS
- SQLite für lokale Datenspeicherung
- Chart.js für Diagramme
- Android Health Connect
- @capacitor-community/bluetooth-le
- @capacitor-community/sqlite
- @capacitor/preferences
- @capacitor/app

Verwende aktuelle, miteinander kompatible stabile Versionen.
Prüfe vor der Installation die Peer Dependencies.

Verwende keine experimentellen Versionen.

Zielplattform:
Samsung Galaxy S25 Ultra mit aktuellem Android.

# 2. WICHTIGE ANGULAR-ARCHITEKTUR

Verwende ausschließlich die klassische Angular-Modularchitektur.

Keine Standalone Components.
Keine Standalone Pages.
Keine Standalone Pipes.
Keine Standalone Directives.
Kein bootstrapApplication().
Kein app.config.ts als Bootstrap-Konfiguration.

Alle Components, Pages, Pipes und Directives müssen explizit
standalone: false verwenden.

Beispiel:

@Component({
  selector: 'app-monitor',
  templateUrl: './monitor.page.html',
  styleUrls: ['./monitor.page.scss'],
  standalone: false
})
export class MonitorPage {}

Verwende:

- AppModule
- AppRoutingModule
- TabsPageModule
- TabsPageRoutingModule
- separate NgModules für jede Page
- separate RoutingModule für jede Page
- Lazy Loading mit loadChildren
- IonicModule.forRoot()
- IonicModule
- CommonModule
- FormsModule
- ReactiveFormsModule
- SharedModule
- CoreModule
- Services mit providedIn: 'root'

Bootstrap über:

platformBrowserDynamic().bootstrapModule(AppModule)

Konfiguriere angular.json so, dass neu generierte Components,
Directives und Pipes standardmäßig standalone: false verwenden.

Falls das Ionic-Starttemplate Standalone Components enthält,
konvertiere es vollständig auf NgModules.

Keine Geschäftslogik direkt in den Pages.
Keine Inline-Templates.
Keine Inline-Styles.
Keine Verwendung von any, sofern technisch vermeidbar.

Die gesamte Anwendungslogik ist in TypeScript umzusetzen.

Keine selbst geschriebene Kotlin-Anwendung.
Native Funktionen über Capacitor-Plugins anbinden.

# 3. App-Name und Design

App-Name: Samico BP Monitor
Application-ID: de.whilecoffee.bpressurenewgenmedicalsamico (aktualisiert für die geplante Play-Veröffentlichung; nicht kompatibel als Update der früheren Debug-App)

Sprache: Deutsch

Erstelle eine moderne, übersichtliche, professionelle Oberfläche
im Stil einer hochwertigen Gesundheits-App.

Design:

- Heller und dunkler Modus
- Automatische Übernahme des Systemthemes
- Türkis und Blau als Akzentfarben
- Gut lesbare große Messwerte
- Abgerundete Karten
- Dezente Schatten
- Ionicons
- Responsive Darstellung
- Unterstützung von Android Safe Areas
- Unterstützung von Edge-to-Edge
- Keine überladenen Ansichten
- Große Touch-Flächen
- Barrierearme Kontraste

Verwende eine feste untere Navigation mit vier Tabs.

Tab 1: Messung
Icon: pulse-outline

Tab 2: Historie
Icon: time-outline

Tab 3: Auswertung
Icon: stats-chart-outline

Tab 4: Einstellungen
Icon: settings-outline

# 4. Bluetooth-Protokoll

Das Bluetooth-Protokoll wurde bereits teilweise durch
Untersuchung eines realen Messgerätes ermittelt.

Hersteller/Vertrieb:
Newgen Medicals / Pearl

Modell:
GRA-14924-919

Bluetooth-Gerätename:
SAMICO BP

Bluetooth Low Energy (BLE)

Das Gerät verwendet einen proprietären GATT-Service.

Verwende folgende UUIDs:

SERVICE_UUID:
0000fff0-0000-1000-8000-00805f9b34fb

CHARACTERISTIC_FFF1:
0000fff1-0000-1000-8000-00805f9b34fb
Properties: READ, WRITE

CHARACTERISTIC_FFF2:
0000fff2-0000-1000-8000-00805f9b34fb
Properties: READ

CHARACTERISTIC_FFF3:
0000fff3-0000-1000-8000-00805f9b34fb
Properties: READ, WRITE

CHARACTERISTIC_FFF4:
0000fff4-0000-1000-8000-00805f9b34fb
Properties: NOTIFY

CHARACTERISTIC_FFF5:
0000fff5-0000-1000-8000-00805f9b34fb
Properties: READ

CCCD:
00002902-0000-1000-8000-00805f9b34fb

Battery Service:
0000180f-0000-1000-8000-00805f9b34fb

Battery Level:
00002a19-0000-1000-8000-00805f9b34fb

Device Information:
0000180a-0000-1000-8000-00805f9b34fb

Die Messwerte werden über Notifications der Characteristic
FFF4 übertragen.

Es wurde bereits eine erfolgreiche Übertragung ohne vorheriges
Bonding mit nRF Connect durchgeführt.

Keine unbekannten Befehle an FFF1 oder FFF3 senden.

Für den Empfang die startNotifications-Funktion des
Capacitor-Bluetooth-Plugins verwenden.

# 5. Bereits verifiziertes Datenpaket

Folgendes Datenpaket wurde von einem realen Messgerät empfangen:

0C-00-94-00-58-00-00-00-4C-00

Die Anzeige auf dem Messgerät lautete:

Systolisch: 148 mmHg
Diastolisch: 88 mmHg
Puls: 76 bpm

Diese Übereinstimmung wurde vom Benutzer bestätigt.

Bisher ermitteltes Paketformat:

Offset 0-1:
Unbekannte Kennung oder Status

Offset 2-3:
Systolischer Blutdruck, UInt16 Little Endian

Offset 4-5:
Diastolischer Blutdruck, UInt16 Little Endian

Offset 6-7:
Unbekannter Wert

Offset 8-9:
Puls, UInt16 Little Endian

Beobachtete Paketlänge: 10 Byte.

Implementiere einen separaten SamicoProtocolService.

Beispiel für die Dekodierung:

export interface SamicoMeasurement {
  systolic: number;
  diastolic: number;
  pulse: number;
  header: number;
  unknown: number;
  rawHex: string;
}

export function decodeSamico(
  data: DataView
): SamicoMeasurement | null {

  if (data.byteLength !== 10) {
    return null;
  }

  const bytes = new Uint8Array(
    data.buffer,
    data.byteOffset,
    data.byteLength
  );

  const rawHex = Array.from(bytes)
    .map(value =>
      value.toString(16).padStart(2, '0').toUpperCase()
    )
    .join('-');

  return {
    header: data.getUint16(0, true),
    systolic: data.getUint16(2, true),
    diastolic: data.getUint16(4, true),
    unknown: data.getUint16(6, true),
    pulse: data.getUint16(8, true),
    rawHex
  };
}

Das Paketformat wurde bisher anhand einer einzigen
realen Messung bestätigt.

Behandle es deshalb als vorläufiges Protokoll.

Speichere die Rohdaten zur späteren Überprüfung.

Erfinde keine Bedeutung für bislang unbekannte Bytes.

Prüfe die Paketlänge und technische Plausibilität.

Unbekannte Pakete separat im Diagnosebereich anzeigen.

Aus einzelnen BLE-Paketen keine medizinischen Bewertungen oder Diagnosen ableiten. Die ausdrücklich freigegebene Orientierung aus einem vollständigen 7-Tage-Heimmittel ist separat in Abschnitt 8 geregelt.

# 6. Tab 1 – Messung und automatische Verbindung

Die Startseite ist der zentrale Bluetooth-Monitor.

Beim Start der App nach erteilten Berechtigungen automatisch:

1. Bluetooth initialisieren.
2. Bluetooth-Verfügbarkeit überprüfen.
3. Erforderliche Android-Berechtigungen prüfen.
4. BLE-Scan starten.
5. Alle passenden SAMICO-BP-Geräte erkennen.
6. Automatisch verbinden.
7. GATT-Services überprüfen.
8. Notifications für FFF4 aktivieren.
9. Auf Messdaten warten.
10. Messdaten dekodieren.
11. Messdaten lokal speichern.
12. Oberfläche sofort aktualisieren.
13. Bei aktivierter Synchronisierung Health Connect aktualisieren.
14. Nach einem Verbindungsabbruch automatisch erneut suchen.

Verwende BleClient.requestLEScan() für den automatischen Scan.
Keinen manuellen Geräteauswahldialog bei jeder Verbindung.

Erkenne Geräte anhand von:

- Bluetooth-Name SAMICO BP
- Namensvarianten mit Präfix SAMICO BP
- bereits bekannten Geräte-IDs
- Verifikation des Services FFF0 und der Characteristic FFF4

Verlasse dich nicht ausschließlich auf eine fest codierte
MAC-Adresse.

Verlasse dich ebenfalls nicht ausschließlich auf die
Service-UUID FFF0, da andere Geräte diesen Service verwenden.

Beachte, dass die Service-UUID möglicherweise nicht im
Advertising enthalten ist.

Unterstütze mehrere SAMICO-Blutdruckmessgeräte.

Verwalte Verbindungsstatus und Notifications separat
für jedes Gerät.

Verhindere parallele Verbindungsversuche zum selben Gerät.

Implementiere:

- Automatische Wiederverbindung
- Kontrollierte Scan-Intervalle
- Exponential Backoff bei Fehlern
- Connection Timeout
- Behandlung von Bluetooth-Deaktivierung
- Behandlung von Berechtigungsfehlern
- Behandlung von Disconnects
- Bereinigung von Notification-Subscriptions
- Erneute Initialisierung bei Android-App-Resume
- Vermeidung mehrfach registrierter Listener
- Schutz vor doppelten Messwerten
- Optionale Anzeige des Batteriestands

Der Bluetooth-Service muss unabhängig vom aktuell
angezeigten Tab weiterarbeiten.

Die automatische Überwachung im Vordergrund ist Pflicht.

Hintergrundbetrieb nur implementieren, wenn die ausgewählten
Plugins die aktuellen Android-Anforderungen zuverlässig
unterstützen. Keine dauerhafte Hintergrundfunktion vortäuschen.

Darstellung der Startseite:

Oben eine Statuskarte mit:

- Bluetooth-Status
- Verbindungsstatus
- Gerätename
- Batteriestand, sofern verfügbar
- Zeitpunkt der letzten Messung

Mögliche Statusanzeigen:

- Bluetooth ausgeschaltet
- Berechtigung erforderlich
- Suche nach Messgerät
- Gerät gefunden
- Verbinde
- Verbunden
- Warte auf Messung
- Messung empfangen
- Verbindung getrennt
- Erneuter Verbindungsversuch

Darunter eine große Messwertkarte mit:

SYS             DIA             PULS
148             88              76
mmHg            mmHg            /min

Die Zahlen hier sind ausschließlich Layout-Beispiele.
Keine erfundenen Messwerte im Produktivbetrieb anzeigen.

Zusätzlich:

- Datum und Uhrzeit
- Gerätebezeichnung
- Letzte drei Messungen
- Button "Erneut suchen"
- Button "Automatik pausieren"
- Button "Details"

Bei erfolgreichem Empfang eine dezente Animation
und eine kurze Toast-Meldung anzeigen.

# 7. Tab 2 – Historie

Zeige alle gespeicherten Messungen absteigend nach Datum
und Uhrzeit an.

Gruppiere nach Tagen.

Jeder Eintrag enthält:

- Datum
- Uhrzeit
- Systolischer Wert
- Diastolischer Wert
- Puls
- Gerätename
- Benutzerprofil
- Synchronisationsstatus
- Optional eine Notiz

Funktionen:

- Detailansicht
- Notizen bearbeiten
- Einzelne Messung löschen mit Bestätigung
- Filter nach Datum
- Filter nach Gerät
- Filter nach Benutzerprofil
- Filter nach Synchronisationsstatus
- CSV-Export
- Manuelle Erfassung von Messwerten
- Paging oder Infinite Scroll

Detailansicht zusätzlich mit:

- Bluetooth-Geräte-ID
- Empfangszeitpunkt
- Rohdaten als Hex-String
- Unbekannte Protokollfelder
- Datenquelle BLE oder manuell
- Health-Connect-Status

Kennzeichne manuell eingegebene Messungen eindeutig.

# 8. Tab 3 – Auswertung und Durchschnitt

Erstelle eine übersichtliche Statistikseite.

Folgende Zeiträume müssen auswählbar sein:

- Letzte 3 Messungen
- Letzte 5 Messungen
- Letzte 10 Messungen
- Heute
- Letzte 7 Tage
- Letzte 14 Tage
- Letzte 30 Tage
- Letzte 90 Tage
- Gesamter Zeitraum
- Benutzerdefinierter Zeitraum

Standardauswahl: letzte 3 Messungen.

Zeige getrennt für SYS, DIA und Puls:

- Arithmetischer Mittelwert
- Minimum
- Maximum
- Anzahl der Messungen

Berechne intern mit voller Genauigkeit.
Anzeige der Durchschnittswerte mit einer Nachkommastelle.

Diagramme mit Chart.js:

- Liniendiagramm für systolischen und diastolischen Blutdruck
- Separates Liniendiagramm für Puls
- X-Achse mit Datum und Uhrzeit
- Interaktive Tooltips
- Legende
- Anpassung an Dark Mode
- Responsive Darstellung

Zusätzlich:

- Durchschnitt morgens
- Durchschnitt abends
- Filter nach Gerät
- Filter nach Benutzerprofil

Alle Berechnungen lokal durchführen.

Bei fehlenden Messwerten sinnvolle leere Zustände anzeigen.

Keine medizinischen Diagnosen oder Therapieempfehlungen.

## Orientierende Einordnung von Heimmittelwerten (ausdrücklich freigegebene Erweiterung)

Quelle: [Nationale VersorgungsLeitlinie Hypertonie, Version 1 (2023), Kapitel 3, Tabelle 4](https://www.nvl-programm.de/themen/hypertonie/version-1/kapitel-3). Für Heimblutdruckmessungen nennt sie den Mittelwert über sieben Tage (morgens und abends je zweimal) und einen Cut-off von **135/85 mmHg**. Praxiswerte haben andere Grenzen. Die App kann Ruhe, Haltung, Messabstand und Gerätegenauigkeit nicht nachweisen; das BLE-Paketformat wurde erst anhand einer realen Messung bestätigt.

- Nur die sieben aufeinanderfolgenden Kalendertage bis zur letzten BLE-Messung mit mindestens zwei BLE-Werten morgens (vor 12 Uhr) und zwei abends (ab 18 Uhr) **pro Tag**, ausschließlich innerhalb eines ausdrücklich ausgewählten Profils. Manuelle, aus Health Connect importierte und unzugeordnete Messungen zählen nicht. Zwischenzeitliche Messungen zählen nicht zum Heimmittel. Im PDF werden geeignete Profile getrennt ausgewertet.
- Mittelwert aus den eingeschlossenen SYS- und DIA-Werten getrennt berechnen. Ab **135 systolisch oder 85 diastolisch** lediglich „Ab 135/85“, andernfalls „Unter 135/85“ als **Orientierung** anzeigen; keine Diagnosenamen, Niedrig-/Schweregrade, Therapiehinweise, Warn- oder Entwarnsignale aus Einzelmessungen ableiten.
- Bei unvollständiger Erhebung keine Einordnung zeigen. Die Bedingung, die Quelle und „keine Diagnose“ stets gut sichtbar erklären. Keine persistierte medizinische Klassifikation; Anzeige und PDF berechnen dieselbe Orientierung aus lokalen Rohwerten. Kein Einfluss auf Health Connect.

# 9. Tab 4 – Einstellungen

Unterteile die Einstellungen in folgende Gruppen.

## Bluetooth

- Automatische Verbindung aktivieren/deaktivieren
- Automatische Wiederverbindung
- Scan-Intervall
- Alle kompatiblen SAMICO-Geräte zulassen
- Nur bekannte Geräte zulassen
- Liste bekannter Geräte
- Geräte umbenennen
- Geräte entfernen
- Geräte einem Benutzerprofil zuordnen
- Verbindung testen
- Bluetooth-Diagnose

## Benutzerprofile

Unterstütze mehrere lokale Benutzerprofile.

- Beim ersten Android-Start ohne vorhandene Profile führt ein Assistent durch die Erstellung eines lokalen Standardprofils. Nach Abschluss erscheint er nicht erneut.
- Profil anlegen
- Profil bearbeiten
- Profil auswählen
- Profil löschen mit Bestätigung
- Standardprofil auswählen
- Geräte einem Profil zuordnen

Das bisher bekannte Bluetooth-Paket enthält keine
bestätigte Benutzeridentifikation.

Erfinde keine automatische Benutzererkennung.

Bei unbekannter Profilzuordnung die Messung lokal als
nicht zugeordnet speichern oder eine Auswahl anbieten.

Nicht zugeordnete Messungen niemals automatisch an
Health Connect übertragen.

## Darstellung

- Hell
- Dunkel
- System
- Standardzeitraum für Statistik
- Datumsformat
- 24-Stunden-Uhrzeit

## Datenverwaltung

- CSV-Export
- JSON-Backup
- JSON-Import mit Validierung
- MedM-BP-CSV-Import (UTF-8/BOM, `Datum,Zeit,Sys,Dia,Puls,Position,Arm,Quelle`) mit ausdrücklicher Zielprofilwahl und Bestätigung vor dem Speichern. Lokale Datums-/Uhrzeit ohne mitgelieferte Zeitzone als lokale Telefonzeit interpretieren; technisch ungültige Zeilen zurückweisen, wiederholte identische Quellzeilen nicht erneut anlegen. Quelle als `medm` kenntlich machen, Position/Arm/MedM-Quelle übernehmen. MedM-Importe nicht an Health Connect senden und nicht für die 7-Tage-BLE-Heimmittel-Orientierung verwenden; keine persönlichen Beispielwerte in Repository oder Tests.
- Datenbank zurücksetzen mit Sicherheitsabfrage
- Anzahl gespeicherter Messungen
- Speicherverbrauch

## Diagnose

Erstelle eine Diagnoseansicht mit:

- Bluetooth-Status
- Erkannten Geräten
- GATT-Services
- Characteristics
- Verbindungsereignissen
- Empfangenen Hex-Paketen
- Dekodierten Werten
- Zeitstempeln
- Fehlermeldungen
- Log kopieren
- Log löschen

Diagnoseprotokolle lokal und begrenzt speichern.

# 10. Synchronisation mit Samsung Health

Verwende Android Health Connect als Schnittstelle
zu Samsung Health.

Implementiere einen eigenständigen HealthConnectService.

Prüfe verfügbare Capacitor-Plugins anhand ihrer tatsächlichen
Dokumentation und ihres Quellcodes.

Prüfe insbesondere:

- @capgo/capacitor-health
- @ubie-oss/capacitor-health-connect
- andere gepflegte kompatible Capacitor-Plugins

Wähle ein Plugin nur dann aus, wenn folgende Funktionen
tatsächlich unterstützt werden:

- Health Connect availability
- Berechtigungsabfrage
- Schreiben von BloodPressureRecord
- Schreiben von HeartRateRecord
- Fehlerbehandlung

Keine Plugin-Methoden erfinden.

Falls kein geeignetes Plugin existiert, dokumentiere
die fehlenden Funktionen und kapsle sie hinter einem
typisierten Adapter.

Verwende bei Bedarf eine minimale native Capacitor-Bridge
in Java, sofern dies technisch erforderlich ist.
Kein eigener Kotlin-Code.
Die Geschäftslogik bleibt vollständig in TypeScript.

Health Connect muss folgende Daten erhalten:

- Systolischer Blutdruck in mmHg
- Diastolischer Blutdruck in mmHg
- Puls in Schlägen pro Minute
- Zeitstempel
- Zeitzone
- Eindeutige Datensatz-ID
- Geräteinformationen, sofern unterstützt

Implementiere:

- Health Connect verfügbar/nicht verfügbar
- Berechtigungen anfordern
- Berechtigungen überprüfen
- Automatische Synchronisierung ein/aus
- Manuelle Synchronisierung
- Letzter Synchronisationszeitpunkt
- Anzahl noch nicht synchronisierter Messungen
- Wiederholung fehlgeschlagener Synchronisationen
- Synchronisationsprotokoll
- Schutz vor doppelten Einträgen
- Getrennter Status für Blutdruck und Puls

Verwende stabile clientRecordIds, sofern von der
Schnittstelle unterstützt.

Standardmäßig ist die Synchronisierung deaktiviert.

Der Nutzer muss ausdrücklich ein persönliches Profil für
die Synchronisation auswählen.

Übertrage ausschließlich Messwerte dieses Profils.

Unterstütze zunächst eine unidirektionale Synchronisation
von der eigenen App zu Health Connect.

Zeige eine verständliche Anleitung zur Freigabe der
Daten in Samsung Health und Health Connect an.

Unterscheide zwischen erfolgreichem Schreiben in
Health Connect und der tatsächlichen Anzeige in
Samsung Health.

Behaupte keine erfolgreiche Samsung-Health-Synchronisation,
wenn nur der Health-Connect-Schreibvorgang bestätigt wurde.

# 11. Datenbank

Verwende SQLite als dauerhaften lokalen Speicher.

Erstelle mindestens folgende Tabellen:

measurements
devices
profiles
sync_queue

Tabelle measurements:

- id TEXT PRIMARY KEY
- timestamp INTEGER NOT NULL
- receivedAt INTEGER NOT NULL
- timezoneOffset INTEGER
- systolic INTEGER NOT NULL
- diastolic INTEGER NOT NULL
- pulse INTEGER NOT NULL
- deviceId TEXT
- deviceName TEXT
- profileId TEXT
- rawHex TEXT
- header INTEGER
- unknownValue INTEGER
- source TEXT
- note TEXT
- bloodPressureSyncStatus TEXT
- heartRateSyncStatus TEXT
- healthConnectBloodPressureId TEXT
- healthConnectHeartRateId TEXT
- createdAt INTEGER
- updatedAt INTEGER

Verwende UUIDs für lokale Datensatz-IDs.

Erstelle Indizes für:

- timestamp
- deviceId
- profileId
- Synchronisationsstatus

Implementiere versionierte Datenbankmigrationen.

Verwende parametrisierte SQL-Abfragen.

Private Gesundheitsdaten dürfen nicht in öffentliche
Logdateien geschrieben werden.

Keine Cloud-Datenbank.
Kein eigener Server.
Keine Werbung.
Keine Analytics.
Keine Telemetrie.

Bevorzuge verschlüsselte lokale Speicherung mit sicherer
Schlüsselablage, soweit das SQLite-Plugin dies unterstützt.

# 12. Duplikaterkennung

SAMICO-Geräte können möglicherweise dasselbe Paket
mehrfach übertragen.

Verhindere doppelte Speicherung identischer Notifications.

Berücksichtige:

- Geräte-ID
- Rohdaten
- Zeitfenster
- Verbindungssitzung

Verwende ein kurzes konfigurierbares Zeitfenster.

Zwei tatsächlich unterschiedliche Messungen mit identischen
Blutdruckwerten müssen weiterhin gespeichert werden können.

Dokumentiere die Grenzen der Duplikaterkennung, solange
keine eindeutige Messungs-ID im Protokoll bekannt ist.

# 13. Projektstruktur

Orientiere dich an folgender Struktur:

src/app/
  app.module.ts
  app-routing.module.ts
  app.component.ts
  app.component.html
  app.component.scss

  core/
    core.module.ts

    models/
      measurement.model.ts
      device.model.ts
      profile.model.ts
      settings.model.ts
      bluetooth-state.model.ts
      sync-status.model.ts

    services/
      bluetooth.service.ts
      samico-protocol.service.ts
      measurement.service.ts
      database.service.ts
      device.service.ts
      profile.service.ts
      statistics.service.ts
      settings.service.ts
      health-connect.service.ts
      sync.service.ts
      export.service.ts
      diagnostic.service.ts

    adapters/
      bluetooth-adapter.ts
      health-connect-adapter.ts

    constants/
      bluetooth.constants.ts

    repositories/
      measurement.repository.ts
      device.repository.ts
      profile.repository.ts

  shared/
    shared.module.ts

    components/
      measurement-card/
      bluetooth-status/
      measurement-list/
      statistics-card/
      blood-pressure-chart/
      pulse-chart/
      empty-state/

    pipes/
      measurement-date.pipe.ts

  tabs/
    tabs.page.ts
    tabs.page.html
    tabs.page.scss
    tabs.module.ts
    tabs-routing.module.ts

  pages/
    monitor/
    history/
    statistics/
    settings/
    measurement-detail/
    device-management/
    profile-management/
    diagnostics/
    health-connect/

Jede Page benötigt:

- *.page.ts
- *.page.html
- *.page.scss
- *.module.ts
- *-routing.module.ts

# 14. Android-Konfiguration

Erstelle und konfiguriere das Capacitor-Android-Projekt.

Berücksichtige die jeweils erforderlichen Berechtigungen:

- BLUETOOTH_SCAN
- BLUETOOTH_CONNECT
- Legacy-Bluetooth-Berechtigungen für ältere Android-Versionen
- Standortberechtigungen nur wenn tatsächlich erforderlich
- Health Connect WRITE_BLOOD_PRESSURE
- Health Connect WRITE_HEART_RATE

Beachte die aktuellen Android- und Health-Connect-Anforderungen
für Manifest, Laufzeitberechtigungen und Datenschutzerklärung.

Keine unnötigen Berechtigungen anfordern.

Prüfe die Kompatibilität aller nativen Plugins mit der
verwendeten Capacitor-Version.

# 15. Testmodus und Unit-Tests

Implementiere einen separaten Testmodus für die Entwicklung
im Browser ohne physisches Bluetooth-Gerät.

Der Testmodus darf nur in Entwicklungsbuilds aktivierbar sein.

Er muss deutlich als Simulation gekennzeichnet sein.

Simulierte Messwerte dürfen niemals in Health Connect oder
die produktive Messwertdatenbank gelangen.

Implementiere automatisierte Tests für:

1. Dekodierung des realen Messpakets

Input:
0C-00-94-00-58-00-00-00-4C-00

Erwartung:
systolic = 148
diastolic = 88
pulse = 76

2. Falsche Paketlänge

3. Leeres Paket

4. Little-Endian-Dekodierung

5. DataView mit ByteOffset

6. Duplikaterkennung

7. Durchschnittsberechnung

8. Zeitraumfilter

9. Automatische Wiederverbindung

10. Mehrere Bluetooth-Geräte

11. Health-Connect-Synchronisationswarteschlange

12. Verhinderung profilübergreifender Synchronisierung

13. Bluetooth-Abbruch während einer Messung

14. Speicherung und erneutes Laden der Messungen

# 16. Dokumentation

Erstelle folgende Dokumentationsdateien:

README.md
ARCHITECTURE.md
BLUETOOTH_PROTOCOL.md
HEALTH_CONNECT.md
TASKS.md
AGENTS.md

Dokumentiere:

- Installation
- Voraussetzungen
- Verwendete Versionen
- Projektstruktur
- Entwicklungsserver
- Android-Build
- Installation der APK
- Bluetooth-Protokoll
- Bekannte und unbekannte Protokollfelder
- Testverfahren mit realem Gerät
- Health-Connect-Einrichtung
- Bekannte Einschränkungen
- Noch offene Aufgaben

# 17. Arbeitsweise für lokale Sprachmodelle

Arbeite inkrementell in klar abgegrenzten Phasen.

Erstelle zu Beginn TASKS.md mit einer Checkliste.

Phase 1:
Projektinitialisierung und Abhängigkeiten.

Phase 2:
Angular-NgModule-Architektur und Tab-Navigation.

Phase 3:
Datenmodelle und SQLite-Datenbank.

Phase 4:
Samico-Protokolldecoder und Unit-Tests.

Phase 5:
Bluetooth-Service und automatische Verbindungen.

Phase 6:
Startseite und Live-Messwertanzeige.

Phase 7:
Historie und Detailansicht.

Phase 8:
Statistik und Diagramme.

Phase 9:
Einstellungen und Benutzerprofile.

Phase 10:
Health-Connect-Integration.

Phase 11:
Export, Backup und Diagnose.

Phase 12:
Android-Build, Tests und Dokumentation.

Nach jeder Phase:

- TypeScript-Kompilierung überprüfen.
- Build ausführen.
- Relevante Tests ausführen.
- Fehler selbstständig beheben.
- TASKS.md aktualisieren.
- ARCHITECTURE.md bei Änderungen aktualisieren.
- Anschließend automatisch mit der nächsten Phase fortfahren.

Arbeite in kleinen, überschaubaren Änderungen.

Lies vor Änderungen die vorhandenen Dateien.

Erzeuge keine bereits vorhandenen Dateien unnötig neu.

Vermeide unnötige Änderungen an funktionierendem Code.

Lese bei begrenztem Kontext zuerst AGENTS.md, TASKS.md
und ARCHITECTURE.md, um den Projektzustand wiederherzustellen.

Halte AGENTS.md mit allen verbindlichen Architekturregeln
aktuell, insbesondere der NgModule-Vorgabe.

Bei fehlender Internetverbindung verwende die installierten
TypeScript-Definitionen und lokal verfügbare Dokumentation.

Erfinde keine APIs.

Falls eine Funktion durch eine technische Abhängigkeit
blockiert ist, dokumentiere den konkreten Grund und setze
die übrigen Phasen fort.

Frage nicht nach jeder Phase nach einer Bestätigung.

# 18. Abschlusskriterien

Das Projekt ist erst vollständig, wenn:

- Alle vier Tabs funktionieren.
- Keine Standalone Components verwendet werden.
- Die Anwendung mit Angular NgModules startet.
- Der TypeScript-Build fehlerfrei ist.
- Die Bluetooth-Kommunikation implementiert ist.
- Das bekannte Messpaket korrekt dekodiert wird.
- Messwerte dauerhaft gespeichert werden.
- Die Historie funktioniert.
- Durchschnittswerte korrekt berechnet werden.
- Diagramme dargestellt werden.
- Einstellungen dauerhaft gespeichert werden.
- Die Health-Connect-Anbindung implementiert ist.
- Alle ausführbaren Tests erfolgreich sind.
- Die Android-Plattform synchronisiert wurde.
- Ein Android-Debug-Build durchgeführt wurde,
  sofern die lokale Entwicklungsumgebung dies ermöglicht.
- Die Dokumentation vollständig ist.

Verwende abschließend unter anderem:

npm run build
npx cap sync android

Anschließend im Android-Verzeichnis:

./gradlew assembleDebug

Unter Windows entsprechend:

gradlew.bat assembleDebug

Gib am Ende eine Zusammenfassung der implementierten
Funktionen, ausgeführten Tests, erzeugten APK und noch
erforderlichen Tests mit realer Hardware aus.

Kennzeichne nicht getestete Hardwarefunktionen ausdrücklich.

Beginne jetzt mit der Analyse des Arbeitsverzeichnisses
und anschließend mit Phase 1.
