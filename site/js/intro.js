// Auftritt beim Seitenaufruf: Eine gezeichnete Hexe im Häs fliegt auf dem Besen
// durchs Bild und zieht ein Banner mit Logo und Vereinsnamen hinter sich her.
//
// Wird von index.html nachgeladen (einmal pro Besuch, nicht bei reduzierter
// Bewegung). Alles ist Vektorgrafik und HTML, es gibt keine Modelldatei und
// keine Bibliothek.
//
// Zum Prüfen:  ?intro=immer        Flug bei jedem Laden
//              ?introbild=3.2      Standbild bei Sekunde 3,2 (bleibt stehen)

const DAUER = 7.2; // Sekunden für den ganzen Flug

let laeuft = false;

const STIL = `
.auftritt{position:fixed;inset:0;z-index:90;pointer-events:none;overflow:hidden;contain:strict}
.auftritt .streifen{position:absolute;left:0;top:0;height:var(--h);overflow:hidden;will-change:transform}
.auftritt .zug{position:absolute;left:0;top:0;will-change:transform}
.auftritt .seile{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.auftritt .tuch{display:flex;align-items:center;gap:calc(var(--h)*.2);height:var(--h);padding:0 calc(var(--h)*.78) 0 calc(var(--h)*.34);box-sizing:border-box;white-space:nowrap;
  background:linear-gradient(180deg,#FBF5E2,#EFE4C4);border-top:calc(var(--h)*.05) solid #96190F;border-bottom:calc(var(--h)*.05) solid #96190F;
  clip-path:polygon(0 0,100% 0,calc(100% - var(--h)*.46) 50%,100% 100%,0 100%)}
.auftritt .tuch img{flex:none;width:calc(var(--h)*.74);height:calc(var(--h)*.74);border-radius:50%}
.auftritt .tuch b{font-family:"Grenze Gotisch",Georgia,serif;font-weight:800;font-size:calc(var(--h)*.56);line-height:1;color:#1F1712}
.auftritt .tuch i{font-family:"Grenze Gotisch",Georgia,serif;font-style:normal;font-weight:700;font-size:calc(var(--h)*.42);line-height:1;color:#C4281B}
.auftritt .seile line{stroke:#E9D7B0;stroke-width:3;stroke-linecap:round}
.auftritt .hexe{display:block;width:calc(var(--h)*3.7);height:auto;overflow:visible;scale:-1 1;filter:drop-shadow(0 14px 12px rgba(20,13,9,.4));animation:auftrittWippen 1.5s ease-in-out infinite alternate;transform-origin:50% 70%}
.auftritt .haar{animation:auftrittHaar .7s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:100% 40%}
.auftritt .bein{animation:auftrittBein .9s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:60% 0}
.auftritt .bein + .bein{animation-delay:-.45s}
@keyframes auftrittWippen{from{transform:rotate(-2.5deg) translateY(-4px)}to{transform:rotate(2deg) translateY(5px)}}
@keyframes auftrittHaar{from{transform:rotate(-3deg) scaleX(.97)}to{transform:rotate(4deg) scaleX(1.03)}}
@keyframes auftrittBein{from{transform:rotate(-7deg)}to{transform:rotate(9deg)}}
`;

