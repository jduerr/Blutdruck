# SAMICO BLE – vorläufiges Protokoll

GRA-14924-919 / „SAMICO BP“, GATT-Service `0000fff0-0000-1000-8000-00805f9b34fb`, Notify-Characteristic `0000fff4-0000-1000-8000-00805f9b34fb`. FFF1/FFF3 werden **nicht beschrieben**. FFF2/FFF5 werden nicht benötigt. Optional Battery-Service 180F / Battery-Level 2A19.

Bestätigtes Paket: `0C-00-94-00-58-00-00-00-4C-00` → SYS 148 mmHg, DIA 88 mmHg, Puls 76/min. 10 Byte: Offset 0–1 unbekannter Header (0x000C), 2–3 SYS UInt16 LE, 4–5 DIA UInt16 LE, 6–7 unbekannt, 8–9 Puls UInt16 LE. Rohdaten werden bei gespeicherten BLE-Messungen bewahrt; unbekannte bzw. unplausible Pakete stehen im Diagnosebereich. Nur **eine** reale Messung bestätigt das Format.

Decoder-Grenze: Nur die Länge (10 Byte) und Zahlenplausibilität werden geprüft; die unbekannten Felder an Offset 0–1 und 6–7 werden **nicht** als Paketkennung validiert. Ein anderes 10-Byte-Paket mit plausiblen Zahlen könnte daher irrtümlich als Messung gespeichert werden. Zeitstempel ist der Empfangszeitpunkt, keine bestätigte Gerätezeit. Siehe die Byte-Tabelle und Ablaufbeschreibung im `README.md`.

Scan ohne Servicefilter, da FFF0 ggf. nicht im Advertising erscheint. Kandidaten werden anhand Namenspräfix oder bereits bekannter Geräte-ID erkannt; erst nach GATT-Service- und Notify-Prüfung verwendet. Mehrere Verbindungen werden separat verwaltet; pro Gerät/Sitzung/Rohpaket unterdrückt ein 12-Sekunden-Fenster Duplikate. Zwei unabhängige Messungen mit identischem Rohpaket innerhalb dieses Fensters wären nicht unterscheidbar; ohne Protokoll-Mess-ID ist diese Grenze unvermeidbar.

Praxistest: App installieren, Bluetooth und Scan/Connect freigeben, Gerät messen lassen, angezeigte Zahlen mit App und Rohpaket in der Detail-/Diagnoseansicht vergleichen, Verbindungsabbruch und erneutes Verbinden prüfen. Unbekannte Pakete anonymisiert analysieren; keine unbestätigten Byte-Bedeutungen erfinden.
