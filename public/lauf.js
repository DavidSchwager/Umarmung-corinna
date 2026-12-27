// So läuft das Herz weg. Alle Maße in Bühneneinheiten: Die Bühne ist 400 breit, die Tasche beginnt bei 290.

// ---------- Hier einstellen: zu leicht, zu schwer? ----------
export const GRIFF = 58;                                     // so weit darf der Finger von der Mitte des Herzens weg sein
export const kulanz = t => t < 3 ? .6 : .2;                  // so viele Sekunden darf er daneben sein
export const RUHE = 1;                                       // so lange bleibt es nach dem Drücken noch brav
const tempo = t => t < RUHE ? 0 : 30 + 12.5 * (t - RUHE);    // Einheiten je Sekunde, wird immer schneller
const wendig = t => 4.5 + .1 * t;                            // je höher, desto schärfer die Haken

const zufall = (a, b) => a + Math.random() * (b - a);
const zwischen = (a, x, b) => Math.max(a, Math.min(b, x));

/** Ein Herz, das ab (x, y) losläuft und im Auslauf bleibt: { x, y, rx, ry } ist eine Ellipse auf der Tasche. */
export function ausreisser(x, y, auslauf) {
  const herz = { x, y, vx: 0, vy: 0, t: 0 };
  let ziel = null, wechsel = 0;

  // Nächster Haken: irgendwohin im Auslauf, aber nicht gleich nebenan
  function neuesZiel() {
    for (let versuch = 0; versuch < 12; versuch++) {
      const w = zufall(0, 2 * Math.PI), r = Math.sqrt(zufall(.05, 1));
      ziel = { x: auslauf.x + auslauf.rx * r * Math.cos(w), y: auslauf.y + auslauf.ry * r * Math.sin(w) };
      if (Math.hypot(ziel.x - herz.x, ziel.y - herz.y) > .8 * Math.min(auslauf.rx, auslauf.ry)) break;
    }
    wechsel = zufall(.45, 1.25);
  }

  herz.schritt = dt => {
    herz.t += dt;
    const v = tempo(herz.t);
    if (!v) return herz;
    wechsel -= dt;
    if (!ziel || wechsel < 0 || Math.hypot(ziel.x - herz.x, ziel.y - herz.y) < 22) neuesZiel();
    const dx = ziel.x - herz.x, dy = ziel.y - herz.y, weit = Math.hypot(dx, dy) || 1;
    const k = 1 - Math.exp(-dt * wendig(herz.t));
    herz.vx += (dx / weit * v - herz.vx) * k;
    herz.vy += (dy / weit * v - herz.vy) * k;
    herz.x = zwischen(auslauf.x - auslauf.rx - 14, herz.x + herz.vx * dt, auslauf.x + auslauf.rx + 14);
    herz.y = zwischen(auslauf.y - auslauf.ry - 14, herz.y + herz.vy * dt, auslauf.y + auslauf.ry + 14);
    return herz;
  };
  return herz;
}
