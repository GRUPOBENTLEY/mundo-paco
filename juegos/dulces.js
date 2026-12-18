/* Juegos Paco · Mundo 3: Tierra de dulces (niños de 3 a 6 años).
   Torre de pasteles, Dulces por colores, Paco dice y Helado altísimo.
   Reglas: se entiende sin leer (mano guía), fallar no quita puntos ni vidas, 1★ muy fácil.
   Se carga después de fabrica.js y tienda.js: estos registros reemplazan las versiones viejas con el mismo id. */
(function () {
  const { W, H, c, clamp, rnd, pick, COL, el, rr, bola, aclarar, texto, sombra } = PJ;
  const TAU = Math.PI * 2;
  const ZONA = 'Tierra de dulces';
  /* Sonidos: sx() evita que un mismo efecto suene más de una vez cada 80 ms */
  const ultSx = {};
  const sx = (n, ms = 80) => { const t = performance.now(); if (t - (ultSx[n] || 0) < ms) return; ultSx[n] = t; PJ.sfx(n) };
  /* xilófono: cada dulce de "Paco dice" tiene su nota */
  const xilo = (f, d = .35) => { PJ.tono(f * 2, f * 2, d, 'sine', .2); PJ.tono(f * 8, f * 8, .05, 'sine', .05); PJ.tono(f * 4, f * 4, d * .6, 'triangle', .04) };

  /* ---------- Escenario de dulces ---------- */
  function nubeAlgodon(x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); el(0, 0, 44, 20, '#fff0f7'); el(-26, 7, 28, 15, '#ffe3f0'); el(28, 7, 30, 15, '#ffe3f0'); el(0, 12, 56, 8, '#ffd3e7'); c.restore() }
  function paleta(x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s);
    sombra(0, 2, 18, .18); rr(-3, -70, 6, 72, 3, '#fff');
    bola(0, -92, 30, aclarar(col, .4), aclarar(col, -.15));
    c.strokeStyle = '#ffffffcc'; c.lineWidth = 5; c.beginPath();
    for (let a = 0; a < TAU * 2.4; a += .2) { const r = 3 + a * 3.4; c.lineTo(Math.cos(a) * r, -92 + Math.sin(a) * r) } c.stroke();
    c.restore();
  }
  function baston(x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); sombra(0, 2, 14, .18);
    c.lineCap = 'round'; c.lineWidth = 12;
    const ruta = () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -80); c.arc(14, -80, 14, Math.PI, 0) };
    c.strokeStyle = '#fff'; ruta(); c.stroke();
    c.strokeStyle = '#e8453c'; c.setLineDash([9, 9]); ruta(); c.stroke(); c.setLineDash([]); c.lineCap = 'butt';
    c.restore();
  }
  function grajeas(y0, y1, semilla = 1) {
    for (let i = 0; i < 26; i++) {
      const x = (i * 97 + semilla * 31) % W, y = y0 + ((i * 53 + semilla * 17) % Math.max(1, y1 - y0));
      c.save(); c.translate(x, y); c.rotate(i * .9); rr(-6, -2, 12, 4, 2, ['#e8453c', '#5cc8ff', '#ffd23c', '#7ad36a', '#b08cff'][i % 5]); c.restore();
    }
  }
  /* Fondo: cielo rosado, nubes de algodón, colinas de crema, paletas y bastones */
  function fondo(gy, t, op = {}) {
    PJ.cielo(gy, '#ffc4e1', '#fff3f9');
    PJ.sol(op.solX ?? 690, 70, 34);
    nubeAlgodon(130 + Math.sin(t * .2) * 10, 80, 1); nubeAlgodon(470 + Math.sin(t * .25 + 2) * 10, 55, .8);
    c.fillStyle = '#ffd6ea'; c.beginPath(); c.moveTo(0, gy);
    for (let x = 0; x <= W; x += 20) c.lineTo(x, gy - 40 - Math.sin(x / 130) * 26); c.lineTo(W, gy); c.fill();
    if (!op.sinDulces) { paleta(70, gy + 4, .9, '#ff6fa8'); paleta(740, gy + 4, 1.1, '#7ad3ff'); baston(640, gy + 2, .9); baston(170, gy + 2, .75) }
    const g = c.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#fff'); g.addColorStop(1, '#ffe0ee'); c.fillStyle = g; c.fillRect(0, gy, W, H - gy);
    c.fillStyle = '#ffd0e4'; c.beginPath(); c.moveTo(0, gy);
    for (let x = 0; x <= W; x += 25) c.quadraticCurveTo(x + 12.5, gy + 14, x + 25, gy); c.lineTo(W, gy - 2); c.closePath(); c.fill();
    grajeas(gy + 20, H - 10, 3);
  }
  /* Partículas de celebración */
  function chispas(s, x, y, cols, n = 14, vel = 240) {
    s.parts = s.parts || [];
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(vel * .4, vel); s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: rnd(3, 7), col: pick(cols), t: rnd(.45, .85), t0: .85 }) }
  }
  function partes(s) {
    const dt = s._dt || .016; if (!s.parts) return;
    for (const p of s.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 380 * dt; c.globalAlpha = clamp(p.t / p.t0, 0, 1); el(p.x, p.y, p.r, p.r, p.col) }
    c.globalAlpha = 1; s.parts = s.parts.filter(p => p.t > 0);
  }
  /* Dulces: envuelto, chupeta, gomita, bombón. r ≈ radio visible */
  function dulce(x, y, tipo, col, r = 40, rot = 0) {
    c.save(); c.translate(x, y); c.rotate(rot);
    const k = r / 40; c.scale(k, k);
    if (tipo == 'envuelto') {
      for (const sx of [-1, 1]) { c.fillStyle = aclarar(col, -.15); c.beginPath(); c.moveTo(sx * 26, 0); c.lineTo(sx * 56, -24); c.quadraticCurveTo(sx * 48, 0, sx * 56, 24); c.closePath(); c.fill() }
      c.fillStyle = (() => { const g = c.createLinearGradient(0, -26, 0, 26); g.addColorStop(0, aclarar(col, .5)); g.addColorStop(.5, col); g.addColorStop(1, aclarar(col, -.3)); return g })();
      c.beginPath(); c.ellipse(0, 0, 32, 26, 0, 0, TAU); c.fill();
      c.strokeStyle = '#ffffffaa'; c.lineWidth = 5; for (const a of [-12, 4, 20]) { c.beginPath(); c.moveTo(a - 8, -22); c.lineTo(a + 6, 22); c.stroke() }
      c.globalAlpha = .55; el(-12, -12, 9, 5, '#fff'); c.globalAlpha = 1;
    } else if (tipo == 'chupeta') {
      rr(-4, 10, 8, 50, 4, '#fff'); rr(-4, 10, 3, 50, 2, '#e8e2da');
      bola(0, -6, 34, aclarar(col, .45), aclarar(col, -.2));
      c.strokeStyle = '#ffffffcc'; c.lineWidth = 5; c.beginPath();
      for (let a = 0; a < TAU * 2.3; a += .2) { const rr2 = 3 + a * 3.6; c.lineTo(Math.cos(a) * rr2, -6 + Math.sin(a) * rr2) } c.stroke();
    } else if (tipo == 'gomita') {
      c.fillStyle = (() => { const g = c.createRadialGradient(-10, -16, 4, 0, 0, 44); g.addColorStop(0, aclarar(col, .6)); g.addColorStop(.6, col); g.addColorStop(1, aclarar(col, -.3)); return g })();
      c.beginPath(); c.moveTo(0, -40); c.bezierCurveTo(26, -10, 36, 8, 30, 22); c.quadraticCurveTo(0, 44, -30, 22); c.bezierCurveTo(-36, 8, -26, -10, 0, -40); c.fill();
      c.globalAlpha = .6; el(-10, -8, 7, 12, '#fff'); c.globalAlpha = 1;
      for (const [a, b] of [[8, 6], [-4, 18], [14, 22], [-16, 12]]) el(a, b, 2.2, 2.2, '#ffffffcc');
    } else {
      bola(0, 0, 36, aclarar(col, .5), aclarar(col, -.3));
      c.strokeStyle = aclarar(col, -.35); c.lineWidth = 4; c.beginPath(); c.moveTo(-26, -8); c.quadraticCurveTo(0, 4, 26, -8); c.stroke();
      c.globalAlpha = .55; el(-12, -14, 10, 6, '#fff'); c.globalAlpha = 1;
    }
    c.restore();
  }
  const TIPOS = ['envuelto', 'chupeta', 'gomita', 'bombon'];

  /* =====================================================================
     1. Torre de pasteles
     ===================================================================== */
  const SABORES = [
    ['#ffb3d1', '#fff0f6'], ['#8a5a34', '#f3d6b8'], ['#ffe9a8', '#ffffff'], ['#9fe3c4', '#fff'],
    ['#ff8fa8', '#fff3e0'], ['#c7a2f0', '#fff6fe'], ['#ffcf6a', '#fff8e8']
  ];
  function capaPastel(x, y, w, h, [masa, crema], rot = 0) {
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.translate(-w / 2, -h / 2);
    rr(3, 6, w, h, 12, '#00000026');
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, aclarar(masa, .25)); g.addColorStop(1, aclarar(masa, -.18));
    rr(0, 0, w, h, 12, g);
    c.fillStyle = crema; c.beginPath(); c.moveTo(4, 2); c.lineTo(w - 4, 2);
    for (let xx = w - 4; xx >= 4; xx -= 16) { const d = 6 + ((xx * 7) % 9); c.quadraticCurveTo(xx - 4, d + 6, xx - 8, d * .6); c.quadraticCurveTo(xx - 12, 2, xx - 16, 6) }
    c.closePath(); c.fill(); rr(0, -3, w, 9, 5, crema);
    for (let i = 0; i < Math.floor(w / 26); i++) { c.save(); c.translate(12 + i * 26 + (i % 2) * 6, 1 + (i % 3) * 2); c.rotate(i * .8); rr(-4, -1.5, 8, 3, 1.5, ['#e8453c', '#5cc8ff', '#7ad36a', '#ffd23c'][i % 4]); c.restore() }
    c.restore();
  }
  function fresaVela(x, y, t) {
    rr(x + 10, y - 44, 9, 40, 3, '#fff'); rr(x + 10, y - 44, 9, 40, 3, '#5cc8ff80');
    c.globalAlpha = .4; el(x + 14.5, y - 56, 12, 16, '#fff3a0'); c.globalAlpha = 1;
    el(x + 14.5 + Math.sin(t * 12) * 1.2, y - 54, 5, 9, '#ffb020'); el(x + 14.5, y - 51, 2.5, 5, '#fff6c8');
    PJ.fresa(x - 12, y - 14);
  }
  PJ.registrar({
    id: 'torre', nom: 'Torre de pasteles', zona: ZONA, uni: 'capas', meta: [6, 15, 24],
    txt: 'La capa de pastel va de lado a lado. Toca para soltarla encima de la torre. ¡Haz el pastel más alto!',
    ayuda: 'Toca para soltar la capa',
    crear() {
      const SUELO = 440, HC = 34, ANCHO = 220, CXT = 420, T = 45;
      const s = { pila: [{ x: CXT, w: ANCHO + 30 }], mov: null, dir: 1, cam: 0, trozos: [], t: T, cd: 0, golpe: 0, parts: [], fx: [], toco: 0, combo: 0 };
      const yCapa = i => SUELO - 22 - i * HC;
      function nueva() {
        const n = s.pila.length;
        s.dir = n % 2 ? 1 : -1;
        s.mov = { x: s.dir > 0 ? CXT - 270 : CXT + 270, w: ANCHO, sab: SABORES[(n - 1) % SABORES.length], vel: Math.min(360, 140 + n * 14) };
      }
      nueva();
      function soltar() {
        s.toco = 1;
        if (s.acabo || !s.mov || s.cd > 0) return;
        const m = s.mov, ar = s.pila[s.pila.length - 1], i = s.pila.length, off = m.x - ar.x;
        s.mov = null; s.cd = .45;
        if (Math.abs(off) > m.w * .55) {           // se cae: no pasa nada, viene otra
          s.trozos.push({ x: m.x, y: yCapa(i), vy: 0, vx: off < 0 ? -90 : 90, rot: 0, vr: off < 0 ? -2 : 2, sab: m.sab, w: m.w });
          sx('whoosh'); setTimeout(() => PJ.sfx('uhoh'), 220); PJ.reac(s, 'auch', .8); PJ.flota(s, m.x, yCapa(i) + s.cam - 20, '¡Uy!', COL.naranja); s.combo = 0;
          return;
        }
        const perfecta = Math.abs(off) < 16;
        const nx = clamp(ar.x + off * .35, CXT - 70, CXT + 70);
        s.pila.push({ x: perfecta ? ar.x : nx, w: m.w, sab: m.sab });
        s.golpe = 1;
        /* golpe suave de pastel + nota que sube con la altura */
        PJ.sfx('golpe'); { const f = 330 * Math.pow(2, Math.min(i, 24) / 12); PJ.tono(f, f, .16, 'triangle', .12, .03) }
        if (perfecta) {
          s.combo++; PJ.bien(); setTimeout(() => PJ.sfx(s.combo >= 3 ? 'fiesta' : 'destello'), 120); PJ.reac(s, 'celebra', 1);
          PJ.flota(s, ar.x, yCapa(i) + s.cam - 24, '¡Perfecta!', COL.verde);
          chispas(s, ar.x, yCapa(i) + s.cam + HC / 2, ['#ffd23c', '#ff8ab3', '#fff', '#5cc8ff'], 18, 260);
        } else {
          s.combo = 0;
          chispas(s, nx, yCapa(i) + s.cam + HC / 2, [m.sab[0], m.sab[1], '#fff'], 10, 180);
          if (i % 4 == 0) PJ.reac(s, 'arriba', .8);
        }
      }
      s.up = dt => {
        if (s.acabo) return;
        s.t -= dt; s.cd -= dt;
        if (!s.mov && s.cd <= 0) nueva();
        const n = s.pila.length;
        if (s.mov) {
          s.mov.x += s.dir * s.mov.vel * dt;
          if (s.mov.x > CXT + 270) { s.mov.x = CXT + 270; s.dir = -1 }
          if (s.mov.x < CXT - 270) { s.mov.x = CXT - 270; s.dir = 1 }
        }
        const meta = Math.max(0, 200 - yCapa(n));
        s.cam += (meta - s.cam) * Math.min(1, dt * 4);
        s.golpe = Math.max(0, s.golpe - dt * 5);
        for (const p of s.trozos) { p.vy += 900 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.rot += p.vr * dt }
        s.trozos = s.trozos.filter(p => p.y + s.cam < H + 120);
        PJ.hud(`${n - 1} capas`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) { s.acabo = 1; PJ.terminar(n - 1) }
      };
      s.ptr = (x, y, down) => { if (down) soltar() };
      s.tecla = k => { if (k == ' ' || k == 'Enter' || k == 'ArrowDown') soltar() };
      s.dib = t => {
        const cam = s.cam;
        c.save(); c.translate(0, cam * .35); fondo(SUELO - 30, t, { sinDulces: false }); c.restore();
        if (cam * .35 > 0) { c.fillStyle = '#ffc4e1'; c.fillRect(0, 0, W, cam * .35) }
        c.save(); c.translate(0, cam);
        // mesa y plato
        sombra(CXT, SUELO + 10, 170, .12);
        rr(CXT - 190, SUELO - 6, 380, 20, 10, '#c98a5a'); rr(CXT - 190, SUELO - 6, 380, 6, 4, '#e0a878');
        el(CXT, SUELO - 12, 150, 14, '#e9f4fb'); el(CXT, SUELO - 15, 140, 10, '#fff');
        for (let i = 1; i < s.pila.length; i++) {
          const p = s.pila[i], sq = i == s.pila.length - 1 ? s.golpe * 4 : 0;
          capaPastel(p.x - p.w / 2 - sq, yCapa(i) + sq, p.w + sq * 2, HC - sq, p.sab);
        }
        const top = s.pila[s.pila.length - 1];
        if (s.pila.length > 1) fresaVela(top.x, yCapa(s.pila.length - 1) + 2, t);
        for (const p of s.trozos) capaPastel(p.x - p.w / 2, p.y, p.w, HC, p.sab, p.rot);
        if (s.mov) {
          const m = s.mov, y = yCapa(s.pila.length);
          c.globalAlpha = .15; c.fillStyle = '#000'; c.fillRect(m.x - m.w / 2, y + HC + 2, m.w, 5); c.globalAlpha = 1;
          capaPastel(m.x - m.w / 2, y, m.w, HC, m.sab);
          if (Math.abs(m.x - top.x) < 16) { c.globalAlpha = .6; rr(top.x - 2, y - 10, 4, HC + 20, 2, COL.verde); c.globalAlpha = 1 }
        }
        c.restore();
        partes(s);
        PJ.pacoReac(s, 110, 484, 110, t, s.pila.length > 6 ? 'arriba' : 'quieto');
        texto(String(s.pila.length - 1), 110, 300, 56, COL.caramelo);
        if (!s.toco) PJ.mano(CXT, 230, t);
        PJ.barra(s.t / T);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     2. Dulces por colores
     ===================================================================== */
  const COLD = [['Rojo', '#e8453c'], ['Azul', '#3a8ee8'], ['Amarillo', '#f5c13a'], ['Verde', '#4cb860']];
  function frasco(x, y, w, h, col, n, brillo, sacude) {
    const sx = sacude > 0 ? Math.sin(sacude * 50) * 6 : 0;
    c.save(); c.translate(sx, 0);
    sombra(x + w / 2, y + h + 4, w * .5, .2);
    if (brillo) { c.globalAlpha = .45; rr(x - 10, y - 30, w + 20, h + 40, 24, '#fff6a0'); c.globalAlpha = 1 }
    // dulces adentro
    c.save(); c.beginPath(); c.roundRect(x + 6, y + 10, w - 12, h - 14, 18); c.clip();
    for (let i = 0; i < Math.min(n, 14); i++) { const cx = x + 22 + (i % 4) * ((w - 44) / 3), cy = y + h - 20 - Math.floor(i / 4) * 22; bola(cx, cy, 12, aclarar(col, .45), aclarar(col, -.2)) }
    c.restore();
    // vidrio
    c.globalAlpha = .28; rr(x, y, w, h, 22, '#e6f6ff'); c.globalAlpha = 1;
    c.strokeStyle = '#ffffffd0'; c.lineWidth = 4; c.beginPath(); c.roundRect(x, y, w, h, 22); c.stroke();
    c.globalAlpha = .5; rr(x + 12, y + 18, 10, h - 40, 5, '#fff'); c.globalAlpha = 1;
    // tapa y etiqueta de color
    rr(x - 6, y - 22, w + 12, 26, 10, aclarar(col, -.1)); rr(x - 6, y - 22, w + 12, 8, 6, aclarar(col, .35));
    bola(x + w / 2, y + h * .42, 22, aclarar(col, .5), col);
    c.restore();
  }
  PJ.registrar({
    id: 'clasifica', nom: 'Dulces por colores', zona: ZONA, uni: 'dulces', meta: [8, 20, 35],
    txt: 'Mira el color del dulce y llévalo al frasco del mismo color. Puedes arrastrarlo o tocar el frasco.',
    ayuda: 'Toca o arrastra al frasco del mismo color',
    crear() {
      const T = 40, CX = 400, CY = 175;
      const s = { t: T, pts: 0, n: 3, d: null, vuela: [], parts: [], fx: [], toco: 0, agarra: 0, cd: .3, sac: [0, 0, 0, 0], cuantos: [0, 0, 0, 0], mx: 0, my: 0 };
      let frascos = [];
      function armar() {
        const w = s.n == 3 ? 150 : 130, gap = s.n == 3 ? 60 : 40, tot = s.n * w + (s.n - 1) * gap, x0 = (W - tot) / 2 + 60;
        frascos = COLD.slice(0, s.n).map(([nom, hex], i) => ({ x: x0 + i * (w + gap), y: 318, w, h: 150, nom, hex, i }));
      }
      armar();
      function nuevo() { sx('burbuja'); s.d = { ci: Math.floor(Math.random() * s.n), tipo: pick(TIPOS), x: CX, y: -60, ty: CY, rot: rnd(-.2, .2), sel: 0 } }
      const enFrasco = (x, y) => frascos.find(f => x > f.x - 20 && x < f.x + f.w + 20 && y > f.y - 60 && y < f.y + f.h + 20);
      function juzgar(f) {
        const d = s.d; if (!d) return;
        if (f.i == d.ci) {
          s.pts++; s.cuantos[f.i]++; PJ.bien(); setTimeout(() => sx('moneda'), 150); PJ.reac(s, 'celebra', .8);
          PJ.flota(s, f.x + f.w / 2, f.y - 40, '+1', COL.verde);
          s.vuela.push({ d, x0: d.x, y0: d.y, x1: f.x + f.w / 2, y1: f.y + 40, u: 0 });
          chispas(s, f.x + f.w / 2, f.y, [f.hex, '#fff', '#ffd23c'], 16, 240);
          s.d = null; s.cd = .35;
          if (s.n == 3 && s.pts == 8) { s.n = 4; armar(); PJ.flota(s, 400, 270, '¡Un frasco nuevo!', COL.caramelo); PJ.sfx('campana'); setTimeout(() => PJ.sfx('fiesta'), 250) }
        } else {
          s.sac[f.i] = .4; sx('boing'); setTimeout(() => PJ.sfx('uhoh'), 180); PJ.reac(s, 'auch', .6);
          d.x = CX; d.y = CY; d.sel = 0;
        }
      }
      s.up = dt => {
        if (s.acabo) return;
        s.t -= dt; s.cd -= dt;
        if (!s.d && s.cd <= 0) nuevo();
        const d = s.d;
        if (d && !(s.agarra && d.arr)) { d.y += (d.ty - d.y) * Math.min(1, dt * 8); d.x += (CX - d.x) * Math.min(1, dt * 8) }
        for (let i = 0; i < 4; i++) s.sac[i] = Math.max(0, s.sac[i] - dt);
        for (const v of s.vuela) v.u += dt * 3.2;
        s.vuela = s.vuela.filter(v => v.u < 1);
        PJ.hud(`${s.pts} dulces`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) { s.acabo = 1; PJ.terminar(s.pts) }
      };
      s.ptr = (x, y, down, arr) => {
        s.mx = x; s.my = y;
        if (s.acabo) return;
        const d = s.d;
        if (down) {
          s.toco = 1;
          if (d && Math.hypot(x - d.x, y - d.y) < 70) { s.agarra = 1; d.arr = 0; s.x0 = x; s.y0 = y; sx('pop'); return }
          const f = enFrasco(x, y); if (f && d) juzgar(f);
          return;
        }
        if (s.agarra && d && arr) {
          if (!d.arr && Math.hypot(x - s.x0, y - s.y0) > 10) { d.arr = 1; sx('whoosh', 400) }
          if (d.arr) { d.x = x; d.y = y }
        }
      };
      s.suelta = (x, y) => {
        const d = s.d, era = s.agarra; s.agarra = 0;
        if (!d || !era) return;
        if (d.arr) { d.arr = 0; const f = enFrasco(x, y); if (f) juzgar(f) }
        else { d.sel = 1; sx('clic') }
      };
      s.tecla = k => { const n = parseInt(k, 10); if (n >= 1 && n <= s.n) juzgar(frascos[n - 1]) };
      s.dib = t => {
        fondo(280, t);
        const d = s.d, obj = d && d.arr ? enFrasco(s.mx, s.my) : null;
        for (const f of frascos) frasco(f.x, f.y, f.w, f.h, f.hex, s.cuantos[f.i], f === obj, s.sac[f.i]);
        for (const v of s.vuela) {
          const u = v.u, x = v.x0 + (v.x1 - v.x0) * u, y = v.y0 + (v.y1 - v.y0) * u - Math.sin(u * Math.PI) * 70;
          dulce(x, y, v.d.tipo, COLD[v.d.ci][1], 44 * (1 - u * .5), v.d.rot + u * 3);
        }
        if (d) {
          const bob = d.arr ? 0 : Math.sin(t * 4) * 6;
          if (d.sel && !d.arr) { c.globalAlpha = .4 + Math.sin(t * 8) * .15; el(d.x, d.y, 70, 70, '#fff6a0'); c.globalAlpha = 1 }
          if (!d.arr) sombra(d.x, CY + 70, 40, .15);
          dulce(d.x, d.y + bob, d.tipo, COLD[d.ci][1], d.arr ? 52 : 48, d.rot);
        }
        PJ.pacoReac(s, 90, 300, 105, t, 'arriba');
        partes(s);
        if (!s.toco && d && d.y > CY - 20) { const f = frascos[d.ci], mx = (CX + f.x + f.w / 2) / 2, my = (CY + f.y + 30) / 2; PJ.mano(mx, my, t, (f.x + f.w / 2 - CX) / 2, (f.y + 30 - CY) / 2) }
        PJ.barra(s.t / T);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     3. Paco dice (4 dulces musicales; equivocarse no acaba el juego)
     ===================================================================== */
  function cupcake(x, y, col, k = 1) {
    c.save(); c.translate(x, y); c.scale(k, k);
    c.fillStyle = '#e9a0c0'; c.beginPath(); c.moveTo(-30, 0); c.lineTo(30, 0); c.lineTo(22, 34); c.lineTo(-22, 34); c.closePath(); c.fill();
    c.strokeStyle = '#ffffff70'; c.lineWidth = 3; for (const a of [-16, -5, 6, 17]) { c.beginPath(); c.moveTo(a, 2); c.lineTo(a * .8, 32); c.stroke() }
    bola(0, -14, 30, aclarar(col, .55), col); bola(-16, -4, 18, aclarar(col, .55), col); bola(16, -4, 18, aclarar(col, .55), col);
    bola(0, -44, 9, '#ff7a8a', '#d11d32');
    c.restore();
  }
  PJ.registrar({
    id: 'simon', nom: 'Paco dice', zona: ZONA, uni: 'pasos', meta: [2, 4, 6],
    txt: 'Los dulces cantan y se iluminan. Mira bien y tócalos en el mismo orden. ¡Si te equivocas, Paco te lo repite!',
    ayuda: 'Mira y repite',
    crear() {
      const BW = 210, BH = 180, T = 75;
      const B = [
        { tipo: 'gomita', col: '#e8453c', f: 523, x: 330, y: 50 },
        { tipo: 'envuelto', col: '#3a8ee8', f: 392, x: 565, y: 50 },
        { tipo: 'chupeta', col: '#f5c13a', f: 330, x: 330, y: 255 },
        { tipo: 'cupcake', col: '#4cb860', f: 262, x: 565, y: 255 },
      ];
      const s = { seq: [], fase: 'listo', ft: 1.2, i: 0, on: -1, lit: [0, 0, 0, 0], press: [0, 0, 0, 0], mejor: 0, malK: -1, t: T, parts: [], fx: [], toco: 0, done: 0 };
      const add = () => { s.seq.push(Math.floor(Math.random() * 4)); mostrar() };
      const mostrar = () => { s.fase = 'muestra'; s.i = 0; s.on = -1; s.ft = .7 };
      s.up = dt => {
        if (s.done) return;
        s.t -= dt;
        for (let k = 0; k < 4; k++) { if (k !== s.on) s.lit[k] = Math.max(0, s.lit[k] - dt * 4); s.press[k] = Math.max(0, s.press[k] - dt * 6) }
        s.ft -= dt;
        const n = s.seq.length;
        if (s.fase === 'listo' && s.ft <= 0) add();
        else if (s.fase === 'muestra' && s.ft <= 0) {
          if (s.on >= 0) { s.on = -1; s.i++; s.ft = .3 }
          else if (s.i < n) { s.on = s.seq[s.i]; s.lit[s.on] = 1; xilo(B[s.on].f, .45); s.ft = .7; PJ.reac(s, s.i % 2 ? 'arriba' : 'saludo', .7) }
          else { s.fase = 'turno'; s.i = 0 }
        } else if (s.fase === 'bien' && s.ft <= 0) add();
        else if (s.fase === 'error' && s.ft <= 0) mostrar();
        if (s.on >= 0) s.lit[s.on] = 1;
        PJ.hud(`${s.mejor} pasos`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0 && s.fase !== 'muestra') { s.done = 1; PJ.terminar(s.mejor) }
        else if (s.t <= -6) { s.done = 1; PJ.terminar(s.mejor) }
      };
      const toca = k => {
        if (s.fase !== 'turno' || s.done) return;
        s.toco = 1; s.lit[k] = 1; s.press[k] = 1; xilo(B[k].f, .3);
        const b = B[k];
        if (k === s.seq[s.i]) {
          s.i++; chispas(s, b.x + BW / 2, b.y + BH / 2, [b.col, '#fff', '#ffd23c'], 8, 180);
          if (s.i === s.seq.length) {
            s.mejor = Math.max(s.mejor, s.seq.length); PJ.reac(s, 'celebra', 1.1); setTimeout(PJ.bien, 250); setTimeout(() => PJ.sfx('destello'), 450);
            PJ.flota(s, 160, 250, '¡Bien!', COL.verde); chispas(s, 160, 300, ['#ffd23c', '#ff8ab3', '#5cc8ff', '#fff'], 20, 280);
            s.fase = 'bien'; s.ft = 1.1;
          }
        } else {
          s.fase = 'error'; s.ft = 1.8; s.malK = s.seq[s.i]; s.lit[s.malK] = 1;
          PJ.sfx('uhoh'); PJ.reac(s, 'auch', 1); PJ.flota(s, 160, 250, '¡Otra vez!', COL.naranja);
        }
      };
      function tile(k, t) {
        const b = B[k];
        let glow = s.lit[k];
        if (s.fase === 'error' && k === s.malK) glow = Math.max(glow, .5 + .5 * Math.sin(t * 14));
        c.save(); c.translate(b.x + BW / 2, b.y + BH / 2);
        const sc = 1 + .06 * glow - .06 * s.press[k]; c.scale(sc, sc);
        rr(-BW / 2 + 3, -BH / 2 + 9, BW, BH, 34, 'rgba(120,30,70,.25)');
        if (glow > 0) { c.shadowColor = b.col; c.shadowBlur = 50 * glow }
        const g = c.createLinearGradient(0, -BH / 2, 0, BH / 2);
        g.addColorStop(0, aclarar(b.col, .8 - .45 * glow)); g.addColorStop(1, aclarar(b.col, .55 - .4 * glow));
        rr(-BW / 2, -BH / 2, BW, BH, 34, g); c.shadowBlur = 0;
        c.globalAlpha = .45; rr(-BW / 2 + 14, -BH / 2 + 8, BW - 28, BH * .25, 18, '#fff'); c.globalAlpha = 1;
        c.strokeStyle = aclarar(b.col, -.2); c.lineWidth = 6; c.beginPath(); c.roundRect(-BW / 2, -BH / 2, BW, BH, 34); c.stroke();
        const bail = glow * Math.sin(t * 14) * .12;
        if (b.tipo == 'cupcake') { c.save(); c.rotate(bail); cupcake(0, 10, b.col, 1.45 + .15 * glow); c.restore() }
        else dulce(0, b.tipo == 'chupeta' ? -18 : 0, b.tipo, b.col, (b.tipo == 'chupeta' ? 44 : 52) + 8 * glow, bail);
        if (glow > .6) for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; texto('♪', Math.cos(a) * 80, -40 + Math.sin(a) * 30 - (t * 40 % 30), 26, aclarar(b.col, -.3)) }
        c.restore();
      }
      s.dib = t => {
        fondo(300, t, { sinDulces: true, solX: 90 });
        rr(312, 34, 482, 416, 36, '#ffffffa0');
        for (let k = 0; k < 4; k++) tile(k, t);
        PJ.pacoReac(s, 160, 470, 130, t, 'quieto');
        let msg = '¡Mira!', col = COL.caramelo;
        if (s.fase === 'muestra') msg = '👀 Mira…';
        else if (s.fase === 'turno') { msg = '¡Tu turno!'; col = COL.verde }
        else if (s.fase === 'bien') { msg = '¡Muy bien!'; col = COL.verde }
        else if (s.fase === 'error') { msg = '¡Otra vez!'; col = COL.naranja }
        texto(msg, 160, 110, s.fase === 'turno' ? Math.round(34 * (1 + .05 * Math.sin(t * 6))) : 32, col);
        partes(s);
        if (!s.toco && s.fase === 'turno') { const b = B[s.seq[s.i]]; PJ.mano(b.x + BW / 2, b.y + BH / 2, t) }
        PJ.barra(s.t / T);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      s.ptr = (x, y, down) => {
        if (!down) return;
        for (let k = 0; k < 4; k++) { const b = B[k]; if (x >= b.x - 8 && x <= b.x + BW + 8 && y >= b.y - 8 && y <= b.y + BH + 8) { toca(k); return } }
      };
      s.tecla = k => { const m = { '1': 0, '2': 1, '3': 2, '4': 3 }; if (k in m) toca(m[k]) };
      return s;
    }
  });

  /* =====================================================================
     4. Helado altísimo
     ===================================================================== */
  const SABH = ['#ffb3c6', '#8a5a34', '#fff3cf', '#a8ecd0', '#c9a6f2', '#ffcf6a'];
  function bolaHelado(x, y, col, r = 30) {
    sombra(x, y + r * .7, r * .8, .08);
    bola(x, y, r, aclarar(col, .45), aclarar(col, -.15));
    c.fillStyle = aclarar(col, -.05);
    c.beginPath(); c.moveTo(x - r, y + 2);
    for (let i = 0; i <= 6; i++) { const xx = x - r + i * r / 3, d = i % 2 ? 10 + (i * 5) % 7 : 4; c.quadraticCurveTo(xx - r / 6, y + d + 6, xx, y + 4) }
    c.lineTo(x + r, y); c.closePath(); c.fill();
    c.globalAlpha = .5; el(x - r * .35, y - r * .4, r * .25, r * .15, '#fff'); c.globalAlpha = 1;
  }
  function cereza(x, y) { c.strokeStyle = '#3f8f33'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - 10); c.quadraticCurveTo(x + 6, y - 26, x + 14, y - 30); c.stroke(); bola(x, y, 13, '#ff7a8a', '#c8102e') }
  function cono(x, y) {   // (x,y) = borde de arriba
    const g = c.createLinearGradient(x - 30, 0, x + 30, 0); g.addColorStop(0, '#e9a85a'); g.addColorStop(1, '#c47a30');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x + 30, y); c.lineTo(x, y + 70); c.closePath(); c.fill();
    c.save(); c.clip(); c.strokeStyle = '#9a5a20'; c.lineWidth = 2;
    for (let k = -60; k < 60; k += 14) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + k + 50, y + 70); c.stroke(); c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + k - 50, y + 70); c.stroke() }
    c.restore(); rr(x - 33, y - 5, 66, 10, 5, '#f0b86a');
  }
  PJ.registrar({
    id: 'helado', nom: 'Helado altísimo', zona: ZONA, uni: 'bolas', meta: [8, 18, 30],
    txt: 'Mueve a Paco con el dedo y atrapa las bolas de helado con el cono. ¡Haz el helado más alto del mundo!',
    ayuda: 'Arrastra el dedo para mover a Paco',
    crear() {
      const SUELO = H - 30, PH = 110, T = 40, SH = 30, MAX = 7;
      const s = { px: W / 2, tx: W / 2, vx: 0, face: 0, ang: 0, va: 0, pila: [], it: [], t: T, pts: 0, sp: .6, e: 0, fx: [], parts: [], toco: 0, comidos: 0, splat: [], vuelan: [] };
      const conoY = () => SUELO - PH * 1.02 - 66;
      s.ptr = x => { s.tx = x; s.toco = 1 };
      s.up = dt => {
        if (s.acabo) return;
        s.e += dt; s.t -= dt;
        const k = (PJ.teclas.ArrowRight ? 1 : 0) - (PJ.teclas.ArrowLeft ? 1 : 0); if (k) { s.tx = s.px + k * 60; s.toco = 1 }
        const d = s.tx - s.px, mv = Math.sign(d) * Math.min(Math.abs(d), 560 * dt); s.px = clamp(s.px + mv, 60, W - 60);
        s.vx = dt ? mv / dt : 0; s.face += (clamp(s.vx / 560, -1, 1) * .7 - s.face) * Math.min(1, dt * 10);
        // tambaleo de la torre: resorte que reacciona al movimiento
        s.va += (-s.ang * 40 - s.va * 5 - s.vx * .004 * (1 + s.pila.length * .25)) * dt; s.ang = clamp(s.ang + s.va * dt, -.35, .35);
        s.sp -= dt;
        if (s.sp <= 0) {
          s.sp = Math.max(.6, 1 - s.e * .01) * rnd(.8, 1.2);
          s.it.push({ x: rnd(70, W - 70), y: -30, k: Math.random() < .14 ? 'cereza' : 'bola', col: pick(SABH), v: rnd(110, 150) + s.e * 2 });
        }
        const n = s.pila.length, cy = conoY(), h = n * SH + 6;
        const topX = s.px + Math.sin(s.ang) * h, topY = cy - Math.cos(s.ang) * h;
        for (const i of s.it) {
          const y0 = i.y; i.y += i.v * dt;
          if (y0 < topY + 14 && i.y >= topY - 18 && Math.abs(i.x - topX) < 52) {
            i.ok = 1; const v = i.k == 'cereza' ? 2 : 1; s.pts += v;
            s.pila.push({ col: i.col, k: i.k, dx: clamp(i.x - topX, -12, 12) });
            s.va += (i.x - topX) * .02;
            /* boing que sube con cada bola; la cereza brilla */
            { const f = 300 * Math.pow(2, Math.min(n, 10) / 8); PJ.tono(f * .7, f * 1.4, .1, 'triangle', .14); PJ.tono(f * 1.4, f * 1.1, .14, 'sine', .08, .08) }
            if (i.k == 'cereza') setTimeout(() => sx('destello'), 90);
            PJ.flota(s, topX, topY - 40, '+' + v, COL.verde);
            chispas(s, topX, topY, [i.k == 'cereza' ? '#ff7a8a' : i.col, '#fff', '#ffd23c'], 12, 200);
            if (s.pila.length >= MAX) {
              s.comidos++; PJ.reac(s, 'celebra', 1.3); PJ.sfx('mordisco'); setTimeout(() => PJ.sfx('fiesta'), 300); PJ.flota(s, s.px, topY - 70, '¡Ñam! ¡Helado gigante!', COL.naranja);
              chispas(s, s.px, cy - 100, ['#ffd23c', '#ff8ab3', '#5cc8ff', '#fff', '#7ad36a'], 30, 340);
              s.vuelan.push({ pila: s.pila, x: s.px, y: cy, u: 0 }); s.pila = []; s.ang = 0; s.va = 0;
            }
          }
        }
        for (const i of s.it) if (!i.ok && i.y > SUELO - 10) { i.ok = 1; PJ.ruido(.12, 500, .12, 0, 'lowpass'); s.splat.push({ x: i.x, col: i.k == 'cereza' ? '#c8102e' : i.col, t: 1.2 }) }
        s.it = s.it.filter(i => !i.ok);
        for (const p of s.splat) p.t -= dt; s.splat = s.splat.filter(p => p.t > 0);
        for (const v of s.vuelan) v.u += dt * 1.5; s.vuelan = s.vuelan.filter(v => v.u < 1);
        PJ.hud(`${s.pts} bolas`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) { s.acabo = 1; PJ.terminar(s.pts) }
      };
      function torreHelado(x, y, pila, ang, k = 1) {
        c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k);
        cono(0, 0);
        pila.forEach((b, j) => { const yy = -12 - j * SH; b.k == 'cereza' ? cereza(b.dx, yy + 4) : bolaHelado(b.dx, yy, b.col) });
        c.restore();
      }
      s.dib = t => {
        fondo(SUELO - 70, t);
        for (const p of s.splat) { c.globalAlpha = clamp(p.t, 0, 1); el(p.x, SUELO + 4, 30, 8, p.col); el(p.x - 14, SUELO + 2, 8, 5, p.col); c.globalAlpha = 1 }
        for (const i of s.it) {
          sombra(i.x, SUELO + 6, 12 * (.4 + i.y / H), .1);
          i.k == 'cereza' ? cereza(i.x, i.y) : bolaHelado(i.x, i.y, i.col);
        }
        for (const v of s.vuelan) { c.globalAlpha = 1 - v.u; torreHelado(v.x, v.y - v.u * 160, v.pila, 0, 1 - v.u * .5); c.globalAlpha = 1 }
        const r = s._reac && s._reac.t > 0 ? (s._reac.t -= s._dt, s._reac.st) : null;
        PJ.paco(s.px, SUELO, PH, { st: r || 'arriba', t, face: s.face });
        torreHelado(s.px, conoY(), s.pila, s.ang);
        for (let i = 0; i < s.comidos && i < 8; i++) { c.save(); c.translate(30 + i * 34, 60); c.scale(.4, .4); cono(0, 0); bolaHelado(0, -12, SABH[i % SABH.length]); c.restore() }
        partes(s);
        if (!s.toco) PJ.mano(s.px, SUELO - 30, t, 120, 0);
        PJ.barra(s.t / T);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });
})();
