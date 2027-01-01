# Tagebuch – Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Ziel:** Eine installierbare Android-App, mit der eine Person ihre Zwänge für sich selbst festhält und daraus eine sachliche und eine ermutigende Auswertung samt PDF bekommt.

**Aufbau:** Reine, DOM-freie Fachlogik in `src/core/` (unveränderlicher Zustand, jede Änderung liefert einen neuen), eine dünne Schicht `src/platform/` um die Android-Plugins mit Ersatz für den Browser, und `src/ui/`, das nur zeichnet. Capacitor packt das mit Vite gebündelte Ergebnis in die APK.

**Technik:** JavaScript-Module mit JSDoc-Typen, Vite 8.4.6, Capacitor 9.2.1, jsPDF 4.2.1, `node --test`, Playwright, GitHub Actions.

**Erprobt am 1. Januar 2027:** Eine leere App mit genau diesen Paketen, dem Manifest und der Signatur aus Aufgabe 4 ließ sich in der Cloud bauen (rund 2 Minuten, 3,4 MB, ohne `INTERNET`). Auf einem Handy lief noch nichts davon.

**Entwurf:** `docs/entwurf.md` (gilt bei jedem Widerspruch), Bilder `docs/entwuerfe.html`. Beide vor Aufgabe 1 ganz lesen, Abschnitt 2 „Schutzregeln“ zweimal.

## Regeln für alle Aufgaben

- Repository `FloG93/TagebuchApp`, gearbeitet wird auf `main`. Es ist auf Wunsch des Besitzers vorerst **öffentlich**: Alles hier, auch Commits, Workflow-Protokolle, Artefakte und Releases, kann jeder lesen. Keine Schlüssel und Passwörter, keine echten Patientendaten, keine Namen, auch nicht in Tests, Commits oder Bildern.
- Versionen exakt, ohne `^`: `@capacitor/core|android|cli` 9.2.1, `filesystem` 9.0.0, `share` 9.0.3, `app` 9.0.3, `local-notifications` 9.0.1, `privacy-screen` 3.0.1, `@aparajita/capacitor-biometric-auth` 11.0.0, `jspdf` 4.2.1, `vite` 8.4.6, `typescript` 5.9.3. Keine weiteren Pakete.
- Node ≥ 24, JDK 21, minSdk 26, compile/targetSdk 37.
- Paketname `io.github.flog93.tagebuch`, App-Name `Tagebuch`. Der Name ist vom Besitzer festgelegt; der Paketname lässt sich nach der ersten Installation nicht mehr ändern.
- Kommentare, Doku und Commit-Betreff deutsch (Imperativ), Bezeichner englisch. Alle Texte in der App deutsch, per Du.
- `strict`-Typprüfung mit `checkJs`. Vor jedem Commit `npm run check`.
- Kalendertage sind Text `YYYY-MM-DD` in Ortszeit. „Heute“ nie über `toISOString()`. Rechnen mit Tagen über `Date.UTC(j, m, t)`, das ist frei von Sommerzeit-Sprüngen.
- Kein `innerHTML` mit Eingaben, keine externen Adressen, keine Konsolenausgabe von Einträgen.
- **Nie einbauen:** Serien, Punkte, Abzeichen, „vollständig“-Prozente, rote Lücken, Nachfragen zu leeren Tagen, Beschwichtigungen, Wirkungsbehauptungen.
- Jeder Knopf, der speichert, löscht oder teilt, läuft über `once()`. Tippziele mindestens 44 px, Hauptknöpfe 60 px hoch.

**Vorlagen** aus dem öffentlichen Repository `FloG93/Privat-Projekte`, Stand `26ebe9a`, Ordner `rechnung/`. Nach dem Kopieren gehören die Dateien zu dieser App und dürfen angepasst werden:

| Vorlage | Ziel | Anpassen |
|---|---|---|
| `js/ui/dom.js` | `src/ui/dom.js` | `jsPdf()` und `haptic()` entfernen |
| `js/crypto.js` | `src/core/crypto.js` | Format `tagebuch-sicherung`, siehe Aufgabe 11 |
| `js/ui/icons.js` | `src/ui/icons.js` | nur benötigte Icons |
| `vendor/fonts/` (Noto Sans, Hanken Grotesk, Lizenzen) | `src/fonts/` | Space Grotesk weglassen |

## Worauf besonders zu achten ist

Der Entwurf sagt dazu wenig, im Alltag passiert es aber. Jede Zeile hat einen Test in der genannten Aufgabe.

1. **Mitternacht und Zeitzone:** App bleibt über Mitternacht offen oder es ist 0:30 Uhr. „Heute“ ist der neue Ortstag, der offene Eintrag bleibt beim alten Tag (Aufgaben 2 und 6).
2. **App wird beim Tippen beendet:** Die zuletzt getippte Notiz ist nach dem Neustart da (Aufgaben 3 und 6).
3. **Emojis in Notizen:** Sie bleiben in der App erhalten und hinterlassen im PDF keine Kästchen (Aufgabe 12).
4. **Rückgängig trifft das Falsche:** Nach dem Löschen wird weitergearbeitet und erst dann „Rückgängig“ getippt. Es darf nie eine andere Änderung zurücknehmen (Aufgabe 5).
5. **Laufender Monat:** Künftige Tage dürfen die zweite Hälfte nicht leeren und Fortschritt verfälschen (Aufgaben 2 und 9).

## Dateien

```
index.html  vite.config.js  tsconfig.json  capacitor.config.json  package.json
src/main.js                 Start, Verdrahtung
src/styles/                 tokens.css, base.css, screens.css
src/core/                   DOM-frei
  model.js  dates.js  format.js  store.js  session.js  stats.js  highlights.js
  crypto.js  backup.js  pdf-model.js  lock.js
src/platform/               types.js, index.js, native.js, web.js
src/pdf/                    fonts.js, render.js
src/ui/                     app.js, dom.js, icons.js, router.js, nav.js, rating.js, charts.js,
                            lock-screen.js, screens/*.js
tests/*.test.mjs            Logik (node --test)
tests/fixtures/december.mjs Beispieldaten aus den Bildern
tests/ui/*.mjs              Abläufe im Browser (Playwright)
android/                    Capacitor-Projekt, eingecheckt
.github/workflows/          check.yml, release.yml, keystore.yml
docs/                       entwurf.md, entwuerfe.html, bauplan.md, pruefliste.md
```

---

## Etappe 1: Fundament und Probe-APK

### Aufgabe 1: Grundgerüst

**Dateien:** `package.json`, `tsconfig.json`, `vite.config.js`, `index.html`, `src/main.js`, `src/ui/dom.js`, `src/ui/icons.js`, `src/core/crypto.js`, `src/fonts/`, `tests/crypto.test.mjs`, `.github/workflows/check.yml`, `README.md`, `CLAUDE.md`

