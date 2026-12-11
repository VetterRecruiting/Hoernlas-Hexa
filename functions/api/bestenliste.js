// Gemeinsame Bestenliste des Hexenflugs.
//
//   GET  /api/bestenliste        -> { liste: [{ id, name, punkte }], ab, mehr }  (beste zehn)
//   GET  /api/bestenliste?ab=10  -> die nächsten zehn ab Platz 11 usw.; mehr = es gibt noch weitere
//   POST /api/bestenliste  <- { aktion: "start" }          -> { spiel }
//   POST /api/bestenliste  <- { spiel, name, punkte }      -> { ok, id, platz, liste, mehr }
//
// Ein Ergebnis zählt nur mit einem Spiel-Ticket: Der Server gibt es beim
// Spielstart aus, es gilt einmal, und die Punktzahl muss zur vergangenen
// Spielzeit passen. So lässt
// sich die Liste nicht mit einem einzelnen Aufruf füllen. Fälschungssicher ist
// das nicht, das Spiel läuft im Browser.
//
// Gespeichert werden nur Name, Punkte und Zeitpunkt, keine IP-Adresse.
// Die Datenbank (D1, Bindung DB) legt scripts/d1-einrichten.mjs an.
import { nameBereinigen, punktePruefen, hoechstpunkte } from '../../lib/bestenliste.mjs';

const PRO_MINUTE = 20;
const PRO_TAG = 600;
const STARTS_PRO_MINUTE = 60;
const TICKET_GILT_MS = 30 * 60000;
const BEHALTEN = 200;
const SEITE = 10;

const KOPF = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};
const antwort = (daten, status = 200) => new Response(JSON.stringify(daten), { status, headers: KOPF });

