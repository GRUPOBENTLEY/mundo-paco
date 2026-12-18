/* Juegos Paco · Mundo 4: Dinosaurios (niños de 3 a 6 años).
   Huevos de dino, Huye en el carrito, ¿De quién es la sombra? y Sube el volcán.
   Mismas reglas que bosque.js: se entiende sin leer (mano guía), fallar no quita puntos ni vidas, 1★ muy fácil,
   dinosaurios tiernos (nada que asuste). Se carga después de los archivos viejos: estos registros reemplazan
   los juegos con el mismo id (carril). */
(function () {
  const { W, H, c, clamp, rnd, pick, COL, el, rr, bola, aclarar, texto, sombra } = PJ;
  const TAU = Math.PI * 2;
  const ZONA = 'Dinosaurios';

  /* ---------- Ayudas ---------- */
  function lg(x0, y0, x1, y1, st) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of st) g.addColorStop(s[0], s[1]); return g }
  function hx(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255] }
  function mix(a, b, k) { k = clamp(k, 0, 1); const A = hx(a), B = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})` }
  function chispas(s, x, y, cols, n = 14, vel = 240) {
    s.parts = s.parts || [];
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(vel * .4, vel); s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: rnd(3, 7), col: pick(cols), t: rnd(.45, .85), t0: .85 }) }
  }
  /* Sonidos temáticos (no más de uno cada 80 ms del mismo tipo) */
  const ultS = {};
  function snd(n, f) { const ah = performance.now(); if (ultS[n] && ah - ultS[n] < 80) return; ultS[n] = ah; try { f ? f() : PJ.sfx(n) } catch (e) { } }
  const crack = () => snd('crack', () => { PJ.ruido(.06, 2600, .28); PJ.ruido(.05, 1800, .22, .05); PJ.tono(900, 500, .05, 'square', .05, .02) });
  const rugidito = (d = .12) => snd('rug', () => { PJ.tono(330, 520, .12, 'sawtooth', .06, d); PJ.tono(520, 300, .18, 'triangle', .1, d + .1) });

  function partes(s) {
    const dt = s._dt || .016; if (!s.parts) return;
    for (const p of s.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 380 * dt; c.globalAlpha = clamp(p.t / p.t0, 0, 1); el(p.x, p.y, p.r, p.r, p.col) }
    c.globalAlpha = 1; s.parts = s.parts.filter(p => p.t > 0);
  }
  function estReac(s, base) { const r = s._reac; if (r && r.t > 0) { r.t -= s._dt || 0; return r.st } return base }
  const CONFETI = ['#ffe27a', '#ef7fa8', '#5cc8ff', '#7ad36a', '#fff'];

  /* ---------- Escenario jurásico ---------- */
  function palma(x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    sombra(0, 2, 30, .2);
    c.strokeStyle = '#8a5a34'; c.lineWidth = 11; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(8, -50, -4, -100); c.stroke();
    c.strokeStyle = '#3f9a52'; c.lineWidth = 12;
    for (const [a, b] of [[-55, -18], [-42, 12], [42, 12], [55, -18], [2, -42]]) { c.beginPath(); c.moveTo(-4, -100); c.quadraticCurveTo(a / 2, -112 + b / 2, a, -92 + b); c.stroke() }
    c.lineCap = 'butt'; bola(-4, -98, 8, '#a8743f', '#6b4422');
    c.restore();
  }
  function helecho(x, y, s, col = '#4fa85a') {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col;
    for (const a of [-1.1, -.6, 0, .6, 1.1]) { c.save(); c.rotate(a); c.beginPath(); c.ellipse(0, -26, 8, 28, 0, 0, TAU); c.fill(); c.restore() }
    c.restore();
  }
  /* Volcán amable: humo en forma de nubecitas y un brillo naranja suave */
  function volcanLejos(x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    for (let i = 0; i < 3; i++) { const k = (t * .25 + i / 3) % 1; c.globalAlpha = .55 * (1 - k); bola(10 + k * 30, -150 - k * 90, 18 + k * 26, '#ffffff', '#d8d0cc') }
    c.globalAlpha = 1;
    c.fillStyle = lg(0, -140, 0, 0, [[0, '#9a7a6a'], [1, '#6e5a50']]);
    c.beginPath(); c.moveTo(-170, 0); c.lineTo(-30, -140); c.quadraticCurveTo(0, -152, 30, -140); c.lineTo(170, 0); c.fill();
    c.fillStyle = '#ff9a3c'; c.beginPath(); c.moveTo(-30, -140); c.quadraticCurveTo(0, -150, 30, -140); c.lineTo(22, -110); c.quadraticCurveTo(8, -124, 0, -100); c.quadraticCurveTo(-10, -122, -22, -112); c.closePath(); c.fill();
    c.globalAlpha = .35 + .15 * Math.sin(t * 2); el(0, -142, 44, 14, '#ffd27a'); c.globalAlpha = 1;
    c.restore();
  }
  function fondoJura(gy, t, off = 0) {
    PJ.cielo(gy, '#ffcf9a', '#fff1dc');
    PJ.sol(120, 70, 34);
    for (let i = 0; i < 3; i++) PJ.nubeC(((i * 300 + 160 - off * .03) % 1000 + 1000) % 1000 - 100, 60 + i * 22, .7 + (i % 2) * .2);
    volcanLejos(((600 - off * .05) % 1400 + 1400) % 1400 - 200, gy - 10, 1, t);
    c.fillStyle = '#a9d977'; c.beginPath(); c.moveTo(0, gy);
    for (let x = 0; x <= W; x += 20) { const xx = x + off * .2; c.lineTo(x, gy - 30 - Math.sin(xx * .009) * 18 - Math.sin(xx * .023) * 8) } c.lineTo(W, gy); c.fill();
    for (let i = 0; i < 6; i++) palma(((i * 170 + 60 - off * .4) % 1020 + 1020) % 1020 - 110, gy + 4, .8 + (i % 3) * .15);
    PJ.suelo(gy, '#9bd46a', '#5a9e3c');
    for (let i = 0; i < 10; i++) helecho(((i * 97 + 30 - off) % 880 + 880) % 880 - 40, gy + 18 + (i * 29) % Math.max(10, H - gy - 24), .7, i % 2 ? '#4fa85a' : '#3f8f4a');
  }

  /* ---------- Dinosaurios tiernos ----------
     dino(tipo, x, y, s, col, {sil, face, t}): pies en (x, y); s=1 ≈ 120 px de ancho. sil = silueta oscura (sin ojos). */
  const TIPOS = ['cuello', 'trex', 'tricera', 'estego', 'ptero', 'anquilo'];
  const NOMDINO = { cuello: 'Cuello largo', trex: 'T-rex', tricera: 'Triceratops', estego: 'Estegosaurio', ptero: 'Pterodáctilo', anquilo: 'Anquilosaurio' };
  const COLDINO = { cuello: '#6cbf5a', trex: '#f08a5d', tricera: '#5cc8ff', estego: '#b08cff', ptero: '#ffb347', anquilo: '#e0b04a' };
  function ojo(x, y, r = 5) { el(x, y, r, r * 1.1, '#fff'); el(x + r * .25, y + r * .1, r * .55, r * .6, '#222'); el(x + r * .45, y - r * .3, r * .2, r * .2, '#fff') }
  function cachete(x, y) { c.globalAlpha = .55; el(x, y, 6, 4, '#ff8fb0'); c.globalAlpha = 1 }
  function sonrisa(x, y, w = 8) { c.strokeStyle = '#382B26'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.arc(x, y - w * .4, w * .6, .3, Math.PI - .3); c.stroke(); c.lineCap = 'butt' }
  function dino(tipo, x, y, s, col, o = {}) {
    const sil = o.sil, t = o.t || 0;
    const B = sil ? '#2b2540' : col, D = sil ? '#2b2540' : aclarar(col, -.22), L = sil ? '#2b2540' : aclarar(col, .38), CU = sil ? '#2b2540' : '#fff4df';
    c.save(); c.translate(x, y); c.scale(s * (o.face || 1), s);
    if (!sil && tipo != 'ptero') sombra(0, 2, 56, .2);
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (tipo == 'cuello') {
      c.fillStyle = B; c.beginPath(); c.moveTo(-40, -42); c.quadraticCurveTo(-78, -30, -92, -14); c.quadraticCurveTo(-70, -22, -36, -26); c.fill();
      for (const lx of [-32, -14, 12, 30]) rr(lx - 7, -30, 14, 30, 6, lx < 0 ? D : B);
      el(0, -42, 46, 26, B); if (!sil) el(4, -32, 30, 12, L);
      c.strokeStyle = B; c.lineWidth = 18; c.beginPath(); c.moveTo(30, -52); c.quadraticCurveTo(52, -80, 50, -112); c.stroke();
      el(60, -116, 18, 12, B);
      if (!sil) { ojo(64, -120, 4.5); cachete(70, -110); sonrisa(70, -108, 7); for (const [a, b] of [[-18, -54], [0, -60], [18, -54]]) el(a, b, 5, 4, L) }
    } else if (tipo == 'trex') {
      c.fillStyle = B; c.beginPath(); c.moveTo(-22, -58); c.quadraticCurveTo(-70, -50, -84, -24); c.quadraticCurveTo(-56, -36, -22, -36); c.fill();
      rr(-20, -32, 17, 32, 8, D); rr(6, -32, 17, 32, 8, B);
      el(0, -54, 34, 30, B); if (!sil) el(8, -48, 18, 20, L);
      rr(24, -62, 16, 6, 3, D); rr(24, -52, 14, 6, 3, D);
      el(30, -92, 30, 22, B); el(46, -84, 18, 12, B);
      if (!sil) { ojo(36, -100, 6); cachete(48, -86); sonrisa(52, -80, 9); el(58, -92, 2, 2, '#382B26') }
    } else if (tipo == 'tricera') {
      c.fillStyle = B; c.beginPath(); c.moveTo(-40, -40); c.quadraticCurveTo(-70, -30, -76, -18); c.quadraticCurveTo(-60, -20, -36, -24); c.fill();
      for (const lx of [-30, -12, 12, 28]) rr(lx - 8, -28, 16, 28, 7, lx < 0 ? D : B);
      el(0, -38, 44, 26, B); if (!sil) el(4, -30, 28, 12, L);
      el(38, -54, 24, 28, D);
      if (!sil) for (let i = 0; i < 5; i++) { const a = -2.2 + i * .55; el(38 + Math.cos(a) * 22, -54 + Math.sin(a) * 26, 4, 4, L) }
      el(52, -42, 22, 18, B);
      c.fillStyle = CU; c.beginPath(); c.moveTo(48, -56); c.lineTo(58, -84); c.lineTo(56, -54); c.fill();
      c.beginPath(); c.moveTo(60, -54); c.lineTo(76, -78); c.lineTo(66, -50); c.fill();
      c.beginPath(); c.moveTo(70, -42); c.lineTo(84, -50); c.lineTo(72, -36); c.fill();
      if (!sil) { ojo(56, -48, 5); cachete(64, -36); sonrisa(66, -32, 7) }
    } else if (tipo == 'estego') {
      c.fillStyle = sil ? B : aclarar(col, -.35);
      for (let i = 0; i < 6; i++) { const px = -34 + i * 14, h = 18 + Math.sin(i / 5 * Math.PI) * 14; c.beginPath(); c.moveTo(px - 9, -56); c.lineTo(px, -56 - h); c.lineTo(px + 9, -56); c.fill() }
      c.fillStyle = B; c.beginPath(); c.moveTo(-40, -40); c.quadraticCurveTo(-72, -30, -84, -20); c.quadraticCurveTo(-62, -24, -36, -26); c.fill();
      c.fillStyle = CU; for (const [a, b] of [[-74, -30], [-82, -24]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(a - 6, b - 14); c.lineTo(a + 6, b - 2); c.fill() }
      for (const lx of [-30, -12, 12, 28]) rr(lx - 7, -28, 14, 28, 6, lx < 0 ? D : B);
      el(0, -40, 46, 24, B); if (!sil) el(4, -30, 28, 10, L);
      el(50, -30, 16, 11, B);
      if (!sil) { ojo(54, -34, 4.5); cachete(60, -26); sonrisa(60, -24, 6) }
    } else if (tipo == 'ptero') {
      const a = Math.sin(t * 8) * 10;
      c.fillStyle = B;
      c.beginPath(); c.moveTo(-6, -70); c.lineTo(-74, -86 + a); c.lineTo(-58, -60 + a * .5); c.lineTo(-10, -52); c.fill();
      c.beginPath(); c.moveTo(6, -70); c.lineTo(74, -86 + a); c.lineTo(58, -60 + a * .5); c.lineTo(10, -52); c.fill();
      el(0, -60, 15, 24, B); if (!sil) el(0, -56, 9, 16, L);
      el(0, -92, 14, 12, B);
      c.beginPath(); c.moveTo(-8, -98); c.lineTo(-30, -108); c.lineTo(-4, -92); c.fill();
      c.fillStyle = sil ? B : '#ffd27a'; c.beginPath(); c.moveTo(8, -94); c.lineTo(30, -88); c.lineTo(8, -86); c.fill();
      rr(-8, -40, 5, 10, 2, D); rr(3, -40, 5, 10, 2, D);
      if (!sil) { ojo(4, -95, 4); cachete(8, -86) }
    } else {
      c.fillStyle = B; c.beginPath(); c.moveTo(-40, -30); c.quadraticCurveTo(-64, -26, -70, -22); c.lineTo(-40, -18); c.fill();
      bola(-76, -22, 11, sil ? B : aclarar(col, .1), sil ? B : aclarar(col, -.35));
      for (const lx of [-30, -10, 12, 30]) rr(lx - 8, -18, 16, 18, 6, lx < 0 ? D : B);
      el(0, -28, 50, 22, B);
      if (!sil) for (let i = 0; i < 7; i++) el(-36 + i * 12, -38 + (i % 2) * 6, 6, 5, L);
      el(52, -22, 17, 13, B);
      if (!sil) { ojo(56, -26, 4.5); cachete(62, -16); sonrisa(62, -14, 6) }
    }
    c.lineCap = 'butt'; c.lineJoin = 'miter';
    c.restore();
  }
  /* Huevo con manchas; romper 0..1 abre la cáscara */
  function huevo(x, y, s, col, romper = 0, dorado = false) {
    c.save(); c.translate(x, y); c.scale(s, s);
    sombra(0, 2, 40, .22);
    const g = lg(-40, -100, 40, 0, dorado ? [[0, '#fff6c0'], [1, '#e8b220']] : [[0, '#fffaf0'], [1, '#e8dcc8']]);
    if (romper <= 0) {
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -104); c.bezierCurveTo(44, -104, 46, -30, 42, -24); c.bezierCurveTo(36, 6, -36, 6, -42, -24); c.bezierCurveTo(-46, -30, -44, -104, 0, -104); c.fill();
      for (const [a, b, r] of [[-14, -70, 8], [16, -50, 10], [14, -86, 6], [-20, -38, 7]]) el(a, b, r, r * 1.1, dorado ? '#fff3a0' : col);
      c.globalAlpha = .6; el(-16, -80, 7, 14, '#fff'); c.globalAlpha = 1;
    } else {
      const k = Math.min(1, romper * 2);
      c.fillStyle = g; c.beginPath(); c.moveTo(-42, -24); c.lineTo(-30, -42); c.lineTo(-16, -30); c.lineTo(0, -44); c.lineTo(16, -30); c.lineTo(30, -42); c.lineTo(42, -24); c.bezierCurveTo(36, 6, -36, 6, -42, -24); c.fill();
      c.save(); c.globalAlpha = 1 - k; c.translate(-20 - k * 40, -80 - k * 30); c.rotate(-k * 1.2); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 26, 28, 0, Math.PI, 0); c.fill(); c.restore();
      c.save(); c.globalAlpha = 1 - k; c.translate(20 + k * 40, -80 - k * 30); c.rotate(k * 1.2); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 26, 28, 0, Math.PI, 0); c.fill(); c.restore();
    }
    c.restore();
  }
  function nido(x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    el(0, 4, 70, 20, '#7a5230'); el(0, -2, 62, 14, '#a8743f');
    c.strokeStyle = '#d9a86a'; c.lineWidth = 3;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-60 + i * 14, -6); c.quadraticCurveTo(-54 + i * 14, 8, -46 + i * 14, -4); c.stroke() }
    c.restore();
  }

  /* =====================================================================
     1. Huevos de dino (tipo topo: toca los huevos para que nazcan)
     ===================================================================== */
  const NIDOS = [[130, 300], [370, 300], [610, 300], [130, 455], [370, 455], [610, 455]];  // abajo a la derecha queda libre para el logo
  PJ.registrar({
    id: 'huevos', nom: 'Huevos de dino', zona: ZONA, uni: 'dinos', meta: [12, 35, 55],
    txt: 'Los huevos salen de los nidos. ¡Tócalos para que nazcan los dinosaurios bebés! El huevo dorado vale 3.',
    ayuda: 'Toca los huevos',
    crear() {
      const T = 40;
      const s = { t: T, e: 0, pts: 0, sp: .5, hue: [], bebes: [], parts: [], fx: [], toco: 0 };
      s.up = dt => {
        s.t -= dt; s.e += dt; s.sp -= dt;
        const vivos = s.hue.filter(h => !h.roto).length;
        if (s.sp <= 0 && vivos < 3) {
          const libres = NIDOS.map((n, i) => i).filter(i => !s.hue.some(h => h.n == i) && !s.bebes.some(b => b.n == i));
          if (libres.length) {
            const n = pick(libres), tipo = pick(TIPOS);
            snd('sale', () => PJ.tono(240, 420, .08, 'sine', .07));
            s.hue.push({ n, vida: Math.max(1.5, 2.6 - s.e * .025), t: 0, sube: 0, dorado: Math.random() < .12, tipo, col: COLDINO[tipo] });
          }
          s.sp = Math.max(.45, .95 - s.e * .012);
        }
        for (const h of s.hue) { h.t += dt; h.sube = h.t < .25 ? h.t / .25 : h.t > h.vida - .25 ? Math.max(0, (h.vida - h.t) / .25) : 1 }
        s.hue = s.hue.filter(h => h.t < h.vida);
        for (const b of s.bebes) b.t += dt;
        s.bebes = s.bebes.filter(b => b.t < 1.4);
        PJ.hud(`${s.pts} dinos`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) PJ.terminar(s.pts);
      };
      s.ptr = (x, y, down) => {
        if (!down) return;
        for (let i = s.hue.length - 1; i >= 0; i--) {
          const h = s.hue[i], [nx, ny] = NIDOS[h.n];
          if (h.sube < .3 || (x - nx) ** 2 / 64 ** 2 + (y - (ny - 50)) ** 2 / 80 ** 2 > 1) continue;
          s.hue.splice(i, 1); s.toco = 1;
          const v = h.dorado ? 3 : 1; s.pts += v;
          s.bebes.push({ n: h.n, tipo: h.tipo, col: h.col, t: 0, dorado: h.dorado });
          crack(); rugidito(); if (h.dorado) { snd('destello'); PJ.bien() }
          PJ.flota(s, nx, ny - 130, '+' + v, h.dorado ? COL.naranja : COL.verde);
          chispas(s, nx, ny - 50, h.dorado ? ['#ffe27a', '#f5c13a', '#fff'] : ['#fffaf0', h.col, '#fff'], 16, 230);
          PJ.reac(s, h.dorado ? 'celebra' : 'arriba', h.dorado ? 1.1 : .5);
          return;
        }
      };
      s.dib = t => {
        fondoJura(250, t);
        for (const [nx, ny] of NIDOS) nido(nx, ny, 1);
        for (const b of s.bebes) {
          const [nx, ny] = NIDOS[b.n], k = Math.min(1, b.t / .3), sal = Math.sin(Math.min(1, b.t / .4) * Math.PI / 2);
          const fuera = b.t > 1.1 ? (b.t - 1.1) / .3 : 0;
          c.save(); c.globalAlpha = 1 - fuera;
          dino(b.tipo, nx, ny - 6 - sal * 10 + Math.sin(b.t * 12) * 3 * (1 - fuera), .62 * (.5 + .5 * k), b.col, { t: b.t, face: b.n % 2 ? -1 : 1 });
          huevo(nx, ny, .78, b.col, b.t, b.dorado);
          c.restore();
        }
        for (const h of s.hue) {
          const [nx, ny] = NIDOS[h.n];
          c.save(); c.beginPath(); c.rect(nx - 90, 0, 180, ny + 4); c.clip();
          const tiembla = h.t > h.vida - .7 ? Math.sin(h.t * 40) * 2 : Math.sin(h.t * 6) * 1.2;
          huevo(nx + tiembla, ny + (1 - h.sube) * 90, .78, h.col, 0, h.dorado);
          c.restore();
          if (h.dorado && h.sube > .5) { c.globalAlpha = .3 + .2 * Math.sin(t * 8); el(nx, ny - 45, 52, 60, '#fff3a0'); c.globalAlpha = 1 }
        }
        PJ.pacoReac(s, 745, 250, 95, t, 'quieto', -1);
        partes(s);
        if (!s.toco && s.hue.length) { const h = s.hue.find(z => z.sube > .8); if (h) { const [nx, ny] = NIDOS[h.n]; PJ.mano(nx, ny - 40, t) } }
        PJ.barra(s.t / T);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     2. Huye en el carrito (3 carriles; chocar solo frena)
     ===================================================================== */
  const LY = [300, 378, 462], LS = [.7, .85, 1];
  function carrito(x, y, k, t) {
    c.save(); c.translate(x, y); c.scale(k, k);
    sombra(0, 0, 70, .3);
    for (const wx of [-36, 36]) { bola(wx, -12, 15, '#6b5a50', '#2e2420'); el(wx, -12, 5, 5, '#d9a86a'); c.strokeStyle = '#d9a86a'; c.lineWidth = 2; const a = t * 12; c.beginPath(); c.moveTo(wx + Math.cos(a) * 12, -12 + Math.sin(a) * 12); c.lineTo(wx - Math.cos(a) * 12, -12 - Math.sin(a) * 12); c.stroke() }
    rr(-58, -54, 116, 40, 10, lg(0, -54, 0, -14, [[0, '#d08a48'], [1, '#8f5626']]));
    for (let i = 0; i < 4; i++) rr(-52 + i * 28, -48, 22, 4, 2, '#0002');
    rr(-62, -58, 124, 8, 4, '#f5c13a');
    c.restore();
  }
  function fruta(x, y, k, tipo, t) {
    const yy = y - 58 * k + Math.sin(t * 5 + x * .02) * 5 * k;
    sombra(x, y, 18 * k, .18);
    c.globalAlpha = .3; el(x, yy, 26 * k, 26 * k, '#fff3a0'); c.globalAlpha = 1;
    c.save(); c.translate(x, yy); c.scale(k * 1.3, k * 1.3);
    if (tipo == 'estrella') PJ.estrella(0, 0, 16);
    else if (tipo == 'mango') { bola(0, 2, 15, '#ffd84a', '#f08a2c'); el(6, -13, 7, 3.5, '#3f9a52') }
    else if (tipo == 'banano') { c.strokeStyle = '#f5d23a'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(0, -10, 18, .5, Math.PI - .5); c.stroke(); c.lineCap = 'butt'; el(-15, 0, 2.5, 2.5, '#6b4a2a') }
    else PJ.fresa(0, 0);
    c.restore();
  }
  PJ.registrar({
    id: 'carril', nom: 'Huye en el carrito', zona: ZONA, uni: 'frutas', meta: [8, 25, 40],
    txt: 'Paco pasea en carrito por la selva de los dinosaurios. Toca un camino para cambiarse, esquiva rocas y troncos, y recoge frutas.',
    ayuda: 'Toca el camino por donde quieres ir',
    crear() {
      const T = 45, PX = 170;
      const s = { lane: 1, ly: 1, v: 240, off: 0, tt: 0, anim: 0, obj: [], sp: 1, golpe: 0, frutas: 0, parts: [], fx: [], toco: 0, dinoX: -150 };
      function fila() {
        const k = Math.min(s.tt, T) / T, libres = PJ.mezclar([0, 1, 2]);
        const nObs = Math.random() < .15 + k * .3 ? 2 : 1;
        for (let i = 0; i < nObs; i++) s.obj.push({ lane: libres[i], x: W + 70, tipo: pick(['roca', 'tronco']), ok: 0 });
        s.obj.push({ lane: libres[nObs], x: W + 70 + rnd(-20, 40), tipo: Math.random() < .15 ? 'estrella' : pick(['mango', 'banano', 'fresa']), ok: 0 });
        if (nObs == 1 && Math.random() < .45) s.obj.push({ lane: libres[2], x: W + 70 + rnd(60, 120), tipo: pick(['mango', 'banano', 'fresa']), ok: 0 });
      }
      function irA(l) { l = clamp(l, 0, 2); s.toco = 1; if (l != s.lane) { snd('whoosh'); s.lane = l } }
      s.ptr = (x, y, down) => { if (!down) return; let m = 0; for (let i = 1; i < 3; i++) if (Math.abs(y - (LY[i] - 40)) < Math.abs(y - (LY[m] - 40))) m = i; irA(m) };
      s.tecla = k => { if (k == 'ArrowUp' || k == 'w') irA(s.lane - 1); if (k == 'ArrowDown' || k == 's') irA(s.lane + 1) };
      s.up = dt => {
        s.tt += dt; s.golpe -= dt;
        s.v = 240 + Math.min(s.tt, T) * 3.2;
        const vel = s.golpe > 0 ? s.v * .4 : s.v;
        s.off += vel * dt; s.anim += dt * vel / 240;
        s.ly += (s.lane - s.ly) * Math.min(1, dt * 11);
        s.sp -= dt; if (s.sp <= 0) { fila(); s.sp = rnd(1, 1.4) * 300 / s.v + .4 }
        s.dinoX += (vel * .25 - vel * .2) * dt; if (s.dinoX > W + 200) s.dinoX = -400;
        const pl = Math.round(s.ly);
        for (const o of s.obj) {
          o.x -= vel * dt;
          if (o.ok || o.lane != pl || Math.abs(s.ly - o.lane) > .4) continue;
          if (Math.abs(o.x - PX) > 44 * LS[o.lane]) continue;
          if (o.tipo == 'roca' || o.tipo == 'tronco') {
            if (s.golpe > 0) continue;
            o.ok = 1; s.golpe = 1; snd('golpe'); setTimeout(() => PJ.mal(), 120); PJ.reac(s, 'auch', .7); PJ.flota(s, PX, LY[o.lane] - 140 * LS[o.lane], '¡Uy!', COL.naranja);
            chispas(s, o.x, LY[o.lane] - 30, ['#c9935f', '#fff', '#9aa3ad'], 10, 180);
          } else {
            o.ok = 1; const v = o.tipo == 'estrella' ? 3 : 1; s.frutas += v; o.x = -999;
            if (v > 1) { snd('destello'); snd('moneda') } else snd('mordisco'); PJ.flota(s, PX + 30, LY[o.lane] - 130 * LS[o.lane], '+' + v, v > 1 ? COL.naranja : COL.verde);
            chispas(s, PX + 20, LY[o.lane] - 60 * LS[o.lane], v > 1 ? ['#ffe27a', '#f5c13a', '#fff'] : ['#ffd84a', '#ff8a96', '#fff'], 10, 180);
            if (s.frutas % 5 == 0 || v > 1) PJ.reac(s, 'celebra', .7);
          }
        }
        s.obj = s.obj.filter(o => o.x > -120);
        PJ.hud(`${s.frutas} frutas`, `${Math.max(0, Math.ceil(T - s.tt))} s`);
        if (s.tt >= T) PJ.terminar(s.frutas);
      };
      function dibObj(o, t) {
        const k = LS[o.lane], y = LY[o.lane], x = o.x;
        if (o.tipo == 'roca') { sombra(x, y, 40 * k, .3); bola(x, y - 24 * k, 30 * k, '#cfc8bc', '#6e675e'); bola(x - 22 * k, y - 12 * k, 16 * k, '#c4bdb0', '#6e675e'); el(x - 8 * k, y - 46 * k, 10 * k, 4 * k, '#7fbf5a') }
        else if (o.tipo == 'tronco') { sombra(x, y, 46 * k, .3); rr(x - 46 * k, y - 34 * k, 92 * k, 30 * k, 15 * k, '#8a5a34'); el(x + 42 * k, y - 19 * k, 12 * k, 15 * k, '#d9a86a'); el(x + 42 * k, y - 19 * k, 6 * k, 8 * k, '#b98550'); helecho(x - 20 * k, y - 32 * k, .35 * k) }
        else fruta(x, y, k, o.tipo, t);
      }
      s.dib = t => {
        fondoJura(250, t, s.off);
        // dinosaurio amigo que pasea al fondo (grande y lento, Paco siempre más pequeño)
        dino('cuello', s.dinoX, 262, 1.25, '#6cbf5a', { face: 1 });
        // camino de tierra con 3 carriles
        c.fillStyle = lg(0, 262, 0, 492, [[0, '#d9b27a'], [1, '#b8864e']]); c.fillRect(0, 262, W, 230);
        c.fillStyle = '#8f6a3e'; c.fillRect(0, 262, W, 5); c.fillRect(0, 488, W, 4);
        for (const [y, k] of [[338, .76], [418, .92]]) { c.fillStyle = '#fff6dd88'; const L = 40 * k, G = 34 * k; for (let x = -(s.off % (L + G)); x < W; x += L + G) rr(x, y, L, 5 * k, 2, '#fff6dd99') }
        c.globalAlpha = .15; for (let i = 0; i < 40; i++) el(((i * 131 - s.off) % 820 + 820) % 820, 272 + (i * 47) % 210, 4, 2, '#6b4a2a'); c.globalAlpha = 1;
        PJ.suelo(492, '#9bd46a', '#5a9e3c');
        const lista = s.obj.map(o => ({ z: o.lane, x: o.x, o }));
        lista.push({ z: s.ly + .01, x: PX, paco: 1 });
        lista.sort((a, b) => a.z - b.z || a.x - b.x);
        for (const it of lista) {
          if (!it.paco) { dibObj(it.o, t); continue }
          const i0 = Math.floor(clamp(s.ly, 0, 1.999)), f = s.ly - i0;
          const y = LY[i0] + (LY[i0 + 1] - LY[i0]) * f, k = LS[i0] + (LS[i0 + 1] - LS[i0]) * f;
          const sacude = s.golpe > 0 ? Math.sin(t * 40) * 3 : 0;
          PJ.paco(PX + sacude, y - 26 * k, 100 * k, { st: estReac(s, 'arriba'), t, face: 1 }, y);
          carrito(PX + sacude, y, k, s.anim);
        }
        partes(s);
        if (!s.toco) PJ.mano(PX + 160, LY[0] - 40, t);
        PJ.barra(s.tt / T, COL.verde);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     3. ¿De quién es la sombra? (8 rondas, siempre se termina)
     ===================================================================== */
  const CX = [125, 362, 599], CY = 300, CW = 205, CH = 180;  // abajo a la derecha queda libre para el logo
  PJ.registrar({
    id: 'sombras', nom: '¿De quién es la sombra?', zona: ZONA, uni: 'puntos', meta: [8, 13, 15],
    txt: 'Mira la sombra y toca el dinosaurio que es igual. Si aciertas a la primera ganas más puntos.',
    ayuda: 'Toca el dinosaurio de la sombra',
    crear() {
      const R = 8;
      const orden = []; while (orden.length < R) orden.push(...PJ.mezclar(TIPOS)); orden.length = R;
      const s = { r: 0, pts: 0, intento: 0, ops: [], ok: -1, espera: 0, mal: [], parts: [], fx: [], toco: 0, fin: 0, t0: 0 };
      function ronda() {
        const bueno = orden[s.r], otros = PJ.mezclar(TIPOS.filter(x => x != bueno)).slice(0, 2);
        s.ops = PJ.mezclar([bueno, ...otros]); s.bueno = bueno; s.intento = 0; s.ok = -1; s.mal = [0, 0, 0]; s.t0 = 0;
      }
      ronda();
      s.up = dt => {
        s.t0 += dt; for (let i = 0; i < 3; i++) s.mal[i] = Math.max(0, s.mal[i] - dt);
        if (s.espera > 0) { s.espera -= dt; if (s.espera <= 0) { s.r++; if (s.r >= R) { s.fin = 1; PJ.terminar(s.pts); return } ronda() } }
        PJ.hud(`${s.pts} puntos`, `${Math.min(s.r + 1, R)}/${R}`);
      };
      s.ptr = (x, y, down) => {
        if (!down || s.espera > 0 || s.fin) return;
        for (let i = 0; i < 3; i++) {
          if (Math.abs(x - CX[i]) > CW / 2 || Math.abs(y - (CY + CH / 2)) > CH / 2) continue;
          s.toco = 1;
          if (s.ops[i] == s.bueno) {
            const v = s.intento == 0 ? 2 : 1; s.pts += v; s.ok = i; s.espera = 1.3;
            PJ.bien(); rugidito(.25); PJ.reac(s, 'celebra', 1.2); PJ.flota(s, CX[i], CY - 10, '+' + v, COL.verde);
            chispas(s, 400, 150, CONFETI, 26, 300); chispas(s, CX[i], CY + 80, CONFETI, 14, 220);
          } else {
            s.intento++; s.mal[i] = .5; snd('boing'); PJ.reac(s, 'auch', .5);
          }
          return;
        }
      };
      s.dib = t => {
        fondoJura(230, t);
        // cartel de la sombra
        rr(250, 28, 300, 230, 26, '#fff8ecdd'); rr(258, 36, 284, 214, 20, s.ok >= 0 ? '#e9f8df' : '#f3ead8');
        const tipo = s.bueno, sale = s.ok >= 0 ? Math.min(1, (1.3 - s.espera) / .4) : 0;
        const yy = tipo == 'ptero' ? 220 : 236, ss = tipo == 'ptero' ? 1.25 : 1.15;
        const pulso = 1 + Math.sin(s.t0 * 3) * .02;
        if (sale < 1) { c.save(); c.globalAlpha = 1 - sale; dino(tipo, 400, yy, ss * pulso, COLDINO[tipo], { sil: 1, t }); c.restore() }
        if (sale > 0) { c.save(); c.globalAlpha = sale; dino(tipo, 400, yy - Math.sin(t * 10) * 4, ss, COLDINO[tipo], { t }); c.restore(); texto(NOMDINO[tipo], 400, 52, 28, COL.cafe) }
        else texto('?', 400, 60, 40, COL.caramelo);
        // tarjetas con las opciones
        for (let i = 0; i < 3; i++) {
          const x = CX[i] + (s.mal[i] > 0 ? Math.sin(s.mal[i] * 50) * 8 : 0), y = CY, tp = s.ops[i];
          const bien = s.ok == i, apagada = s.ok >= 0 && !bien;
          c.globalAlpha = apagada ? .45 : 1;
          rr(x - CW / 2, y + 6, CW, CH, 22, '#0003');
          rr(x - CW / 2, y, CW, CH, 22, bien ? '#dff5d6' : '#fffaf3');
          c.lineWidth = 5; c.strokeStyle = bien ? COL.verde : '#DBAD81'; c.beginPath(); c.roundRect(x - CW / 2, y, CW, CH, 22); c.stroke();
          dino(tp, x, y + (tp == 'ptero' ? 150 : 162), tp == 'ptero' ? .95 : .85, COLDINO[tp], { t, face: 1 });
          c.globalAlpha = 1;
        }
        PJ.pacoReac(s, 110, 222, 100, t, 'quieto', 1);
        partes(s);
        if (!s.toco && s.r == 0) { const i = s.ops.indexOf(s.bueno); PJ.mano(CX[i], CY + 90, t) }
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     4. Sube el volcán (Paco salta solo; caer no castiga: rebota en una hoja)
     ===================================================================== */
  PJ.registrar({
    id: 'volcan', nom: 'Sube el volcán', zona: ZONA, uni: 'metros', meta: [50, 200, 350],
    txt: 'Paco salta solito. Muévelo a los lados para que caiga en las piedras y suba hasta la cima del volcán. Si se cae, ¡una hoja lo hace rebotar!',
    ayuda: 'Arrastra o toca a un lado para mover a Paco',
    crear() {
      const M = 8, Y0 = 460, META = 300, CIMA = Y0 - META * M, ALTO = 88, T = 60;
      const s = { p: { x: W / 2, y: Y0, vy: -800, vx: 0, face: 1 }, cam: 0, tx: null, plats: [{ x: 0, y: Y0, w: W, tipo: 'suelo' }], est: [], max: Y0, bonus: 0, nEst: 0, tt: 0, anim: 0, parts: [], fx: [], gano: 0, fin: 0, listo: 0, yy: Y0, cima: 0, toco: 0, boing: 0 };
      const metros = () => clamp(Math.round((Y0 - s.max) / M), 0, META);
      const total = () => metros() + s.bonus;
      function gen(hasta) {
        while (s.yy > hasta && !s.cima) {
          const m = (Y0 - s.yy) / M, k = clamp(m / META, 0, 1);
          s.yy -= rnd(60, 84) + k * 30;
          if (s.yy <= CIMA + 70) { s.cima = 1; s.plats.push({ x: 150, y: CIMA, w: 500, tipo: 'cima' }); break }
          const w = clamp(rnd(120, 150) - k * 26, 90, 150), r = Math.random();
          const tipo = m > 40 && r < .12 + k * .15 ? 'hoja' : 'piedra';
          const x = rnd(20, W - 20 - w);
          s.plats.push({ x, y: s.yy, w, tipo, roto: 0, caida: 0 });
          if (Math.random() < .3) s.est.push({ x: x + w / 2 + rnd(-30, 30), y: s.yy - rnd(55, 100), ok: 0 });
        }
      }
      gen(-400);
      s.up = dt => {
        if (s.listo) return;
        const p = s.p; s.tt += dt; s.anim += dt; s.boing -= dt;
        gen(s.cam - 300);
        if (s.fin) { s.fin -= dt; if (s.fin <= 0) { s.listo = 1; PJ.terminar(total()); return } }
        let dir = 0;
        if (PJ.teclas.ArrowLeft) dir = -1; else if (PJ.teclas.ArrowRight) dir = 1;
        if (dir) { s.tx = null; s.toco = 1 } else if (s.tx != null) { const d = s.tx - p.x; if (Math.abs(d) < 8) s.tx = null; else dir = Math.sign(d) }
        p.vx += (dir * 380 - p.vx) * Math.min(1, dt * 10); p.x = clamp(p.x + p.vx * dt, 28, W - 28);
        if (dir) p.face = dir;
        for (const pl of s.plats) if (pl.roto) { pl.caida += 600 * dt; pl.y += pl.caida * dt }
        const py = p.y; p.vy += 1500 * dt; p.y += p.vy * dt;
        if (p.vy > 0) for (const pl of s.plats) {
          if (pl.roto) continue;
          if (py <= pl.y + 1 && p.y >= pl.y && p.x > pl.x - 16 && p.x < pl.x + pl.w + 16) {
            p.y = pl.y; p.vy = -800; s.anim = 0;
            snd('salto', () => PJ.tono(300 + metros() * 1.2, 650 + metros() * 1.5, .12, 'square', .06));
            if (pl.tipo == 'hoja') { pl.roto = 1; snd('hoja', () => PJ.ruido(.15, 1200, .14, 0, 'bandpass', 500)); chispas(s, pl.x + pl.w / 2, pl.y - s.cam, ['#7ad36a', '#3f9a52', '#bfe8a0'], 10, 150) }
            if (pl.tipo == 'cima' && !s.gano) {
              s.gano = 1; s.max = CIMA; s.bonus += 50; s.fin = 2.4; PJ.reac(s, 'celebra', 3); PJ.bien(); snd('fiesta'); rugidito(.5);
              PJ.flota(s, p.x, p.y - s.cam - 120, '+50', COL.naranja);
              chispas(s, p.x, p.y - s.cam - 60, CONFETI, 40, 320);
            }
            break;
          }
        }
        if (s.gano) p.x += (W / 2 - p.x) * Math.min(1, dt * 2);
        for (const e of s.est) {
          if (e.ok) continue;
          if ((e.x - p.x) ** 2 + (e.y - (p.y - 45)) ** 2 < 46 * 46) {
            e.ok = 1; s.nEst++; s.bonus += 10; snd('moneda'); snd('destello'); PJ.flota(s, e.x, e.y - s.cam, '+10', COL.naranja);
            chispas(s, e.x, e.y - s.cam, ['#ffe27a', '#f5c13a', '#fff'], 14, 200);
          }
        }
        if (!s.gano) s.max = Math.min(s.max, p.y);
        const obj = p.y - 290; if (obj < s.cam) s.cam += (obj - s.cam) * Math.min(1, dt * 7);
        // se cayó: una hoja gigante lo devuelve (sin castigo)
        if (p.y > s.cam + H + 30 && !s.fin) { p.y = s.cam + H + 30; p.vy = -1250; s.boing = .9; snd('boing'); PJ.reac(s, 'salto', .4) }
        s.plats = s.plats.filter(pl => pl.y < s.cam + H + 120);
        s.est = s.est.filter(e => !e.ok && e.y < s.cam + H + 80);
        if (s.tt >= T && !s.fin) { s.tarde = 1; s.fin = 1.5; PJ.reac(s, 'celebra', 2) }
        PJ.hud(`${metros()} m${s.bonus ? ` +${s.bonus}` : ''}`, `★ ${s.nEst}  ${Math.max(0, Math.ceil(T - s.tt))} s`);
      };
      s.ptr = (x, y, down, arr) => { if (down || arr) { s.tx = x; s.toco = 1 } };
      s.suelta = () => { s.tx = null };
      function dibPlat(pl, t) {
        const y = pl.y - s.cam, x = pl.x, w = pl.w;
        if (y < -80 || y > H + 80) return;
        if (pl.tipo == 'suelo') {
          c.fillStyle = lg(0, y, 0, y + 200, [[0, '#9bd46a'], [1, '#4f8a3a']]); c.fillRect(0, y, W, H + 300);
          for (let i = 0; i < 6; i++) palma((i * 151 + 40) % 800, y + 10, .7 + (i % 3) * .15);
          return;
        }
        if (pl.tipo == 'cima') {
          // cráter con lava suave y un dino amigo que saluda
          c.globalAlpha = .4 + .15 * Math.sin(t * 2); el(W / 2, y - 6, 120, 24, '#ffd27a'); c.globalAlpha = 1;
          el(W / 2, y - 2, 96, 14, '#ff9a3c');
          rr(x, y, w, 28, 10, lg(0, y, 0, y + 28, [[0, '#a8887a'], [1, '#6e5a50']])); rr(x, y, w, 6, 4, '#c4a898');
          dino('trex', x + w - 60, y, .7, '#f08a5d', { face: -1, t });
          return;
        }
        c.save(); if (pl.roto) { c.globalAlpha = clamp(1 - pl.caida / 900, 0, 1); c.translate(x + w / 2, y); c.rotate(pl.caida * .0006); c.translate(-x - w / 2, -y) }
        if (pl.tipo == 'piedra') {
          c.globalAlpha *= .25; el(x + w / 2, y + 26, w * .5, 6, '#000'); c.globalAlpha = pl.roto ? c.globalAlpha * 4 : 1;
          rr(x, y, w, 22, 9, lg(0, y, 0, y + 22, [[0, '#b89a88'], [1, '#7a6050']]));
          rr(x + 3, y, w - 6, 5, 3, '#d4bcaa');
          helecho(x + 12, y + 2, .35); helecho(x + w - 12, y + 2, .3, '#3f8f4a');
        } else {
          c.fillStyle = lg(0, y, 0, y + 16, [[0, '#8be070'], [1, '#3f8a3a']]);
          c.beginPath(); c.ellipse(x + w / 2, y + 6, w / 2, 11, 0, 0, TAU); c.fill();
          c.strokeStyle = '#2f6b2c'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 8, y + 6); c.lineTo(x + w - 8, y + 6); c.stroke();
        }
        c.restore(); c.globalAlpha = 1;
      }
      s.dib = t => {
        const k = metros() / META;
        c.fillStyle = lg(0, 0, 0, H, [[0, mix('#ffcf9a', '#ff9f7a', k)], [1, mix('#fff1dc', '#ffd9b0', k)]]); c.fillRect(0, 0, W, H);
        PJ.sol(660, 70 + k * 200, 34);
        // el volcán al fondo, pálido para que no parezca una plataforma; asoma más al subir
        c.save(); c.globalAlpha = .45; c.translate(W / 2, 470 - k * 300); c.scale(1.3, 1.3);
        c.fillStyle = '#c9a898'; c.beginPath(); c.moveTo(-300, 260); c.lineTo(-60, 0); c.quadraticCurveTo(0, -12, 60, 0); c.lineTo(300, 260); c.fill();
        c.fillStyle = '#ffc48a'; c.beginPath(); c.moveTo(-60, 0); c.quadraticCurveTo(0, -10, 60, 0); c.lineTo(40, 34); c.quadraticCurveTo(10, 16, 0, 50); c.quadraticCurveTo(-12, 18, -40, 34); c.closePath(); c.fill();
        c.restore();
        for (let i = 0; i < 6; i++) { const cy = (((i * 180) - s.cam * .45) % 1080 + 1080) % 1080 - 120; c.globalAlpha = .8; PJ.nubeC((i * 233 + 90) % 800, cy, .6 + (i % 3) * .2); c.globalAlpha = 1 }
        for (let m = 50; m < META; m += 50) {
          const y = Y0 - m * M - s.cam; if (y < -30 || y > H + 30) continue;
          c.globalAlpha = .5; c.setLineDash([8, 8]); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
          PJ.letrero(56, y - 18, `${m} m`, 16);
        }
        for (const pl of s.plats) dibPlat(pl, t);
        for (const e of s.est) {
          const y = e.y - s.cam + Math.sin(t * 4 + e.x) * 4;
          c.globalAlpha = .35 + .15 * Math.sin(t * 6); el(e.x, y, 26, 26, '#fff3a0'); c.globalAlpha = 1;
          PJ.estrella(e.x, y, 18);
        }
        // hoja salvavidas cuando rebota
        if (s.boing > 0) { c.globalAlpha = clamp(s.boing * 2, 0, 1); c.fillStyle = '#7ad36a'; c.beginPath(); c.ellipse(s.p.x, H - 10, 90, 22, 0, 0, TAU); c.fill(); texto('¡Boing!', s.p.x, H - 60, 34, COL.verde); c.globalAlpha = 1 }
        const p = s.p; let su = null;
        for (const pl of s.plats) if (!pl.roto && pl.y >= p.y - 1 && pl.y - p.y < 260 && p.x > pl.x - 10 && p.x < pl.x + pl.w + 10 && (su == null || pl.y < su)) su = pl.y;
        const st = s.gano ? 'celebra' : estReac(s, 'salto');
        PJ.paco(p.x, p.y - s.cam, ALTO, { st, t: st == 'salto' ? s.anim : t, face: p.face }, su == null ? p.y - s.cam + 500 : su - s.cam);
        partes(s);
        if (!s.toco) PJ.mano(p.x, p.y - s.cam - 40, t, 130, 0);
        if (s.tarde && !s.gano) texto('¡Muy bien, escalador!', W / 2, 120, 42, COL.cafe);
        if (s.gano) texto('¡Llegaste a la cima!', W / 2, 110, 44, COL.naranja);
        PJ.barra(k, COL.naranja);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });
})();