**Liefert:** `npm run check` (= `typecheck` + `test`), `npm run build`, `npm run test:ui`; aus `dom.js`: `el, field, textInput, textArea, downloadBlob, openSheet(content, onClose) → close, once, toast(text, undo?, ms = 8000), compact`; aus `crypto.js`: `encryptJson(value, password, iterations?)`, `decryptJson(envelope, password)`, `sha256Hex(bytes)`, `bytesToBase64`, `base64ToBytes`, `WrongPasswordError`.

- [x] **Schritt 1:** Pakete in den Versionen von oben festschreiben, `"type": "module"`, `"engines": {"node": ">=24"}`. `tsconfig.json` aus `Privat-Projekte` übernehmen, `include`: `src/**/*.js`, `tests/**/*.mjs`.
- [x] **Schritt 2:** Vorlagen kopieren und laut Tabelle anpassen. Schriftlizenzen mitnehmen.
- [x] **Schritt 3: Test schreiben** (`tests/crypto.test.mjs`)

```js
it('verschlüsselt und entschlüsselt Umlaute und Emojis', async () => {
  const box = await encryptJson({ note: 'Tür geprüft 🌱' }, 'geheim-123', 1000)
  assert.equal(JSON.stringify(box).includes('Tür'), false)
  assert.deepEqual(await decryptJson(box, 'geheim-123'), { note: 'Tür geprüft 🌱' })
})
it('meldet ein falsches Passwort', async () => {
  const box = await encryptJson({ a: 1 }, 'geheim-123', 1000)
  await assert.rejects(decryptJson(box, 'falsch-123'), WrongPasswordError)
})
```

- [x] **Schritt 4:** `index.html` mit `lang="de"`, `viewport-fit=cover` und `#app`, `#sheet-root`, `#toast`. In `vite.config.js` setzt ein kleines Plugin (`apply: 'build'`, `transformIndexHtml`) diese Richtlinie, damit der Entwicklungsserver weiter funktioniert: `default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'`.
- [x] **Schritt 5:** `check.yml` bei jedem Push: Node 24, `npm ci`, `npm run check`, `npm run build`.
- [x] **Schritt 6:** `CLAUDE.md` mit den „Regeln für alle Aufgaben“ und den Schutzregeln aus dem Entwurf anlegen, `README.md` kurz.
- [x] **Schritt 7:** `npm run check && npm run build` → beides ohne Fehler. Commit „Lege Grundgerüst an“.

### Aufgabe 2: Datenmodell und Kalendertage

**Dateien:** `src/core/model.js`, `src/core/dates.js`, `src/core/format.js`, `tests/model.test.mjs`, `tests/dates.test.mjs`, `tests/fixtures/december.mjs`

**Liefert** (alle Änderungen geben einen neuen `State` zurück und lassen den alten unberührt):

```js
/** @typedef {'mint'|'peach'|'lilac'|'yellow'|'sky'|'rose'} Color */
/** @typedef {{ id: string, name: string, tagline: string, description: string, color: Color, order: number, archived: boolean }} Compulsion */
/** @typedef {{ id: string, name: string, tenIs: 'good'|'burden', active: boolean, builtin: boolean, order: number }} Scale */
/** @typedef {{ id: string, name: string, archived: boolean }} Helper */
/** @typedef {{ date: string, compulsionId: string, count: number|null, ratings: Record<string, number>, helperIds: string[], note: string }} Entry */
/** @typedef {{ lock: boolean, reminderTime: string|null, lastBackupAt: string|null, backupHintAt: string|null }} Settings */
/** @typedef {{ version: 1, compulsions: Compulsion[], scales: Scale[], helpers: Helper[], entries: Entry[], settings: Settings }} State */
createState(): State
parseState(value: unknown): State            // wirft InvalidDataError | NewerVersionError
addCompulsion(state, { name, tagline, description, color }): State
updateCompulsion(state, id, patch): State    // auch archived
moveCompulsion(state, id, direction: -1|1): State   // überspringt Archivierte
deleteCompulsion(state, id): State           // samt Einträgen
entriesOf(state, compulsionId): Entry[]      // neueste zuerst
getEntry(state, date, compulsionId): Entry | null
setEntry(state, date, compulsionId, patch): State
deleteEntry(state, date, compulsionId): State
stepCount(count: number|null, direction: -1|1): number|null
parseCount(text: string): number | null | undefined   // undefined = ungültig
addScale(state, { name, tenIs }): State; updateScale(state, id, patch): State; deleteScale(state, id): State   // samt Werten
scaleHasValues(state, id): boolean
addHelper(state, name): State; updateHelper(state, id, patch): State; deleteHelper(state, id): State   // samt Nennungen
SCALE_SUGGESTIONS: { name, tenIs }[]; LIMITS = { name: 40, tagline: 60, description: 1000, note: 1000, count: 999, activeScales: 8 }
// dates.js   Range = { from: string, to: string }
todayISO(now?: Date); addDays(iso, n); daysBetween(a, b); weekStart(iso)
monthGrid('2026-12'): (string|null)[][]      // Wochen ab Montag
halves(range): [Range, Range]                // bei ungerader Zahl ist die erste länger
rangeOf(preset: '7'|'30'|'90'|`month:${string}`, today): Range   // to nie nach heute
formatDay('2026-12-15') → 'Di, 15. Dezember'; formatMonth('2026-12') → 'Dezember 2026'
// format.js
formatNumber(5.47) → '5,5'; formatTimes(1) → '1-mal'
// formatNumber rundet kaufmännisch: 3.15 → '3,2'. toFixed(1) ergäbe '3,1', deshalb Math.round((x + 1e-9) * 10) / 10
```

- [x] **Schritt 1:** Beispieldaten `decemberState()` bauen. Zwang `k` „Kontrollieren“ mit `[Tag, Anzahl, distress, resist]`:

```js
[[1,6,8,3],[2,5,7,3],[4,6,8,2],[5,4,7,4],[7,5,7,4],[8,4,6,5],[9,3,6,5],[11,5,7,4],[12,3,5,6],[14,4,6,5],
 [15,2,5,7],[16,3,5,6],[18,2,4,7],[19,0,null,null],[21,3,5,7],[22,2,4,7],[24,1,3,8],[26,2,4,7],[28,1,3,8],[30,2,4,8]]
```

  Hilfe `h1` „Kurz abwarten“ am 15., 18., 21., 22., 24., 26., 28., 30.; `h2` „Atmen“ am 5. und 8. Zweiter Zwang `o` „Ordnen“ mit Anzahl 1 am 2. und 19.

