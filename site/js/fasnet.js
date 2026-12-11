/* Fasnet-Spielereien: Konfetti, Wimpelketten, Schnörkel, versteckte Hexa,
   Countdown und ein paar Überraschungen. Alles ist Zugabe - die Seite
   funktioniert auch ohne dieses Skript. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FARBEN = { rot: '#C4281B', gelb: '#F5B921', grau: '#8C8C88', braun: '#5C3A22', hell: '#F0F0EC' };
  var BUNT = [FARBEN.rot, FARBEN.gelb, FARBEN.grau, FARBEN.braun, FARBEN.hell];
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };

  /* ---------- Konfetti ---------- */
  var konfetti = (function () {
    var canvas = null, ctx = null, teile = [], raf = 0, letzte = 0, dpr = 1;
    var MAX = 520;
    function bereit() {
      if (canvas) return;
      canvas = document.createElement('canvas');
      canvas.className = 'konfetti';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      mass();
      window.addEventListener('resize', mass, { passive: true });
    }
    function mass() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    }
    function neu(x, y, vx, vy, farben) {
      if (teile.length >= MAX) return;
      teile.push({
        x: x, y: y, vx: vx, vy: vy,
        g: rnd(5, 11), form: Math.floor(rnd(0, 3)),
        farbe: farben[Math.floor(Math.random() * farben.length)],
        dreh: rnd(0, 6.28), vdreh: rnd(-7, 7),
        kipp: rnd(0, 6.28), vkipp: rnd(4, 11),
        leben: 0, dauer: rnd(2.6, 4.4)
      });
    }
    function bild(ts) {
      var dt = Math.min(0.05, (ts - letzte) / 1000 || 0.016);
      letzte = ts;
      var w = window.innerWidth, h = window.innerHeight;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (var i = teile.length - 1; i >= 0; i--) {
        var t = teile[i];
        t.leben += dt;
        t.vy += 620 * dt;
        t.vx *= 1 - 1.4 * dt;
        t.vy *= 1 - 0.9 * dt;
        t.x += (t.vx + Math.sin(t.kipp) * 28) * dt;
        t.y += t.vy * dt;
        t.dreh += t.vdreh * dt;
        t.kipp += t.vkipp * dt;
        if (t.leben > t.dauer || t.y > h + 30) { teile.splice(i, 1); continue; }
        var rest = t.dauer - t.leben;
        ctx.globalAlpha = rest < 0.6 ? rest / 0.6 : 1;
        ctx.fillStyle = t.farbe;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(t.dreh);
        ctx.scale(1, Math.cos(t.kipp));
        if (t.form === 0) ctx.fillRect(-t.g / 2, -t.g / 3.4, t.g, t.g / 1.7);
        else if (t.form === 1) { ctx.beginPath(); ctx.arc(0, 0, t.g / 2.4, 0, 6.2832); ctx.fill(); }
        else { ctx.beginPath(); ctx.moveTo(-t.g / 2, -t.g / 2.4); ctx.lineTo(t.g / 2, -t.g / 2.4); ctx.lineTo(0, t.g / 1.7); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (teile.length) raf = requestAnimationFrame(bild);
      else { raf = 0; ctx.clearRect(0, 0, w, h); }
    }
    function los() {
      if (!raf) { letzte = performance.now(); raf = requestAnimationFrame(bild); }
    }
    return {
      /* Stoß aus einem Punkt, z. B. aus einem Knopf heraus. */
      wurf: function (x, y, menge, farben) {
        if (reduce) return;
        bereit();
        for (var i = 0; i < menge; i++) {
          var w = rnd(-Math.PI, 0), kraft = rnd(180, 620);
          neu(x, y, Math.cos(w) * kraft, Math.sin(w) * kraft - 120, farben || BUNT);
        }
        los();
      },
      /* Regen über die ganze Breite. */
      regen: function (menge) {
        if (reduce) return;
        bereit();
        var breite = window.innerWidth;
        for (var i = 0; i < menge; i++) neu(rnd(0, breite), rnd(-260, -10), rnd(-60, 60), rnd(40, 260), BUNT);
        los();
      }
    };
  })();

  var mitteVon = function (el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  /* ---------- Hexenstaffel: fliegt quer durchs Bild ---------- */
  function staffel(anzahl) {
    if (reduce || !document.body.animate) return;
    var breite = window.innerWidth, hoehe = window.innerHeight;
    var farben = [FARBEN.gelb, FARBEN.rot, '#1F1712'];
    for (var i = 0; i < anzahl; i++) {
      (function (i) {
        var el = document.createElement('div');
        var g = rnd(54, 118);
        el.className = 'staffel';
        el.setAttribute('aria-hidden', 'true');
        el.style.width = g + 'px';
        el.style.color = farben[i % farben.length];
        el.innerHTML = '<svg viewBox="0 -16 96 84"><use href="#hexe"/></svg>';
        document.body.appendChild(el);
        var y0 = rnd(hoehe * 0.12, hoehe * 0.78), hub = rnd(40, 120) * (i % 2 ? 1 : -1);
        var a = el.animate([
          { transform: 'translate(' + (-g - 20) + 'px,' + y0 + 'px) rotate(-6deg)' },
          { transform: 'translate(' + (breite * 0.33) + 'px,' + (y0 + hub) + 'px) rotate(5deg)', offset: 0.36 },
          { transform: 'translate(' + (breite * 0.66) + 'px,' + (y0 - hub * 0.6) + 'px) rotate(-8deg)', offset: 0.68 },
          { transform: 'translate(' + (breite + 40) + 'px,' + (y0 + hub * 0.3) + 'px) rotate(4deg)' }
        ], { duration: rnd(2300, 3600), delay: i * 170, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'both' });
        a.onfinish = a.oncancel = function () { el.remove(); };
      })(i);
    }
  }

  /* ---------- Schnörkel unter den betonten Wörtern ---------- */
  var ems = [].slice.call(document.querySelectorAll('h1 em, h2 em'));
  ems.forEach(function (em, n) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'sq');
    svg.setAttribute('viewBox', '0 0 100 10');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(NS, 'path');
    /* Zwei Varianten, damit nicht jede Linie gleich aussieht. */
    p.setAttribute('d', n % 2
      ? 'M1 6 C 12 1, 20 9, 32 5 S 52 1, 64 6 S 86 9, 99 3'
      : 'M1 4 C 16 9, 26 1, 40 5 S 62 9, 74 4 S 90 1, 99 6');
    p.setAttribute('pathLength', '1');
    svg.appendChild(p);
    em.appendChild(svg);
  });
  if (reduce || !('IntersectionObserver' in window)) {
    ems.forEach(function (em) { em.classList.add('drawn'); });
  } else {
    var emIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('drawn'); emIo.unobserve(e.target); } });
    }, { threshold: 0.6 });
    ems.forEach(function (em) { emIo.observe(em); });
  }

  /* ---------- Hero: Wörter treten einzeln auf, Fackel folgt dem Zeiger ---------- */
  var hero = $('hero');
  if (hero) {
    var h1 = hero.querySelector('h1');
    if (h1 && !reduce) {
      var i = 0;
      [].slice.call(h1.childNodes).forEach(function (node) {
        if (node.nodeType !== 3) {
          if (node.nodeName === 'EM') { node.classList.add('w'); node.style.setProperty('--i', i++); }
          return;
        }
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (stueck) {
          if (!stueck) return;
          if (/^\s+$/.test(stueck)) { frag.appendChild(document.createTextNode(' ')); return; }
          var s = document.createElement('span');
          s.className = 'w';
          s.style.setProperty('--i', i++);
          s.textContent = stueck;
          frag.appendChild(s);
        });
        h1.replaceChild(frag, node);
      });
      h1.classList.add('split');
      requestAnimationFrame(function () { requestAnimationFrame(function () { h1.classList.add('go'); }); });
    }
    if (!reduce && window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) {
      var warten = false, px = 0, py = 0;
      hero.addEventListener('pointermove', function (e) {
        px = e.clientX; py = e.clientY;
        if (warten) return;
        warten = true;
        requestAnimationFrame(function () {
          warten = false;
          var r = hero.getBoundingClientRect();
          hero.classList.add('hand');
          /* Links steht der Text: Dort bleibt das Bild dunkel, damit er lesbar ist. */
          hero.style.setProperty('--tx', Math.max(52, (px - r.left) / r.width * 100).toFixed(1) + '%');
          hero.style.setProperty('--ty', ((py - r.top) / r.height * 100).toFixed(1) + '%');
        });
      });
      hero.addEventListener('pointerleave', function () {
        hero.classList.remove('hand');
        hero.style.removeProperty('--tx');
        hero.style.removeProperty('--ty');
      });
    }
  }

  /* ---------- Laufband: Inhalt so oft wiederholen, dass es nahtlos läuft ---------- */
  var band = $('bandTrack');
  if (band && band.firstElementChild) {
    var muster = band.firstElementChild, breite = muster.getBoundingClientRect().width || 400;
    var noetig = Math.max(2, Math.ceil((window.innerWidth * 1.2) / breite)) * 2;
    for (var k = 1; k < noetig; k++) band.appendChild(muster.cloneNode(true));
  }

  /* ---------- Wimpelketten ---------- */
  var ketten = [].slice.call(document.querySelectorAll('.wimpel'));
  function wimpelBauen(el) {
    var w = el.clientWidth, h = el.clientHeight;
    if (!w) return;
    var durchhang = Math.min(h * 0.42, 30), teil = w < 640 ? 34 : 44, anzahl = Math.max(6, Math.round(w / teil));
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    /* Die Schnur hängt in zwei Bögen durch. */
    var yBei = function (x) {
      var t = (x / w) * 2 % 1;
      return 3 + durchhang * 4 * t * (1 - t);
    };
    var d = 'M0 3';
    for (var x = 0; x <= w; x += 8) d += ' L' + x + ' ' + yBei(x).toFixed(1);
    var schnur = document.createElementNS(NS, 'path');
    schnur.setAttribute('class', 'schnur');
    schnur.setAttribute('d', d);
    svg.appendChild(schnur);
    var farben = [FARBEN.rot, FARBEN.gelb, FARBEN.grau, FARBEN.hell];
    var dunkel = el.closest('.dates');
    if (dunkel) farben = [FARBEN.gelb, FARBEN.hell, '#1F1712', FARBEN.gelb];
    var b = (w / anzahl) * 0.74, lang = Math.min(h - durchhang - 6, b * 1.25);
    for (var n = 0; n < anzahl; n++) {
      var cx = (n + 0.5) * (w / anzahl), y = yBei(cx);
      var f = document.createElementNS(NS, 'polygon');
      f.setAttribute('points', (cx - b / 2).toFixed(1) + ',' + y.toFixed(1) + ' ' + (cx + b / 2).toFixed(1) + ',' + y.toFixed(1) + ' ' + cx.toFixed(1) + ',' + (y + lang).toFixed(1));
      f.setAttribute('fill', farben[n % farben.length]);
      f.style.animationDelay = (-(n * 0.37) % 3.4).toFixed(2) + 's';
      f.style.animationDuration = (2.8 + (n % 5) * 0.3).toFixed(1) + 's';
      svg.appendChild(f);
    }
    el.textContent = '';
    el.appendChild(svg);
  }
  if (ketten.length) {
    ketten.forEach(wimpelBauen);
    var wTimer = 0, wBreite = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === wBreite) return;
      wBreite = window.innerWidth;
      clearTimeout(wTimer);
      wTimer = setTimeout(function () { ketten.forEach(wimpelBauen); }, 180);
    }, { passive: true });
    /* Außerhalb des Bildes steht die Kette still. */
    if ('IntersectionObserver' in window) {
      var wIo = new IntersectionObserver(function (es) {
        es.forEach(function (e) { e.target.classList.toggle('still', !e.isIntersecting); });
      });
      ketten.forEach(function (k) { wIo.observe(k); });
    }
  }

  /* ---------- Großer Schriftzug im Fuß: jeder Buchstabe einzeln ---------- */
  var gross = $('gross');
  if (gross) {
    var text = gross.textContent;
    gross.textContent = '';
    text.split('').forEach(function (z) {
      if (z === ' ') { gross.appendChild(document.createTextNode(' ')); return; }
      var s = document.createElement('span');
      s.textContent = z;
      gross.appendChild(s);
    });
  }

  /* ---------- Konfetti aus Knöpfen und Farbtupfern ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('.chip[data-farbe], .btn--yellow, #contactForm .btn') : null;
    if (!t) return;
    var m = mitteVon(t);
    if (t.matches('.chip')) {
      var f = FARBEN[t.getAttribute('data-farbe')];
      konfetti.wurf(m.x, m.y, 46, [f, f, f, FARBEN.hell]);
    } else if (t.matches('.btn--yellow')) {
      konfetti.wurf(m.x, m.y, 18);
    }
  });

  /* Nachricht verschickt: großer Wurf. Das Formular selbst bleibt unangetastet. */
  var status = $('formStatus');
  if (status && 'MutationObserver' in window) {
    new MutationObserver(function () {
      if (status.classList.contains('ok')) { var m = mitteVon(status); konfetti.wurf(m.x, m.y, 90); konfetti.regen(120); }
    }).observe(status, { attributes: true, attributeFilter: ['class'] });
  }

  /* Neuer Bestwert im Hexenflug. */
  var bestwert = $('gameBest'), brett = $('gameBoard');
  if (bestwert && brett && 'MutationObserver' in window) {
    new MutationObserver(function () {
      var m = mitteVon(brett);
      konfetti.wurf(m.x, m.y, 110);
    }).observe(bestwert, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Versteckte Hexa ---------- */
  var verstecke = [].slice.call(document.querySelectorAll('.such-hexe'));
  var toast = $('hexaToast'), toastText = $('hexaToastText'), fundZahl = $('fundZahl');
  var gefunden = 0, toastTimer = 0;
  var WORTE = ['null', 'eine', 'zwei', 'drei', 'vier', 'fünf'];
  function melden(text) {
    if (!toast) return;
    toastText.textContent = text;
    toast.classList.add('da');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('da'); }, 3600);
  }
  verstecke.forEach(function (knopf) {
    knopf.addEventListener('click', function () {
      if (knopf.classList.contains('weg')) return;
      gefunden++;
      var m = mitteVon(knopf);
      knopf.classList.add('weg');
      knopf.setAttribute('aria-hidden', 'true');
      knopf.tabIndex = -1;
      if (reduce) knopf.style.visibility = 'hidden';
      konfetti.wurf(m.x, m.y, 44);
      if (fundZahl) fundZahl.textContent = gefunden + ' von ' + verstecke.length;
      if ($('fundZahlOben')) $('fundZahlOben').textContent = gefunden + ' von ' + verstecke.length;
      if (gefunden === verstecke.length) {
        melden('Alle ' + (WORTE[gefunden] || gefunden) + ' Hexa gefunden. Hex, hex!');
        setTimeout(function () { konfetti.regen(260); staffel(7); }, 350);
      } else {
        var rest = verstecke.length - gefunden;
        melden('Erwischt! Noch ' + (WORTE[rest] || rest) + (rest === 1 ? ' Hexe versteckt sich.' : ' Hexa verstecken sich.'));
      }
    });
  });

  /* ---------- Überraschungen ---------- */
  /* Wer "hexe" tippt, ruft die Staffel. */
  var getippt = '';
  document.addEventListener('keydown', function (e) {
    var z = e.target;
    if (z && z.closest && z.closest('input, textarea, select')) return;
    if (!e.key || e.key.length !== 1) return;
    getippt = (getippt + e.key.toLowerCase()).slice(-4);
    if (getippt === 'hexe' || getippt === 'hexa') { getippt = ''; staffel(7); konfetti.regen(90); }
  });
  /* Punkt 11:11 Uhr regnet es Konfetti. */
  var elfElf = false;
  setInterval(function () {
    var d = new Date(), jetzt = d.getHours() === 11 && d.getMinutes() === 11;
    if (jetzt && !elfElf && !document.hidden) { konfetti.regen(220); melden('Es ist 11:11 Uhr. Hex, hex!'); }
    elfElf = jetzt;
  }, 15000);
  /* Nach dem Auftritt der 3D-Hexe rieselt es kurz nach. */
  window.addEventListener('hexa:auftritt-ende', function () { konfetti.regen(110); });

  /* ---------- Zurück aufs Hörnle ---------- */
  var nachOben = $('nachOben');
  if (nachOben) {
    nachOben.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      if (reduce || !document.body.animate) return;
      var el = document.createElement('div');
      el.className = 'staffel';
      el.setAttribute('aria-hidden', 'true');
      el.style.width = '120px';
      el.style.color = FARBEN.gelb;
      el.innerHTML = '<svg viewBox="0 -16 96 84"><use href="#hexe"/></svg>';
      document.body.appendChild(el);
      var w = window.innerWidth, h = window.innerHeight;
      var a = el.animate([
        { transform: 'translate(' + (w * 0.7) + 'px,' + (h + 40) + 'px) rotate(-38deg)' },
        { transform: 'translate(' + (w * 0.5) + 'px,' + (h * 0.45) + 'px) rotate(-52deg)', offset: 0.55 },
        { transform: 'translate(' + (w * 0.62) + 'px,-160px) rotate(-30deg)' }
      ], { duration: 1500, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
      a.onfinish = a.oncancel = function () { el.remove(); };
    });
  }

  /* ---------- Häs als Wanderroute: Der Weg läuft beim Scrollen mit ---------- */
  var route = $('route');
  if (route) {
    var grund = $('wegGrund'), lauf = $('wegLauf'), punkt = $('routePunkt');
    var halte = [].slice.call(route.querySelectorAll('.halt'));
    var marken = halte.map(function (h) { return h.querySelector('.marke'); });
    [].slice.call(route.querySelectorAll('.skizze')).forEach(function (sk) {
      [].slice.call(sk.querySelectorAll('.s')).forEach(function (p, n) {
        p.setAttribute('pathLength', '1');
        p.style.transitionDelay = (n * 70) + 'ms';
      });
    });
    var laenge = 0, proben = [], markeY = [], hoehe = 0;
    /* Weg durch die Mitte aller Stationsmarken legen. */
    var wegBauen = function () {
      var r = route.getBoundingClientRect();
      hoehe = r.height;
      var pkt = marken.map(function (m) {
        var b = m.getBoundingClientRect();
        return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 };
      });
      if (!pkt.length) return;
      markeY = pkt.map(function (p) { return p.y; });
      var breit = r.width > 760;
      var alle = [{ x: breit ? r.width / 2 : pkt[0].x, y: 0 }].concat(pkt, [{ x: breit ? r.width / 2 : pkt[pkt.length - 1].x, y: r.height }]);
      var d = 'M' + alle[0].x.toFixed(1) + ' ' + alle[0].y.toFixed(1);
      for (var i = 1; i < alle.length; i++) {
        var a = alle[i - 1], b = alle[i], my = ((a.y + b.y) / 2).toFixed(1);
        d += ' C' + a.x.toFixed(1) + ' ' + my + ' ' + b.x.toFixed(1) + ' ' + my + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1);
      }
      grund.setAttribute('d', d);
      lauf.setAttribute('d', d);
      laenge = lauf.getTotalLength();
      /* Stützstellen: bei welcher Weglänge ist welche Höhe erreicht? */
      proben = [];
      for (var k = 0; k <= 240; k++) { var l = laenge * k / 240; proben.push({ l: l, y: lauf.getPointAtLength(l).y }); }
      lauf.style.strokeDasharray = laenge.toFixed(1);
    };
    var laengeBei = function (y) {
      for (var k = 1; k < proben.length; k++) {
        if (proben[k].y >= y) {
          var a = proben[k - 1], b = proben[k], t = b.y === a.y ? 0 : (y - a.y) / (b.y - a.y);
          return a.l + (b.l - a.l) * t;
        }
      }
      return laenge;
    };
    if (reduce) {
      wegBauen();
      window.addEventListener('resize', wegBauen, { passive: true });
    } else {
      route.classList.add('anim');
      var rTick = false;
      var rUpdate = function () {
        rTick = false;
        if (!laenge) return;
        var r = route.getBoundingClientRect();
        var y = window.innerHeight * 0.62 - r.top;
        y = y < 0 ? 0 : y > hoehe ? hoehe : y;
        var l = laengeBei(y), p = lauf.getPointAtLength(l);
        lauf.style.strokeDashoffset = (laenge - l).toFixed(1);
        punkt.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
        halte.forEach(function (h, n) { h.classList.toggle('da', markeY[n] <= y + 6); });
      };
      var rAnfrage = function () { if (!rTick) { rTick = true; requestAnimationFrame(rUpdate); } };
      var rNeu = function () { wegBauen(); rAnfrage(); };
      wegBauen();
      rUpdate();
      window.addEventListener('scroll', rAnfrage, { passive: true });
      window.addEventListener('resize', rNeu, { passive: true });
      window.addEventListener('load', rNeu);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(rNeu);
    }
  }

  /* ---------- Lugende Hexa: schaut beim Scrollen kurz vom Rand herein ---------- */
  if (!reduce) {
    var luger = document.createElement('div');
    luger.className = 'luger';
    luger.setAttribute('aria-hidden', 'true');
    luger.innerHTML = '<svg viewBox="0 0 160 230">' +
      '<g class="l-kopf">' +
        '<path fill="#D8D3C8" stroke="#1F1712" stroke-width="3" stroke-linejoin="round" d="M172 30C130 6 78 14 52 52C36 76 40 96 30 122C22 144 30 160 24 184C40 176 46 190 44 208C60 196 72 204 78 220C92 204 120 210 172 206Z"/>' +
        '<path fill="none" stroke="#1F1712" stroke-width="1.6" stroke-linecap="round" opacity=".55" d="M60 54C48 84 50 110 40 140M150 24C120 22 96 30 80 44M52 150C48 168 52 180 50 196M70 176C72 190 76 200 80 210"/>' +
        '<path fill="#C98A4B" stroke="#1F1712" stroke-width="3" stroke-linejoin="round" d="M172 44C140 30 100 38 82 66C70 86 66 112 72 136C78 162 96 184 122 192C140 196 158 190 172 182Z"/>' +
        '<path fill="#E9D7B0" stroke="#1F1712" stroke-width="2.6" stroke-linejoin="round" d="M104 52C98 38 102 24 116 16C112 30 116 42 124 50Z"/>' +
        '<path fill="none" stroke="#7A4A22" stroke-width="2" stroke-linecap="round" d="M96 70C108 62 124 62 136 68M84 128C80 138 82 148 88 154M150 124C154 134 152 144 148 150M112 182C120 186 130 186 138 182"/>' +
        '<path fill="none" stroke="#1F1712" stroke-width="6" stroke-linecap="round" d="M80 92C88 82 100 80 108 86M126 86C136 78 150 80 158 90"/>' +
        '<ellipse cx="96" cy="102" rx="8" ry="6.5" fill="#1F1712"/><ellipse cx="141" cy="102" rx="8.5" ry="6.5" fill="#1F1712"/>' +
        '<circle cx="93" cy="100" r="2.2" fill="#F5B921"/><circle cx="138" cy="100" r="2.2" fill="#F5B921"/>' +
        '<path fill="#B5753A" stroke="#1F1712" stroke-width="3" stroke-linejoin="round" d="M116 98C112 116 96 128 84 142C82 150 92 154 100 150C110 152 122 148 126 138C128 124 124 110 122 98Z"/>' +
        '<circle cx="97" cy="140" r="2.6" fill="#7A4A22"/>' +
        '<g class="l-mund"><path fill="#1F1712" stroke="#1F1712" stroke-width="3" stroke-linejoin="round" d="M86 158C100 164 134 164 156 152C150 172 132 182 114 180C100 178 90 170 86 158Z"/>' +
        '<path fill="#F3EBD3" d="M104 163H115V172H105ZM134 160L143 158L142 166L135 167Z"/></g>' +
      '</g>' +
      '<g class="l-hand" fill="#C98A4B" stroke="#1F1712" stroke-width="3" stroke-linejoin="round"><rect x="126" y="18" width="60" height="15" rx="7.5"/><rect x="120" y="33" width="66" height="15" rx="7.5"/><rect x="123" y="48" width="63" height="15" rx="7.5"/><rect x="130" y="63" width="56" height="14" rx="7"/><path fill="#8C8C88" d="M148 14H190V80H148Z"/></g>' +
      '<g class="l-hand" fill="#C98A4B" stroke="#1F1712" stroke-width="3" stroke-linejoin="round"><rect x="130" y="172" width="56" height="14" rx="7"/><rect x="122" y="186" width="64" height="15" rx="7.5"/><rect x="120" y="201" width="66" height="15" rx="7.5"/><path fill="#8C8C88" d="M148 168H190V220H148Z"/></g>' +
      '</svg>';
    document.body.appendChild(luger);
    var lLetzt = window.scrollY, lWeg = 0, lNaechst = (700 + Math.random() * 500) * (window.innerWidth < 760 ? 2.2 : 1), lBei = null, lLinks = Math.random() < 0.5, lTick = false;
    var lugen = function () {
      lTick = false;
      var y = window.scrollY, d = Math.abs(y - lLetzt);
      lLetzt = y;
      if (lBei !== null) {
        if (Math.abs(y - lBei) > (window.innerWidth < 760 ? 240 : 360)) { luger.classList.remove('da'); lBei = null; lWeg = 0; }
        return;
      }
      lWeg += d;
      var ende = document.documentElement.scrollHeight - window.innerHeight * 1.4;
      if (lWeg < lNaechst || y < window.innerHeight * 0.7 || y > ende) return;
      if (document.documentElement.classList.contains('flying')) return;
      lLinks = !lLinks;
      luger.classList.toggle('links', lLinks);
      luger.style.top = (20 + Math.random() * 42).toFixed(0) + 'vh';
      void luger.offsetWidth;
      luger.classList.add('da');
      lBei = y;
      lNaechst = (1100 + Math.random() * 1000) * (window.innerWidth < 760 ? 2.2 : 1);
    };
    window.addEventListener('scroll', function () { if (!lTick) { lTick = true; requestAnimationFrame(lugen); } }, { passive: true });
  }

  /* ---------- Faktenkarte: neigt sich leicht zur Maus ---------- */
  var fakten = $('fakten');
  if (fakten && !reduce && window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    fakten.addEventListener('pointermove', function (e) {
      var r = fakten.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      fakten.style.setProperty('--ry', ((x - 0.5) * 5).toFixed(2) + 'deg');
      fakten.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
      fakten.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
      fakten.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
    });
    fakten.addEventListener('pointerleave', function () {
      fakten.style.setProperty('--rx', '0deg');
      fakten.style.setProperty('--ry', '0deg');
      fakten.style.setProperty('--gx', '50%');
      fakten.style.setProperty('--gy', '0%');
    });
  }

  /* ---------- Termine: was war, was kommt, wie lange noch ---------- */
  var termine = [].slice.call(document.querySelectorAll('.event[data-datum]'));
  var cd = $('countdown');
  if (termine.length) {
    var heute = new Date();
    heute.setHours(0, 0, 0, 0);
    var naechster = null;
    termine.forEach(function (ev) {
      var t = ev.getAttribute('data-datum').split('-');
      var tag = new Date(+t[0], +t[1] - 1, +t[2]);
      if (tag < heute) ev.classList.add('vorbei');
      else if (!naechster) { naechster = { el: ev, tag: tag }; ev.classList.add('naechster'); }
    });
    if (naechster && cd) {
      var h3 = naechster.el.querySelector('h3');
      var name = h3 ? h3.firstChild.textContent.trim() : '';
      $('cdName').textContent = name;
      $('cdDatum').textContent = 'am ' + naechster.tag.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      var felder = { T: $('cdT'), H: $('cdH'), M: $('cdM'), S: $('cdS') }, alt = {};
      var zwei = function (n) { return n < 10 ? '0' + n : String(n); };
      var setzen = function (k, v) {
        if (alt[k] === v) return;
        alt[k] = v;
        felder[k].textContent = v;
        if (!reduce && k !== 'S') { felder[k].classList.remove('tick'); void felder[k].offsetWidth; felder[k].classList.add('tick'); }
      };
      var uhr = function () {
        var ms = naechster.tag - new Date();
        if (ms <= 0) {
          /* Der Tag ist da. */
          cd.querySelector('.cd-zahlen').hidden = true;
          $('cdDatum').textContent = 'heute ist es so weit';
          clearInterval(takt);
          return;
        }
        var s = Math.floor(ms / 1000);
        setzen('T', String(Math.floor(s / 86400)));
        setzen('H', zwei(Math.floor(s % 86400 / 3600)));
        setzen('M', zwei(Math.floor(s % 3600 / 60)));
        setzen('S', zwei(s % 60));
      };
      cd.hidden = false;
      var takt = setInterval(function () { if (!document.hidden) uhr(); }, 1000);
      uhr();
    }
  }
})();
