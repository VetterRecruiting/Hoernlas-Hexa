// Tests der Prüflogik: node --test scripts/test-bestenliste.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameBereinigen, punktePruefen, istGesperrt, hoechstpunkte, ERSATZNAME, MAX_PUNKTE } from '../lib/bestenliste.mjs';

test('Namen werden gekürzt und geglättet', () => {
  assert.equal(nameBereinigen('  Hexe   Berta  '), 'Hexe Berta');
  assert.equal(nameBereinigen('Abcdefghijklmnopqrstuvwxyz'), 'Abcdefghijklmnop');
  assert.equal(nameBereinigen('Zeile\neins\u0000'), 'Zeile eins');
  assert.equal(nameBereinigen('Jörg Müßig'), 'Jörg Müßig');
});

test('Leere und ungültige Namen bekommen den Ersatznamen', () => {
  for (const n of ['', '   ', null, undefined, 12, {}]) assert.equal(nameBereinigen(n), ERSATZNAME);
});

test('Gesperrte Namen werden ersetzt, auch verkleidet', () => {
  for (const n of ['Arschloch', 'H1tler', 'f.i.c.k', 'Fiiick dich', 'N4z1 88', 'HURENSOHN']) {
    assert.equal(nameBereinigen(n), ERSATZNAME, n);
  }
});

test('Übliche Namen bleiben stehen', () => {
  for (const n of ['Marcel', 'Hexe Hilde', 'Simmozheim', 'Oma Gerda', 'Die Wilde 13', 'Klaus-Peter', 'Nick']) {
    assert.equal(istGesperrt(n), false, n);
  }
});

test('Punkte: nur ganze Zahlen im erspielbaren Bereich', () => {
  assert.equal(punktePruefen(0), 0);
  assert.equal(punktePruefen(MAX_PUNKTE), MAX_PUNKTE);
  for (const p of [-1, MAX_PUNKTE + 1, 3.5, '12', null, NaN, Infinity]) assert.equal(punktePruefen(p), null);
});

test('Punkte müssen zur Spielzeit passen', () => {
  assert.equal(hoechstpunkte(0), 0);
  assert.equal(hoechstpunkte(-5), 0);
  assert.equal(hoechstpunkte(1000), 1);
  assert.equal(hoechstpunkte(12000), 11);
  assert.equal(hoechstpunkte(48 * 3600000), MAX_PUNKTE);
});
