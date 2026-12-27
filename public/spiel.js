import { $, feiern, herz, huepfen, ruhig, stoppuhr } from './countdown.js';
import { ausreisser, GRIFF, kulanz, RUHE } from './lauf.js';

// Knopf drücken, Herz springt heraus, festhalten. Wer es am längsten schafft, steht oben auf der Liste.
const URTEILE = [
  [2, 'Das war ein Handschlag.'],
  [5, 'So umarmt man Steuerberater.'],
  [9, 'Nett, aber da geht noch was.'],
  [14, 'Jetzt wird es gemütlich.'],
  [20, 'Genau so. Bitte merken!'],
  [28, 'Fest wie eine Oma-Umarmung.'],
  [38, 'Corinna wird schon nervös.'],
  [50, 'Jetzt gib es wieder her!'],
  [Infinity, 'Loslassen ist keine Option.'],
];
const ANTIPPEN = 700;                                // kürzer gilt als Antippen, nicht als Versuch
const PANNEN = {
  name: 'Der Name geht hier leider nicht.',
  spiel: 'Zu lange her. Drück nochmal!',
  zeit: 'Die Zeit passt nicht. Drück nochmal!',
  andrang: 'Gerade ist viel los. Gleich nochmal!',
  netz: 'Keine Verbindung. Gleich nochmal!',
};

const buehne = $('buehne'), knopf = $('knopf'), figur = $('ausreisser'), eintrag = $('eintrag'), feld = $('name'), einnaehen = eintrag.querySelector('button');
const leine = document.querySelectorAll('.leine path');
const KNOPF = { x: 200, y: 612 };                    // Mitte des Knopfs, in Bühneneinheiten
let spiel = null;                                    // läuft gerade
let runde = null;                                    // gerade zu Ende, wartet auf einen Namen
let uhrzurueck = 0, einheit = 1;

const lage = (x, y, dreh = 0, laengs = 1, quer = laengs, richtung = 0) =>
  `translate(${(x * einheit).toFixed(1)}px, ${(y * einheit).toFixed(1)}px) rotate(${richtung.toFixed(3)}rad) scale(${laengs.toFixed(3)}, ${quer.toFixed(3)}) rotate(${(dreh - richtung).toFixed(3)}rad)`;
const modus = art => { buehne.classList.remove('spielt', 'fertig', 'hinweis'); if (art) buehne.classList.add(art); };
const sag = (gross, klein = '') => { $('ausgang').textContent = gross; $('urteil').textContent = klein; };

// ---------- Spielen ----------
function start(finger, tastatur = false) {
  if (spiel) return;
  beiseite();
  const r = buehne.getBoundingClientRect();
  einheit = r.width / 400;
  // Auslauf ist die Tasche, aber nur so weit, wie sie gerade zu sehen ist
  const oben = Math.max(360, 62 - r.top / einheit), unten = Math.min(604, (innerHeight - r.top) / einheit - 56);
  const auslauf = { x: 200, y: (oben + unten) / 2, rx: 122, ry: Math.max(30, (unten - oben) / 2) };
  spiel = { herz: ausreisser(finger.x, finger.y, auslauf), finger, tastatur, sx: 0, sy: 0, daneben: 0, puls: 0, zuletzt: performance.now() };
  for (const a of figur.getAnimations()) a.cancel();
  buehne.classList.remove('flieht');
  modus('spielt');
  $('hand').style.display = tastatur ? '' : 'none';
  sag('Halt mich fest!', tastatur ? 'Mit den Pfeiltasten.' : '');
  navigator.vibrate?.(15);
  requestAnimationFrame(bild);
}

function bild(jetzt) {
  if (!spiel) return;
  const { herz: h, finger: f } = spiel, dt = Math.max(0, Math.min(.05, (jetzt - spiel.zuletzt) / 1000));
  spiel.zuletzt = jetzt;
  h.schritt(dt);
  if (spiel.tastatur) steuere(dt);
  if (h.t * 1000 >= ANTIPPEN) spiel.marke ??= anmelden();

  const weit = Math.hypot(h.x - f.x, h.y - f.y) / GRIFF;
  spiel.daneben = weit > 1 ? spiel.daneben + dt : 0;
  if (spiel.daneben > kulanz(h.t)) return ende('Entwischt!');
  if (h.t > 3 && $('ausgang').textContent) sag('');
  stoppuhr(h.t * 1000);
  zeichne(h, weit, dt);
  requestAnimationFrame(bild);
}

