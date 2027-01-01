# Tagebuch

Android-App (Capacitor), mit der eine Person ihre Zwänge für sich selbst festhält.
Entwurf: `docs/entwurf.md` (gilt bei jedem Widerspruch), Bilder: `docs/entwuerfe.html`,
Bauplan: `docs/bauplan.md`.

Der Besitzer programmiert nicht selbst: kurz, deutsch, ohne Fachbegriffe antworten und
ehrlich sagen, was getestet ist und was nicht.

## Schutzregeln (gehen allem vor)

1. Keine Serien, Punkte, Abzeichen, Prozent „vollständig“ und keine Ranglisten.
2. Leere Tage sind neutral: kein Rot, kein Hinweis, keine Nachfrage.
3. Jedes Feld ist freiwillig, ein einziger Wert genügt.
4. Kein Eintrag ≠ 0. „Nichts notiert“ zählt nirgends als guter Tag.
5. Ermutigende Sätze beruhen immer auf echten Einträgen. Keine Beschwichtigung
   („alles wird gut“, „der Herd ist sicher aus“), denn Rückversicherung kann Zwänge nähren.
6. Keine Erinnerung als Voreinstellung. Eingeschaltet: höchstens eine am Tag.
7. Keine Ursachen behaupten: „an Tagen mit … notiert“, nie „… wirkt“.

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

## Befehle

- `npm run check` – Typprüfung und Tests
- `npm run test:ui` – Abläufe im Browser (Playwright ist vorinstalliert, kein npm-Paket)
- `npm run build` – App bündeln
