# Powerdot

Verfügbarkeit der Powerdot-Schnellladestationen. Cloud-Integration: eine Internetverbindung ist nötig.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Powerdot** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Tragen Sie die **API-URL** des Powerdot-Statusdienstes und die **Stations-IDs** (durch Kommas getrennt) ein und speichern Sie. **Verbindung testen** prüft die Angaben. Pro Station wird ein Gerät angelegt: Fügen Sie es im Tab Erkennung hinzu. Jedes zeigt die freien Anschlüsse und die Anschlüsse in Betrieb.

**Wichtig:** Beim Schreiben dieser Integration konnte keine öffentliche Powerdot-API überprüft werden. Der Treiber (`src/powerdot.js`) erwartet, dass `GET <API-URL>/stations/<id>` JSON mit einer Liste `connectors` liefert, deren Einträge ein `status` tragen. Passen Sie ihn an, falls der echte Dienst abweicht.

## Szenen und Dashboards

- **Auslöser**: _Station hat einen freien Anschluss_ und _Station ist belegt_, mit optionalem Stationsfilter; Variablen: Stationsname, freie Anschlüsse, Anschlüsse in Betrieb.
- **Aktion**: _Stationen aktualisieren_, liefert die Zahl gelesener Stationen, freie Anschlüsse und Fehler.
- **Widget**: _Powerdot-Stationen_, die freien Anschlüsse jeder verfolgten Station.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-powerdot/issues).