function zeichne(h, weit, dt) {
  const heraus = Math.min(1, h.t / .32) - 1, plopp = Math.max(.1, 1 + 2.7 * heraus ** 3 + 1.7 * heraus ** 2);
  spiel.puls += dt * (1.3 + h.t * .05);
  const schlag = Math.max(0, Math.sin(spiel.puls * 2 * Math.PI)) ** 3 * .06;
  const v = Math.hypot(h.vx, h.vy), zieh = Math.min(.16, v / 2600);
  const zappeln = Math.sin(h.t * 34) * (h.t < RUHE ? .09 * h.t : .035), neig = Math.max(-.32, Math.min(.32, h.vx / 900)) + zappeln;
  figur.style.transform = lage(h.x, h.y, neig, plopp * (1 + schlag + zieh), plopp * (1 + schlag - zieh * .7), Math.atan2(h.vy, h.vx));
  figur.dataset.miene = h.t < RUHE ? 'froh' : weit > .72 ? 'frech' : 'trotzig';

  const x = h.x - Math.sin(neig) * 44, y = h.y + Math.cos(neig) * 44, durchhang = Math.max(4, 60 - .3 * Math.hypot(x - KNOPF.x, y - KNOPF.y));
  const d = `M${KNOPF.x} ${KNOPF.y}Q${((x + KNOPF.x) / 2).toFixed(1)} ${((y + KNOPF.y) / 2 + durchhang).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  for (const e of leine) e.setAttribute('d', d);
  if (spiel.tastatur) $('hand').setAttribute('transform', `translate(${spiel.finger.x} ${spiel.finger.y})`);
}

function ende(ausgang) {
  if (!spiel) return;
  const { herz: h, marke, tastatur } = spiel, ms = Math.floor(h.t * 1000);
  spiel = null;
  pfeile.clear();
  navigator.vibrate?.([30, 50, 70]);
  flieh(h);
  if (ms < ANTIPPEN) {
    stoppuhr();
    modus('hinweis');
    sag('Nicht nur tippen!', 'Festhalten, so lang es geht.');
    uhrzurueck = setTimeout(beiseite, 2800);
    return;
  }
  stoppuhr(ms);
  modus('fertig');
  const urteil = URTEILE.find(([bis]) => ms < bis * 1000)[1];
  sag(ausgang, urteil);
  $('gehalten').textContent = `${zeit(ms)} gehalten.`;
  $('knopf-text').innerHTML = 'Noch<br>mal!';
  runde = { ms, marke, ausgang, urteil };
  uhrzurueck = setTimeout(vonSelbstBeiseite, 60e3);
  fragNachNamen(runde, tastatur || matchMedia('(hover: hover) and (pointer: fine)').matches);
}

/** Das Herz saust aus der Tasche hinauf zu den beiden. */
function flieh(h) {
  figur.dataset.miene = 'frech';
  if (ruhig.matches) return;
  buehne.classList.add('flieht');
  const ab = h.x < 200 ? 16 : -16;
  figur.animate([
    { transform: lage(h.x, h.y) },
    { transform: lage(h.x + ab, h.y + 16, -ab / 60, 1.14, .9), offset: .2, easing: 'cubic-bezier(.45, 0, .8, .5)' },
    { transform: lage(200, 170, ab / 30, .3) },
  ], { duration: 820, easing: 'ease-out' }).onfinish = () => {
    buehne.classList.remove('flieht');
    huepfen();
    for (let i = 0; i < 16; i++) setTimeout(herz, i * 45);
  };
}

/** Zurück zum Countdown. */
function beiseite() {
  clearTimeout(uhrzurueck);
  runde = null;
  modus();
  feld.blur();                                       // sonst bleibt am Handy die Tastatur offen
  eintrag.hidden = true;
  stoppuhr();
  sag('');
  $('gehalten').textContent = '';
  $('knopf-text').innerHTML = 'Drück<br>mich!';
}
function vonSelbstBeiseite() {
  if (!eintrag.hidden && (document.activeElement === feld || feld.value !== name())) uhrzurueck = setTimeout(vonSelbstBeiseite, 30e3);
  else beiseite();
}

// ---------- Finger, Maus, Tastatur ----------
const ort = e => { const r = buehne.getBoundingClientRect(), k = 400 / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; };
const PFEILE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const pfeile = new Set();
let zeiger = null;

function steuere(dt) {
  let x = 0, y = 0;
  for (const p of pfeile) { x += PFEILE[p][0]; y += PFEILE[p][1]; }
  const n = Math.hypot(x, y) || 1, k = 1 - Math.exp(-dt * 14);
  spiel.sx += (x / n * 430 - spiel.sx) * k;
  spiel.sy += (y / n * 430 - spiel.sy) * k;
  spiel.finger.x += spiel.sx * dt;
  spiel.finger.y += spiel.sy * dt;
}

knopf.addEventListener('pointerdown', e => {
  if (e.button || spiel) return;
  zeiger = e.pointerId;
  knopf.setPointerCapture(zeiger);
  start(ort(e));
});
knopf.addEventListener('pointermove', e => { if (spiel && !spiel.tastatur && e.pointerId === zeiger) Object.assign(spiel.finger, ort(e)); });
for (const art of ['pointerup', 'pointercancel', 'lostpointercapture'])
  knopf.addEventListener(art, e => { if (spiel && !spiel.tastatur && e.pointerId === zeiger) ende('Losgelassen!'); });
knopf.addEventListener('contextmenu', e => e.preventDefault());
knopf.addEventListener('touchstart', e => e.preventDefault(), { passive: false });     // sonst kommt am iPhone die Textlupe
document.addEventListener('visibilitychange', () => { if (document.hidden) ende('Losgelassen!'); });

knopf.addEventListener('keydown', e => {
  if (e.key in PFEILE && spiel) { e.preventDefault(); pfeile.add(e.key); }
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) start({ ...KNOPF }, true); }
});
knopf.addEventListener('keyup', e => { pfeile.delete(e.key); if (e.key === ' ') e.preventDefault(); });
knopf.addEventListener('blur', () => { if (spiel?.tastatur) ende('Losgelassen!'); });
knopf.addEventListener('click', e => { if (!e.detail) start({ ...KNOPF }, true); });   // Hilfstechnik kann nur klicken
addEventListener('keydown', e => { if (e.key === 'Escape') spiel ? ende('Losgelassen!') : runde && beiseite(); });

// ---------- Bestenliste ----------
const zeit = ms => {
  const h = Math.floor(ms / 10), minuten = Math.floor(h / 6000);
  const s = (h % 6000 / 100).toLocaleString('de', { minimumFractionDigits: 2, minimumIntegerDigits: minuten ? 2 : 1 });
  return minuten ? `${minuten}:${s}` : `${s} s`;
};
const name = neu => { try { if (neu) localStorage.setItem('umarmung-name', neu); return localStorage.getItem('umarmung-name') ?? ''; } catch { return neu ?? ''; } };

async function frag(pfad, daten) {
  const r = await fetch(`/api/${pfad}`, { signal: AbortSignal.timeout?.(8000), ...daten && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(daten) } });
  const antwort = await r.json();
  if (!r.ok) throw Object.assign(new Error(antwort.fehler), { panne: antwort.fehler });
  return antwort;
}

/** Sagt dem Server, dass ein Spiel läuft. Ohne das nimmt er später keine Zeit an. */
const anmelden = () => frag('spiel', {}).catch(() => new Promise(r => setTimeout(r, 1500)).then(() => frag('spiel', {}))).then(a => a.spiel, () => null);

async function fragNachNamen(diese, gleichTippen) {
  const antwort = await lade(diese.ms);
  if (runde !== diese || !antwort) return;
  $('ausgang').textContent = `${diese.ausgang} Platz ${antwort.platz}${antwort.platz === 1 ? '!' : '.'}`;
  if (antwort.platz === 1) feiern();
  feld.value = name();
  feld.className = schriftart(feld.value);
  eintrag.hidden = false;
  if (gleichTippen) setTimeout(() => { if (runde === diese) { feld.focus({ preventScroll: true }); feld.select(); } }, 500);
}

eintrag.addEventListener('submit', async e => {
  e.preventDefault();
  const diese = runde, wunsch = feld.value.trim();
  if (!diese || diese.unterwegs) return;
  if (!wunsch) return feld.focus();
  diese.unterwegs = einnaehen.disabled = true;
  try {
    const antwort = await frag('eintrag', { spiel: await diese.marke, name: wunsch, ms: diese.ms });
    name(antwort.name);
    if (runde === diese) beiseite();
    zeigeListe(antwort, { ...antwort, ms: diese.ms });
    $('liste').querySelector('.neu')?.scrollIntoView({ block: 'center', behavior: ruhig.matches ? 'auto' : 'smooth' });
  } catch (fehler) {
    if (runde === diese) $('urteil').textContent = PANNEN[fehler.panne] ?? PANNEN.netz;
  }
  diese.unterwegs = einnaehen.disabled = false;
});
feld.addEventListener('input', () => { feld.className = schriftart(feld.value); if (runde) $('urteil').textContent = runde.urteil; });

function element(art, klasse, ...inhalt) {
  const e = document.createElement(art);
  e.className = klasse;
  e.append(...inhalt);
  return e;
}
// Die Schreibschrift kann kein Š, ł oder ş. Solche Namen stehen ganz in der Textschrift, nicht halb und halb.
const schriftart = wer => /(?![A-Za-z0-9À-ÏÑ-ÖØ-Ýß-ïñ-öø-ýÿŒœı])[\p{L}\p{N}]/u.test(wer) ? 'name druck' : 'name';
const reihe = (platz, wer, ms, klasse = '') => element('li', klasse,
  element('b', 'platz', String(platz)),
  element('span', 'band', element('span', schriftart(wer), wer), ' ', element('span', 'zeit', zeit(ms))));

let gezeigt = '';
/** neu: der Eintrag, der gerade dazugekommen ist. */
function zeigeListe({ liste, anzahl }, neu) {
  const stand = JSON.stringify([liste, anzahl, name(), neu?.platz]);
  if (stand === gezeigt) return;
  gezeigt = stand;
  const gleich = (a, b) => a?.localeCompare(b, 'de', { sensitivity: 'accent' }) === 0;
  const zeilen = liste.map((e, i) => reihe(i + 1, e.name, e.ms, [gleich(e.name, name()) && 'ich', gleich(neu?.name, e.name) && 'neu'].filter(Boolean).join(' ')));
  const extra = neu && neu.platz > liste.length;
  if (extra) zeilen.push(reihe(neu.platz, neu.name, neu.bestzeit, 'ich neu abstand'));
  for (let i = liste.length; i < 3; i++) zeilen.push(element('li', 'leer', element('b', 'platz', String(i + 1)), element('span', 'band', i ? '' : 'Hier ist noch frei')));
  $('liste').replaceChildren(...zeilen);
  if (liste.length) $('liste').querySelector('.platz').insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 32 30" aria-hidden="true"><use href="#herz"/></svg>');
  $('liste').removeAttribute('aria-busy');
  const rest = anzahl - liste.length - (extra ? 1 : 0), schlechter = neu && neu.bestzeit > neu.ms;
  $('liste-fuss').textContent = schlechter ? `${neu.name} steht schon mit ${zeit(neu.bestzeit)} da. Mit einem anderen Namen gibt es einen eigenen Platz.`
    : rest > 0 ? `und ${rest} weitere` : '';
}

async function lade(ms) {
  try {
    const antwort = await frag(ms ? `liste?ms=${ms}` : 'liste');
    zeigeListe(antwort);
    return antwort;
  } catch {
    $('liste-fuss').textContent = 'Die Liste ist gerade nicht erreichbar. Festhalten üben geht trotzdem.';
    gezeigt = '';
    return null;
  }
}

lade();
setInterval(() => { if (!document.hidden && !spiel && !runde) lade(); }, 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !runde) lade(); });