- [x] **Schritt 2: Tests schreiben.** Mindestens:

```js
// model
assert.deepEqual(createState().scales.map((s) => [s.id, s.tenIs, s.builtin, s.active]),
  [['distress', 'burden', true, true], ['resist', 'good', true, true]])
assert.deepEqual(createState().helpers.map((h) => h.name), ['Kurz abwarten', 'Atmen', 'Rausgehen'])
assert.deepEqual([stepCount(null, 1), stepCount(1, -1), stepCount(0, -1), stepCount(0, 1), stepCount(null, -1), stepCount(999, 1)], [1, null, null, 1, null, 999])
assert.deepEqual([parseCount(''), parseCount('0'), parseCount('12'), parseCount('1000'), parseCount('2,5'), parseCount('-1')], [null, 0, 12, undefined, undefined, undefined])
// leerer Eintrag verschwindet, 0 und reine Leerzeichen-Notiz richtig unterschieden
assert.equal(getEntry(setEntry(s, d, 'k', { count: 0 }), d, 'k')?.count, 0)
assert.equal(getEntry(setEntry(s, d, 'k', { note: '  ' }), d, 'k'), null)
// Löschen räumt Einträge auf; der alte Zustand bleibt gleich
// Skala mit Werten: tenIs ändern wirft ModelError, umbenennen nicht; eingebaute löschen wirft
// neunte eingeschaltete Skala wirft; doppelter Skalen-/Hilfenname (ohne Groß/Klein) wirft
// parseState: fehlende Felder, Bewertung 11, Datum '2026-02-30', Eintrag ohne Zwang, doppelter Eintrag → InvalidDataError; version 2 → NewerVersionError
// dates
assert.equal(todayISO(new Date(2027, 0, 1, 0, 30)), '2027-01-01')   // mit TZ=Europe/Berlin laufen lassen
assert.equal(addDays('2026-03-28', 2), '2026-03-30')
assert.deepEqual(monthGrid('2026-12')[0], [null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
assert.deepEqual(halves({ from: '2026-12-01', to: '2026-12-31' }), [{ from: '2026-12-01', to: '2026-12-16' }, { from: '2026-12-17', to: '2026-12-31' }])
assert.deepEqual(rangeOf('month:2027-01', '2027-01-10'), { from: '2027-01-01', to: '2027-01-10' })
assert.deepEqual(rangeOf('30', '2026-12-30'), { from: '2026-12-01', to: '2026-12-30' })
```

- [x] **Schritt 3:** `TZ=Europe/Berlin npm test` → rot. Umsetzen. `ModelError`-Texte sind für die Anzeige gedacht: „Bitte einen Namen eingeben.“, „„Anspannung“ gibt es schon. Ausgeschaltete Skalen findest du in den Einstellungen.“, „Mehr als 8 Skalen auf einmal wären zu viel. Schalte zuerst eine andere aus.“, „Was eine 10 bedeutet, lässt sich nicht mehr ändern, weil es schon Werte gibt.“
- [x] **Schritt 4:** Tests grün. `npm test` setzt `TZ=Europe/Berlin` dauerhaft. Commit „Ergänze Datenmodell und Kalendertage“.

### Aufgabe 3: Ablage und Rückgängig

**Dateien:** `src/core/store.js`, `src/core/session.js`, `tests/store.test.mjs`, `tests/session.test.mjs`

**Nutzt:** `parseState, createState, NewerVersionError` (Aufgabe 2), `sha256Hex` (Aufgabe 1).

**Liefert:**

```js
/** @typedef {{ read(name: string): Promise<string|null>, write(name: string, text: string): Promise<void>, remove(name: string): Promise<void> }} FileStore */
openStore(files: FileStore): Promise<Store>
/** Store = { status: 'empty'|'ok'|'corrupt'|'newer', state: State, save(state): Promise<void>, flush(): Promise<void>, recover(state): Promise<void>, wipe(): Promise<State> } */
createSession(store: Store): Session
/** Session = { state, status, recover(state): Promise<void>, commit(next, { label, group?, undoable = true }): Promise<void>, undo(): Promise<string|null>,
 *   labels(): string[], lastStep(): number, endGroup(): void, flush(): Promise<void>, wipe(): Promise<void>,
 *   onChange(cb): () => void, onSaveError(cb): () => void } */
```

Dateien `tagebuch-a.json` (ungerade Revision) und `tagebuch-b.json` (gerade). Hülle: `{ format: 'tagebuch-daten', revision, checksum, state }`, wobei `state` der **JSON-Text** ist und `checksum` dessen SHA-256.

- [x] **Schritt 1: Tests schreiben**, mit einem `FileStore` im Arbeitsspeicher, der Fehler und halbe Schreibvorgänge nachstellen kann:

| Test | Erwartung |
|---|---|
| zweimal speichern, neu öffnen | neuester Stand, `status 'ok'` |
| neueste Datei abgeschnitten | vorheriger Stand, `status 'ok'` |
| beide Dateien kaputt | `status 'corrupt'`; `save()` wirft, Dateien unverändert |
| danach `recover(state)` | kaputte Texte liegen in `tagebuch-defekt-a.json`/`-b.json`, `save()` geht wieder |
| gültige Hülle mit `version: 2` | `status 'newer'`, `save()` wirft |
| 50 `save()` ohne Warten | höchstens 3 Schreibvorgänge, letzter Stand gewinnt, alle Versprechen erfüllt |
| ein Schreibfehler | dieses `save()` scheitert, das nächste schreibt **dieselbe** Datei erneut, die andere bleibt heil |
| `wipe()` | beide Dateien enthalten den leeren Zustand, `defekt`-Dateien sind weg |
| 25 Schritte | `labels().length === 20`, neueste zuerst |
| 5 Commits mit gleicher `group` | ein Schritt; nach `endGroup()` beginnt ein neuer |
| `settings.lock` ändern (`undoable: false`), dann `undo()` eines früheren Schritts | Inhalt zurück, `settings` bleiben wie zuletzt |
| `wipe()` auf der Session | `labels()` leer |
| Speichern scheitert | Zustand bleibt im Speicher, `onSaveError` meldet es |

- [x] **Schritt 2:** Rot, umsetzen, grün. `save` arbeitet eine Warteschlange mit höchstens einem laufenden und einem wartenden Stand ab. `lastStep()` liefert eine fortlaufende Nummer des neuesten Schritts, 0 wenn keiner da ist.
- [x] **Schritt 3:** Commit „Ergänze ausfallsichere Ablage und Rückgängig“.

### Aufgabe 4: Plattform, Android-Projekt und signierte Probe-APK

