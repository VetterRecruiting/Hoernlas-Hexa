// Auftritt beim Seitenaufruf: Eine 3D-Hexe im Häs fliegt auf dem Besen durchs
// Bild und zieht ein Banner mit Logo und Vereinsnamen hinter sich her.
//
// Wird von index.html nachgeladen (einmal pro Besuch, nicht bei reduzierter
// Bewegung). Die Hexe ist aus einfachen Körpern im Code modelliert, es gibt
// keine Modelldatei. Three.js liegt selbst gehostet unter vendor/.
//
// Zum Prüfen:  ?intro=immer        Flug bei jedem Laden
//              ?introbild=3.2      Standbild bei Sekunde 3,2 (bleibt stehen)
import * as THREE from '../vendor/three-0.160.0.module.min.js';

const DAUER = 7.6;                 // Sekunden für den ganzen Flug
const FARBE = {
  rot: 0xb5241b, rotTief: 0x8e1a13, gelb: 0xf5b921, holz: 0xb9773a, holzDunkel: 0x6e4420,
  stroh: 0xc79a55, grau: 0x6f6862, grauDunkel: 0x3f3a36, haar: [0xeee6d2, 0xd8ccb0, 0xa59a84, 0xf6f0e2],
  tinte: 0x1f1712, stoff: '#F4F2EA',
};

let laeuft = false;

const mat = (farbe, extra) => new THREE.MeshStandardMaterial(Object.assign(
  { color: farbe, roughness: 0.82, metalness: 0, flatShading: true }, extra));

function teil(geo, material, x, y, z, eltern) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  eltern.add(m);
  return m;
}

// Zylinder zwischen zwei Punkten (Arme, Beine).
function zwischen(a, b, r1, r2, material, eltern) {
  const von = new THREE.Vector3(...a), bis = new THREE.Vector3(...b);
  const laenge = von.distanceTo(bis);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, laenge, 7, 1), material);
  m.position.copy(von).add(bis).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bis.clone().sub(von).normalize());
  eltern.add(m);
  return m;
}

// Macht eine glatte Form unregelmäßig, damit sie geschnitzt statt gedreht wirkt.
function zerzausen(geo, staerke) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const n = Math.sin(i * 12.9898) * 43758.5453;
    const r = (n - Math.floor(n)) - 0.5;
    p.setXYZ(i, p.getX(i) + r * staerke, p.getY(i) + r * staerke * 0.7, p.getZ(i) - r * staerke);
  }
  geo.computeVertexNormals();
  return geo;
}

function ringelTextur() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 64;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#F5B921' : '#B5241B'; g.fillRect(0, i * 8, 8, 8); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
  return t;
}

