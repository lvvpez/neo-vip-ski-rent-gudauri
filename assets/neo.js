/* NEO VIP : les deux barres s'ouvrent, le matériel tombe dans la neige. Aucune librairie.
   Sans ce fichier, ou en « animations réduites », la page reste complète. */
(function () {
  var R = document.documentElement, V = window.Volume, D = Math.PI / 180;
  var $ = function (s, c) { return (c || document).querySelector(s); }, $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var lim = function (v, a, b) { return v < a ? a : v > b ? b : v; }, pas = function (a, b, v) { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  var fuse = function (v) { return 1 - Math.pow(1 - lim(v, 0, 1), 4); }, porte = function (v) { v = lim(v, 0, 1); return v < .5 ? 8 * v * v * v * v : 1 - Math.pow(-2 * v + 2, 4) / 2; };
  var ici = document.currentScript.src.replace(/assets\/neo\.js.*/, ''), vive = R.classList.contains('pret');

  /* ---------- le message WhatsApp : marche aussi sans aucune animation ---------- */
  var f = $('.panel'), jouet = {};
  if (f) (function () {
    var t = JSON.parse(f.dataset.t), out = $('.bubble', f), send = $('.send', f), E = f.elements, L = [], frappe;
    var want = new URLSearchParams(location.search).get('set'); if (want === 'ski' || want === 'sb') E.set.value = want;
    function day(v) { return v ? new Date(v + 'T12:00').toLocaleDateString(t.loc, { day: 'numeric', month: 'long' }) : ''; }
    /* la bulle : une ligne par information, dont la valeur se tape sous les yeux quand elle change */
    out.textContent = ''; for (var i = 0; i < 6; i++) { var s = document.createElement('span'), v = document.createElement('b'); out.appendChild(s); out.appendChild(v); if (i < 5) out.appendChild(document.createElement('br')); L.push({ s: s, v: v, but: null, n: 0 }); }
    function tape() { var fin = true; L.forEach(function (l) { if (l.n < l.but.length) { l.n = Math.min(l.but.length, l.n + Math.max(1, Math.round(l.but.length / 14))); l.v.textContent = l.but.slice(0, l.n); fin = false; l.v.classList.toggle('ecrit', l.n < l.but.length); } }); if (!fin) frappe = setTimeout(tape, 28); }
    function draw() {
      if (E.from.value) { E.to.min = E.from.value; if (E.to.value && E.to.value < E.from.value) E.to.value = E.from.value; }
      var a = day(E.from.value), b = day(E.to.value), h = E.height.value, hi = t.hi.replace('{}', t[E.set.value]);
      var rows = [['', hi], [t.dates + ': ', a || b ? (a || '…') + ' – ' + (b || '…') : ''], [t.height + ': ', h ? h + ' ' + t.cm : ''], [t.shoe + ': ', E.shoe.value], [t.lvl + ': ', E.lvl.value], ['', t.ask]];
      send.href = 'https://wa.me/995551110792?text=' + encodeURIComponent(rows.map(function (r) { return r[0] + r[1]; }).join('\n')); if (jouet.touche) { var hb = $('.hero .btn'); if (hb) hb.href = send.href; }
      rows.forEach(function (r, i) {
        var l = L[i], but = r[1] || '…'; l.s.textContent = r[0]; l.v.className = i === 0 || i === 5 ? 'fil' : r[1] ? '' : 'vide'; if (l.but === but) return;
        var garde = 0; if (l.but && (i === 0 || i === 2)) while (garde < but.length && but[garde] === l.but[garde]) garde++;
        l.but = but; l.n = vive && jouet.vu ? garde : but.length; l.v.textContent = but.slice(0, l.n);
      });
      clearTimeout(frappe); tape(); if (jouet.change) jouet.change(E);
    }
    jouet.E = E; jouet.draw = draw; jouet.lignes = L; jouet.rejoue = function () { jouet.vu = true; L.forEach(function (l) { l.n = 0; l.v.textContent = ''; }); clearTimeout(frappe); tape(); };
    var change = function () { jouet.touche = true; draw(); }; f.addEventListener('input', change); f.addEventListener('change', change); f.addEventListener('submit', function (e) { e.preventDefault(); }); draw();
  })();
  if (!vive) return;

  /* ---------- outils ---------- */
  var tx = 0, ty = 0, mx = 0, my = 0, touche = -9e9;
  addEventListener('pointermove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; touche = performance.now(); }, { passive: true });
  var petit = function () { return innerWidth <= 820; }, dpr = function () { return window.rendu_logiciel ? 1 : Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.5); };
  /* boucle qui s'arrête hors écran et onglet caché */
  function boucle(el, fn, marge, chaque) {
    var vu = false, en = false, av = 0, tic = 0;
    function tour(n) { if (!vu || document.hidden) { en = false; return; } if (window.rendu_logiciel && ++tic % 10) { if (chaque) chaque(n); requestAnimationFrame(tour); return; } var dt = Math.min(window.rendu_logiciel ? .18 : .05, av ? (n - av) / 1000 : .016); av = n; mx += (tx - mx) * .035; my += (ty - my) * .035; fn(n, dt); requestAnimationFrame(tour); }
    function va() { if (!en && vu) { en = true; av = 0; requestAnimationFrame(tour); } }
    new IntersectionObserver(function (l) { vu = l[l.length - 1].isIntersecting; va(); }, { rootMargin: marge || '0px' }).observe(el); document.addEventListener('visibilitychange', va);
  }
  /* la scène vit : la pose fixe quitte la page ; elle revient si la carte graphique lâche */
  function vivante(el, cv) {
    var L = $$('.fixe', el).map(function (i) { var o = { i: i, m: document.createComment('') }; i.parentNode.replaceChild(o.m, i); return o; });
    cv.addEventListener('webglcontextlost', function () { L.forEach(function (o) { if (o.m.parentNode) o.m.parentNode.replaceChild(o.i, o.m); }); el.classList.add('sans3d'); });
  }
  /* les scènes du bas se préparent quand l'ouverture est finie, ou dès qu'on y arrive */
  function quand(el) {
    return new Promise(function (ok) { var io = new IntersectionObserver(function (l) { if (l[l.length - 1].isIntersecting) { io.disconnect(); ok(); } }); io.observe(el); setTimeout(function () { io.disconnect(); ok(); }, 5000); });
  }
  /* ressort */
  function Ressort(v, k, c) { this.x = this.b = v; this.v = 0; this.k = k || 170; this.c = c || 15; }
  Ressort.prototype.pas = function (dt) { for (var n = Math.max(1, Math.round(dt / .008)), h = dt / n, i = 0; i < n; i++) { this.v += (this.k * (this.b - this.x) - this.c * this.v) * h; this.x += this.v * h; } return this.x; };
  /* tourner du doigt : glisser à l'horizontale, avec élan */
  function toupie(el, quand) {
    var o = { a: 0, v: 0, tient: false }, x0, t0, dx = 0; el.addEventListener('pointerdown', function (e) { if (quand && !quand(e)) return; o.tient = true; x0 = e.clientX; dx = 0; t0 = performance.now(); try { el.setPointerCapture(e.pointerId); } catch (_) { } });
    el.addEventListener('pointermove', function (e) { if (!o.tient) return; var d = e.clientX - x0; x0 = e.clientX; dx += Math.abs(d); o.a += d * .0085; o.v = d * .0085 * 60; o.touche = true; });
    ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function (e) { if (o.tient && n === 'pointerup' && dx < 8 && performance.now() - t0 < 400 && o.tape) o.tape(e); o.tient = false; }); });
    o.pas = function (dt, but) { if (!o.tient) { o.a += o.v * dt; o.v *= Math.exp(-2.6 * dt); if (but !== undefined) { var T = 2 * Math.PI, c = but + Math.round((o.a - but) / T) * T; o.a += (c - o.a) * (1 - Math.exp(-1.1 * dt)) * (Math.abs(o.v) < .6 ? 1 : 0); } } return o.a; }; return o;
  }

  /* ---------- les deux barres ---------- */
  var PENTE = Math.tan(13 * D);
  function Portes(el) {
    var g = $('.pg', el), d = $('.pd', el), b1 = $('.b1', el), b2 = $('.b2', el), t1 = $('.t1', el), t2 = $('.t2', el), W, H, e, s = this;
    s.taille = function () { W = el.clientWidth; H = el.clientHeight; e = lim(W * .024, 11, 36); s.W = W; s.H = H; s.e = e; s.dem = PENTE * H / 2; [b1, b2].forEach(function (b) { b.style.width = e + 'px'; }); }; s.taille(); addEventListener('resize', s.taille);
    var pose = function (n, x) { n.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0) skewX(-13deg)'; };
    /* bords intérieurs gauche et droit de l'ouverture ; les barres sont posées dessus */
    s.bords = function (l, r, x1, x2) { pose(g, l - 3 * W); pose(d, r); pose(b1, x1 === undefined ? l - e : x1); pose(b2, x2 === undefined ? r : x2); };
    s.trainee = function (x1, x2, v) { v = lim(v, 0, 1); [[t1, x1], [t2, x2]].forEach(function (q) { q[0].style.opacity = v.toFixed(3); if (v > .001) pose(q[0], q[1] - q[0].offsetWidth + e * .5); }); };
  }

  /* ---------- l'ouverture ---------- */
  var hero = $('.hero'), clac = [];
  if (hero) (function () {
    var P = new Portes($('.portes', hero)), txt = $$('.txt h1,.txt p', hero), fond = $('.fond', hero), cong = $('.congere', hero), cv = $('.mat', hero), court = !hero.classList.contains('home'), t0 = 0, fini = false, sc = null, tm = -1, frais = true;
    var A = court ? { arr: .34, tient: .38, ouvre: .62 } : { arr: .62, tient: .74, ouvre: 1.15 };
    function ouverture(t) {
      var W = P.W, X = W * (petit() ? .88 : .655), g = P.e * .8, a = fuse((t - .06) / (A.arr - .06)), dep = -P.dem - W * .25 - 4 * P.e, v = Math.pow(1 - lim((t - .06) / (A.arr - .06), 0, 1), 3);
      var rec = t > A.arr * .7 ? Math.exp(-(t - A.arr * .7) * 9) * Math.sin((t - A.arr * .7) * 26) * W * .008 : 0, x1 = dep + (X - g / 2 - P.e - dep) * a + rec, x2 = dep + (X + g / 2 - dep) * a + rec;
      var fente = pas(A.arr * .8, A.tient, t), o = porte((t - A.tient) / A.ouvre), loinG = X + P.dem + 4 * P.e, loinD = W - X + P.dem + 4 * P.e, l = X - g / 2 * fente - o * loinG, r = X + g / 2 * fente + o * loinD;
      P.bords(l, r, x1 - o * loinG, x2 + o * loinD); P.trainee(x1, x2, t < A.arr ? v * 1.6 : 0);
      /* le titre apparaît dans le sillage des barres */
      var hx = hero.getBoundingClientRect(), av = dep + (W * 1.35 - dep) * fuse((t - .06) / (A.arr * 1.5));
      txt.forEach(function (n) {
        if (t >= A.arr * 1.6) { n.style.clipPath = ''; return; }
        var bx = n.getBoundingClientRect(), c = av - (bx.left - hx.left), y0 = -20, y1 = bx.height + 20, mi = hx.height / 2 - (bx.top - hx.top);
        n.style.clipPath = 'polygon(-40px ' + y0 + 'px,' + (c + (mi - y0) * PENTE).toFixed(0) + 'px ' + y0 + 'px,' + (c + (mi - y1) * PENTE).toFixed(0) + 'px ' + y1 + 'px,-40px ' + y1 + 'px)';
      });
      if (o >= 1 && !fini) { fini = true; $('.portes', hero).style.visibility = 'hidden'; }
    }
    ouverture(0);
    /* le matériel : où il se plante, quand il tombe */
    var G = petit() ? 1 : 0, S = [
      { k: 'ski', t: 1.42, x: -.07, z: .02, pen: 13, lac: 9, f: 1.6, vib: .17 }, { k: 'ski', t: 1.66, x: .16, z: .05, pen: 13, lac: 9, f: 1.6, vib: .17 },
      { k: 'planche', t: 1.98, x: -.47, z: -.10, pen: 6, lac: -18, f: 2.0, vib: .08 },
      { k: 'baton', t: 2.26, x: .36, z: -.06, pen: 15, lac: -60, f: .6, vib: .15 }, { k: 'baton', t: 2.40, x: .53, z: .00, pen: 5, lac: -80, f: .6, vib: .15 },
      { k: 'ch_ski', t: 2.62, x: .33, z: .36, lac: 30, f: .9 }, { k: 'ch_ski', t: 2.76, x: .55, z: .32, lac: 48, f: .9, mir: 1 },
      { k: 'ch_snow', t: 2.98, x: G ? -.81 : -.86, z: .26, lac: -46, f: .9 }, { k: 'ch_snow', t: 3.12, x: G ? -.60 : -.64, z: .36, lac: -26, f: .9, mir: 1 }];
    var SOL = [-.60, .66, .55], M = V && V.M, dessus = 0, sol = 0;
    function cadre() {
      sc.taille(dpr()); var h = sc.H, w = sc.W, b = $('.btn', hero).getBoundingClientRect(), hr = hero.getBoundingClientRect(), p = petit(), haut = p ? b.bottom - hr.top + 10 : 104, bas = h * (p ? .905 : .865), k = Math.min((bas - haut) / 1.40, p ? w * .97 / 1.72 : w * .47 / 1.36);
      sc.C = { haut: h / k, vise: [0, 0, 0], dx: (p ? w / 2 + .14 * k : Math.min(w * .77, w - .80 * k - 18)) / w * 2 - 1, dy: 1 - 2 * bas / h, fov: 24 };
      var cx = p ? w / 2 : w * .75; sol = bas; dessus = cx;
    }
    function matiere(t, n, dt) {
      var L = [], B = [], N = [], C = [], sec = 0, G9 = -9.0; frais = false;
      S.forEach(function (o) {
        var r = t - o.t, y = 0, ox = o.x, tr = 0, pe = o.pen || 0, vb = 0, pt = petit(); if (r < -.46) return;
        if (r < 0) { var e = -r / .46; y = (pt ? 1.05 : 2.3) * (e * .55 + e * e * .45); ox += e * (pt ? 2.2 : 1.0); tr = e * e * (pt ? 1.0 : 5.2); pe += e * 26; } else { vb = Math.exp(-3.3 * r) * Math.sin(r * 38); sec += Math.exp(-11 * r) * Math.sin(r * 60) * (o.f || 1); B.push({ p: [o.x, .03, o.z + .04], t: r, f: o.f }); }
        if (o.tap) { var q = (n - o.tap) / 1000; vb += .8 * Math.exp(-2.9 * q) * Math.sin(q * 38); B.push({ p: [o.x, .03, o.z + .05], t: q, f: o.f * .62 }); if (q > 3) o.tap = 0; }
        var br = Math.sin(n * .0011 + o.x * 6) * .006 + mx * .012, pla = r >= 0 ? pas(0, .16, r) : 0, m, b;
        if (o.vib) { b = [vb * o.vib + br, Math.cos(r * 31) * Math.abs(vb) * .02, 0, o.k === 'baton' ? 1.1 : 1.35];
          var enf = r >= 0 ? .05 * Math.exp(-9 * r) * Math.cos(r * 24) - .0 : 0, base = M.de(M.t(ox, y - enf, o.z), M.rz(-pe * D), M.ry(o.lac * D + tr));
          if (o.k === 'ski') L = L.concat(V.skiMonte(M.de(base, M.debout, M.t(0, 0, .555)), { d: 0, b: b })); else if (o.k === 'planche') L = L.concat(V.plancheMontee(M.de(base, M.debout, M.t(0, 0, .60)), { d: 0, b: b })); else L.push({ n: 'baton', m: M.x(base, M.t(0, -.085, 0)), b: b });
          var ra = o.k === 'planche' ? [.35, .135, .17] : o.k === 'ski' ? [.135, .085, .105] : [.062, .038, .055]; if (pla) N.push([o.x + .01, o.z + (o.k === 'baton' ? 0 : .012), ra[0] * (.5 + .5 * pla), ra[1] * pla, ra[2], pla]);
        } else {
          var rb = r > 0 ? Math.abs(Math.sin(Math.min(r * 9, Math.PI))) * .07 * Math.exp(-3 * r) : 0, tp = o.tap ? Math.abs(Math.sin(Math.min((n - o.tap) / 1000 * 8, Math.PI))) * .11 : 0;
          m = M.de(M.t(ox, y + rb + tp - .012, o.z), M.ry(o.lac * D + tr * .6), M.rz(vb * .10), M.rx(-vb * .08)); if (o.mir) m = M.x(m, M.miroir); L.push({ n: o.k, m: m });
          if (pla) { C.push([o.x + .02, o.z, .17, .001, .17, .62 * pla * (1 - tp * 5)]); N.push([o.x - .05, o.z + .10, .10, .018 * pla, .07, .85 * pla], [o.x + .06, o.z - .02, .10, .020 * pla, .10, .85 * pla]); }
        }
      });
      var s = lim(-hero.getBoundingClientRect().top / hero.clientHeight, 0, 1), c = sc.C, k = Math.exp(-1.2 * Math.max(0, t - 1.2)); c.lacet = .06 + mx * .15 + .35 * k * (t < 1.2 ? 1 : k); c.tangage = .125 - my * .035 + s * .14; sc.camera(c);
      sc.debut(); if (L.length) { sc.ombres(L, { soleil: SOL, teinte: [.09, .22, .54, .19], flou: .045, n: petit() ? 3 : 4 }); if (C.length) sc.neige(C, { soleil: SOL, contact: 1, neige: [.12, .22, .48] }); sc.objets(L, { soleil: SOL, ras: 1, leger: 1 }); sc.neige(N, { soleil: SOL, neige: [.985, 1.0, 1.02] }); sc.gerbes(B); }
      sc.flocons(n / 1000, sc.cv.width / sc.W, mx, my); return sec;
    }
    if (cv && V) V.charge(ici + 'assets/materiel.bin').then(function (B) { sc = new V.Scene(cv, B); vivante(hero, cv); cadre(); sc.C.lacet = sc.C.tangage = .1; sc.camera(sc.C); sc.debut(); sc.objets([{ n: 'ski', m: M.t(0, 99, 0) }, { n: 'planche', m: M.t(0, 99, 0) }], { soleil: SOL }); addEventListener('resize', function () { setTimeout(cadre, 60); }); if (document.fonts) document.fonts.ready.then(cadre); }).catch(function (e) { hero.classList.add('sans3d'); window.souci = String(e && e.stack || e); });
    var barres = function (n) { if (!fini) ouverture(t0 ? (n - t0) / 1000 : 0); };
    boucle(hero, function (n) {
      var t = t0 ? (n - t0) / 1000 : 0, sec = 0; barres(n);
      if (fond.relief) { fond.relief.avance = court ? .20 * (1 - fuse((t - .3) / 1.6)) : .30 * (1 - fuse((t - A.tient) / 2.6)); fond.relief.x = petit() ? .56 : .66; fond.relief.y = .45; }
      if (sc && t0) { if (tm < 0) tm = Math.max(0, t - 1.0); sec = matiere(t - tm, n); }
      var sy = sec * 5, ax = -mx * 9, s = lim(-hero.getBoundingClientRect().top / hero.clientHeight, 0, 1);
      fond.style.transform = 'translate3d(' + (sec * 2).toFixed(2) + 'px,' + (sy * .6 + s * hero.clientHeight * .16).toFixed(2) + 'px,0)';
      if (cong) { var tr = 'translate3d(' + ax.toFixed(2) + 'px,' + sy.toFixed(2) + 'px,0)'; cong.style.transform = tr; cv.style.transform = tr; }
    }, '0px', barres);
    /* toucher un objet : il sonne et secoue sa neige */
    if (cv) hero.addEventListener('click', function (e) {
      if (!sc || e.target.closest('a')) return; var b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, mi = 1e9, q; S.forEach(function (o) { var k = sc.ecran([o.x + (o.pen ? .16 * o.pen / 13 : 0), o.vib ? .6 : .15, o.z]), d = Math.abs(k[0] - x) + Math.abs(k[1] - y) * .28; if (d < mi) { mi = d; q = o; } }); if (q && mi < sc.W * .16) q.tap = performance.now();
    });
    var part = function () { if (!t0) t0 = performance.now(); }, im = $('.fond img', hero); Promise.all([im && im.decode ? im.decode().catch(function () { }) : 0, document.fonts ? document.fonts.ready : 0]).then(part); setTimeout(part, 800);
  })();

  /* ---------- jouet : la taille fait grandir les skis ---------- */
  var st = $('.stage'); if (st && V && f) (function () {
    var cv = $('canvas', st), toise = $('.toise', st), man = $('.manette', st), val = $('.manette b', st), E = jouet.E, sc, M = V.M, SOL = [-.55, .7, .5], MIN = 110, MAX = 210, tail = new Ressort(1.0, 120, 11), pied = new Ressort(.92, 130, 12), haut = new Ressort(175, 260, 26), d = { set: null, niv: 0, tn: -9, ts: -9, vieux: null }, T = 0, bouffe = [], pris = false, arrive = 0;
    function mesure(o) { var h = +E.height.value || 175, p = +E.shoe.value || 42; haut.b = lim(h, MIN, MAX); tail.b = lim(h, 90, 220) * .0061; pied.b = lim(.80 + (p - 34) * .0125, .70, 1.02); st.classList.toggle('ecrit', !!E.height.value); }
    jouet.change = function (E) {
      mesure(); var n = $$('input[name=lvl]', f).findIndex(function (i) { return i.checked; }); n = n < 0 ? 0 : n;
      if (n !== d.niv) { d.avant = d.niv; d.niv = n; d.tn = T; bouffe.push({ p: [-.05, .05, .1], t0: T, f: .8 }); }
      if (E.set.value !== d.set) { d.vieux = d.set; d.set = E.set.value; d.ts = T; bouffe.push({ p: [0, .05, .1], t0: T + (d.vieux ? .46 : .5), f: 1.3 }); }
    };
    jouet.change(E);
    /* la manette : le doigt règle la taille, le message suit */
    function regle(y) { var r = toise.getBoundingClientRect(), v = Math.round(MAX - (y - r.top) / r.height * (MAX - MIN)); v = lim(v, MIN, MAX); if (+E.height.value !== v) { E.height.value = v; jouet.vu = jouet.touche = true; jouet.draw(); } }
    toise.addEventListener('pointerdown', function (e) { pris = true; st.classList.add('pris'); toise.setPointerCapture(e.pointerId); regle(e.clientY); e.preventDefault(); }); toise.addEventListener('pointermove', function (e) { if (pris) regle(e.clientY); }); ['pointerup', 'pointercancel'].forEach(function (n) { toise.addEventListener(n, function () { pris = false; st.classList.remove('pris'); }); });
    var tp = toupie(st, function (e) { return !e.target.closest('.toise'); }); tp.tape = function () { bouffe.push({ p: [0, .05, .1], t0: T, f: .7 }); d.tap = T; };
    function montre(set, y, tour, niv, k, kp, vb) {
      var L = [], N = [], C = [], base = M.de(M.t(0, y, 0), M.ry(tour)), b = [vb * .10 * Math.cos(tour), -vb * .10 * Math.sin(tour), 0, 1.4], ch = set === 'ski' ? 'ch_ski' : 'ch_snow';
      if (set === 'ski') { [[-.17, 0], [.07, .02]].forEach(function (p) { L = L.concat(V.skiMonte(M.de(base, M.t(p[0], 0, p[1]), M.rz(-11 * D), M.debout, M.e(k), M.t(0, 0, .56)), { d: niv, b: b })); N.push([p[0], p[1]]); });
        [[-.37, -.06, 8, -40], [.27, -.12, 12, 30]].forEach(function (p) { L.push({ n: 'baton', m: M.de(base, M.t(p[0], 0, p[1]), M.rz(-p[2] * D), M.ry(p[3] * D), M.e(k), M.t(0, -.085, 0)), b: b }); N.push([p[0], p[1], 1]); }); }
      else { L = V.plancheMontee(M.de(base, M.t(-.12, 0, 0), M.rz(-7 * D), M.debout, M.e(k), M.t(0, 0, .60)), { d: niv, b: b }); N.push([-.12, 0, 2]); }
      [[.14, .32, 20, 0], [.37, .26, 42, 1]].forEach(function (p) { var m = M.de(base, M.t(p[0] - (set === 'ski' ? 0 : .01), -.008, p[1]), M.ry(p[2] * D), M.e(kp)); L.push({ n: ch, m: p[3] ? M.x(m, M.miroir) : m }); C.push([p[0], p[1]]); });
      var c = Math.cos(tour), s = Math.sin(tour), w = function (p) { return [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]; }, op = lim(1 - y * 6, 0, 1); return { L: L, N: N.map(function (p) { var q = w(p), r = p[2] === 1 ? [.055, .034, .05] : p[2] ? [.22, .10, .12] : [.12, .075, .10]; return [q[0], q[1], r[0], r[1] * op, r[2], op]; }), C: C.map(function (p) { var q = w(p); return [q[0], q[1], .16, .001, .16, .5 * op]; }) };
    }
    quand(st).then(function () { return V.charge(ici + 'assets/materiel.bin'); }).then(function (B) {
      sc = new V.Scene(cv, B); vivante(st, cv); var kk, px, ba, cadre = function () {
        sc.taille(dpr()); var H = sc.H, W = sc.W; ba = H * .87; kk = Math.min((ba - 40) / 2.20, (W - 74) / 1.06); px = Math.min(W * .60, W - .55 * kk - 10);
        sc.camera({ haut: H / kk, vise: [0, 0, 0], dx: px / W * 2 - 1, dy: 1 - 2 * ba / H, fov: 24, lacet: 0, tangage: .13 });
        /* un centimètre de toise = un centimètre de ski : zéro au ras de la neige */
        var a = sc.ecran([0, MAX / 100, 0])[1], b = sc.ecran([0, MIN / 100, 0])[1]; toise.style.top = a.toFixed(1) + 'px'; toise.style.bottom = 'auto'; toise.style.height = (b - a).toFixed(1) + 'px'; toise.style.setProperty('--pied', (ba - b).toFixed(1) + 'px');
      }; cadre(); addEventListener('resize', function () { setTimeout(cadre, 60); });
      setTimeout(sc.prepare, 200);
      boucle(st, function (n, dt) {
        if (!arrive) { arrive = 1; T = 0; d.ts = 0; d.vieux = null; bouffe = [{ p: [0, .05, .1], t0: .5, f: 1.4 }]; if (jouet.rejoue) jouet.rejoue(); }
        T += dt; var k = tail.pas(dt), kp = pied.pas(dt), h = haut.pas(dt), r = T - d.ts, e, y = 0, spin = 0, set = d.set, vb = 0, tn = T - d.tn, niv = d.niv, q;
        if (d.vieux && r < .30) { set = d.vieux; e = r / .30; y = 2.6 * e * e; spin = e * e * 2.2; } else { r -= d.vieux ? .30 : .04; e = lim(1 - r / .46, 0, 1); y = 2.6 * (e * .5 + e * e * .5); spin = -e * e * 4; if (r > .46) vb = Math.exp(-3.4 * (r - .46)) * Math.sin((r - .46) * 34); }
        if (tn < .75 && d.tn > 0) { q = porte(tn / .75); spin += q * 2 * Math.PI; niv = q < .5 ? d.avant : d.niv; } if (d.tap) vb += Math.exp(-3 * (T - d.tap)) * Math.sin((T - d.tap) * 36);
        vb += lim(tail.v * .25, -.5, .5); var tour = tp.pas(dt, 0) + spin + Math.sin(T * .5) * .07 + mx * .12, g = montre(set, y, tour, niv, k, kp, vb); sc.debut();
        sc.ombres(g.L, { soleil: SOL, teinte: [.12, .26, .62, .13], flou: .05, n: 3 }); sc.neige(g.C, { soleil: SOL, contact: 1, neige: [.14, .25, .55] }); sc.objets(g.L, { leger: petit(), soleil: SOL, ras: y < .02 ? 1 : 0 }); sc.neige(g.N, { soleil: SOL, neige: [1.05, 1.06, 1.06] }); bouffe = bouffe.filter(function (b) { return T - b.t0 < 1.8; }); sc.gerbes(bouffe.map(function (b) { return { p: b.p, t: T - b.t0, f: b.f }; }));
        man.style.transform = 'translate3d(0,' + ((MAX - h) / (MAX - MIN) * toise.clientHeight).toFixed(1) + 'px,0)'; val.textContent = E.height.value || Math.round(h);
      }, '-60px 0px');
    }).catch(function () { st.classList.add('sans3d'); });
  })();

  /* ---------- le set éclaté s'assemble au rythme du doigt ---------- */
  var fit = $('.fit'); if (fit && V) (function () {
    var col = $('.colle', fit), cv = $('canvas', fit), lab = $$('.lab', fit), fin = $('.fin-t', fit), gr = $('.grand', fit), sc, M = V.M, SOL = [.35, .8, .55], p = 0, T = 0, k1 = -9, k2 = -9, k3 = -9, av = 0, tp = toupie(cv), pb = 0;
    quand(fit).then(function () { return V.charge(ici + 'assets/materiel.bin'); }).then(function (B) {
      sc = new V.Scene(cv, B); vivante(fit, cv); var cadre = function () { sc.taille(dpr()); pb = parseFloat(getComputedStyle(fit).paddingBottom) || 0; }; cadre(); addEventListener('resize', function () { setTimeout(cadre, 60); });
      boucle(col, function (n, dt) {
        T += dt; var r = fit.getBoundingClientRect(), pc = lim(-r.top / Math.max(1, r.height - pb - innerHeight), -.25, 1); p += (pc - p) * (Math.abs(pc - p) > .4 ? 1 : 1 - Math.exp(-9 * dt)); var q = Math.max(0, p);
        var fx = 1 - porte((q - .20) / .20), bo = 1 - pas(.42, .60, q), ta = 1 - porte((q - .58) / .06), ba = 1 - pas(.64, .82, q), un = 1 - pas(.0, .46, q);
        if (av < .395 && q >= .395) k1 = T; if (av < .635 && q >= .635) k2 = T; if (av < .81 && q >= .81) k3 = T; av = q;
        var c1 = Math.exp(-5.5 * (T - k1)), c2 = Math.exp(-4.5 * (T - k2)), c3 = Math.exp(-5.5 * (T - k3)), L = [], P = petit(), e, fl = Math.sin(T * .9) * .012;
        [-1, 1].forEach(function (s) {
          var x = s * (.135 + (P ? .11 : .20) * un), Y = un * (.03 + fl * s), m = M.de(M.t(x, Y, 0), M.rz(-s * un * .22)), h = M.x(m, M.t(0, V.HS, 0)), eb = fx; e = 1 + 1.3 * c1;
          L.push({ n: 'ski', m: m, d: 0, e: 1 + .5 * c1 }, { n: 'fix_rail', m: M.x(h, M.t(0, .11 * eb, -.05 * eb)), e: e }, { n: 'fix_avant', m: M.de(h, M.t(0, .20 * eb, .20 * eb), M.rx(-.5 * eb)), e: e }, { n: 'fix_talon', m: M.de(h, M.t(0, .22 * eb, -.24 * eb), M.t(0, .02, -.215), M.rx(.62 * ta + .5 * eb), M.t(0, -.02, .215)), e: 1 + 1.3 * Math.max(c1, c2) });
          var lev = bo * (.40 + .10 * un) + ta * .035, mb = M.de(h, M.t(s * un * (P ? 0 : .10), .0215 + lev + fl * bo * 1.5, bo * .02), M.ry(s * un * .75), M.t(0, 0, .16), M.rx(ta * (.10 + .24 * bo)), M.t(0, 0, -.16)); if (s < 0) mb = M.x(mb, M.miroir); L.push({ n: 'ch_ski', m: mb, e: 1 + .9 * c2 });
          var bh = 1 - pas(.34, .70, q), mp = M.de(M.t(s * (.42 + .10 * bh), .05 * ba + fl * 2 * ba - .02, .02 - .44 * bh - .03 * (s + 1) * bh), M.rz(s * (.78 * bh - .07 * (1 - bh))), M.rx(.26 * (1 - bh) - .10 * bh), M.ry(s * 1.2 + ba * 2), M.t(0, -.05, 0)); L.push({ n: 'baton', m: mp, e: 1 + 1.1 * c3 });
        });
        var a = tp.pas(dt, 0), as = sc.W / sc.H, larg = P ? 1.54 : 1.62, hv = P ? 1.60 + .20 * un : 1.60 + .10 * un + .11 * ba * (1 - un), vue = Math.max(hv / (P ? .56 : .92), larg / (as * (P ? 1 : .60)));
        sc.camera({ haut: vue * (1 - .025 * c2 - .012 * c1), vise: [0, .25 + .07 * un, .04], dx: P ? 0 : .36, dy: P ? -.04 + (sc.W <= 760 ? 84 / sc.H : 0) : -.03, fov: 26, lacet: (P ? .40 : -.86) + .44 * pas(0, 1, q) + .10 * Math.sin(T * .35) + mx * .16 - a, tangage: .56 - .26 * pas(.1, .95, q) - my * .05 });
        sc.debut(); var om = pas(.55, .8, q); sc.ombres(L, { soleil: [.25, 1, .1], teinte: [.01, .02, .07, .13 * (.35 + .65 * om)], flou: .16, n: 5 }); sc.objets(L, { soleil: SOL, studio: 1 });
        if (T - k2 < 1.7) sc.gerbes([{ p: [-.135, .08, -.2], t: (T - k2) * 1.15, f: .55 }, { p: [.135, .08, -.2], t: (T - k2) * 1.15, f: .7 }], [.95, 1, .55], 1); if (T - k1 < 1.7) sc.gerbes([{ p: [0, .06, 0], t: (T - k1) * 1.2, f: .55 }], [.95, 1, .55], 1);
        /* noms des pièces, accrochés à la pièce */
        var vl = pas(-.10, .02, p) * (1 - pas(.13, .24, q)), pts = P ? [[-.30, -.10, .80], [-.66, 1.07, 0], [.40, 1.06, -.42]] : [[.38, -.10, .84], [.66, .73, .30], [-.16, 1.10, -.42]]; lab.forEach(function (l, i) { var s = sc.ecran(pts[i]); l.style.opacity = vl.toFixed(3); l.style.transform = 'translate3d(' + lim(s[0], P ? 8 : 48, sc.W - l.offsetWidth - (P ? 8 : 48)).toFixed(1) + 'px,' + s[1].toFixed(1) + 'px,0)'; });
        fin.style.opacity = pas(.08, .20, q).toFixed(3); fin.style.transform = 'translate3d(0,' + ((1 - pas(.06, .24, q)) * 26).toFixed(1) + 'px,0)'; fin.style.visibility = q > .07 ? 'visible' : 'hidden';
        var fl2 = Math.max(c1 * .6, c2, c3 * .5); gr.style.opacity = (.50 + .5 * fl2).toFixed(3); gr.style.transform = 'translate3d(' + ((.5 - q) * 7).toFixed(2) + 'vw,0,0) scale(' + (1 + .03 * fl2).toFixed(4) + ')';
      }, '4% 0px');
    }).catch(function () { fit.classList.add('sans3d'); });
  })();

  /* ---------- page location : les deux sets tournent sous le doigt ---------- */
  $$('.draw[data-set]').forEach(function (el) {
    if (!V) return; var cv = $('canvas', el), ski = el.dataset.set === 'ski', M = V.M, T = 0, tp = toupie(cv), ar = 0, t0 = 0; tp.tape = function () { t0 = T; };
    V.charge(ici + 'assets/materiel.bin').then(function (B) {
      var sc = new V.Scene(cv, B), cadre = function () { sc.taille(dpr()); }; vivante(el, cv); cadre(); addEventListener('resize', function () { setTimeout(cadre, 60); });
      boucle(el, function (n, dt) {
        T += dt; ar = Math.min(1.6, ar + dt); var r = el.getBoundingClientRect(), s = lim((innerHeight - r.top) / (innerHeight + r.height), 0, 1), L = [], tour = tp.pas(dt, 0) + (s - .5) * 1.3 * (ski ? 1 : -1) + Math.sin(T * .5) * .08, vb = t0 ? Math.exp(-3 * (T - t0)) * Math.sin((T - t0) * 36) : 0;
        var ch = function (i) { var e = 1 - fuse((ar - i * .11) / .75); return e; }, base = M.ry(tour), b = [vb * .1, 0, -.6, 1.4], y;
        if (ski) { [[-.16, 0, 0], [.10, .02, 1]].forEach(function (q) { y = ch(q[2]); L = L.concat(V.skiMonte(M.de(base, M.t(q[0], y * 1.4, q[1]), M.rz(-10 * D), M.ry(y * 3), M.debout, M.t(0, 0, .70)), { d: 0, b: b })); }); [[-.46, -.06, 8, -40, 2], [.34, -.10, 14, 30, 3]].forEach(function (q) { y = ch(q[4]); L.push({ n: 'baton', m: M.de(base, M.t(q[0], y * 1.4, q[1]), M.rz(-q[2] * D), M.ry(q[3] * D + y * 3)), b: b }); }); }
        else { y = ch(0); L = V.plancheMontee(M.de(base, M.t(-.16, y * 1.4, 0), M.rz(-8 * D), M.ry(y * 3), M.debout, M.t(0, 0, .77)), { d: 0, b: b }); }
        [[.28, .30, 22, 0], [.52, .22, 42, 1]].forEach(function (q) { y = ch(q[3] + 3); var m = M.de(base, M.t(q[0], y * .9, q[1]), M.ry(q[2] * D + y * 2)); L.push({ n: ski ? 'ch_ski' : 'ch_snow', m: q[3] ? M.x(m, M.miroir) : m }); });
        var h0 = el.clientHeight, k = Math.min(h0 * .86 / 1.56, sc.W * .94 / 1.36); sc.camera({ haut: sc.H / k, vise: [0, 0, 0], dx: -.04, dy: 1 - 2 * (sc.H - h0 * .08) / sc.H, fov: 24, lacet: 0, tangage: .12 }); sc.debut(); sc.ombres(L, { soleil: [-.4, .8, .45], teinte: ski ? [.12, .26, .62, .10] : [.02, .05, .25, .12], flou: .08, n: 4 }); sc.objets(L, { soleil: [-.5, .7, .55], studio: 0 });
      }, '-40px 0px');
    }).catch(function () { el.classList.add('sans3d'); });
  });

  /* ---------- la fin : les deux barres se referment et portent le bouton ---------- */
  var fp = $('.ferme'); if (fp) (function () {
    var c = $('.colle', fp), P = new Portes($('.portes', fp)), bt = $('.bout', fp), rel = $('.relief', fp), p = -1;
    boucle(c, function (n, dt) {
      var r = fp.getBoundingClientRect(), pc = lim(-r.top / Math.max(1, r.height - innerHeight), 0, 1); p = p < 0 ? pc : p + (pc - p) * (1 - Math.exp(-10 * dt)); var W = P.W, X = W * (petit() ? .5 : .66), g = Math.min(petit() ? W * .74 : 420, 420), lg = X + P.dem + 3 * P.e, ld = W - X + P.dem + 3 * P.e, e = 1 - Math.pow(lim((p - .22) / .60, 0, 1), .8) ; e = e * e * (3 - 2 * e);
      P.bords(X - g / 2 - e * (lg - g / 2), X + g / 2 + e * (ld - g / 2)); bt.style.opacity = pas(.70, .82, p).toFixed(3); bt.style.transform = 'translate3d(-50%,-50%,0) scale(' + (.86 + .14 * fuse((p - .70) / .16)).toFixed(3) + ')'; bt.style.visibility = p > .68 ? 'visible' : 'hidden'; if (rel && rel.relief) { rel.relief.avance = .04 + .24 * p; rel.relief.x = .5; rel.relief.y = .5; }
    }, '2% 0px');
  })();

  /* ---------- arrivées : seulement ce qui est encore sous l'écran ---------- */
  var arr = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('la'); arr.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px' });
  $$('.book h2,.lead,.stx>*,.fh>*,.four dl>div,.pick .wrap>*,.open .oh>*,.open dl>div,.ask .wrap>*,.ig').forEach(function (e) {
    if (e.getBoundingClientRect().top < innerHeight) return; e.style.setProperty('--d', Math.min([].indexOf.call(e.parentElement.children, e), 5) * .07 + 's'); e.classList.add('av'); arr.observe(e);
  });
})();