**Dateien:** `src/platform/*`, `capacitor.config.json`, `android/`, `.github/workflows/release.yml`, `.github/workflows/keystore.yml`, `docs/installation.md`, `tests/platform-web.test.mjs`

**Liefert:**

```js
/** @typedef {object} Platform
 * @property {boolean} native
 * @property {FileStore} files
 * @property {(f: { name: string, mime: string, base64: string }) => Promise<'shared'|'cancelled'>} shareFile
 * @property {() => Promise<void>} cleanExports
 * @property {() => Promise<'ok'|'no-device-lock'>} lockAvailability
 * @property {() => Promise<'ok'|'failed'|'no-device-lock'>} unlock
 * @property {(on: boolean) => Promise<void>} setPreviewHidden
 * @property {(time: string|null) => Promise<'ok'|'denied'>} setReminder
 * @property {(h: { pause(): void, resume(): void, back(): void }) => void} onLifecycle
 * @property {() => void} leaveApp */
export const platform   // aus index.js: native.js, wenn Capacitor.isNativePlatform(), sonst web.js
```

- [x] **Schritt 1:** `web.js` für Entwicklung und Tests: `files` in `localStorage` mit Präfix `tagebuch.`, Teilen als Download, Sperre und Erinnerung als steuerbare Attrappe. Test: Lesen einer fehlenden Datei ergibt `null`.
- [x] **Schritt 2:** `native.js`:
  - `files`: Filesystem, `Directory.Data`, UTF-8. Nur „Datei fehlt“ ergibt `null`, jeder andere Lesefehler wird geworfen. Sonst gälte ein Lesefehler als leere App.
  - `shareFile`: nach `Directory.Cache`, Unterordner `export/`, dann `getUri` und `Share.share({ files: [uri] })`. Abbruch durch die Nutzerin ist `'cancelled'`, kein Fehler. `cleanExports` leert `export/`.
  - Sperre: `BiometricAuth.checkBiometry().deviceIsSecure` bzw. `authenticate({ reason: 'Tagebuch entsperren', allowDeviceCredential: true })`.
  - Vorschau: `PrivacyScreen.enable({ android: { preventScreenshots: false, dimBackground: false, privacyModeOnActivityHidden: 'splash' } })`. Zeigt das Testhandy die Inhalte trotzdem in der App-Übersicht, `preventScreenshots: true` setzen.
  - Erinnerung: eine Benachrichtigung mit `id: 1`, Titel „Tagebuch“, Text „Magst du kurz vorbeischauen?“, `schedule: { on: { hour, minute } }`, **`isExactNotification: false`** (Voreinstellung ist `true` und würde eine Sonderberechtigung verlangen).
- [x] **Schritt 3:** `npx cap add android`, `capacitor.config.json` mit `webDir: "dist"`. `MainActivity` mit `EdgeToEdge.enable(this)` so lassen. Capacitor 9 setzt **keine** `--safe-area-inset-*`-Variablen mehr, im CSS gilt `env(safe-area-inset-*)`. Symbole der Statusleiste dunkel auf hellem Grund.
- [x] **Schritt 4:** Manifest: `xmlns:tools` ergänzen, `android:allowBackup="false"`, `android:dataExtractionRules="@xml/data_extraction_rules"` (schließt für `cloud-backup` und `device-transfer` die Bereiche `root`, `file`, `database`, `sharedpref`, `external` mit `path="."` aus), `INTERNET` und `SCHEDULE_EXACT_ALARM` mit `tools:node="remove"`.
- [x] **Schritt 5:** `android/app/build.gradle`: `versionName` aus `package.json`, `versionCode` = Haupt × 10000 + Neben × 100 + Korrektur. Signatur aus `TAGEBUCH_KEYSTORE` (Pfad) und `TAGEBUCH_KEYSTORE_PASSWORD`, Alias `tagebuch`. Fehlen sie, entsteht eine unsignierte APK statt eines Abbruchs.
- [x] **Schritt 6:** `keystore.yml`, nur von Hand startbar. Erzeugt mit dem Secret `TAGEBUCH_KEYSTORE_PASSWORD` einen Schlüssel (`keytool -genkeypair`, RSA 4096, 10950 Tage, `CN=Tagebuch`) und legt Datei, Base64-Text und SHA-256-Fingerabdruck als Artefakt mit einem Tag Aufbewahrung ab. **Erster Schritt: abbrechen, wenn `github.event.repository.private` nicht `true` ist**, denn Artefakte eines öffentlichen Repositorys kann jeder angemeldete GitHub-Nutzer laden. Bricht auch ab, wenn `TAGEBUCH_KEYSTORE_BASE64` schon gesetzt ist.
- [x] **Schritt 7:** `release.yml` bei Tag `v*`: Tag muss zur Version in `package.json` passen; Node 24, Temurin 21, `sdkmanager "platforms;android-37.0" "build-tools;37.0.0"`; `npm ci`, `check`, `build`, `npx cap sync android`, `./gradlew assembleRelease`; `apksigner verify`; APK als `tagebuch-<version>.apk` ins Release.
- [x] **Schritt 8:** `src/main.js` zeigt vorläufig nur einen Zähler, der über `createSession` speichert. Lokal bauen und prüfen:

```bash
npm run build && npx cap sync android && (cd android && ./gradlew assembleRelease)
$ANDROID_HOME/build-tools/37.0.0/aapt2 dump badging android/app/build/outputs/apk/release/*.apk | grep -E 'package|uses-permission'
```

  Erwartet: `io.github.flog93.tagebuch`; weder `INTERNET` noch `SCHEDULE_EXACT_ALARM`. Antwortet Maven Central mit 429, Googles Spiegel `https://maven-central.storage-download.googleapis.com/maven2/` über ein Init-Skript nutzen, nicht im Repository.
- [x] **Schritt 9:** `docs/installation.md` für den Besitzer: Signaturschlüssel auf einem von zwei Wegen (entweder Repository auf privat stellen und `keystore.yml` starten, oder öffentlich lassen und den Schlüssel mit `keytool` auf dem eigenen Rechner erzeugen; **nie** in einer Claude-Sitzung und nie als Artefakt eines öffentlichen Repositorys), Secrets anlegen, Schlüssel erzeugen und **im Passwortmanager sichern**, Artefakt löschen; kostenloses Google-Konto „limited distribution“ einrichten (Google-Konto mit Bestätigung in zwei Schritten, Zahlungsprofil, Kontakt-E-Mail; kein Ausweis), Paketname und Fingerabdruck registrieren, ihr Gerät per Link oder QR-Code einladen; APK laden und installieren. Abläufe vorher auf der offiziellen Seite nachlesen: `developer.android.com/developer-verification/guides/limited-distribution`.
- [ ] **Schritt 10:** Commit „Ergänze Android-Projekt und Release-Ablauf“. Anhalten, bis der Besitzer die beiden Secrets nach `docs/installation.md` gesetzt hat. Dann Tags `v0.1.0` und danach `v0.1.1`.

