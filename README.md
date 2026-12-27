# Umarmung

Der Countdown, bis ich Corinna wieder umarmen kann: <https://umarmung.davidschwager.com>

Auf der Tasche sitzt ein Knopf. Wer ihn drückt, bekommt ein Herz unter den Finger, das weglaufen will.
Wer es am längsten festhält, steht oben auf der Bestenliste, die alle Besucher teilen.

## Einstellen

- **Datum:** oben in `public/countdown.js`. `ZIEL` ist der Moment der Umarmung (`+01:00` ist Winterzeit,
  `+02:00` Sommerzeit), `START` der Beginn der Naht. Überschrift, Etikett und Naht richten sich danach.
  Wer die letzten Sekunden vorab sehen will, hängt `#finale` an die Adresse.
- **Schwierigkeit:** oben in `public/lauf.js`. `tempo` sagt, wie schnell das Herz mit der Zeit wird,
  `GRIFF`, wie nah der Finger dranbleiben muss.
- **Sprüche:** oben in `public/spiel.js`.

## Veröffentlichen

Jeder Push auf `main` geht von selbst online: Cloudflare baut das Projekt `umarmung-corinna` aus diesem
Repository. Es gibt keinen Build-Schritt. Cloudflare liefert den Ordner `public/` aus, `src/bestenliste.js`
beantwortet nur `/api/`.

Lokal ansehen: `npx wrangler dev`

## Bestenliste

Gespeichert werden Name, Zeit und Zeitpunkt, sonst nichts. Jeder Name steht einmal da, mit seiner besten Zeit.
Die Daten liegen in einem Durable Object, das Cloudflare beim ersten Deploy selbst anlegt.

Einen Eintrag löschen: im Cloudflare-Dashboard unter **Durable Objects** die `Bestenliste` öffnen, auf
**Data Studio** klicken, als Namen `umarmung` eingeben und im Reiter **Query** ausführen:

```sql
DELETE FROM liste WHERE name = 'Name';
```
