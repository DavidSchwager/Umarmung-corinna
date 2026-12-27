import { DurableObject } from 'cloudflare:workers';

const PLAETZE = 10;                 // so viele stehen auf der Seite
const LAENGE = 16;                  // so viele Zeichen darf ein Name haben
const LAENGSTENS = 10 * 60e3;       // mehr als zehn Minuten hält niemand
const LUFT = 5e3;                   // so viel darf die Leitung beim Start trödeln
const VERFALL = 60 * 60e3;          // danach zählt ein Spiel nicht mehr
const JE_MINUTE = 60;               // Spiele und Einträge pro Anschluss

/** Eine Liste für alle: Cloudflare legt sie beim ersten Aufruf selbst an, in Westeuropa. */
export class Bestenliste extends DurableObject {
  #andrang = new Map();

  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS liste (schluessel TEXT PRIMARY KEY, name TEXT NOT NULL, ms INTEGER NOT NULL, wann INTEGER NOT NULL) WITHOUT ROWID;
      CREATE INDEX IF NOT EXISTS nach_zeit ON liste (ms DESC, wann);
      CREATE TABLE IF NOT EXISTS spiele (id TEXT PRIMARY KEY, beginn INTEGER NOT NULL) WITHOUT ROWID;
    `);
  }

  /** Die Besten und, wenn eine Zeit dabei ist, welcher Platz das wäre. */
  lies(ms) {
    const { anzahl } = this.sql.exec('SELECT count(*) AS anzahl FROM liste').one();
    const liste = this.sql.exec('SELECT name, ms FROM liste ORDER BY ms DESC, wann LIMIT ?', PLAETZE).toArray();
    return ms === undefined ? { liste, anzahl } : { liste, anzahl, platz: this.#platz(ms) };
  }

  /** Merkt sich, wann ein Spiel begonnen hat. So kann niemand mehr Zeit eintragen, als vergangen ist. */
  beginne(anschluss) {
    if (this.#zuViel(anschluss)) return { fehler: 'andrang' };
    const id = crypto.randomUUID(), jetzt = Date.now();
    this.sql.exec('DELETE FROM spiele WHERE beginn < ?', jetzt - VERFALL);
    this.sql.exec('INSERT INTO spiele VALUES (?, ?)', id, jetzt);
    return { spiel: id };
  }

  /** Ein Name steht nur einmal da, mit seiner besten Zeit. */
  trageEin({ spiel, name, ms }, anschluss) {
    if (this.#zuViel(anschluss)) return { fehler: 'andrang' };
    const sauber = putze(name), jetzt = Date.now();
    if (!sauber) return { fehler: 'name' };
    const [begonnen] = this.sql.exec('SELECT beginn FROM spiele WHERE id = ? AND beginn > ?', String(spiel), jetzt - VERFALL).toArray();
    if (!begonnen) return { fehler: 'spiel' };
    if (!zeitGeht(ms) || ms > jetzt - begonnen.beginn + LUFT) return { fehler: 'zeit' };

    const schluessel = sauber.normalize('NFKC').toLocaleLowerCase('de').replace(/\s/g, '');
    this.sql.exec(`
      INSERT INTO liste VALUES (?, ?, ?, ?)
      ON CONFLICT (schluessel) DO UPDATE SET name = excluded.name, ms = excluded.ms, wann = excluded.wann WHERE excluded.ms > liste.ms
    `, schluessel, sauber, ms, jetzt);
    const steht = this.sql.exec('SELECT name, ms FROM liste WHERE schluessel = ?', schluessel).one();
    return { ...this.lies(), name: steht.name, bestzeit: steht.ms, platz: this.#platz(steht.ms) };
  }

  #platz(ms) {
    return this.sql.exec('SELECT count(*) + 1 AS platz FROM liste WHERE ms > ?', ms).one().platz;
  }

  #zuViel(anschluss) {
    const minute = Math.floor(Date.now() / 60e3), bisher = this.#andrang.get(anschluss);
    if (this.#andrang.size > 5000) this.#andrang.clear();
    const n = bisher?.minute === minute ? bisher.n + 1 : 1;
    this.#andrang.set(anschluss, { minute, n });
    return n > JE_MINUTE;
  }
}

const zeitGeht = ms => Number.isInteger(ms) && ms > 0 && ms <= LAENGSTENS;

/** Steuerzeichen und gestapelte Akzente raus, Leerraum zusammenziehen, kürzen. Leer heißt: kein Name. */
function putze(name) {
  if (typeof name !== 'string' || name.length > 200) return '';
  const glatt = name.normalize('NFC')
    .replace(/(?!\u200d)[\p{C}\p{Zl}\p{Zp}]/gu, '')   // das Verbindungszeichen \u200d hält Emojis zusammen
    .replace(/(\p{M}{2})\p{M}+/gu, '$1')
    .replace(/\s+/g, ' ').trim();
  if (!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(glatt)) return '';
  return Array.from(new Intl.Segmenter('de').segment(glatt), z => z.segment).slice(0, LAENGE).join('').trim();
}

const STATUS = { andrang: 429, name: 400, zeit: 400, spiel: 410 };
const antwort = (daten, status = STATUS[daten.fehler] ?? 200) => Response.json(daten, {
  status,
  headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex, nofollow' },
});

export default {
  async fetch(anfrage, env) {
    const { pathname, searchParams } = new URL(anfrage.url);
    const liste = env.LISTE.getByName('umarmung', { locationHint: 'weur' });
    const anschluss = anfrage.headers.get('cf-connecting-ip') ?? '';

    switch (`${anfrage.method} ${pathname}`) {
      case 'GET /api/liste': {
        const ms = Number(searchParams.get('ms') ?? NaN);
        return antwort(await liste.lies(zeitGeht(ms) ? ms : undefined));
      }
      case 'POST /api/spiel':
        return antwort(await liste.beginne(anschluss));
      case 'POST /api/eintrag': {
        // JSON verlangen: So kann keine fremde Seite heimlich ein Formular hierher schicken
        if (!anfrage.headers.get('content-type')?.startsWith('application/json')) return antwort({ fehler: 'format' }, 415);
        const daten = await anfrage.json().catch(() => null);
        if (!daten || typeof daten !== 'object') return antwort({ fehler: 'format' }, 400);
        return antwort(await liste.trageEin({ spiel: daten.spiel, name: daten.name, ms: daten.ms }, anschluss));
      }
    }
    return antwort({ fehler: 'gibt es nicht' }, 404);
  },
};