> **HALT – der Besitzer prüft auf einem echten Handy.** v0.1.0 installieren, zählen, App beenden, öffnen (Zahl bleibt), v0.1.1 darüber installieren (Zahl bleibt), Flugmodus. Startet die App nicht oder bleibt leer, zuerst `INTERNET` wieder zulassen, dann die CSP prüfen. Muss `INTERNET` bleiben, das in `docs/entwurf.md` Abschnitt 7 vermerken. Erst nach einem „läuft“ weiter.

---

## Etappe 2: Bubbles

### Aufgabe 5: App-Rahmen und Zwänge

**Dateien:** `src/main.js`, `src/styles/*`, `src/ui/router.js`, `src/ui/nav.js`, `src/ui/app.js`, `src/ui/screens/compulsions.js`, `compulsion.js`, `compulsion-form.js`, `tests/router.test.mjs`, `tests/ui/compulsions.mjs`, `tests/ui/helpers.mjs`

**Liefert:** `parseRoute(hash): { screen, params }`, `go(hash)`; `App = { session, platform, today(): string, render(): void, notifyDeleted(text): void }`. Jeder Bildschirm ist `(app: App, params) => HTMLElement`.

Routen: `#/zwaenge`, `#/zwaenge/neu`, `#/zwaenge/:id`, `#/zwaenge/:id/bearbeiten`, `#/kalender/:monat?`, `#/tag/:datum`, `#/tag/:datum/:id`, `#/auswertung/zahlen|lichtblicke`, `#/einstellungen/:bereich?`. Unbekanntes und gelöschte IDs führen zu `#/zwaenge`.

- [ ] **Schritt 1:** Farben als CSS-Variablen. Fläche / Punkt: mint `#bfe8df`/`#0f8f7f`, peach `#ffd9b8`/`#d9623f`, lilac `#dcd3f7`/`#7a5fd0`, yellow `#ffe79a`/`#b07d00`, sky `#c9e4fb`/`#2b7fc4`, rose `#fbd3e2`/`#c2477f`. Diese Reihenfolge ist auf Farbfehlsichtigkeit geprüft; neue Zwänge bekommen die erste freie. Grund `#fffaf2`, Text `#23343a`, gedämpft `#566a70`, Knopf `#0b6a5e`. Größen in `rem`, damit die Schriftgröße des Handys wirkt.
- [ ] **Schritt 2: Ablauf-Test schreiben** (`tests/ui/compulsions.mjs`, gegen `vite preview`, 384 × 800; Playwright über `createRequire(import.meta.url)('playwright')`, nicht als Paket):
  1. Leere App zeigt Einladung und „+ Neuer Bereich“.
  2. Drei Zwänge anlegen, den dritten nach oben schieben, neu laden: Reihenfolge bleibt.
  3. Ohne Namen speichern: „Bitte einen Namen eingeben.“, nichts angelegt.
  4. Zwang mit zwei Einträgen löschen: Nachfrage nennt „2 Einträge“ und bietet zuerst „Archivieren“. Nach dem Löschen „Rückgängig“ tippen: Zwang samt Einträgen ist wieder da.
  5. Löschen, dann **einen anderen Zwang ändern**: Die alte Meldung ist weg, „Rückgängig“ kann die falsche Änderung nicht mehr treffen.
  6. Name mit `<img src=x onerror=…>` erscheint als Text.
  7. Doppeltipp auf „Speichern“ legt nur einen Zwang an.
  8. Zurück-Taste schließt zuerst das Blatt, dann den Bildschirm, zuletzt `platform.leaveApp()`.
- [ ] **Schritt 3:** Umsetzen nach Bild 1 und 2. `notifyDeleted` merkt sich `session.lastStep()`, blendet die Meldung bei jedem weiteren Commit aus und nimmt nur diesen Schritt zurück. Formular mit „Speichern“; Verlassen mit Änderungen fragt „Änderungen verwerfen?“. Reiterwechsel ersetzt den Verlaufseintrag, damit die Zurück-Taste nicht durch alle Reiter läuft. 600 ms nach einem Bildschirmwechsel werden Tipps ignoriert (`GHOST_MS` aus der Vorlage `js/main.js`).
- [ ] **Schritt 4:** Startzustände: `corrupt` zeigt „Deine Daten lassen sich gerade nicht lesen. Es wurde nichts überschrieben.“ mit „Sicherung einspielen“ (ab Aufgabe 11) und „Neu beginnen“ (Nachfrage, dann `recover`). `newer` bittet um die neuere App-Version. Speicherfehler: Balken „Nicht gespeichert. Ist der Speicher voll?“ mit „Erneut versuchen“.
- [ ] **Schritt 5:** `npm run check && npm run test:ui` grün, Bildschirmfotos mit Bild 1 und 2 vergleichen, Commit „Baue Bubbles mit Bearbeiten und Rückgängig“.

---

## Etappe 3: Kalender und Eintrag

### Aufgabe 6: Kalender und Tageseintrag

**Dateien:** `src/ui/screens/calendar.js`, `day.js`, `entry.js`, `src/ui/rating.js`, `tests/ui/entry.mjs`

**Nutzt:** `monthGrid, formatDay, setEntry, stepCount, parseCount, Session.commit({ group })`.
**Liefert:** `ratingRow({ label, tenIs, low, high, value, onChange(value|null) }): HTMLElement`.

- [ ] **Schritt 1: Ablauf-Test schreiben:**
  1. „Heute eintragen“ → Zwang wählen → + zweimal, Leidensdruck 5, „Fertig“: Kalender zeigt den Punkt, der Tipp auf den Tag „Kontrollieren: 2-mal“.
  2. Nochmaliger Tipp auf die 5 leert den Wert. Alles geleert: kein Punkt, kein Eintrag.
  3. „Kein Zwang an diesem Tag“ setzt 0 und lässt Leidensdruck stehen; Kalender zeigt den Ring und den Text „kein Zwang“.
  4. Zahl antippen, `1000` eingeben: wird nicht übernommen, Hinweis „Bitte 0 bis 999“.
  5. Notiz tippen und **ohne „Fertig“** `pause` auslösen, Seite neu laden: Notiz ist da.
  6. Uhr auf 23:59 (`page.clock`), Eintrag öffnen, auf 00:01 stellen, Wert setzen: Er steht beim alten Tag. Zurück auf der Startseite führt „Heute eintragen“ zum neuen Tag.
  7. Morgiger Tag ist nicht antippbar, ein Tag vor zwei Jahren ist änderbar.
  8. Ein Eintrag mit sechs Änderungen ist **ein** Schritt beim Zurücknehmen.
  9. „Eintrag löschen“ gibt es nur bei vorhandenem Eintrag; danach bringt „Rückgängig“ ihn vollständig zurück.
