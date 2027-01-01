# Prüfliste

Stand: Version 1.0.0 (0.9.0 lief auf dem Handy des Besitzers; die Punkte unten sind noch einzeln abzuhaken). „Fundstelle“ nennt, wo die Regel eingehalten oder geprüft wird.

## Schutzregeln

| | Regel | Geprüft | Fundstelle |
|---|---|---|---|
| ✓ | 1 Keine Serien, Punkte, Abzeichen, Prozente, Ranglisten | Durchsicht aller Bildschirme und Texte | `src/ui/screens/`, Karten in `src/core/highlights.js`, Test „behauptet keine Serien …“ |
| ✓ | 2 Leere Tage sind neutral | Kalender ohne jede Markierung, keine Nachfrage | `src/ui/screens/calendar.js` |
| ✓ | 3 Jedes Feld ist freiwillig | Ein Wert genügt, leerer Eintrag wird nicht gespeichert | `setEntry` in `src/core/model.js`, Tests in `tests/model.test.mjs` |
| ✓ | 4 Kein Eintrag ≠ 0 | Lücken zählen nirgends | `src/core/stats.js`, `freeDays` in `highlights.js`, Tests zu „alle“ |
| ✓ | 5 Sätze nur aus echten Einträgen, keine Beschwichtigung | Jede Karte rechnet aus Einträgen | `src/core/highlights.js` |
| ✓ | 6 Keine Erinnerung voreingestellt, höchstens eine am Tag | Voreinstellung aus, eine Benachrichtigung mit fester Nummer | `src/core/model.js`, `setReminder` in `src/platform/native.js` |
| ✓ | 7 Keine Ursachen behaupten | „stand es bei …“, nie „wirkt“ | `src/core/highlights.js` |

## Am echten Handy zu prüfen (nur du kannst das)

- [ ] Update: 0.9.0 über die Test-App installieren, die alten Zahlen bleiben
- [ ] Flugmodus: alles funktioniert
- [ ] Beim Tippen einer Notiz die App aus der Übersicht wischen: Notiz ist noch da
- [ ] Zurück-Taste: schließt erst Fenster, dann Seiten, dann die App
- [ ] Tastatur verdeckt keine Eingabefelder
- [ ] App-Sperre mit Fingerabdruck und mit PIN
- [ ] Bei eingeschalteter Sperre zeigt die App-Übersicht keinen Inhalt
- [ ] Erinnerung kommt an, auch nach einem Neustart des Handys
- [ ] PDF teilen und öffnen (Umlaute, Seiten)
- [ ] Sicherung teilen und auf einem zweiten Gerät einspielen
- [ ] Sehr große Schrift in den Handy-Einstellungen
- [ ] Hilfe: Antippen einer Nummer öffnet die Telefon-App (nicht anrufen)