// Hexe im Häs: braunes Maskentuch, Holzmaske mit Hörnle, Pferdehaar, rotes
// Oberteil mit Flicken, graue Stola, brauner Rock, gelb-rote Ringelsocken.
const HEXE = `
<svg class="hexe" viewBox="0 0 360 262" aria-hidden="true">
  <defs>
    <pattern id="auftrittRingel" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
      <rect width="14" height="14" fill="#F5B921"/><rect width="14" height="7" fill="#C4281B"/>
    </pattern>
  </defs>
  <g stroke="#1F1712" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">
    <!-- Besenreisig -->
    <path fill="#D9A441" d="M74 188 12 164C5 171 4 179 9 186 2 192 2 201 9 207 4 213 6 221 13 226L76 204Z"/>
    <path fill="none" stroke-width="2" d="M64 192 14 176M66 196 8 196M64 200 16 216M60 190 30 172M60 202 32 220"/>
    <path fill="#C4281B" d="M66 184h13v24H66z"/>
    <!-- Haare im Fahrtwind -->
    <g class="haar">
      <path fill="#C9C3B6" d="M250 82C222 66 186 62 150 76c18 0 30 5 38 12-22 0-42 9-56 24 20-6 38-6 52-1-16 7-28 18-34 31 26-13 56-19 90-17 11-12 14-28 10-43Z"/>
      <path fill="none" stroke="#6E685C" stroke-width="2" d="M240 84c-26-10-52-10-78-2M242 98c-28-4-54 0-80 12M240 112c-24 0-46 6-66 18M236 90c-14-4-26-5-40-4"/>
    </g>
    <!-- hinteres Bein -->
    <g class="bein">
      <path fill="url(#auftrittRingel)" d="M146 196 108 222l9 15 40-24Z"/>
      <path fill="#B98A4A" d="M108 221C97 222 86 228 84 236c9 7 24 6 34 0Z"/>
    </g>
    <!-- Rock, Schürze, Flicken -->
    <path fill="#5C3A22" d="M204 168c-28 2-56 16-78 40 12 9 28 12 44 9 14 7 30 7 44 1 13-5 21-18 19-35-7-9-17-15-29-15Z"/>
    <path fill="#8C8C88" d="M210 172c-12 12-18 28-17 46 9 3 19 2 28-2 8-7 12-18 11-30-5-7-12-12-22-14Z"/>
    <path fill="#F5B921" d="M150 196l11-7 8 11-11 7Z"/><path fill="#C4281B" d="M172 184l10-5 6 10-10 5Z"/>
    <!-- vorderes Bein -->
    <g class="bein">
      <path fill="url(#auftrittRingel)" d="M172 210 136 240l11 14 40-30Z"/>
      <path fill="#B98A4A" d="M136 239c-11 2-22 9-23 17 10 6 25 4 35-3Z"/>
    </g>
    <!-- Besenstiel -->
    <path fill="none" stroke-width="11" d="M72 196 346 150"/>
    <path fill="none" stroke="#9A6A36" stroke-width="5.5" d="M72 196 346 150"/>
    <!-- Oberteil mit Flicken -->
    <path fill="#C4281B" d="M196 180c-5-28 9-54 38-66 14-4 24 4 27 16-3 21-15 40-33 54-12 4-24 2-32-4Z"/>
    <path fill="#F5B921" d="M214 150l10-9 9 10-10 9Z"/><path fill="#F5B921" d="M206 170l8-5 5 8-8 5Z"/>
    <!-- Stola -->
    <path fill="#8C8C88" d="M222 114c14-10 32-7 42 6-5 14-19 22-35 20-9-7-11-17-7-26Z"/>
    <path fill="none" stroke-width="2" d="M228 138l-3 8M238 140l-1 9M248 138l2 8"/>
    <!-- Maskentuch -->
    <path fill="#5C3A22" d="M240 60c-18-8-36-4-48 8 14 0 24 4 32 12Z"/>
    <path fill="#5C3A22" d="M242 100C228 72 236 42 262 33c17-5 31 4 33 21-12-8-30-8-42 2-6 13-6 28-2 44Z"/>
    <!-- Maske im Profil: Hakennase, Kinn, Grinsen mit Zahn -->
    <path fill="#C98A4B" d="M250 52c12-9 30-5 38 7l3 10c13 4 29 13 32 25 1 8-9 10-17 5l-10-1c-1 4 0 7 2 10 6 5 12 12 10 21-4 8-18 10-30 6-16-5-28-15-32-31-4-18-4-39 4-52Z"/>
    <path fill="#D49A5A" d="M265 48C263 39 270 33 278 33C286 33 291 40 289 48C287 54 281 57 275 56C270 55 266 52 265 48Z"/>
    <path fill="none" stroke="#7A4A22" stroke-width="2" d="M271 41c3-3 7-4 11-3"/>
    <path fill="none" stroke-width="5.5" d="M262 63c8-6 19-5 27 4"/>
    <ellipse cx="276" cy="75" rx="6" ry="5" fill="#1F1712" stroke="none"/>
    <circle cx="278" cy="73.5" r="1.8" fill="#F5B921" stroke="none"/>
    <circle cx="311" cy="89" r="2.6" fill="#7A4A22" stroke="none"/>
    <path fill="#1F1712" d="M264 105c10 7 23 8 34 3-2 11-14 17-25 13-5-4-8-10-9-16Z"/>
    <path fill="#F3EBD3" stroke="none" d="M282 111l8-2 0 8-7 2Z"/>
    <path fill="none" stroke="#7A4A22" stroke-width="2" d="M254 90c4 8 6 15 6 22M252 70c2-6 5-10 9-13M296 126c-4 2-9 2-13 0"/>
    <!-- Arm und Hand am Stiel -->
    <path fill="#C4281B" d="M238 122c20 2 40 14 56 30l-9 13c-16-12-32-19-50-21Z"/>
    <path fill="#C98A4B" d="M285 152c8-5 19-1 19 8-1 9-13 12-21 6-3-5-2-10 2-14Z"/>
  </g>
</svg>`;

