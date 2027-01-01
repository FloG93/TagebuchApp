# Mosaik – Entwurf

Stand: 1. Januar 2027 · Status: **freigegeben am 1. Januar 2027** · „Mosaik“ ist ein Arbeitstitel.
Bilder dazu: `entwuerfe.html` (8 Bildschirme, erfundene Daten).

## 1. Worum es geht

Eine Android-App, mit der eine Person mit Zwängen für sich selbst festhält, wie
oft Zwangshandlungen auftreten, wie belastend sie sind, wie gut sie standhalten
konnte und was geholfen hat. Daraus entstehen eine sachliche und eine
ermutigende Auswertung sowie ein freundliches PDF.

**Ziele**
- Ein Tageseintrag dauert unter einer Minute.
- Verläufe sind sichtbar, ohne etwas schönzureden.
- Alles ist änderbar, löschbar und rückgängig zu machen.
- Die Daten bleiben auf dem Handy.

**Nicht-Ziele:** Diagnose, Therapieanleitung, Übungsprogramm, Zugang für
Therapeuten, Konto, Server, Abgleich zwischen Geräten, Play Store, iPhone.

**Woran die App scheitern würde:** wenn das Protokollieren selbst zum Zwang
wird, wenn Außenstehende mitlesen oder wenn Einträge verloren gehen.

## 2. Schutzregeln (gehen jeder Gestaltungsidee vor)

1. Keine Serien, Punkte, Abzeichen, Prozent „vollständig“ und keine Ranglisten.
2. Leere Tage sind neutral: kein Rot, kein Hinweis, keine Nachfrage.
3. Jedes Feld ist freiwillig, ein einziger Wert genügt.
4. Kein Eintrag ≠ 0. „Nichts notiert“ zählt nirgends als guter Tag.
5. Ermutigende Sätze beruhen immer auf echten Einträgen. Keine Beschwichtigung
   („alles wird gut“, „der Herd ist sicher aus“), denn Rückversicherung kann Zwänge nähren.
6. Keine Erinnerung als Voreinstellung. Eingeschaltet: höchstens eine am Tag.
7. Keine Ursachen behaupten: „an Tagen mit … notiert“, nie „… wirkt“.

## 3. Bildschirme

Untere Leiste: **Zwänge · Kalender · Auswertung**. Einstellungen über das Zahnrad.

**Zwänge (Start).** Farbige Bubbles untereinander mit Name und Kurzzeile.
„+ Neuer Bereich“ legt einen an: Name (Pflicht, höchstens 40 Zeichen), Kurzzeile,
Beschreibung, eine von 6 Farben. Unter ⋮ je Bubble: nach oben, nach unten,
bearbeiten, archivieren, löschen. „Heute eintragen“ öffnet den heutigen Tag.
Ohne Bubbles steht dort eine kurze Einladung mit demselben Knopf.

**Bubble geöffnet.** „So erlebe ich es“, „Was mir helfen kann“, die letzten zwei
Einträge, „Für heute eintragen“.

**Kalender.** Monatsansicht ab Montag. Je Zwang mit Eintrag ein Punkt in seiner
Farbe, höchstens drei, danach „+“. Ein Ring bedeutet „kein Zwang“. Farbe ist nie die
einzige Angabe: Der Tipp auf einen Tag zeigt darunter Namen und Anzahl im Text.
„Öffnen“ zeigt alle Zwänge dieses Tages, ein Tipp führt zum Eintrag. Künftige
Tage sind gesperrt, vergangene unbegrenzt änderbar.

**Tageseintrag** (ein Eintrag je Zwang und Tag)
- Wie oft: − / + und antippbare Zahl, 0–999, anfangs leer („–“). Das erste + ergibt 1.
  − bei 1 ergibt wieder leer; 0 entsteht nur über den Knopf unten.
- Leidensdruck 1–10 (10 = sehr stark, belastend).
- Konnte ich standhalten? 1–10 (10 = sehr gut, gut).
- Weitere eingeschaltete Skalen. Nochmaliger Tipp auf eine Zahl leert sie.
- Was hat geholfen: Mehrfachauswahl, „+ Neu“ ergänzt die Liste.
- Notiz (höchstens 1000 Zeichen).
- „Kein Zwang an diesem Tag“ setzt die Anzahl auf 0 und lässt alles andere stehen.
- „Eintrag löschen“, wenn es einen gibt. Ein völlig leerer Eintrag wird nicht gespeichert.
- Jede Änderung wird sofort gespeichert; „Fertig“ und × schließen nur.