// ---------------------------------------------------------------- Hexe
// Lokales Koordinatensystem: +X ist die Flugrichtung, +Y oben.
function hexeBauen() {
  const h = new THREE.Group();
  const rot = mat(FARBE.rot), gelb = mat(FARBE.gelb), holz = mat(FARBE.holz, { roughness: 0.6 });
  const holzDunkel = mat(FARBE.holzDunkel), stroh = mat(FARBE.stroh, { roughness: 1 });
  const grau = mat(FARBE.grau), dunkel = mat(FARBE.tinte, { roughness: 0.5 });

  // Besen: Stiel, Reisig, Bindung
  const stiel = teil(new THREE.CylinderGeometry(0.036, 0.046, 3.2, 7), holzDunkel, -0.1, 0, 0, h);
  stiel.rotation.z = Math.PI / 2;
  const reisig = teil(zerzausen(new THREE.ConeGeometry(0.36, 1.15, 11, 5), 0.07), stroh, -2.15, 0, 0, h);
  reisig.rotation.z = -Math.PI / 2;
  for (let i = 0; i < 9; i++) {              // einzelne abstehende Zweige
    const w = (i / 9) * Math.PI * 2;
    const zweig = teil(new THREE.ConeGeometry(0.035, 0.75, 4), stroh,
      -2.5, Math.sin(w) * 0.2, Math.cos(w) * 0.2, h);
    zweig.rotation.set(0, 0, -Math.PI / 2 + Math.sin(w) * 0.28);
    zweig.rotation.y = Math.cos(w) * 0.28;
  }
  const bund = teil(new THREE.TorusGeometry(0.1, 0.035, 6, 10), rot, -1.62, 0, 0, h);
  bund.rotation.y = Math.PI / 2;

  // Rock (grau) mit gelben Flicken, darunter Unterrock
  const rock = teil(zerzausen(new THREE.CylinderGeometry(0.2, 0.52, 0.72, 9, 2), 0.035), grau, 0.02, 0.06, 0, h);
  rock.rotation.z = 0.22;
  const saum = teil(zerzausen(new THREE.CylinderGeometry(0.5, 0.57, 0.12, 9, 1), 0.02), mat(0xf0f0ec), -0.06, -0.32, 0, h);
  saum.rotation.z = 0.22;
  const raute = new THREE.OctahedronGeometry(0.09);
  [[0.2, 0.0, 0.36, 0.5], [-0.12, -0.12, 0.42, -0.3], [0.2, 0.0, -0.36, -0.5], [-0.12, -0.12, -0.42, 0.3], [0.38, -0.1, 0.0, 0.2]]
    .forEach(([x, y, z, dreh]) => {
      const f = teil(raute, gelb, x, y, z, h);
      f.scale.set(1, 1.25, 0.28); f.rotation.set(0.25 * Math.sign(z || 1), z ? 0 : Math.PI / 2, dreh);
    });

  // Oberkörper (rot), vorgebeugt, mit Flicken und grauem Schultertuch
  const rumpf = new THREE.Group(); rumpf.position.set(0.08, 0.36, 0); rumpf.rotation.z = -0.62; h.add(rumpf);
  teil(zerzausen(new THREE.CapsuleGeometry(0.21, 0.36, 3, 9), 0.02), rot, 0, 0.24, 0, rumpf);
  const tuch = teil(new THREE.ConeGeometry(0.34, 0.34, 7, 1, true), mat(FARBE.grauDunkel, { side: THREE.DoubleSide }), 0, 0.5, 0, rumpf);
  tuch.scale.set(1, 1, 1.05);
  [[0.2, 0.2, 0.1, 0.4], [0.19, 0.3, -0.1, -0.5], [-0.16, 0.22, 0.14, 0.2], [0.0, 0.14, 0.22, 0.7], [0.0, 0.14, -0.22, 0.7]]
    .forEach(([x, y, z, dreh]) => {
      const f = teil(raute, gelb, x, y, z, rumpf);
      f.scale.set(0.3, 1, 0.8); f.rotation.x = dreh;
      if (Math.abs(z) > 0.2) { f.scale.set(0.8, 1, 0.3); }
    });

  // Arme greifen den Stiel
  [1, -1].forEach((s) => {
    zwischen([0.36, 0.72, 0.2 * s], [0.62, 0.36, 0.2 * s], 0.075, 0.068, rot, h);
    zwischen([0.62, 0.36, 0.2 * s], [0.9, 0.05, 0.06 * s], 0.068, 0.058, rot, h);
    teil(new THREE.IcosahedronGeometry(0.075, 0), holz, 0.92, 0.04, 0.06 * s, h);
  });

  // Beine mit Ringelsocken und Strohschuhen
  const ringel = new THREE.MeshStandardMaterial({ map: ringelTextur(), roughness: 0.9, flatShading: true });
  const beine = [];
  [1, -1].forEach((s) => {
    const bein = new THREE.Group(); bein.position.set(0.16, -0.08, 0.17 * s); h.add(bein);
    const socke = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.62, 8, 1), ringel);
    socke.position.y = -0.3; bein.add(socke);
    const schuh = teil(new THREE.IcosahedronGeometry(0.11, 0), stroh, 0.07, -0.64, 0, bein);
    schuh.scale.set(1.7, 0.75, 1);
    bein.rotation.z = 0.75;
    beine.push(bein);
  });

  // Kopf: Holzmaske mit Hakennase und Kinn, Kopftuch
  const kopf = new THREE.Group(); kopf.position.set(0.58, 1.02, 0); kopf.rotation.z = -0.12; kopf.scale.setScalar(1.3); h.add(kopf);
  const maske = teil(zerzausen(new THREE.IcosahedronGeometry(0.235, 1), 0.012), holz, 0, 0, 0, kopf);
  maske.scale.set(0.95, 1.12, 0.92);
  const nase = teil(new THREE.ConeGeometry(0.075, 0.34, 6), holz, 0.27, -0.01, 0, kopf);
  nase.rotation.z = -2.05;
  const nasenspitze = teil(new THREE.ConeGeometry(0.05, 0.16, 5), holz, 0.4, -0.14, 0, kopf);
  nasenspitze.rotation.z = -2.9;
  const kinn = teil(new THREE.ConeGeometry(0.085, 0.3, 6), holz, 0.2, -0.27, 0, kopf);
  kinn.rotation.z = -1.25;
  teil(new THREE.IcosahedronGeometry(0.035, 0), holzDunkel, 0.22, -0.1, 0.1, kopf);      // Warze
  [1, -1].forEach((s) => {
    teil(new THREE.SphereGeometry(0.042, 8, 6), mat(0xfaf6ea, { flatShading: false }), 0.18, 0.05, 0.1 * s, kopf);
    teil(new THREE.SphereGeometry(0.022, 6, 5), dunkel, 0.215, 0.05, 0.105 * s, kopf);
    const braue = teil(new THREE.BoxGeometry(0.13, 0.035, 0.05), holzDunkel, 0.18, 0.12, 0.1 * s, kopf);
    braue.rotation.set(0, -0.5 * s, -0.5);
    const wange = teil(new THREE.IcosahedronGeometry(0.07, 0), holz, 0.13, -0.06, 0.15 * s, kopf);
    wange.scale.set(1, 0.8, 0.7);
  });
  const mund = teil(new THREE.BoxGeometry(0.03, 0.035, 0.2), dunkel, 0.2, -0.16, 0, kopf);
  mund.rotation.z = 0.2;
  teil(new THREE.BoxGeometry(0.03, 0.05, 0.04), mat(0xfaf6ea), 0.215, -0.15, 0.04, kopf);  // einzelner Zahn

  const kopftuch = teil(new THREE.SphereGeometry(0.265, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), rot, -0.03, 0.03, 0, kopf);
  kopftuch.rotation.z = 0.5; kopftuch.scale.set(1.02, 1.05, 1.02);
  teil(new THREE.IcosahedronGeometry(0.07, 0), rot, -0.24, -0.12, 0, kopf);                 // Knoten
  [[-0.1, 0.2, 0.17], [0.06, 0.24, -0.08], [-0.18, 0.12, -0.14], [0.0, 0.26, 0.06]].forEach(([x, y, z]) =>
    teil(new THREE.IcosahedronGeometry(0.028, 0), gelb, x, y, z, kopf));                    // Tupfen

  // Haare und Tuchzipfel: Bänder, deren Punkte in jedem Bild neu gesetzt werden
  const baender = [];
  const SEG = 12;
  const band = (wurzel, laenge, breite, farbe, phase, quer) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array((SEG + 1) * 2 * 3);
    const idx = [];
    for (let k = 0; k < SEG; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat(farbe, { side: THREE.DoubleSide, roughness: 1 }));
    m.frustumCulled = false;
    h.add(m);
    baender.push({ geo, pos, wurzel, laenge, breite, phase, quer });
  };
  for (let i = 0; i < 30; i++) {
    const w = (i / 29 - 0.5) * 2;               // -1 .. 1 über den Hinterkopf
    band([0.46 - Math.abs(w) * 0.14, 0.86 + (i % 5) * 0.045, w * 0.27], 1.5 + (i % 6) * 0.2,
      0.034 + (i % 3) * 0.014, FARBE.haar[i % 4], i * 1.7, i % 2 === 0);
  }
  band([0.3, 0.9, 0.07], 0.7, 0.09, FARBE.rot, 0.4, true);       // Tuchzipfel
  band([0.3, 0.9, -0.07], 0.58, 0.08, FARBE.rot, 2.1, true);

  const bewegen = (t) => {
    for (const b of baender) {
      for (let k = 0; k <= SEG; k++) {
        const u = k / SEG, schwung = u * u;
        const x = b.wurzel[0] - u * b.laenge;
        const y = b.wurzel[1] - schwung * 0.3 + Math.sin(t * 8.5 - u * 6 + b.phase) * 0.15 * u;
        const z = b.wurzel[2] * (1 + u * 1.1) + Math.cos(t * 7 - u * 5 + b.phase * 1.3) * 0.13 * u;
        const br = b.breite * (1 - u * 0.6);
        const o = k * 6;
        if (b.quer) { b.pos[o] = x; b.pos[o + 1] = y; b.pos[o + 2] = z + br; b.pos[o + 3] = x; b.pos[o + 4] = y; b.pos[o + 5] = z - br; }
        else { b.pos[o] = x; b.pos[o + 1] = y + br; b.pos[o + 2] = z; b.pos[o + 3] = x; b.pos[o + 4] = y - br; b.pos[o + 5] = z; }
      }
      b.geo.attributes.position.needsUpdate = true;
      b.geo.computeVertexNormals();
    }
    beine[0].rotation.z = 0.75 + Math.sin(t * 5) * 0.16;
    beine[1].rotation.z = 0.75 + Math.sin(t * 5 + 1.6) * 0.16;
    kopf.rotation.z = -0.12 + Math.sin(t * 3.1) * 0.06;
    kopf.rotation.y = 0.55 + Math.sin(t * 1.9) * 0.25;      // dreht das Gesicht zur Kamera
    rumpf.rotation.z = -0.62 + Math.sin(t * 4.2) * 0.03;
  };
  return { gruppe: h, bewegen, schlepp: new THREE.Vector3(-2.75, 0, 0) };
}