export async function fliegen() {
  if (laeuft) return;
  laeuft = true;
  const standbild = parseFloat((location.search.match(/[?&]introbild=([\d.]+)/) || [])[1]);
  try { await document.fonts.load('800 40px "Grenze Gotisch"', 'Hörnles Hexa'); } catch (e) { /* Ersatzschrift */ }
  await new Promise((fertig) => {
    const img = new Image();
    img.onload = img.onerror = fertig;
    img.src = 'images/logo.png';
  });

  const B = window.innerWidth, H = window.innerHeight;
  const grenze = (w, a, b) => Math.max(a, Math.min(b, w));
  const h = grenze(B * 0.07, 40, 104); // Bannerhöhe, daran hängt jede andere Größe

  const buehne = document.createElement('div');
  buehne.className = 'auftritt';
  buehne.setAttribute('aria-hidden', 'true');
  buehne.style.setProperty('--h', h.toFixed(1) + 'px');
  const stil = document.createElement('style');
  stil.textContent = STIL;
  buehne.appendChild(stil);
  document.body.appendChild(buehne);

  // Banner einmal unsichtbar ausmessen, dann in schmale Streifen schneiden.
  // Jeder Streifen wird einzeln auf die geflogene Bahn gelegt: So zieht das
  // Tuch der Hexe durch jede Kurve nach, statt starr an ihr zu hängen.
  const tuch = '<div class="tuch"><img src="images/logo.png" alt="" width="176" height="176"><b>Hörnles Hexa</b><i>Simmozheim</i></div>';
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0';
  probe.innerHTML = tuch;
  buehne.appendChild(probe);
  const breite = Math.ceil(probe.firstChild.getBoundingClientRect().width);
  buehne.removeChild(probe);

  const SB = 4, anzahl = Math.ceil(breite / SB), streifen = [];
  const halter = document.createElement('div');
  let html = '';
  for (let i = 0; i < anzahl; i++) {
    html += '<div class="streifen" style="width:' + (SB + 1) + 'px"><div style="width:' + breite +
      'px;transform:translateX(' + (-i * SB) + 'px)">' + tuch + '</div></div>';
  }
  halter.innerHTML = html;
  while (halter.firstChild) { streifen.push(halter.firstChild); buehne.appendChild(halter.firstChild); }

  const seile = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  seile.setAttribute('class', 'seile');
  const seil = [0, 1].map(() => seile.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'line')));
  buehne.appendChild(seile);

  const zug = document.createElement('div');
  zug.className = 'zug';
  zug.innerHTML = HEXE;
  buehne.appendChild(zug);
  const hexeB = h * 3.7, hexeH = hexeB * 262 / 360;
  // Zugpunkt: das Ende des Reisigs (in der gespiegelten Zeichnung rechts)
  const zx = hexeB * (1 - 6 / 360), zy = hexeH * 195 / 262;
  zug.style.transformOrigin = zx.toFixed(1) + 'px ' + zy.toFixed(1) + 'px';

  // Flugbahn: von rechts herein, in einer weichen Senke durchs Bild, dann
  // in einem langen Bogen nach links oben hinaus. Eine einzige glatte Kurve.
  const seilL = h * 0.7, schlepp = seilL + breite;
  // Die Höhe der Bögen richtet sich nach der Bildbreite: Im Hochformat würde
  // die Bahn sonst zu steil und das Banner stünde fast senkrecht.
  const V = Math.min(H, B * 0.62), y = (f) => H * 0.36 + (f - 0.36) * V;
  const P = [
    [B + hexeB * 1.1, y(0.2)],
    [B * 0.86, y(0.27)],
    [B * 0.58, y(0.45)],
    [B * 0.3, y(0.48)],
    [B * 0.04, y(0.37)],
    [-B * 0.22 - schlepp * 0.5, y(0.2)],
    [-B * 0.3 - schlepp * 1.15, y(0.06)],
  ];
  const Q = [P[0].map((w, k) => 2 * w - P[1][k])].concat(P, [P[6].map((w, k) => 2 * w - P[5][k])]);
  const kurve = (u) => { // u von 0 bis 1 über alle Abschnitte (Catmull-Rom)
    const x = Math.min(u, 0.999999) * (P.length - 1), i = Math.floor(x), t = x - i;
    const p0 = Q[i], p1 = Q[i + 1], p2 = Q[i + 2], p3 = Q[i + 3];
    return [0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t +
      (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t));
  };
  const N = 900, laengen = [0], punkte = [kurve(0)];
  for (let i = 1; i <= N; i++) {
    const p = kurve(i / N), v = punkte[i - 1];
    punkte.push(p);
    laengen.push(laengen[i - 1] + Math.hypot(p[0] - v[0], p[1] - v[1]));
  }
  const L = laengen[N];
  const r0 = [(punkte[1][0] - punkte[0][0]) / laengen[1], (punkte[1][1] - punkte[0][1]) / laengen[1]];
  // Punkt bei Weglänge d (in Bildpunkten); vor dem Start geradlinig verlängert
  const bei = (d) => {
    if (d <= 0) return [punkte[0][0] + r0[0] * d, punkte[0][1] + r0[1] * d];
    if (d >= L) return punkte[N];
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (laengen[m] < d) lo = m; else hi = m; }
    const f = (d - laengen[lo]) / (laengen[hi] - laengen[lo] || 1), a = punkte[lo], b = punkte[hi];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  };
  const drehung = (a, b) => { // Neigung gegenüber "waagrecht nach links"
    let w = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI;
    while (w <= -Math.PI) w += 2 * Math.PI;
    return w;
  };

  const zeichnen = (t) => {
    const u = grenze(t / DAUER, 0, 1);
    // Tempo: schwungvoll herein, in der Bildmitte etwas ruhiger, dann wieder davon
    const weg = (u + 0.075 * Math.sin(2 * Math.PI * u)) * L;
    const p = bei(weg);
    // Die Hexe liegt auf der Sehne ihres eigenen Bahnstücks und pendelt leicht nach
    const w = drehung(p, bei(weg + hexeB * 0.8)) + Math.sin(t * 2.3) * 0.035;
    zug.style.transform = 'translate3d(' + (p[0] - zx).toFixed(1) + 'px,' + (p[1] - zy + Math.sin(t * 3.1) * h * 0.05).toFixed(1) +
      'px,0) rotate(' + w.toFixed(4) + 'rad)';
    let erster = null;
    for (let i = 0; i < anzahl; i++) {
      const d = weg - seilL - (i + 0.5) * SB, q = bei(d);
      const wi = drehung(bei(d - 6), bei(d + 6));
      const anteil = i / anzahl; // 0 am Seil, 1 am freien Ende
      const hub = Math.sin(t * 7.5 - anteil * 9) * h * (0.015 + 0.11 * anteil);
      const x = q[0] - Math.sin(wi) * hub, y = q[1] + Math.cos(wi) * hub;
      streifen[i].style.transform = 'translate3d(' + (x - (SB + 1) / 2).toFixed(1) + 'px,' + (y - h / 2).toFixed(1) +
        'px,0) rotate(' + wi.toFixed(4) + 'rad)';
      if (i === 0) erster = [x, y, wi];
    }
    // Zwei Seile vom Reisig zu den Ecken des Tuchs
    const nx = -Math.sin(erster[2]) * h * 0.46, ny = Math.cos(erster[2]) * h * 0.46;
    [[nx, ny], [-nx, -ny]].forEach((n, k) => {
      seil[k].setAttribute('x1', p[0].toFixed(1)); seil[k].setAttribute('y1', p[1].toFixed(1));
      seil[k].setAttribute('x2', (erster[0] + n[0]).toFixed(1)); seil[k].setAttribute('y2', (erster[1] + n[1]).toFixed(1));
    });
  };

  if (standbild >= 0) {
    zeichnen(Math.min(standbild, DAUER));
    window.__auftrittBild = zeichnen; // zum Prüfen einzelner Zeitpunkte
    return new Promise(() => {}); // Standbild bleibt stehen
  }
  await new Promise((fertig) => {
    let start = 0;
    const bild = (jetzt) => {
      if (!start) start = jetzt;
      const t = (jetzt - start) / 1000;
      zeichnen(t);
      if (t < DAUER) requestAnimationFrame(bild); else fertig();
    };
    zeichnen(0);
    requestAnimationFrame(bild);
  });
  if (buehne.parentNode) buehne.parentNode.removeChild(buehne);
  laeuft = false;
}
