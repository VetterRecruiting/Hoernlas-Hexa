// Auftritt beim Seitenaufruf: Eine gezeichnete Hexe im Häs fliegt auf dem Besen
// durchs Bild und zieht ein Banner mit Logo und Vereinsnamen hinter sich her.
//
// Wird von index.html nachgeladen (einmal pro Besuch, nicht bei reduzierter
// Bewegung). Alles ist Vektorgrafik und HTML, es gibt keine Modelldatei und
// keine Bibliothek.
//
// Zum Prüfen:  ?intro=immer        Flug bei jedem Laden
//              ?introbild=3.2      Standbild bei Sekunde 3,2 (bleibt stehen)

const DAUER = 7.4; // Sekunden für den ganzen Flug

let laeuft = false;

const STIL = `
.auftritt{position:fixed;inset:0;z-index:90;pointer-events:none;overflow:hidden;contain:strict}
.auftritt .gespann{position:absolute;left:0;top:0;display:flex;align-items:center;will-change:transform}
.auftritt .fahne{position:relative;display:flex;flex:none;height:var(--h)}
.auftritt .streifen{flex:none;height:100%;overflow:hidden;animation:auftrittWelle 1.15s ease-in-out infinite alternate}
.auftritt .tuch{display:flex;align-items:center;gap:calc(var(--h)*.2);height:var(--h);padding:0 calc(var(--h)*.34) 0 calc(var(--h)*.78);box-sizing:border-box;white-space:nowrap;
  background:linear-gradient(180deg,#FBF5E2,#EFE4C4);border-top:calc(var(--h)*.05) solid #96190F;border-bottom:calc(var(--h)*.05) solid #96190F;
  clip-path:polygon(0 0,100% 0,100% 100%,0 100%,calc(var(--h)*.46) 50%)}
.auftritt .tuch img{flex:none;width:calc(var(--h)*.74);height:calc(var(--h)*.74);border-radius:50%}
.auftritt .tuch b{font-family:"Grenze Gotisch",Georgia,serif;font-weight:800;font-size:calc(var(--h)*.56);line-height:1;color:#1F1712}
.auftritt .tuch i{font-family:"Grenze Gotisch",Georgia,serif;font-style:normal;font-weight:700;font-size:calc(var(--h)*.42);line-height:1;color:#C4281B}
.auftritt .seile{flex:none;width:calc(var(--h)*.95);height:var(--h);overflow:visible;margin-right:calc(var(--h)*-.34)}
.auftritt .seile path{fill:none;stroke:#E9D7B0;stroke-width:3;stroke-linecap:round}
.auftritt .hexe{flex:none;width:calc(var(--h)*3.7);height:auto;overflow:visible;filter:drop-shadow(0 14px 12px rgba(20,13,9,.4));animation:auftrittWippen 1.5s ease-in-out infinite alternate;transform-origin:30% 70%}
.auftritt .haar{animation:auftrittHaar .7s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:100% 40%}
.auftritt .bein{animation:auftrittBein .9s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:60% 0}
.auftritt .bein + .bein{animation-delay:-.45s}
@keyframes auftrittWelle{from{transform:translateY(calc(var(--a)*-1))}to{transform:translateY(var(--a))}}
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
    <path fill="#E9D7B0" d="M268 46c0-12 8-20 18-22-4 8-4 16 0 24Z"/>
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

function bauen() {
  const hoehe = Math.max(36, Math.min(118, window.innerWidth * 0.085));
  const buehne = document.createElement('div');
  buehne.className = 'auftritt';
  buehne.setAttribute('aria-hidden', 'true');
  buehne.style.setProperty('--h', hoehe.toFixed(1) + 'px');
  const stil = document.createElement('style');
  stil.textContent = STIL;
  buehne.appendChild(stil);

  const gespann = document.createElement('div');
  gespann.className = 'gespann';
  const tuch = '<div class="tuch"><img src="images/logo.png" alt="" width="176" height="176"><b>Hörnles Hexa</b><i>Simmozheim</i></div>';

  // Einmal unsichtbar ausmessen, dann in schmale Streifen schneiden: jeder
  // Streifen schwingt etwas später als sein Nachbar, so schlägt das Tuch Wellen.
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0';
  probe.innerHTML = tuch;
  buehne.appendChild(probe);
  document.body.appendChild(buehne);
  const breite = Math.ceil(probe.firstChild.getBoundingClientRect().width);
  buehne.removeChild(probe);

  const fahne = document.createElement('div');
  fahne.className = 'fahne';
  const sb = 3; // schmal genug, dass keine Stufen sichtbar werden
  const anzahl = Math.ceil(breite / sb);
  const hub = hoehe * 0.13;
  let html = '';
  for (let i = 0; i < anzahl; i++) {
    const t = (anzahl - 1 - i) / anzahl; // 0 am Seil, 1 am freien Ende
    const a = (0.6 + t * hub).toFixed(2); // am Seil ruhig, zum Ende hin stärker
    const b = Math.min(sb, breite - i * sb);
    html += '<div class="streifen" style="width:' + b + 'px;--a:' + a + 'px;animation-delay:' + (-t * 3.4).toFixed(3) + 's">' +
      '<div style="width:' + breite + 'px;transform:translateX(' + (-i * sb) + 'px)">' + tuch + '</div></div>';
  }
  fahne.innerHTML = html;
  gespann.appendChild(fahne);

  const seile = document.createElement('div');
  seile.innerHTML = '<svg class="seile" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M0 6C40 12 76 50 138 72" vector-effect="non-scaling-stroke"/><path d="M0 94C40 94 84 84 138 72" vector-effect="non-scaling-stroke"/></svg>';
  gespann.appendChild(seile.firstChild);

  const hexe = document.createElement('div');
  hexe.innerHTML = HEXE;
  gespann.appendChild(hexe.firstElementChild);

  buehne.appendChild(gespann);
  return { buehne, gespann };
}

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

  const { buehne, gespann } = bauen();
  const B = window.innerWidth, H = window.innerHeight;
  const G = gespann.getBoundingClientRect().width, gh = gespann.getBoundingClientRect().height;
  // Mitte: Das Banner steht kurz lesbar im Bild.
  const mitte = (B - G) / 2;
  const y = (anteil) => H * anteil - gh / 2;
  const bild = (x, yAnteil, winkel, kurve) => ({
    transform: 'translate3d(' + x.toFixed(1) + 'px,' + y(yAnteil).toFixed(1) + 'px,0) rotate(' + winkel + 'deg)',
    easing: kurve || 'linear',
  });
  const flug = gespann.animate([
    Object.assign(bild(-G - 40, 0.66, -9, 'cubic-bezier(.2,.55,.35,1)'), { offset: 0 }),
    Object.assign(bild(mitte - B * 0.05, 0.42, -3, 'linear'), { offset: 0.4 }),
    Object.assign(bild(mitte + B * 0.07, 0.36, -4, 'cubic-bezier(.6,0,.9,.55)'), { offset: 0.66 }),
    Object.assign(bild(B + 60, 0.14, -12), { offset: 1 }),
  ], { duration: DAUER * 1000, fill: 'both' });

  if (standbild >= 0) {
    flug.pause();
    flug.currentTime = Math.min(standbild, DAUER) * 1000;
    return new Promise(() => {}); // Standbild bleibt stehen
  }
  try { await flug.finished; } catch (e) { /* abgebrochen */ }
  if (buehne.parentNode) buehne.parentNode.removeChild(buehne);
  laeuft = false;
}