**Eigene Skala.** Name und Bedeutung der 10 („Das ist gut“ / „Das ist
belastend“). Vorschläge, anfangs aus: Stärke des Drangs, Anspannung, Einschränkung
im Alltag, Erschöpfung (alle belastend). Skalen gelten für alle Zwänge, höchstens 8
eingeschaltet. Die Bedeutung ist nach dem ersten Wert gesperrt, sonst kehrte sich die
alte Auswertung um. Leidensdruck und Standhalten sind ausschaltbar, nicht löschbar.

**Einstellungen.** Skalen und Hilfen verwalten · App-Sperre · Erinnerung ·
Sicherung · PDF · Archiv · Hilfe · Über die App · Alles löschen.
„Hilfe“ sagt, dass die App keine Behandlung ersetzt, und nennt 112, den
ärztlichen Bereitschaftsdienst 116 117 und die TelefonSeelsorge
0800 111 0 111 / 0800 111 0 222, jeweils antippbar. Vor Auslieferung nachprüfen.

## 4. Auswertung

Filter: ein Zwang oder alle; 7, 30, 90 Tage, ein Monat oder eigener Zeitraum.
Voreinstellung: erster Zwang, 30 Tage. Archivierte Zwänge sind wählbar.

**Zahlen**
- Summe der Zwangshandlungen, Tage mit Eintrag, Tage mit mindestens einer Handlung.
- Ø Anzahl je Tag **mit notierter Anzahl**; je Skala Ø, niedrigster, höchster Wert und Anzahl Werte.
- Säulen für die Anzahl, je Skala ein eigenes Liniendiagramm (1–10). Nie zwei
  Achsen in einem Bild. Lücken unterbrechen die Linie. Ab 32 Tagen Wochenwerte
  (Summe bzw. Mittel, Woche ab Montag).
- Bei „alle“: Anzahl je Zwang untereinander; Skalen als Mittel aller Einträge.
- Hilfen: an wie vielen Tagen notiert, dazu Ø Standhalten ab 3 Tagen.
- Jedes Diagramm lässt sich als Tabelle aufklappen; Tipp auf einen Wert zeigt Datum und Zahl.

**Lichtblicke** (höchstens 4 Karten, in dieser Reihenfolge)

| Karte | Bedingung |
|---|---|
| An n Tagen gut standgehalten | Standhalten ≥ 7 an mindestens 1 Tag |
| Es ist seltener geworden | Ø Anzahl der zweiten Zeitraumhälfte mindestens 15 % niedriger |
| Skala verbessert | Ø der zweiten Hälfte mindestens 1,0 besser, je nach Bedeutung der 10 |
| Diese Hilfe hast du am häufigsten notiert | an mindestens 2 Tagen |
| n Tage ganz ohne | Anzahl 0 an mindestens 1 Tag |
| Du hast hingeschaut | mindestens 1 Eintrag; Auffangkarte |

Vergleiche brauchen in beiden Hälften mindestens 5 Werte. Die Hälften teilen den
Zeitraum nach Kalendertagen, bei ungerader Zahl ist die erste länger. Bei „alle“
wird je Tag summiert bzw. gemittelt. „Seltener geworden“ gibt es nur für einen einzelnen
Zwang, und „ganz ohne“ zählt bei „alle“ nur Tage, an denen für jeden nicht archivierten
Zwang 0 notiert ist; sonst sähen fehlende Einträge wie Fortschritt aus. Ist nur die Auffangkarte möglich, lautet sie:
„Du hast an n Tagen hingeschaut. Auch schwere Tage gehören dazu.“ Ohne Einträge
steht dort nur: „Hier erscheint etwas, sobald du etwas notiert hast.“

## 5. PDF

A4 hoch, hell und farbig wie Bild 8, Schrift mit Umlauten. Auswahl: Zeitraum, Zwänge
und Abschnitte (Lichtblicke, Zahlen, Diagramme, Tagesliste, Notizen). **Notizen sind
anfangs aus.** Kein Name im Dokument, außer sie trägt einen Titel ein. Gleiche
Rechenfunktionen wie am Bildschirm. Vorher der Hinweis: „Das PDF ist nicht
geschützt. Wer die Datei hat, kann sie lesen.“ Dann Android-Teilen-Menü. Die
Zwischendatei wird beim nächsten Start gelöscht.