// -------------------------------------------------------------- Banner
async function bannerTextur() {
  const H = 256;
  const zeile = '700 132px "Bricolage Grotesque", "Hanken Grotesk", system-ui, sans-serif';
  const ort = '600 96px "Bricolage Grotesque", "Hanken Grotesk", system-ui, sans-serif';
  try { await Promise.all([document.fonts.load(zeile, 'Hörnles Hexa'), document.fonts.load(ort, 'Simmozheim')]); } catch (e) { /* Ersatzschrift */ }
  const logo = await new Promise((fertig) => {
    const img = new Image();
    img.onload = () => fertig(img); img.onerror = () => fertig(null);
    img.src = 'images/logo.png';
  });
  const mess = document.createElement('canvas').getContext('2d');
  mess.font = zeile; const b1 = mess.measureText('Hörnles Hexa').width;
  mess.font = ort; const b2 = mess.measureText('Simmozheim').width;
  const rand = 44, logoMass = 176, kerbe = 120;
  const W = Math.ceil(rand + logoMass + 36 + b1 + 34 + b2 + rand + kerbe);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = FARBE.stoff; g.fillRect(0, 0, W, H);
  g.fillStyle = '#B5241B'; g.fillRect(0, 0, W, 20); g.fillRect(0, H - 20, W, 20);
  g.fillStyle = '#F5B921'; g.fillRect(0, 20, W, 7); g.fillRect(0, H - 27, W, 7);
  let x = rand;
  if (logo) g.drawImage(logo, x, (H - logoMass) / 2, logoMass, logoMass);
  x += logoMass + 36;
  g.textBaseline = 'alphabetic';
  try { g.letterSpacing = '-3px'; } catch (e) { /* ältere Browser */ }
  g.fillStyle = '#1F1712'; g.font = zeile; g.fillText('Hörnles Hexa', x, 172);
  x += b1 + 34;
  g.fillStyle = '#B5241B'; g.font = ort; g.fillText('Simmozheim', x, 172);
  // Schwalbenschwanz am Ende ausschneiden
  g.globalCompositeOperation = 'destination-out';
  g.beginPath(); g.moveTo(W, 0); g.lineTo(W - kerbe, H / 2); g.lineTo(W, H); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return { textur: t, verhaeltnis: W / H };
}

