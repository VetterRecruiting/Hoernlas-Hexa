// Prüft die statische Seite vor dem Deploy: Alle lokal verlinkten Dateien
// müssen existieren und alle Sprungziele (#anker) eine passende id haben.
// Tote Verweise (#) werden gemeldet, halten den Deploy aber nicht auf.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const fehler = [];
const hinweise = [];
const extern = /^(https?:|mailto:|tel:|data:)/;
let anzahl = 0;

for (const datei of readdirSync(site).filter((d) => d.endsWith('.html'))) {
  if (datei.startsWith('_')) { fehler.push(`Arbeitsdatei im Seitenordner: ${datei}`); continue; }
  const html = readFileSync(join(site, datei), 'utf8');
  const verweise = [
    ...[...html.matchAll(/\b(?:src|href|data-full)="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]),
  ];
  anzahl += verweise.length;
  for (const v of verweise) {
    if (extern.test(v)) continue;
    if (v === '#') { hinweise.push(`${datei}: toter Verweis (#)`); continue; }
    const [pfad, anker] = v.split('#');
    if (pfad && !existsSync(join(site, pfad))) { fehler.push(`${datei}: Datei fehlt: ${v}`); continue; }
    // Symbole (<use href="#name">) und Sprungziele tragen beide eine id.
    if (!pfad && anker && !html.includes(`id="${anker}"`) && !html.includes(`data-modal="${anker}"`)) {
      fehler.push(`${datei}: Sprungziel fehlt: ${v}`);
    }
  }
  if (!/<title>[^<]+<\/title>/.test(html)) fehler.push(`${datei}: Seitentitel fehlt`);
  if (!/<html lang="de"/.test(html)) fehler.push(`${datei}: Sprachangabe fehlt`);
}

if (hinweise.length) console.warn(`Hinweise:\n${hinweise.join('\n')}`);
if (fehler.length) {
  console.error(fehler.join('\n'));
  process.exit(1);
}
console.log(`Prüfung bestanden: ${anzahl} Verweise geprüft.`);