## 6. Rückgängig, Löschen, Sicherung

- Nach jeder Löschung erscheint 8 Sekunden lang „Rückgängig“. Zusätzlich lassen sich unter
  Einstellungen die letzten 20 Schritte dieser Sitzung zurücknehmen. Ein geöffneter
  Tageseintrag zählt bis zum Schließen als ein Schritt.
- Zwang löschen nennt die Zahl betroffener Einträge und bietet zuerst „Archivieren“ an.
- „Alles löschen“ verlangt das Eintippen von LÖSCHEN und ist endgültig, auch in den Zwischenständen.
- Sicherung: mit Passwort verschlüsselt (PBKDF2-SHA-256 600 000, AES-256-GCM),
  Datei über das Teilen-Menü. Passwort zweimal eingeben, mindestens 8 Zeichen, Hinweis:
  ohne Passwort keine Wiederherstellung.
- Einspielen ersetzt alles nach Rückfrage und ist ein rückgängig machbarer Schritt. App-Sperre und
  Erinnerung bleiben dabei wie auf diesem Gerät eingestellt; das gilt auch beim Rückgängigmachen.
- Nach 30 Tagen ohne Sicherung eine wegklickbare Karte auf der Startseite, danach frühestens nach weiteren 30 Tagen.

## 7. Privatsphäre

- Kein Internetzugriff: keine Analyse, keine Absturzberichte, Schriften und Bibliotheken in
  der App. Inhaltsrichtlinie (CSP) nur `'self'`; die Android-Berechtigung INTERNET
  entfernen, sofern die App danach auf einem echten Gerät läuft.
- Die Android-Vorlage erlaubt Cloud-Backup. Ausschalten: `allowBackup="false"`
  und `dataExtractionRules`, die Cloud und Gerätewechsel ausschließen.
- Neutraler Name, neutrales Symbol, Erinnerungstext nur „Magst du kurz vorbeischauen?“.
- App-Sperre freiwillig: Fingerabdruck/Gesicht oder Geräte-PIN, nach 60 Sekunden im
  Hintergrund. Dann ist auch die Vorschau in der App-Übersicht verdeckt. Das ist ein
  Sichtschutz; die Daten selbst schützt die Android-Geräteverschlüsselung. Hat das Handy gar keine
  Bildschirmsperre mehr, öffnet die App ohne Abfrage und sagt das, statt sie auszusperren.

## 8. Ansätze

| Ansatz | Abwägung |
|---|---|
| A Web-App mit kopierten Bausteinen | geringster Aufwand, aber im Browser |
| B Gemeinsame Bausteine | einmalige Pflege, aber Umbau an der Rechnung-App |
| **C Installierbare Android-App** | **vom Nutzer gewählt**: eigener Speicher, Sperre, APK; dafür Build und Signatur |

Umsetzung von C mit **Capacitor** statt Kotlin oder Flutter: Die erprobten Bausteine
der Rechnung-App (Blätter, `once()`, Rückgängig-Meldung, Verschlüsselung, jsPDF,
Noto Sans) lassen sich übernehmen. Kotlin/Flutter hieße alles neu schreiben.

## 9. Technik (Festlegungen für den Bau)

- **Eigenes Repository** `FloG93/TagebuchApp`, da `Privat-Projekte` keinen Build erlaubt. Es wurde öffentlich angelegt;
  vor dem Erzeugen des Signaturschlüssels (Abschnitt 10) muss es auf privat stehen.
- JavaScript-Module mit JSDoc-Typen (`strict`), kein UI-Framework, gebündelt mit Vite.
  Kommentare deutsch, Bezeichner englisch.
- Geprüfte Stände (1.1.2027): Capacitor 9.2.1, Node ≥ 24, JDK 21, Gradle 9.8.2, Android-Plugin
  9.4.1, minSdk 26 (Android 8), compile/targetSdk 37. Versionen exakt festschreiben.
- Plugins: filesystem, share, app, local-notifications, privacy-screen,
  `@aparajita/capacitor-biometric-auth`. Nicht mehr.