- [ ] **Schritt 2:** Umsetzen nach Bild 3 und 4. Eintrag-Commits mit `group: 'entry:<datum>:<id>'`, `endGroup()` beim Verlassen. Notiz 400 ms verzögert speichern, bei `pause`, Verlust des Fokus und Verlassen sofort, danach `session.flush()`. Skalenenden: Leidensdruck „kaum/sehr stark“, Standhalten „gar nicht/sehr gut“, eigene gute „wenig/viel“, eigene belastende „kaum/sehr stark“. Bei `resume` Datum neu bestimmen und zeichnen, außer im offenen Eintrag.
- [ ] **Schritt 3:** Kalender-Punkte: nicht archivierte Zwänge in ihrer Reihenfolge, höchstens drei, dann „+“. `aria-label` je Tag nennt Datum und Inhalt. Leere Tage ohne jede Kennzeichnung.
- [ ] **Schritt 4:** Grün, Bildvergleich, Commit „Baue Kalender und Tageseintrag“.

### Aufgabe 7: Eigene Skalen und Hilfen

**Dateien:** `src/ui/screens/scale-sheet.js`, `src/ui/screens/settings.js` (Bereiche `skalen`, `hilfen`, `archiv`, `schritte`), `tests/ui/scales.mjs`

- [ ] **Schritt 1: Ablauf-Test schreiben:** Eigene Skala „Innere Ruhe“ (10 = gut) aus dem Eintrag heraus anlegen: erscheint sofort und behält die schon gesetzten Werte des Eintrags. Ohne gewählte Bedeutung kein Anlegen („Bitte wähle, was eine 10 bedeutet.“). Vorschlag „Anspannung“ antippen: angelegt, verschwindet aus den Vorschlägen. Skala mit Werten ausschalten: fehlt im Eintrag, Werte bleiben erhalten. Löschen nennt die Zahl betroffener Einträge und ist rückgängig zu machen. Eingebaute haben keinen Löschknopf. Hilfe aus dem Eintrag anlegen: ist sofort ausgewählt. „Letzte Schritte“ zeigt die Liste und nimmt immer den neuesten zurück. Archivierten Zwang wiederherstellen.
- [ ] **Schritt 2:** Umsetzen nach Bild 5, grün, Commit „Ergänze eigene Skalen und Hilfen“.

---

## Etappe 4: Auswertung

### Aufgabe 8: Zahlen berechnen

**Dateien:** `src/core/stats.js`, `tests/stats.test.mjs`

**Liefert** (`compulsionId: null` heißt alle, **samt Archivierten**):

```js
/** @typedef {{ compulsionId: string|null, range: Range }} Filter */
summarize(state, filter): {
  total: number, daysWithEntry: number, daysWithAny: number, countDays: number, avgCount: number|null,
  scales: { id, name, tenIs, avg, min, max, n }[],      // nur Skalen mit Werten im Zeitraum, auch ausgeschaltete
  helpers: { id, name, days, avgResist: number|null }[], // häufigste zuerst, bei Gleichstand Listenreihenfolge
  perCompulsion: { id, name, total }[] }
series(state, filter, measure: 'count' | scaleId): { bucket: 'day'|'week', points: { date: string, value: number|null }[] }
dailyValues(state, filter, measure): Map<string, number>   // Anzahl je Tag summiert, Skala je Tag gemittelt
```

- [ ] **Schritt 1: Test schreiben** mit `decemberState()`, Zwang `k`, ganzer Dezember. Mittelwerte ungerundet berechnen, hier gerundet verglichen:

```js
assert.deepEqual([r.total, r.daysWithEntry, r.daysWithAny, r.countDays, formatNumber(r.avgCount)], [63, 20, 19, 20, '3,2'])
assert.deepEqual(r.scales.map((s) => [s.id, formatNumber(s.avg), s.min, s.max, s.n]), [['distress', '5,5', 3, 8, 19], ['resist', '5,6', 2, 8, 19]])
assert.deepEqual(r.helpers.map((h) => [h.id, h.days, h.avgResist === null ? null : formatNumber(h.avgResist)]), [['h1', 8, '7,4'], ['h2', 2, null]])
// Tagesreihe: 31 Punkte, 3. Dezember null, 19. Dezember 0
// ab 32 Tagen Wochen: 2026-12-01 bis 2027-01-05
assert.deepEqual(week.points, [['2026-12-01', 21], ['2026-12-07', 20], ['2026-12-14', 11], ['2026-12-21', 8], ['2026-12-28', 3], ['2027-01-04', null]].map(([date, value]) => ({ date, value })))
// alle: total 65, perCompulsion [['k', 63], ['o', 2]], am 2. Dezember zusammen 6
// ohne Einträge: total 0, avgCount null, scales [], nie NaN
```

- [ ] **Schritt 2:** Umsetzen. Wochenpunkt trägt den Montag, frühestens `range.from`; Anzahl als Summe, Skala als Mittel der Werte. `avgCount` teilt durch Tage **mit notierter Anzahl**. `avgResist` erst ab 3 Tagen mit Standhalten-Wert.
- [ ] **Schritt 3:** Grün, Commit „Berechne Auswertung“.

### Aufgabe 9: Lichtblicke berechnen

**Dateien:** `src/core/highlights.js`, `tests/highlights.test.mjs`

**Nutzt:** `dailyValues, summarize, halves`. **Liefert:** `highlights(state, filter): { kind: 'resisted'|'rarer'|'scale'|'helper'|'free'|'looked', title: string, text: string }[]`

Texte (Einzahl in Klammern); `{name}` in typografischen Anführungszeichen:

| Art | Titel | Text |
|---|---|---|
| resisted | An {n} Tagen konntest du gut standhalten. (An einem Tag …) | Das waren Tage mit 7 oder mehr. (Das war ein Tag …) |
| rarer | Es ist seltener geworden. | In der ersten Hälfte waren es im Schnitt {a} am Tag, in der zweiten {b}. |
| scale | „{name}“ ist gestiegen. / ist gesunken. | Anfangs im Schnitt {a}, zuletzt {b}. |
| helper | „{name}“ hast du am häufigsten notiert. | An {n} Tagen stand es bei „Was hat geholfen?“. |
| free | {n} Tage ganz ohne. (Ein Tag ganz ohne.) | Da hast du notiert: kein Zwang. |
| looked | Du hast an {n} Tagen hingeschaut. (an einem Tag) | Auch schwere Tage gehören dazu. |

