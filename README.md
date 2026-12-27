# Umarmung

Der Countdown, bis ich Corinna wieder umarmen kann: <https://umarmung.davidschwager.com>

Die ganze Seite liegt in `public/`. Es gibt keinen Build-Schritt.

## Neues Datum

Oben in `public/countdown.js`:

- `ZIEL`: der Moment der Umarmung. `+01:00` ist Winterzeit, `+02:00` Sommerzeit.
- `START`: ab wann die Naht wächst.

Überschrift, Etikett und Naht richten sich danach. Wer die letzten Sekunden vorab sehen will,
hängt `#finale` an die Adresse.

## Veröffentlichen

Beide Wege setzen voraus, dass `davidschwager.com` im selben Cloudflare-Konto liegt und es für
`umarmung` dort noch keinen DNS-Eintrag gibt. Sie beginnen im
[Cloudflare-Dashboard unter Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages).

**Von Hand:** **Create application**, **Get started**, **Drag and drop your files**. Den Inhalt von
`public/` hochladen, **Deploy site**, danach im Projekt unter **Custom domains** die Adresse
`umarmung.davidschwager.com` eintragen.

**Automatisch bei jedem Push:** **Create application**, **GitHub**, dieses Repository auswählen,
**Save and Deploy**. Der Projektname muss `umarmung-corinna` lauten. Die Adresse steht schon in
`wrangler.jsonc`.

Lokal ansehen: `npx wrangler dev`
