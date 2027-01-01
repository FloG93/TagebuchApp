# Installation – was du einmal tun musst

Damit die App aufs Handy kommt und sich später aktualisieren lässt, braucht sie
einen **Signaturschlüssel**. Das ist eine Datei mit Passwort, an der Android
erkennt, dass ein Update wirklich von dir kommt.

> **Wichtig:** Geht der Schlüssel oder das Passwort verloren, lässt sich die
> installierte App nie mehr aktualisieren. Beides gehört in deinen
> Passwortmanager. Gib den Schlüssel und das Passwort niemandem, auch nicht in
> einen Chat mit Claude.

## Teil 1: Schlüssel erzeugen (etwa 15 Minuten)

Am einfachsten am Computer, im Browser. Dafür wird das Repository kurz privat,
denn sonst könnte jeder den Schlüssel herunterladen.

1. **Auf privat stellen:** github.com/FloG93/TagebuchApp → *Settings* → ganz unten
   *Change repository visibility* → *Change to private*.
2. **Passwort ausdenken:** Lass deinen Passwortmanager eines erzeugen, mindestens
   20 Zeichen, nur Buchstaben und Zahlen. Speichere es dort als „Tagebuch Schlüssel“.
3. **Passwort bei GitHub hinterlegen:** *Settings* → *Secrets and variables* →
   *Actions* → *New repository secret*. Name: `TAGEBUCH_KEYSTORE_PASSWORD`,
   Wert: das Passwort.
4. **Schlüssel erzeugen:** Reiter *Actions* → links *Signaturschlüssel erzeugen* →
   *Run workflow*. Nach etwa einer Minute erscheint ein grüner Haken.
5. **Herunterladen:** den Lauf anklicken → unten bei *Artifacts*
   `tagebuch-schluessel`. In der ZIP-Datei liegen drei Dateien.
6. **Im Passwortmanager sichern:** die Datei `tagebuch.keystore` als Anhang beim
   Eintrag „Tagebuch Schlüssel“. Kann dein Passwortmanager keine Anhänge, kopiere
   stattdessen den ganzen Text aus `keystore-base64.txt` in eine Notiz.
7. **Zweites Secret anlegen:** wie in Schritt 3, Name `TAGEBUCH_KEYSTORE_BASE64`,
   Wert: der ganze Text aus `keystore-base64.txt` (eine lange Zeile).
8. **Aufräumen:** im Lauf aus Schritt 5 oben rechts *…* → *Delete workflow run*.
   Damit ist auch das Artefakt weg. Lösche die ZIP-Datei und den entpackten Ordner
   auf deinem Computer und leere den Papierkorb.
9. **Wieder öffentlich (wenn du möchtest):** erst **nach** Schritt 8, wie in
   Schritt 1. Die beiden Secrets bleiben geheim.

Behalte den Inhalt von `fingerabdruck.txt` für Teil 2 (er ist nicht geheim).

*Anderer Weg, ohne das Repository privat zu stellen:* Wer Java installiert hat,
kann den Schlüssel am eigenen Rechner erzeugen:

```
keytool -genkeypair -keystore tagebuch.keystore -alias tagebuch -keyalg RSA -keysize 4096 -validity 10950 -dname CN=Tagebuch
base64 -w0 tagebuch.keystore > keystore-base64.txt
keytool -list -v -keystore tagebuch.keystore -alias tagebuch
```

(Auf dem Mac `base64 -i tagebuch.keystore -o keystore-base64.txt`.) Der
Fingerabdruck steht in der Zeile `SHA256:`. Danach weiter ab Schritt 6.

**Dann sag Claude: „Die Secrets sind gesetzt.“** Claude stößt den Bau an. Nach
etwa zehn Minuten liegt die APK unter *Releases*.

## Teil 2: Google-Entwicklerkonto (kostenlos)

Google verlangt künftig (weltweit ab 2027) auch für Apps außerhalb des Play
Stores eine Anmeldung. Das Konto „limited distribution“ kostet nichts, braucht
keinen Ausweis und reicht für bis zu 50 Geräte.

Du brauchst: ein Google-Konto mit Bestätigung in zwei Schritten, ein
Google-Zahlungsprofil (für Name und Anschrift, es wird nichts abgebucht) und
eine Kontakt-E-Mail.

1. Anmelden: <https://android.google.com/developerconsole/developers> und den
   Kontotyp **Limited distribution** wählen.
2. Unter **Packages** die App eintragen: Paketname
   `io.github.flog93.tagebuch`, dazu der Fingerabdruck (SHA-256) aus Teil 1.
3. Falls Google einen Besitznachweis verlangt: Die Konsole zeigt dann einen
   kurzen Text, der in die App gehört. Gib Claude diesen Text, Claude baut die
   passende APK.
4. Das Handy einladen: In der Konsole einen Link oder QR-Code erzeugen, auf dem
   Handy öffnen und zustimmen.

Die genauen Klickwege kann Google ändern. Stand 1. Januar 2027:
<https://developer.android.com/developer-verification/guides/limited-distribution>

## Teil 3: Auf dem Handy installieren

1. Auf dem Handy <https://github.com/FloG93/TagebuchApp/releases> öffnen und die
   Datei `tagebuch-….apk` laden. (Ist das Repository privat, musst du dabei bei
   GitHub angemeldet sein.)
2. Die Datei antippen. Android fragt, ob der Browser Apps installieren darf:
   einmal erlauben.
3. Bei einem Update genauso, **ohne** die alte App vorher zu löschen. Beim Löschen
   wären alle Einträge weg.