- [ ] **Schritt 1: Test schreiben:**

```js
const cards = highlights(decemberState(), { compulsionId: 'k', range: december })
assert.deepEqual(cards.map((c) => c.kind), ['resisted', 'rarer', 'scale', 'helper'])   // höchstens 4, free entfällt hier
assert.equal(cards[0].title, 'An 8 Tagen konntest du gut standhalten.')
assert.equal(cards[1].text, 'In der ersten Hälfte waren es im Schnitt 4,2 am Tag, in der zweiten 1,6.')
assert.equal(cards[2].title, '„Standhalten“ ist gestiegen.')
assert.equal(cards[2].text, 'Anfangs im Schnitt 4,5, zuletzt 7,4.')
```

  Dazu: 4 statt 5 Werte in einer Hälfte → kein Vergleich. Rückgang 14 % → keine Karte, genau 15 % → Karte. Skala genau 1,0 besser → Karte; eine belastende Skala, die steigt → keine. Verlauf rückwärts (es wird schlimmer), Standhalten überall unter 7, keine Hilfen → nur `looked`. Ohne Einträge → `[]`. „Alle“: nie `rarer`; der 19. Dezember zählt nicht als `free`, weil `o` dort 1 hat; fehlt der Eintrag von `o` ganz, zählt er auch nicht. Januar am 10. betrachtet (`rangeOf`): Hälften teilen den 1. bis 10., nicht den ganzen Monat.
  Kein Titel und kein Text enthält „Serie“, „in Folge“, „wirkt“, „weil“, „leider“.
- [ ] **Schritt 2:** Umsetzen. Bei mehreren verbesserten Skalen nur die mit der größten Verbesserung. Vergleiche mit Toleranz `1e-9`. `looked` nur, wenn sonst keine Karte entsteht.
- [ ] **Schritt 3:** Grün, Commit „Berechne Lichtblicke“. (Bild 7 zeigt 4,3 und 1,8, weil dort anders geteilt wurde. Es gilt der Test.)

### Aufgabe 10: Auswertung zeichnen

**Dateien:** `src/ui/charts.js`, `src/ui/screens/insights.js`, `tests/charts.test.mjs`, `tests/ui/insights.mjs`

**Liefert:** `chartGeometry(series, { kind: 'bar'|'line', width, height, max }): { bars, segments, dots, zeros, xTicks, yTicks }` ohne DOM, auch fürs PDF; `chartSvg(geometry, label)`; `chartTable(series)`.

- [ ] **Schritt 1: Tests schreiben.** `chartGeometry`: eine Lücke trennt `segments`; 0 wird Ring in `zeros`, kein Balken; `null` wird weder noch; `yTicks` der Skalen `[1, 5, 10]`; ein einzelner Punkt und eine leere Reihe ergeben keine `NaN`. Ablauf: Filter Zwang und Zeitraum wirken auf beide Reiter und bleiben beim Wechsel; eigener Zeitraum mit „von“ nach „bis“ tauscht die Daten; Tipp auf einen Balken zeigt Datum und Zahl; „Als Tabelle zeigen“; leerer Zustand „Hier erscheint etwas, sobald du etwas notiert hast.“
- [ ] **Schritt 2:** Umsetzen nach Bild 6 und 7. Voreinstellung: erster Zwang, 30 Tage; archivierte Zwänge stehen unten in der Auswahl. Je Skala Ø, niedrigster und höchster Wert und „aus n Einträgen“. Bei „Alle“ zusätzlich die Anzahl je Zwang als Liste. Hilfen mit Tagen und, falls vorhanden, Ø Standhalten. Säulen und Linien in `#0f8f7f`, Gitter `#e6e1d7`, Linien 2 px, Punkte ab 8 px Durchmesser, Tippflächen größer als die Marke. Ein Diagramm je Maß, nie zwei Achsen. Bei Wochenwerten „pro Woche“ im Titel. Unter den Zahlen: „Tage ohne Eintrag bleiben leer und zählen nicht mit.“
- [ ] **Schritt 3:** Grün, Bildvergleich, Commit „Zeige Zahlen und Lichtblicke“.

---

## Etappe 5: Mitnehmen und schützen

### Aufgabe 11: Sicherung

**Dateien:** `src/core/backup.js`, `src/core/crypto.js`, `src/ui/screens/backup.js`, `tests/backup.test.mjs`, `tests/ui/backup.mjs`

**Liefert:** `createBackup(state, password, now): Promise<{ name, text }>`, `readBackup(text, password): Promise<State>` (wirft `NotABackupError`, `WrongPasswordError`, `NewerVersionError`, `InvalidDataError`), `backupHintDue(state, today): boolean`, `withImported(current, imported): State` (behält `current.settings`).

- [ ] **Schritt 1: Tests schreiben:** Hin und zurück ergibt denselben Inhalt; Name `tagebuch-sicherung-2027-01-10.json`; Klartext taucht nicht in der Datei auf; falsches Passwort; irgendeine JSON-Datei → `NotABackupError`; Datei mit `iterations` unter 100 000 oder über 5 000 000 → `NotABackupError` (kein Einfrieren); `withImported` lässt `lock` und `reminderTime` unverändert. `backupHintDue`: nein ohne Einträge; ja, wenn die letzte Sicherung, ersatzweise der älteste Eintrag, mindestens 30 Tage her ist **und** die Karte nicht in den letzten 30 Tagen weggeklickt wurde.
- [ ] **Schritt 2:** Umsetzen. Passwort zweimal, mindestens 8 Zeichen, Hinweis „Ohne dieses Passwort lässt sich die Sicherung nicht öffnen. Niemand kann es zurücksetzen.“ `lastBackupAt` nur nach `'shared'` setzen, `undoable: false`. Dateiauswahl **ohne** `accept`, sonst graut Android passende Dateien aus. Vor dem Einspielen zeigen, was ersetzt wird („3 Bereiche, 41 Einträge“), danach „Rückgängig“.
- [ ] **Schritt 3:** Karte auf der Startseite, wegklickbar: „Magst du deine Einträge sichern? Dann gehen sie bei einem Handywechsel nicht verloren.“ „Alles löschen“: erst nach Eingabe von `LÖSCHEN`, dann `session.wipe()`, `cleanExports()`, Erinnerung aus, Startseite.
- [ ] **Schritt 4:** Einspielen auch im Startzustand `corrupt` anbinden (über `recover`). Grün, Commit „Ergänze verschlüsselte Sicherung“.

### Aufgabe 12: PDF

**Dateien:** `src/core/pdf-model.js`, `src/pdf/fonts.js`, `src/pdf/render.js`, `src/ui/screens/pdf-export.js`, `tests/pdf-model.test.mjs`, `tests/pdf-render.test.mjs`