// Tabellen einmal je Laufzeitumgebung sicherstellen.
let bereit = false;
async function vorbereiten(db) {
  if (bereit) return;
  await db.batch([
    // Tabelle des früheren Spiels (Hexenjagd), dessen Ergebnisse nicht vergleichbar sind.
    db.prepare('DROP TABLE IF EXISTS eintraege'),
    db.prepare(`CREATE TABLE IF NOT EXISTS flug (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      punkte INTEGER NOT NULL,
      zeit INTEGER NOT NULL)`),
    db.prepare('CREATE INDEX IF NOT EXISTS flug_rang ON flug (punkte DESC, zeit ASC)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS zaehler (
      fenster TEXT PRIMARY KEY,
      anzahl INTEGER NOT NULL,
      bis INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS spiele (
      id TEXT PRIMARY KEY,
      start INTEGER NOT NULL)`),
  ]);
  bereit = true;
}

// Eine Seite der Liste ab Platz ab + 1. Es wird ein Eintrag mehr gelesen als
// gezeigt: Daran erkennt die Seite, ob es noch weitere gibt.
const seite = (db, ab = 0) =>
  db.prepare('SELECT id, name, punkte FROM flug ORDER BY punkte DESC, zeit ASC, id ASC LIMIT ?1 OFFSET ?2')
    .bind(SEITE + 1, ab);
const alsSeite = (zeilen, ab = 0) => ({ liste: zeilen.slice(0, SEITE), ab, mehr: zeilen.length > SEITE });

// Zählt einen Eintrag im Zeitfenster und liefert den neuen Stand.
async function zaehlen(db, fenster, bis) {
  const zeile = await db
    .prepare(`INSERT INTO zaehler (fenster, anzahl, bis) VALUES (?1, 1, ?2)
      ON CONFLICT (fenster) DO UPDATE SET anzahl = anzahl + 1 RETURNING anzahl`)
    .bind(fenster, bis)
    .first();
  return zeile ? zeile.anzahl : 1;
}

export async function onRequestGet({ env, request }) {
  if (!env.DB) return antwort({ fehler: 'Bestenliste ist nicht eingerichtet.' }, 503);
  try {
    await vorbereiten(env.DB);
    const roh = parseInt(new URL(request.url).searchParams.get('ab'), 10);
    const ab = Number.isFinite(roh) ? Math.max(0, Math.min(roh, BEHALTEN)) : 0;
    const { results } = await seite(env.DB, ab).all();
    return antwort(alsSeite(results, ab));
  } catch (e) {
    console.error('bestenliste lesen', e);
    return antwort({ fehler: 'Bestenliste gerade nicht erreichbar.' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return antwort({ fehler: 'Bestenliste ist nicht eingerichtet.' }, 503);

  // Nur Einträge von der eigenen Seite annehmen. Browser schicken bei POST
  // immer eine Herkunft mit; fehlt sie, kommt die Anfrage nicht von der Seite.
  let gleich = false;
  try { gleich = new URL(request.headers.get('Origin')).host === new URL(request.url).host; } catch (e) { /* fehlt oder ungültig */ }
  if (!gleich) return antwort({ fehler: 'Nicht erlaubt.' }, 403);

  const text = await request.text();
  if (text.length > 300) return antwort({ fehler: 'Anfrage zu groß.' }, 413);
  let daten;
  try { daten = JSON.parse(text); } catch (e) { return antwort({ fehler: 'Ungültige Anfrage.' }, 400); }
  if (!daten || typeof daten !== 'object') return antwort({ fehler: 'Ungültige Anfrage.' }, 400);

  const jetzt = Date.now();
  const iso = new Date(jetzt).toISOString();

  if (daten.aktion === 'start') {
    try {
      const db = env.DB;
      await vorbereiten(db);
      const starts = await zaehlen(db, 's:' + iso.slice(0, 16), jetzt + 120000);
      if (starts > STARTS_PRO_MINUTE) return antwort({ fehler: 'Gerade zu viele Spiele.' }, 429);
      const spiel = crypto.randomUUID();
      await db.batch([
        db.prepare('INSERT INTO spiele (id, start) VALUES (?1, ?2)').bind(spiel, jetzt),
        db.prepare('DELETE FROM spiele WHERE start < ?1').bind(jetzt - TICKET_GILT_MS),
      ]);
      return antwort({ spiel });
    } catch (e) {
      console.error('bestenliste start', e);
      return antwort({ fehler: 'Bestenliste gerade nicht erreichbar.' }, 500);
    }
  }

  const punkte = punktePruefen(daten.punkte);
  if (punkte === null) return antwort({ fehler: 'Ungültige Punktzahl.' }, 400);
  if (typeof daten.spiel !== 'string' || daten.spiel.length > 40) return antwort({ fehler: 'Spiel fehlt.' }, 400);
  const name = nameBereinigen(daten.name);

  try {
    const db = env.DB;
    await vorbereiten(db);

    // Ticket einlösen: gilt einmal und erst, wenn die Spielzeit um ist.
    const ticket = await db.prepare('SELECT start FROM spiele WHERE id = ?1').bind(daten.spiel).first();
    if (!ticket || jetzt - ticket.start > TICKET_GILT_MS) {
      return antwort({ fehler: 'Dieses Spiel ist abgelaufen.' }, 409);
    }
    if (punkte > hoechstpunkte(jetzt - ticket.start)) {
      return antwort({ fehler: 'Das Ergebnis passt nicht zur Spielzeit.' }, 409);
    }
    const geloest = await db.prepare('DELETE FROM spiele WHERE id = ?1 RETURNING id').bind(daten.spiel).first();
    if (!geloest) return antwort({ fehler: 'Dieses Spiel ist abgelaufen.' }, 409);

    const minute = await zaehlen(db, 'm:' + iso.slice(0, 16), jetzt + 120000);
    const tag = await zaehlen(db, 't:' + iso.slice(0, 10), jetzt + 2 * 86400000);
    if (minute > PRO_MINUTE || tag > PRO_TAG) {
      return antwort({ fehler: 'Gerade zu viele Einträge. Bitte später noch einmal versuchen.' }, 429);
    }

    const neu = await db
      .prepare('INSERT INTO flug (name, punkte, zeit) VALUES (?1, ?2, ?3) RETURNING id')
      .bind(name, punkte, jetzt)
      .first();

    const [rang, zehn] = await db.batch([
      db.prepare('SELECT COUNT(*) + 1 AS platz FROM flug WHERE punkte > ?1 OR (punkte = ?1 AND zeit < ?2)')
        .bind(punkte, jetzt),
      seite(db),
      // Die Tabelle bleibt klein: nur die besten Einträge bleiben stehen.
      db.prepare(`DELETE FROM flug WHERE id NOT IN (
        SELECT id FROM flug ORDER BY punkte DESC, zeit ASC, id ASC LIMIT ?1)`).bind(BEHALTEN),
      db.prepare('DELETE FROM zaehler WHERE bis < ?1').bind(jetzt),
    ]);

    return antwort({ ok: true, id: neu.id, platz: rang.results[0].platz, ...alsSeite(zehn.results) });
  } catch (e) {
    console.error('bestenliste schreiben', e);
    return antwort({ fehler: 'Bestenliste gerade nicht erreichbar.' }, 500);
  }
}
