// Prüflogik der Bestenliste, ohne Datenbank. Wird von der Pages-Funktion
// (functions/api/bestenliste.js) und von den Tests benutzt.

// Hexenflug: jedes durchflogene Tor zählt einen Punkt. Die Tore stehen 240
// Pixel auseinander, das Tempo steigt von 165 auf höchstens 231 Pixel pro
// Sekunde. Bei Höchsttempo fällt alle 1,04 Sekunden ein Punkt, schneller als
// alle 0,9 Sekunden kann also keiner entstehen. 999 Punkte wären gut
// 17 Minuten Flug am Stück.
export const MAX_PUNKTE = 999;
export const MS_PRO_PUNKT = 900;

// Höchste Punktzahl, die in der vergangenen Spielzeit erspielt sein kann.
export function hoechstpunkte(vergangenMs) {
  if (!(vergangenMs > 0)) return 0;
  return Math.min(MAX_PUNKTE, Math.floor(vergangenMs / MS_PRO_PUNKT) + 1);
}

export const MAX_NAME = 16;
export const ERSATZNAME = 'Anonyme Hexe';

// Wortstämme, die in keinem öffentlichen Namen stehen sollen. Geprüft wird
// gegen die vereinfachte Schreibweise (klein, ohne Ziffern und Sonderzeichen).
const SPERRE = [
  'arschloch', 'hurensohn', 'hure', 'fotze', 'fick', 'wichs', 'schlampe',
  'schwuchtel', 'spast', 'missgeburt', 'kanake', 'nigger', 'nigga', 'neger',
  'judensau', 'nazi', 'hitler', 'siegheil', 'vergas', 'pimmel', 'penis',
  'muschi', 'titten', 'porn', 'fuck', 'bitch', 'cunt', 'faggot',
];

const ERSATZ = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };

function vereinfacht(text) {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[013457@$!]/g, (z) => ERSATZ[z])
    .replace(/[^a-z]/g, '');
}

export function istGesperrt(name) {
  const v = vereinfacht(name);
  // Auch mit herausgekürzten Dopplungen prüfen ("fiiick").
  const knapp = v.replace(/(.)\1+/g, '$1');
  return SPERRE.some((w) => v.includes(w) || knapp.includes(w.replace(/(.)\1+/g, '$1')));
}

// Liefert immer einen anzeigbaren Namen: gekürzt, ohne Steuerzeichen,
// gesperrte oder leere Namen werden zum Ersatznamen.
export function nameBereinigen(roh) {
  if (typeof roh !== 'string') return ERSATZNAME;
  const name = [...roh.normalize('NFKC')
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()]
    .slice(0, MAX_NAME)
    .join('')
    .trim();
  if (!name || istGesperrt(name)) return ERSATZNAME;
  return name;
}

// Ganze Zahl von 0 bis MAX_PUNKTE, sonst null.
export function punktePruefen(wert) {
  if (typeof wert !== 'number' || !Number.isInteger(wert)) return null;
  if (wert < 0 || wert > MAX_PUNKTE) return null;
  return wert;
}