**Nutzt:** `summarize, series, highlights, chartGeometry`. **Liefert:**

```js
/** @typedef {{ compulsionIds: string[], range: Range, title: string, sections: { highlights: boolean, numbers: boolean, charts: boolean, days: boolean, notes: boolean } }} PdfOptions */
defaultPdfOptions(state, filter): PdfOptions          // notes: false, title: 'Mein Dezember' bzw. 'Meine Übersicht'
buildPdfModel(state, options): PdfModel               // Blöcke je Zwang: highlights, numbers, chart, days
pdfText(text: string): string                         // entfernt Emojis, Variantenzeichen, Verbinder
renderPdf(model, JsPDF, fonts: { regular: string, bold: string }): jsPDF
pdfFileName(range): string                            // 'tagebuch-2026-12-01-bis-2026-12-31.pdf'
```

- [ ] **Schritt 1: Tests schreiben:** Zahlen gleichen `summarize` (63, 20). Notizen fehlen in der Voreinstellung **im ganzen Modell**, auch nicht versteckt. `pdfText('Tür 🌱 geschafft 👩‍⚕️!')` → `'Tür geschafft !'` (doppelte Leerzeichen zusammenfassen). Zwang mit 40 Zeichen Namen und 200 Einträge mit 1000-Zeichen-Notizen: mehrere Seiten, jede Textzeile liegt innerhalb der Seitenränder (gezeichnete Koordinaten über eine Aufzeichnung der `text`-Aufrufe prüfen). Kein Name und kein Hinweis auf die App in den Datei-Eigenschaften außer dem Titel.
- [ ] **Schritt 2:** Umsetzen nach Bild 8: A4 hoch, Noto Sans eingebettet, Kopffläche in der Farbe des Zwangs, runde Karten, „Seite x von y“. Diagramme als Linien und Flächen aus `chartGeometry`, kein Bildschirmfoto. Überschrift nie allein am Seitenende. jsPDF erst beim Export laden (`import()`).
- [ ] **Schritt 3:** Export-Blatt mit Auswahl und dem Hinweis „Das PDF ist nicht geschützt. Wer die Datei hat, kann sie lesen.“ `cleanExports()` läuft bei jedem App-Start.
- [ ] **Schritt 4:** Ein Beispiel rendern, mit `pdftoppm -r 80 -png` in Bilder wandeln und **jede Seite ansehen**: Umlaute, lange Namen, Umbrüche, leere Abschnitte. Commit „Ergänze PDF-Export“.

### Aufgabe 13: Sperre, Erinnerung, Hilfe

**Dateien:** `src/core/lock.js`, `src/ui/lock-screen.js`, `src/ui/screens/settings.js`, `tests/lock.test.mjs`, `tests/ui/settings.mjs`

**Liefert:** `createLock({ enabled, now }): { locked: boolean, onPause(), onResume(), unlocked() }` – gesperrt beim Start und nach mindestens 60 s im Hintergrund.

- [ ] **Schritt 1: Tests schreiben:** 59 s → offen, 60 s → gesperrt, ausgeschaltet → nie. Ablauf: Gesperrt ist der Inhalt nicht im DOM, nicht nur verdeckt. Abbruch lässt „Entsperren“ stehen. `no-device-lock` öffnet mit dem Hinweis „Dein Handy hat keine Bildschirmsperre mehr. Die App-Sperre ist deshalb aus.“ Einschalten verlangt einmal erfolgreiches Entsperren. Ein offener Eintrag ist nach dem Entsperren wieder da.
- [ ] **Schritt 2:** Erinnerung: aus als Voreinstellung, eine Uhrzeit, Vorschlag 19:00. Bei `'denied'` bleibt der Schalter aus: „Android erlaubt der App gerade keine Benachrichtigungen. Du kannst das in den Handy-Einstellungen ändern.“ Sperre und Erinnerung mit `undoable: false` speichern.
- [ ] **Schritt 3:** Hilfe: „Diese App ist ein Notizbuch und ersetzt keine Behandlung. Wenn es dir schlecht geht, sprich mit jemandem.“ Darunter als `tel:`-Knöpfe 112 (Notruf), 116 117 (ärztlicher Bereitschaftsdienst), 0800 111 0 111 und 0800 111 0 222 (TelefonSeelsorge). Nummern vorher auf den offiziellen Seiten prüfen und das Datum im Code vermerken. „Über die App“: Version, Lizenzen, „Deine Einträge bleiben auf diesem Handy.“
- [ ] **Schritt 4:** Grün, Commit „Ergänze Sperre, Erinnerung und Hilfe“.

---

## Etappe 6: Abnahme

### Aufgabe 14: Prüfung und Version 1.0

**Dateien:** `docs/pruefliste.md`, `docs/anleitung.md`, `tests/ui/layout.mjs`, App-Symbol, Startbild

- [ ] **Schritt 1:** Symbol und Startbild: abstraktes Mosaik aus den sechs Farben, ohne Bezug zu Zwängen, Therapie oder Gesundheit. Als anpassbares Android-Symbol samt einfarbiger Fassung.
- [ ] **Schritt 2:** `layout.mjs` öffnet jeden Bildschirm mit Beispieldaten bei 320, 360, 384 und 412 px, jeweils mit 100 % und 150 % Schrift: kein waagerechtes Scrollen, kein abgeschnittener Knopftext, Tippziele ab 44 px. Bei 320 px stehen die Skalen in zwei Reihen. Bildschirmfotos ansehen.
- [ ] **Schritt 3:** Schutzregeln 1–7 aus dem Entwurf einzeln gegen die fertige App prüfen und in `pruefliste.md` mit Fundstelle abhaken.
- [ ] **Schritt 4:** `anleitung.md` für die Nutzerin, eine Seite, freundlich: eintragen, ändern, sichern, Handywechsel. Mit dem Satz: „Du musst nichts vollständig ausfüllen. Lücken sind in Ordnung.“
- [ ] **Schritt 5:** `npm run check`, `npm run test:ui` und `npm run build` grün. Tag `v0.9.0`.

> **HALT – der Besitzer prüft v0.9.0 auf dem Handy** nach `pruefliste.md`: Update über v0.1.1 behält Daten · Flugmodus · App beim Tippen aus der Übersicht wischen · Sperre mit Fingerabdruck und PIN · App-Übersicht zeigt keinen Inhalt · Erinnerung kommt, auch nach Neustart des Handys · PDF teilen und öffnen · Sicherung auf einem zweiten Gerät einspielen · sehr große Schrift.

- [ ] **Schritt 6:** Funde beheben, jeweils zuerst mit einem Test. Danach Version `1.0.0`, Tag `v1.0.0`.