// --------------------------------------------------------------- Flug
export async function fliegen() {
  if (laeuft) return;
  laeuft = true;

  const standbild = parseFloat((location.search.match(/[?&]introbild=([\d.]+)/) || [])[1]);
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:90;pointer-events:none;opacity:0;transition:opacity .35s';

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { laeuft = false; return; }
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const szene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
  kamera.position.set(0, 0, 10);
  szene.add(new THREE.HemisphereLight(0xfff3e0, 0x8a6a50, 1.6));
  const sonne = new THREE.DirectionalLight(0xfff0dc, 2.6); sonne.position.set(3, 6, 7); szene.add(sonne);
  const kante = new THREE.DirectionalLight(0xffb347, 2.2); kante.position.set(-5, 2, -6); szene.add(kante);

  const { textur, verhaeltnis } = await bannerTextur();
  const hexe = hexeBauen();
  szene.add(hexe.gruppe);

  // Banner als Gitter, das der Flugbahn folgt und im Fahrtwind schlägt
  const SP = 56, ZE = 6;
  const bGeo = new THREE.BufferGeometry();
  const bPos = new Float32Array((SP + 1) * (ZE + 1) * 3), bUv = new Float32Array((SP + 1) * (ZE + 1) * 2), bIdx = [];
  for (let i = 0; i <= SP; i++) for (let j = 0; j <= ZE; j++) {
    const n = i * (ZE + 1) + j; bUv[n * 2] = i / SP; bUv[n * 2 + 1] = j / ZE;
    if (i < SP && j < ZE) { const a = n, b = n + ZE + 1; bIdx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  bGeo.setAttribute('uv', new THREE.BufferAttribute(bUv, 2));
  bGeo.setIndex(bIdx);
  const banner = new THREE.Mesh(bGeo, new THREE.MeshStandardMaterial({
    map: textur, side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.95, metalness: 0 }));
  banner.frustumCulled = false; szene.add(banner);

  const seilGeo = new THREE.BufferGeometry();
  const seilPos = new Float32Array(4 * 3);
  seilGeo.setAttribute('position', new THREE.BufferAttribute(seilPos, 3));
  const seile = new THREE.LineSegments(seilGeo, new THREE.LineBasicMaterial({ color: 0xe6dcc6 }));
  seile.frustumCulled = false; szene.add(seile);

  // Funken aus dem Reisig
  const FUNKEN = 70;
  const fPos = new Float32Array(FUNKEN * 3), fDaten = [];
  for (let i = 0; i < FUNKEN; i++) { fPos[i * 3 + 1] = -99; fDaten.push({ leben: 0, v: new THREE.Vector3() }); }
  const fGeo = new THREE.BufferGeometry(); fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const punkt = document.createElement('canvas'); punkt.width = punkt.height = 32;
  const pg = punkt.getContext('2d'); const verlauf = pg.createRadialGradient(16, 16, 0, 16, 16, 16);
  verlauf.addColorStop(0, 'rgba(255,236,170,1)'); verlauf.addColorStop(0.4, 'rgba(245,185,33,.8)'); verlauf.addColorStop(1, 'rgba(245,185,33,0)');
  pg.fillStyle = verlauf; pg.fillRect(0, 0, 32, 32);
  const funken = new THREE.Points(fGeo, new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(punkt), size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  funken.frustumCulled = false; szene.add(funken);
  let naechsterFunke = 0, letzteZeit = 0;

  // Flugbahn: von rechts hinten, im Bogen dicht an der Kamera vorbei, nach links oben in die Ferne.
  let bahn, bahnLaenge, start, startRichtung, mass = 1, bannerH, bannerL, seilL;
  const einrichten = () => {
    const b = window.innerWidth, hoehe = window.innerHeight;
    renderer.setSize(b, hoehe, false);
    kamera.aspect = b / hoehe; kamera.updateProjectionMatrix();
    const hh = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2)) * kamera.position.z, hb = hh * kamera.aspect;
    mass = THREE.MathUtils.clamp(hb / 3.1, 0.62, 1);
    bannerH = 0.92 * mass; bannerL = bannerH * verhaeltnis; seilL = 0.95 * mass;
    const weit = Math.max(hb, 1.2);
    // Auf schmalen Bildschirmen flacher fliegen: Sonst käme die Hexe fast
    // frontal auf die Kamera zu und das Banner bliebe hinter ihr verdeckt.
    const tief = THREE.MathUtils.clamp(hb / 5.6, 0.16, 1);
    const flach = THREE.MathUtils.clamp((hb / hh - 0.4) / 0.9, 0, 1);   // 0 im Hochformat, 1 im Querformat
    bahn = new THREE.CatmullRomCurve3([
      new THREE.Vector3(weit + 4.5 * mass, hh * (0.1 + 0.1 * flach), -7 * tief),
      new THREE.Vector3(weit * 0.72, hh * (0.1 + 0.32 * flach), -3.2 * tief),
      new THREE.Vector3(weit * 0.1, hh * (0.06 - 0.12 * flach), 3.4 * tief),
      new THREE.Vector3(-weit * 0.66, hh * (0.1 + 0.06 * flach), 0.6 * tief),
      new THREE.Vector3(-weit - 2.5 * mass, hh * 0.7, -6 * tief),
      new THREE.Vector3(-weit - 9 * mass, hh * 1.7, -16 * tief),
      new THREE.Vector3(-weit - 18 * mass, hh * 2.9, -28 * tief),
    ], false, 'catmullrom', 0.5);
    bahnLaenge = bahn.getLength();
    start = bahn.getPointAt(0); startRichtung = bahn.getTangentAt(0);
    hexe.gruppe.scale.setScalar(mass);
  };
  einrichten();
  window.addEventListener('resize', einrichten);

  // Punkt auf der Bahn bei Bogenlänge d; vor dem Start geradlinig verlängert.
  const aufBahn = (d, ziel) => {
    if (d <= 0) return ziel.copy(startRichtung).multiplyScalar(d).add(start);
    return bahn.getPointAt(Math.min(d / bahnLaenge, 1), ziel);
  };
  const richtungBei = (d, ziel) => (d <= 0 ? ziel.copy(startRichtung) : bahn.getTangentAt(Math.min(d / bahnLaenge, 1), ziel));

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  const oben = new THREE.Vector3(), seite = new THREE.Vector3(), basis = new THREE.Matrix4();
  const weltOben = new THREE.Vector3(0, 1, 0);

  const zeichnen = (t) => {
    const anteil = Math.min(t / DAUER, 1);
    // Tempo: zügig hinein, im Vorbeiflug etwas ruhiger, dann davon.
    const weg = (anteil * 0.72 + (0.5 - Math.cos(anteil * Math.PI) / 2) * 0.28) * bahnLaenge;

    // Hexe ausrichten: X in Flugrichtung, in Kurven geneigt, leichtes Wippen
    aufBahn(weg, v1); richtungBei(weg, v2); richtungBei(weg + 0.6, v3);
    seite.crossVectors(v2, weltOben).normalize();
    const kurve = THREE.MathUtils.clamp(v3.sub(v2).dot(seite) * 5, -0.55, 0.55);
    oben.copy(weltOben).applyAxisAngle(v2, kurve + Math.sin(t * 2.6) * 0.07);
    seite.crossVectors(v2, oben).normalize(); oben.crossVectors(seite, v2).normalize();
    basis.makeBasis(v2, oben, seite);
    hexe.gruppe.quaternion.setFromRotationMatrix(basis);
    hexe.gruppe.position.copy(v1).addScaledVector(weltOben, Math.sin(t * 3.4) * 0.07 * mass);
    hexe.bewegen(t);
    hexe.gruppe.updateMatrixWorld(true);

    // Banner entlang der schon geflogenen Bahn
    const schlepp = v4.copy(hexe.schlepp); hexe.gruppe.localToWorld(schlepp);
    const anfang = weg - (2.75 * mass + seilL);
    for (let i = 0; i <= SP; i++) {
      const u = i / SP, d = anfang - u * bannerL;
      aufBahn(d, v1); richtungBei(d, v2);
      seite.crossVectors(weltOben, v2).normalize();             // zeigt zur Kamera, wenn nach links geflogen wird
      oben.crossVectors(v2, seite).normalize();
      const welle = Math.sin(u * 15 - t * 11), ausschlag = (0.03 + 0.2 * u) * mass;
      for (let j = 0; j <= ZE; j++) {
        const q = j / ZE - 0.5, n = (i * (ZE + 1) + j) * 3;
        const w2 = Math.sin(u * 15 - t * 11 + q * 1.4) * ausschlag;
        bPos[n] = v1.x + oben.x * q * bannerH + seite.x * w2;
        bPos[n + 1] = v1.y + oben.y * q * bannerH + seite.y * w2 + welle * ausschlag * 0.45;
        bPos[n + 2] = v1.z + oben.z * q * bannerH + seite.z * w2;
      }
    }
    bGeo.attributes.position.needsUpdate = true; bGeo.computeVertexNormals();

    // Zwei Seile vom Besen zu den vorderen Bannerecken
    const obenEcke = ZE * 3, untenEcke = 0;
    seilPos.set([schlepp.x, schlepp.y, schlepp.z, bPos[obenEcke], bPos[obenEcke + 1], bPos[obenEcke + 2],
      schlepp.x, schlepp.y, schlepp.z, bPos[untenEcke], bPos[untenEcke + 1], bPos[untenEcke + 2]]);
    seilGeo.attributes.position.needsUpdate = true;

    // Funken
    while (naechsterFunke < t) {
      naechsterFunke += 0.03;
      const f = fDaten.find((e) => e.leben <= 0);
      if (!f) break;
      const n = fDaten.indexOf(f) * 3;
      f.leben = 0.9 + Math.random() * 0.5;
      f.v.set((Math.random() - 0.5) * 0.9, (Math.random() - 0.2) * 0.9, (Math.random() - 0.5) * 0.9);
      fPos[n] = schlepp.x; fPos[n + 1] = schlepp.y; fPos[n + 2] = schlepp.z;
    }
    const dt = Math.min(Math.max(t - letzteZeit, 0), 0.05); letzteZeit = t;
    fDaten.forEach((f, i) => {
      if (f.leben <= 0) return;
      f.leben -= dt; f.v.y -= 0.9 * dt;
      const n = i * 3;
      fPos[n] += f.v.x * dt; fPos[n + 1] += f.v.y * dt; fPos[n + 2] += f.v.z * dt;
      if (f.leben <= 0) fPos[n + 1] = -99;
    });
    fGeo.attributes.position.needsUpdate = true;

    renderer.render(szene, kamera);
  };

  const aufraeumen = () => {
    window.removeEventListener('resize', einrichten);
    document.removeEventListener('visibilitychange', sichtbar);
    szene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
    renderer.dispose();
    try { renderer.forceContextLoss(); } catch (e) { /* schon weg */ }
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    laeuft = false;
  };

  document.body.appendChild(canvas);
  if (standbild >= 0) {                       // nur zum Prüfen
    for (let t = Math.max(0, standbild - 1.2); t < standbild; t += 1 / 60) zeichnen(t);
    zeichnen(standbild); canvas.style.transition = 'none'; canvas.style.opacity = '1';
    return;
  }

  let beginn = 0, zuletzt = 0, vergangen = 0, bild = 0;
  const sichtbar = () => { if (!document.hidden) zuletzt = 0; };
  document.addEventListener('visibilitychange', sichtbar);
  const schritt = (jetzt) => {
    if (!beginn) { beginn = jetzt; canvas.style.opacity = '1'; }
    // Zeit läuft nur, solange gezeichnet wird: Nach einem Tabwechsel fliegt die Hexe dort weiter, wo sie war.
    if (zuletzt) vergangen += Math.min((jetzt - zuletzt) / 1000, 0.1);
    zuletzt = jetzt;
    zeichnen(vergangen);
    if (vergangen > DAUER - 0.4) canvas.style.opacity = '0';
    if (vergangen >= DAUER) { aufraeumen(); return; }
    bild = requestAnimationFrame(schritt);
  };
  bild = requestAnimationFrame(schritt);
}