- Erinnerung ungenau planen; `SCHEDULE_EXACT_ALARM` aus dem Manifest entfernen.
- Datum als lokaler Kalendertag `YYYY-MM-DD`, nie über UTC.

**Aufteilung.** DOM-frei und getestet: `model`, `store`, `undo`, `stats`, `highlights`,
`calendar`, `backup`, `crypto`, `pdf-model`. Dünne Schicht `platform/` kapselt Plugins,
mit Ersatz für den Browser. `ui/` zeichnet nur.

**Daten**
```
{ version: 1,
  compulsions: [{ id, name, tagline, description, color, order, archived }],
  scales:      [{ id, name, tenIs: 'good'|'burden', active, builtin, order }],
  helpers:     [{ id, name, archived }],
  entries:     [{ date, compulsionId, count: null|0…999, ratings: {scaleId: 1…10}, helperIds, note }],
  settings:    { lock, reminderTime: null|'HH:MM', lastBackupAt, backupHintAt } }
```
Die Daten liegen als JSON im privaten App-Verzeichnis, nicht in localStorage. Geschrieben
wird abwechselnd in zwei Dateien mit Revisionsnummer und Prüfsumme; beim Start gilt die
neueste gültige. Revision und Prüfsumme stehen in der Dateihülle, nicht in den Daten. So übersteht sie einen Abbruch beim Schreiben. Schreibvorgänge laufen
nacheinander. Sind beide Dateien unlesbar, wird nichts überschrieben, sondern das
Einspielen einer Sicherung angeboten. Skalen und Hilfen mit Einträgen werden beim
Löschen nach Rückfrage auch aus den Einträgen entfernt.

**Aussehen.** Nach den Bildern: cremefarbener Grund, Mint/Pfirsich/Flieder/Gelb,
dunkles Grün für Knöpfe. Hauptknöpfe 60 px, Tippziele mindestens 44 px hoch.
Nur helles Design. Geprüft bei 320/360/384/412 px und großer Schrift; bei 320 px
bricht die Skala in zwei Reihen um.

## 10. APK und Verteilung

- GitHub Actions baut und signiert bei einem Versions-Tag die APK und legt sie als Release
  ins Repository. Der Besitzer lädt sie herunter und gibt sie weiter. Ist das Repository öffentlich,
  kann jeder die APK laden; Einträge enthält sie nicht.
- **Signaturschlüssel:** einmal vom Besitzer erzeugt, in den GitHub-Secrets und
  zusätzlich in seinem Passwortmanager. Geht er verloren, ist kein Update über die
  installierte App mehr möglich. Nie ins Repository.
- **Paketname** vor der ersten Installation endgültig festlegen; Vorschlag `io.github.flog93.mosaik`.
  `versionCode` steigt mit jedem Release.
- **Google-Entwicklerprüfung:** Google weitet sie 2027 weltweit auf Apps außerhalb des
  Play Stores aus. Das kostenlose Konto „limited distribution“ verlangt keinen Ausweis und
  erlaubt bis zu 50 Geräte, die per Link oder QR-Code zustimmen. Der Besitzer richtet
  es ein und registriert Paketname und Schlüssel.
  Quelle: developer.android.com/developer-verification/guides/limited-distribution

## 11. Bau in Etappen

1. **Probe-APK:** Grundgerüst, Speicher, signierte APK, Update über die alte Version, auf echtem Handy.
2. Bubbles, Rückgängig, Archiv.
3. Kalender, Tageseintrag, eigene Skalen.
4. Zahlen und Lichtblicke.
5. Sicherung, PDF, Sperre, Erinnerung.
6. Prüfung am Handy, Anleitung, Version 1.0.

**Fertig heißt:** alle Tests grün; Flugmodus ohne Einschränkung; Update behält Daten;
Sicherung auf einem zweiten Gerät eingespielt; Abbruch beim Schreiben verliert höchstens
die letzte Änderung; PDF angesehen (Umlaute, lange Namen, Seitenumbruch); Schutzregeln
aus Abschnitt 2 einzeln abgehakt.

## 12. Dem Bauenden überlassen

Icons, Bewegungen, genaue Abstände, Testwerkzeug für die Oberfläche, Dateinamen, Feinschliff
der Texte im Rahmen der Schutzregeln.
