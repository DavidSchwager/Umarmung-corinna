{
  // ---------- Hier einstellen ----------
  const ZIEL = new Date('2026-12-28T13:00:00+01:00');   // ab dann wird umarmt
  const START = new Date('2026-12-27T10:40:00+01:00');  // ab hier wird genäht
  const ZONE = 'Europe/Vienna';
  const STICHE = 79;                                    // so viele passen auf die Tasche

  // #finale an die Adresse hängen, um die letzten Sekunden vorab zu sehen
  let versatz = 0;
  const vorspulen = () => { versatz = location.hash === '#finale' ? ZIEL - 8000 - Date.now() : 0; };
  addEventListener('hashchange', vorspulen);
  vorspulen();
  const jetzt = () => Date.now() + versatz;

  const $ = id => document.getElementById(id);
  const buehne = $('buehne'), paar = $('paar'), knopf = $('knopf');
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const zahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;

  // ---------- Countdown ----------
  const kalender = new Intl.DateTimeFormat('de', { timeZone: ZONE, year: 'numeric', month: 'numeric', day: 'numeric' });
  const kalendertag = zeit => {
    const t = Object.fromEntries(kalender.formatToParts(zeit).map(p => [p.type, Number(p.value)]));
    return Date.UTC(t.year, t.month - 1, t.day) / 864e5;
  };

  const felder = [...$('uhr').children].map(f => ({ ziffern: f.querySelectorAll('i'), name: f.querySelector('span') }));
  let warVorbei = null, letzteMinute = null;

  function ticken() {
    const rest = ZIEL - jetzt();
    const vorbei = rest <= 0;
    const s = vorbei ? Math.floor(-rest / 1000) : Math.ceil(rest / 1000);
    const [tage, stunden, minuten, sekunden] = [Math.floor(s / 86400), Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];

    // unter 100 Stunden: Stunden, Minuten, Sekunden. Darüber: Tage, Stunden, Minuten.
    const werte = stunden < 100
      ? [[stunden, 'Stunde', 'Stunden'], [minuten, 'Minute', 'Minuten'], [sekunden, 'Sekunde', 'Sekunden']]
      : [[Math.min(tage, 99), 'Tag', 'Tage'], [stunden % 24, 'Stunde', 'Stunden'], [minuten, 'Minute', 'Minuten']];
    werte.forEach(([n, eins, viele], i) => {
      felder[i].ziffern[0].style.setProperty('--z', Math.floor(n / 10));
      felder[i].ziffern[1].style.setProperty('--z', n % 10);
      felder[i].name.textContent = n === 1 ? eins : viele;
    });

    const minute = Math.floor(s / 60);
    if (minute !== letzteMinute || vorbei !== warVorbei) {
      const dauer = `${zahl(stunden, 'Stunde', 'Stunden')} und ${zahl(minuten, 'Minute', 'Minuten')}`;
      const naechte = kalendertag(ZIEL) - kalendertag(jetzt());
      // Zahl = Breite der Zeile in em, damit sie auf jedes Handy passt
      const [titel, em] = vorbei ? ['Hab dich!', 4.3]
        : naechte > 0 ? [`Noch ${naechte}× schlafen.`, naechte > 9 ? 8.7 : 8.1]
        : ['Heute wird umarmt!', 9.2];
      $('titel').textContent = titel;
      $('titel').style.setProperty('--em', em);
      $('satz-vor').textContent = vorbei ? 'so lang lass ich' : 'bis ich';
      $('satz-nach').textContent = vorbei ? 'schon nicht mehr los' : 'wieder umarmen kann';
      $('einloesen').textContent = vorbei ? 'Eingelöst am' : 'Einlösbar ab';
      $('vorlesen').textContent = vorbei ? `Seit ${dauer}` : `Noch ${dauer}`;
      document.title = vorbei ? 'Hab dich!' : `${stunden} Std ${minuten} Min bis zur Umarmung`;
      if (vorbei && !warVorbei) feiern();
      letzteMinute = minute;
      warVorbei = vorbei;
    }

    naehen();
    setTimeout(ticken, ((rest % 1000) + 1000) % 1000 || 1000);
  }

  // ---------- Naht: wächst von oben links um die Tasche herum ----------
  const weg = $('weg'), laenge = weg.getTotalLength(), stich = laenge / STICHE;
  const punkt = s => weg.getPointAtLength(Math.max(0, Math.min(laenge, s)));
  const faden = .46 * stich, luecke = .54 * stich;      // je Stich ein Stück Garn, dann eine Lücke
  const takt = (ZIEL - START) / STICHE;
  let letzterStich = null;
  for (const e of [$('kreide'), $('genaeht')]) e.style.strokeDashoffset = -luecke / 2;
  $('kreide').style.strokeDasharray = `${faden} ${luecke}`;

  function naehen() {
    const fortschritt = Math.max(0, Math.min(STICHE, (jetzt() - START) / takt));
    const n = Math.floor(fortschritt);
    if (n !== letzterStich) {
      letzterStich = n;
      $('genaeht').style.display = n ? '' : 'none';
      $('genaeht').style.strokeDasharray = `${faden} ${luecke} `.repeat(Math.max(0, n - 1)) + `${faden} ${2 * laenge}`;
      const minuten = Math.round(takt / 6e4);
      const alle = minuten < 120 ? `${minuten} Minuten` : `${Math.round(minuten / 60)} Stunden`;
      const stand = n === 0
        ? `Gleich kommt der erste von ${STICHE}, dann alle ${alle} einer.`
        : `${n} von ${STICHE} ${n === 1 ? 'sitzt' : 'sitzen'} schon, alle ${alle} kommt einer dazu.`;
      $('stand-titel').textContent = n < STICHE ? 'Stich für Stich näher' : 'Naht zu, Arme auf!';
      $('stand').textContent = n < STICHE ? `${stand} Ist die Naht zu, wird umarmt.` : `Alle ${STICHE} Stiche sitzen. Handy weg, jetzt wird umarmt.`;
    }
    $('nadel').style.display = n >= STICHE ? 'none' : '';
    if (n >= STICHE) return;

    const ort = Math.min((fortschritt + 1.8) * stich, laenge - 1);
    const p = punkt(ort), q = punkt(ort - 1), a = punkt((n - .27) * stich);
    const [tx, ty] = [p.x - q.x, p.y - q.y];          // Nährichtung, nach außen zeigt (-ty, tx)
    const neben = (von, vor, aus) => `${von.x + tx * vor - ty * aus} ${von.y + ty * vor + tx * aus}`;
    $('nadel-ort').setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${Math.atan2(ty, tx) * 180 / Math.PI})`);
    const schlaufe = `M${a.x} ${a.y}C${neben(a, 14, 17)} ${neben(p, -4, 19)} ${neben(p, 4, 0)}`;
    document.querySelectorAll('.schlaufe path').forEach(e => e.setAttribute('d', schlaufe));
    if (!ruhig.matches) $('nadel-hub').animate([{ transform: 'none' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 420, easing: 'ease-in-out' });
  }

  // ---------- Herzen aus der Tasche ----------
  const FARBEN = ['#e8452f', '#e8452f', '#f58a90', '#4a78ad'];
  const zufall = (a, b) => a + Math.random() * (b - a);

  function herz() {
    const vorne = Math.random() < .4, ebene = $(vorne ? 'herzen-vorne' : 'herzen-hinten');
    if (ruhig.matches || ebene.childElementCount > 40) return;
    const e = buehne.clientWidth / 400;
    const h = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    h.setAttribute('viewBox', '0 0 32 30');
    h.innerHTML = '<use href="#herz"/>';
    h.style.width = `${zufall(20, 46) * e}px`;
    h.style.color = FARBEN[Math.floor(zufall(0, FARBEN.length))];
    ebene.append(h);
    const x = zufall(30, 340) * e, dx = zufall(-70, 70) * e, dreh = zufall(-40, 40);
    const hoch = (vorne ? zufall(70, 140) : zufall(230, 420)) * e;   // vorne nur bis zur Brust, nie übers Gesicht
    const bei = (t, groesse, w) => `translate(${x + dx * t}px, ${330 * e - hoch * t}px) rotate(${dreh * w}deg) scale(${groesse})`;
    h.animate([
      { transform: bei(0, .5, 0), opacity: 1 },
      { transform: bei(.45, 1, 1), opacity: 1, offset: .35 },
      { transform: bei(.8, 1, -.5), opacity: 1, offset: .75 },
      { transform: bei(1, .8, .4), opacity: 0 },
    ], { duration: zufall(1500, 2600), easing: 'ease-out' }).onfinish = () => h.remove();
  }

  function feiern() {
    let uebrig = 70;
    const t = setInterval(() => { herz(); if (!--uebrig) clearInterval(t); }, 90);
    huepfen();
  }

  const huepfen = () => ruhig.matches || paar.animate([
    { transform: 'scale(.93, 1.03)' }, { transform: 'scale(1.05, .965)' }, { transform: 'scale(.98, 1.015)' }, { transform: 'none' },
  ], { duration: 620, easing: 'ease-out' });

  // ---------- Probeumarmung: gedrückt halten ----------
  const URTEILE = [
    [.4, 'Das war nur ein Stupser. Länger drücken!'],
    [1.5, 'So umarmt man Steuerberater.'],
    [3, 'Nett, aber da geht noch was.'],
    [6, 'Jetzt wird es gemütlich.'],
    [10, 'Genau so. Bitte merken!'],
    [20, 'Corinna bittet kurz um Luft.'],
    [Infinity, 'Loslassen ist wohl keine Option.'],
  ];
  const sekunden = t => `${t.toLocaleString('de', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Sekunden`;
  let beginn = 0, uhrwerk = 0, abblenden = 0;
  const gedrueckt = () => (performance.now() - beginn) / 1000;

  function druecken() {
    if (beginn) return;
    beginn = performance.now();
    clearTimeout(abblenden);
    buehne.classList.remove('geurteilt');
    buehne.classList.add('drueckt');
    $('urteil').textContent = '';
    $('dauer').textContent = sekunden(0);
    let runde = 0;
    uhrwerk = setInterval(() => {
      $('dauer').textContent = sekunden(gedrueckt());
      herz();
      if (runde++ % 10 === 0) navigator.vibrate?.([35, 90, 35]);   // Herzschlag, wo das Handy es kann
    }, 100);
  }

  function loslassen() {
    if (!beginn) return;
    const t = gedrueckt();
    beginn = 0;
    clearInterval(uhrwerk);
    $('dauer').textContent = sekunden(t);
    $('urteil').textContent = URTEILE.find(([bis]) => t < bis)[1];
    buehne.classList.replace('drueckt', 'geurteilt');
    huepfen();
    abblenden = setTimeout(() => buehne.classList.remove('geurteilt'), 4500);
  }

  const taste = e => e.key === ' ' || e.key === 'Enter';
  knopf.addEventListener('pointerdown', e => { if (e.button) return; knopf.setPointerCapture(e.pointerId); druecken(); });
  for (const art of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) knopf.addEventListener(art, loslassen);
  knopf.addEventListener('keydown', e => { if (taste(e)) { e.preventDefault(); if (!e.repeat) druecken(); } });
  knopf.addEventListener('keyup', e => { if (taste(e)) { e.preventDefault(); loslassen(); } });
  knopf.addEventListener('contextmenu', e => e.preventDefault());
  // Screenreader können nur klicken, nicht halten: dann eine kurze Umarmung abspielen
  knopf.addEventListener('click', e => { if (!e.detail) { druecken(); setTimeout(loslassen, 2000); } });

  $('termin').dateTime = ZIEL.toISOString();
  $('termin').textContent = `${new Intl.DateTimeFormat('de', { timeZone: ZONE, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(ZIEL)}, ${new Intl.DateTimeFormat('de', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(ZIEL)} Uhr`;

  ticken();
}
