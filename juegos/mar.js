/* Juegos Paco · Mundo 2: Fondo del mar (niños de 3 a 6 años).
   Pesca submarina, ¿Cuál es igual?, Cuenta los peces y Cofres del tesoro.
   Mismas reglas que bosque.js: se entiende sin leer (mano guía), fallar no quita puntos, 1★ muy fácil.
   Se carga después de bodega.js y tienda.js: estos registros reemplazan las versiones viejas con el mismo id. */
(function () {
  const { W, H, c, clamp, rnd, pick, mezclar, COL, el, rr, bola, aclarar, texto, sombra } = PJ;
  const TAU = Math.PI * 2;
  const ZONA = 'Fondo del mar';
  const COLS = [COL.rojo, COL.azul, COL.verde, COL.amarillo, COL.rosa, COL.lila, COL.naranja];

  /* ---------- Escenario del mar ---------- */
  /* Fondo marino. sup = y de la superficie (0 = todo bajo el agua). */
  function fondo(t, sup = 0) {
    if (sup > 0) { PJ.cielo(sup, '#8fd6ff', '#e6f7ff'); PJ.sol(690, 50, 30); PJ.nubeC(160 + (t * 6) % 900 - 100, 44, .8) }
    const g = c.createLinearGradient(0, sup, 0, H); g.addColorStop(0, '#5cc4ee'); g.addColorStop(.5, '#2d8fcc'); g.addColorStop(1, '#17588f');
    c.fillStyle = g; c.fillRect(0, sup, W, H - sup);
    if (sup > 0) { c.globalAlpha = .5; c.strokeStyle = '#e6fbff'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= W; x += 10) c.lineTo(x, sup + Math.sin(x * .05 + t * 3) * 3); c.stroke(); c.globalAlpha = 1 }
    // rayos de luz
    c.globalAlpha = .08; c.fillStyle = '#fff';
    for (let k = 0; k < 5; k++) { const x = 80 + k * 170 + Math.sin(t * .4 + k) * 25; c.beginPath(); c.moveTo(x, sup); c.lineTo(x + 60, sup); c.lineTo(x - 10, H); c.lineTo(x - 90, H); c.fill() }
    c.globalAlpha = 1;
    // arena
    const ar = c.createLinearGradient(0, H - 60, 0, H); ar.addColorStop(0, '#f4dca0'); ar.addColorStop(1, '#d9b66e');
    c.fillStyle = ar; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 20) c.lineTo(x, H - 44 - Math.sin(x * .013) * 10); c.lineTo(W, H); c.fill();
    // algas y corales
    for (let k = 0; k < 8; k++) alga(30 + k * 105 + (k % 2) * 30, H - 40, 60 + (k * 37) % 60, t, k % 2 ? '#3fae6a' : '#2f8a55');
    coral(150, H - 36, '#ff7a8a'); coral(640, H - 40, '#ffb347'); coral(420, H - 30, '#b08cff');
    // burbujas que suben
    for (let k = 0; k < 14; k++) { const x = (k * 61 + 20) % W + Math.sin(t * 2 + k) * 6, y = H - ((t * (30 + k * 3) + k * 70) % (H - sup)); c.globalAlpha = .45; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 3 + k % 4, 0, TAU); c.stroke(); c.globalAlpha = 1 }
  }
  function alga(x, y, h, t, col) {
    c.strokeStyle = col; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y);
    for (let k = 1; k <= 4; k++) c.lineTo(x + Math.sin(t * 1.6 + k + x) * 8 * k / 2, y - h * k / 4); c.stroke();
  }
  function coral(x, y, col) {
    c.strokeStyle = col; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 40); c.moveTo(x, y - 18); c.lineTo(x - 16, y - 36); c.moveTo(x, y - 24); c.lineTo(x + 14, y - 46); c.stroke();
  }
  function ojos(x, y, s = 1, sep = 8) { for (const d of [-1, 1]) { el(x + d * sep * s, y, 5 * s, 5.5 * s, '#fff'); el(x + d * sep * s + s, y + s, 2.6 * s, 2.8 * s, '#1d1d1b'); el(x + d * sep * s, y - 1.5 * s, 1 * s, 1 * s, '#fff') } }
  /* Criaturas del mar, centradas en x,y. s = escala (1 ≈ 60 px). dir = 1 mira a la derecha. */
  function criatura(tipo, x, y, s, col, t = 0, dir = 1) {
    c.save(); c.translate(x, y); c.scale(s * dir, s);
    if (tipo == 'pez') {
      c.fillStyle = aclarar(col, -.2); c.beginPath(); c.moveTo(-18, 0); c.lineTo(-34, -14 + Math.sin(t * 8) * 3); c.lineTo(-34, 14 + Math.sin(t * 8) * 3); c.closePath(); c.fill();
      bola(0, 0, 24, aclarar(col, .45), col); c.save(); c.scale(1, .8); c.restore();
      c.fillStyle = aclarar(col, -.2); c.beginPath(); c.moveTo(-4, -16); c.quadraticCurveTo(4, -32, 12, -18); c.fill();
      el(12, -4, 6, 6.5, '#fff'); el(13.5, -3, 3, 3.4, '#1d1d1b'); el(12, -5.5, 1.2, 1.2, '#fff');
      c.globalAlpha = .3; for (const a of [-6, 2]) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(a, 0, 14, -.8, .8); c.stroke() } c.globalAlpha = 1;
    } else if (tipo == 'pulpo') {
      c.strokeStyle = col; c.lineWidth = 8; c.lineCap = 'round';
      for (let k = 0; k < 6; k++) { const bx = -20 + k * 8; c.beginPath(); c.moveTo(bx, 4); c.quadraticCurveTo(bx + Math.sin(t * 4 + k) * 8, 22, bx + (k - 2.5) * 5, 34); c.stroke() }
      bola(0, -8, 24, aclarar(col, .45), col); ojos(0, -8, 1.1, 8);
      el(-16, 2, 4, 3, '#ff9fb5'); el(16, 2, 4, 3, '#ff9fb5');
    } else if (tipo == 'estrella') {
      c.rotate(Math.sin(t * 2) * .08);
      c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 30; c.lineTo(Math.cos(a) * r, Math.sin(a) * r) } c.closePath(); c.fill();
      c.strokeStyle = aclarar(col, -.3); c.lineWidth = 2.5; c.stroke();
      for (const [a, b] of [[-14, -4], [14, -4], [0, 14], [-8, 12], [8, 12]]) el(a * .9, b * .9, 2, 2, aclarar(col, .5));
      ojos(0, -3, .9, 6);
    } else if (tipo == 'tortuga') {
      for (const [a, b] of [[-20, -14], [20, -14], [-20, 16], [20, 16]]) el(a, b, 10, 6, '#7ac255');
      el(30, -2, 11, 10, '#7ac255'); el(34, -5, 2.6, 2.8, '#1d1d1b');
      bola(0, 0, 26, aclarar(col, .35), aclarar(col, -.15));
      c.strokeStyle = aclarar(col, -.35); c.lineWidth = 2.5;
      c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.lineTo(Math.cos(a) * 10, Math.sin(a) * 10) } c.closePath(); c.stroke();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.beginPath(); c.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); c.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); c.stroke() }
    } else if (tipo == 'cangrejo') {
      c.strokeStyle = aclarar(col, -.2); c.lineWidth = 4; c.lineCap = 'round';
      for (const d of [-1, 1]) for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(d * 14, 4 + k * 5); c.lineTo(d * 30, 12 + k * 6); c.stroke() }
      for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 18, -4); c.lineTo(d * 30, -18); c.stroke(); bola(d * 32, -24, 10, aclarar(col, .4), col); c.fillStyle = aclarar(col, .8); c.beginPath(); c.moveTo(d * 32, -24); c.lineTo(d * 44, -30); c.lineTo(d * 40, -20); c.fill() }
      bola(0, 4, 22, aclarar(col, .45), col);
      for (const d of [-1, 1]) { rr(d * 7 - 1.5, -26, 3, 14, 2, aclarar(col, -.2)) }
      ojos(0, -26, .8, 9);
    } else if (tipo == 'medusa') {
      c.strokeStyle = aclarar(col, .3); c.lineWidth = 3.5; c.lineCap = 'round';
      for (let k = 0; k < 5; k++) { const bx = -16 + k * 8; c.beginPath(); c.moveTo(bx, 0); c.quadraticCurveTo(bx + Math.sin(t * 3 + k) * 8, 18, bx, 36); c.stroke() }
      c.globalAlpha = .9; c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 26, 24, 0, Math.PI, 0); c.quadraticCurveTo(0, 8, -26, 0); c.fill(); c.globalAlpha = 1;
      el(-9, -12, 6, 4, '#fff8'); ojos(0, -6, .8, 8);
    }
    c.restore();
  }
  const NOMBRES = { pez: 'pez', pulpo: 'pulpo', estrella: 'estrella', tortuga: 'tortuga', cangrejo: 'cangrejo', medusa: 'medusa' };
  const TIPOS = Object.keys(NOMBRES);
  /* Partículas */
  function chispas(s, x, y, cols, n = 14, vel = 240) {
    s.parts = s.parts || [];
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(vel * .4, vel); s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: rnd(3, 7), col: pick(cols), t: rnd(.45, .85), t0: .85 }) }
  }
  function partes(s) {
    const dt = s._dt || .016; if (!s.parts) return;
    for (const p of s.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; c.globalAlpha = clamp(p.t / p.t0, 0, 1); el(p.x, p.y, p.r, p.r, p.col) }
    c.globalAlpha = 1; s.parts = s.parts.filter(p => p.t > 0);
  }
  /* Botón redondo grande con número y puntitos para contar */
  function botonNum(x, y, r, n, col, puntos = true) {
    sombra(x, y + r + 4, r * .8, .25);
    bola(x, y, r, aclarar(col, .45), aclarar(col, -.1));
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r - 3, 0, TAU); c.stroke();
    texto(String(n), x, y - (puntos ? 8 : 0), r * .9, '#fff', 'center', aclarar(col, -.35));
    if (puntos) { const w = Math.min(n, 8); for (let k = 0; k < w; k++) el(x + (k - (w - 1) / 2) * 9, y + r * .55, 3.2, 3.2, '#fff') }
  }
  function perla(x, y, r = 12) { bola(x, y, r, '#ffffff', '#d9cfe6'); el(x - r * .35, y - r * .35, r * .25, r * .25, '#fff') }
  function moneda(x, y, r = 14) { bola(x, y, r, '#fff2a0', '#e0a800'); c.strokeStyle = '#b98200'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * .65, 0, TAU); c.stroke() }
  function cofre(x, y, w, abierto, col = '#a0662f', t = 0, brillo = 0) {
    const h = w * .62;
    sombra(x, y + 4, w * .55, .3);
    if (brillo > 0) { c.globalAlpha = .35 + .25 * Math.sin(t * 8); el(x, y - h * .5, w * .85, h * .9, '#fff6a0'); c.globalAlpha = 1 }
    const g = c.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, aclarar(col, .2)); g.addColorStop(1, aclarar(col, -.25));
    rr(x - w / 2, y - h * .62, w, h * .62, 8, g);
    rr(x - w / 2, y - h * .62, w, 7, 3, '#e0b040'); rr(x - w / 2 + 10, y - h * .62, 8, h * .62, 2, '#e0b040'); rr(x + w / 2 - 18, y - h * .62, 8, h * .62, 2, '#e0b040');
    if (abierto) {
      c.fillStyle = '#3a2410'; c.beginPath(); c.ellipse(x, y - h * .62, w / 2 - 4, 9, 0, 0, TAU); c.fill();
      c.save(); c.translate(x, y - h * .62); c.fillStyle = aclarar(col, .05);
      c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2 + 6, -h * .55); c.lineTo(w / 2 - 6, -h * .55); c.lineTo(w / 2, 0); c.closePath(); c.fill();
      rr(-w / 2 + 6, -h * .55, w - 12, 6, 3, '#e0b040'); c.restore();
    } else {
      c.fillStyle = aclarar(col, .1); c.beginPath(); c.moveTo(x - w / 2, y - h * .62); c.quadraticCurveTo(x, y - h * 1.15, x + w / 2, y - h * .62); c.closePath(); c.fill();
      c.strokeStyle = '#e0b040'; c.lineWidth = 6; c.beginPath(); c.moveTo(x - w / 2 + 4, y - h * .64); c.quadraticCurveTo(x, y - h * 1.12, x + w / 2 - 4, y - h * .64); c.stroke();
      rr(x - 9, y - h * .72, 18, 20, 4, '#e0b040'); el(x, y - h * .6, 3, 4, '#6e4426');
    }
  }

  /* =====================================================================
     1. Pesca submarina: toca un pez y el anzuelo va hasta allá
     ===================================================================== */
  PJ.registrar({
    id: 'pesca', nom: 'Pesca submarina', zona: ZONA, uni: 'puntos', meta: [8, 25, 50],
    txt: 'Paco pesca desde su bote. Toca un pez y el anzuelo baja a atraparlo. ¡Las estrellas y los tesoros valen más!',
    ayuda: 'Toca un pez para pescarlo',
    crear() {
      const SUP = 120, T = 45;
      const s = { t: T, pts: 0, it: [], sp: 0, bx: 300, est: 'listo', hx: 0, hy: 0, ox: 0, oy: 0, k: 0, presa: null, fx: [], parts: [], toco: 0, reloj: 0 };
      const punta = () => ({ x: s.bx + 70, y: SUP - 70 });
      function nuevo(primero) {
        const r = Math.random();
        const tipo = r < .1 ? 'estrella' : r < .18 ? 'tesoro' : r < .28 ? 'medusa' : r < .42 ? 'dorado' : 'pez';
        const dir = Math.random() < .5 ? 1 : -1;
        const vel = tipo == 'dorado' ? rnd(90, 130) : tipo == 'pez' ? rnd(40, 75) : rnd(18, 35);
        s.it.push({ tipo, dir, vel, x: primero ? rnd(80, 720) : dir > 0 ? -50 : W + 50, y0: tipo == 'tesoro' ? rnd(400, 420) : rnd(190, 400), ph: rnd(0, 6), col: pick(COLS) });
      }
      for (let k = 0; k < 6; k++) nuevo(true);
      s.ptr = (x, y, down) => {
        if (!down || s.est != 'listo' || y < SUP - 20) return;
        /* ayuda para dedos pequeños: el anzuelo persigue al pez más cercano al toque (hasta 140 px) */
        let obj = null, dm = 140; for (const i of s.it) { const d = Math.hypot(i.x - x, i.y - y); if (d < dm) { dm = d; obj = i } }
        s.obj = obj; s.toco = 1; const p = punta(); s.est = 'baja'; s.ox = p.x; s.oy = p.y; s.hx = obj ? obj.x : x; s.hy = obj ? obj.y : Math.max(y, SUP + 30); s.k = 0; PJ.sfx('whoosh'); PJ.sfx('agua');
      };
      s.up = dt => {
        s.t -= dt; s.reloj += dt; s.bx = 300 + Math.sin(s.reloj * .5) * 12;
        for (const i of s.it) { i.x += i.dir * i.vel * dt; i.y = i.y0 + Math.sin(s.reloj * 2 + i.ph) * 8 }
        s.it = s.it.filter(i => i.x > -90 && i.x < W + 90);
        s.sp -= dt; if (s.it.length < 8 && s.sp <= 0) { nuevo(false); s.sp = rnd(.4, .9) }
        if (s.est == 'baja') {
          if (s.obj && s.it.includes(s.obj)) { s.hx = s.obj.x; s.hy = s.obj.y }  // sigue al pez escogido
          s.k = Math.min(1, s.k + dt * 2.6);
          const hx = s.ox + (s.hx - s.ox) * s.k, hy = s.oy + (s.hy - s.oy) * s.k;
          for (const i of s.it) if (Math.hypot(i.x - hx, i.y - hy) < (i === s.obj ? 70 : 52)) { s.presa = i; break }
          if (s.presa) { s.it.splice(s.it.indexOf(s.presa), 1); s.hx = hx; s.hy = hy; s.est = 'sube'; PJ.sfx('burbuja') }
          else if (s.k >= 1) { s.est = 'sube'; PJ.tono(500, 300, .15, 'sine', .08) }
        } else if (s.est == 'sube') {
          s.k = Math.max(0, s.k - dt * (s.presa ? 1.8 : 3.2));
          if (s.k <= 0) {
            const p = s.presa; s.presa = null; s.est = 'listo';
            if (p) {
              const P = punta();
              if (p.tipo == 'medusa') { PJ.reac(s, 'auch', .7); PJ.sfx('boing'); PJ.sfx('uhoh'); PJ.flota(s, P.x, P.y - 20, '¡Cosquillas!', COL.naranja); chispas(s, P.x, P.y, ['#ffb3ff', '#fff'], 10, 160) }
              else {
                const v = p.tipo == 'pez' ? 1 : p.tipo == 'dorado' ? 2 : 3; s.pts += v;
                PJ.sfx('agua'); PJ.bien(); if (v == 2) PJ.sfx('moneda'); if (v == 3) PJ.sfx('destello'); PJ.reac(s, 'celebra', .9); PJ.flota(s, P.x, P.y - 20, '+' + v, v > 1 ? COL.naranja : COL.verde);
                chispas(s, P.x, P.y, v > 2 ? ['#ffe27a', '#f5c13a', '#fff'] : [p.col || COL.amarillo, '#fff', '#5cc8ff'], 16, 220);
              }
            }
          }
        }
        PJ.hud(`${s.pts} puntos`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) PJ.terminar(s.pts);
      };
      function dibItem(i, x, y, t) {
        if (i.tipo == 'pez') criatura('pez', x, y, 1, i.col, t + i.ph, i.dir);
        else if (i.tipo == 'dorado') { c.globalAlpha = .3; el(x, y, 36, 30, '#fff6a0'); c.globalAlpha = 1; criatura('pez', x, y, .85, '#ffc62e', t * 2 + i.ph, i.dir) }
        else if (i.tipo == 'medusa') criatura('medusa', x, y, .9, '#d98cff', t + i.ph);
        else if (i.tipo == 'estrella') { c.globalAlpha = .35 + .2 * Math.sin(t * 5 + i.ph); el(x, y, 34, 34, '#fff7a8'); c.globalAlpha = 1; criatura('estrella', x, y, .9, COL.amarillo, t) }
        else { cofre(x, y + 18, 56, true, '#a0662f', t, 1); moneda(x - 8, y - 12, 9); perla(x + 10, y - 10, 7) }
      }
      s.dib = t => {
        fondo(t, SUP);
        for (const i of s.it) dibItem(i, i.x, i.y, t);
        // bote y Paco
        const P = punta(), by = SUP + Math.sin(s.reloj * 1.4) * 3;
        PJ.pacoReac(s, s.bx - 10, by - 6, 95, t, 'quieto');
        c.fillStyle = '#d94a4a'; c.beginPath(); c.moveTo(s.bx - 80, by - 18); c.lineTo(s.bx + 86, by - 24); c.quadraticCurveTo(s.bx + 66, by + 12, s.bx + 46, by + 14); c.lineTo(s.bx - 60, by + 14); c.closePath(); c.fill();
        rr(s.bx - 78, by - 8, 160, 8, 3, '#f5c13a');
        c.strokeStyle = '#7a4a26'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(s.bx + 14, by - 40); c.lineTo(P.x, P.y); c.stroke();
        // hilo y anzuelo
        let hx = P.x, hy = P.y + 40;
        if (s.est != 'listo') { hx = s.ox + (s.hx - s.ox) * s.k; hy = s.oy + (s.hy - s.oy) * s.k }
        c.strokeStyle = '#ffffffd0'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(P.x, P.y); c.lineTo(hx, hy); c.stroke();
        if (s.presa) { c.save(); c.translate(hx, hy + 20); c.rotate(Math.sin(t * 14) * .2); dibItem(s.presa, 0, 0, t); c.restore() }
        c.strokeStyle = '#c9ced4'; c.lineWidth = 3; c.beginPath(); c.moveTo(hx, hy - 6); c.lineTo(hx, hy + 4); c.arc(hx - 5, hy + 4, 5, 0, Math.PI * .9); c.stroke();
        el(hx, hy - 10, 5, 6, '#e84f4f');
        partes(s);
        if (!s.toco) { const i = s.it.find(i => i.tipo == 'pez' && i.x > 120 && i.x < 680) || s.it[0]; if (i) PJ.mano(i.x, i.y + 10, t) }
        PJ.barra(s.t / T);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     2. ¿Cuál es igual? (8 rondas; al principio el modelo se queda a la vista)
     ===================================================================== */
  PJ.registrar({
    id: 'igual', nom: '¿Cuál es igual?', zona: ZONA, uni: 'aciertos', meta: [3, 5, 7],
    txt: 'Mira el animalito de arriba y toca el que es igualito. Después se esconde en una burbuja: ¡mira bien!',
    ayuda: 'Toca el que es igual',
    crear() {
      const N = 8, CY = 360;
      const s = { r: 0, ac: 0, res: [], fase: 'elige', ft: 0, obj: null, ops: [], ok: 0, sel: -1, done: 0, fx: [], parts: [], toco: 0 };
      function ronda() {
        const r = s.r, nops = r < 3 ? 2 : 3;
        const obj = { tipo: pick(TIPOS), col: pick(COLS) };
        const ops = [obj], claves = new Set([obj.tipo + obj.col]);
        let tries = 0;
        while (ops.length < nops && tries++ < 200) {
          // primeras rondas: otro animal (fácil); después: mismo animal de otro color
          const o = r < 3 || Math.random() < .3 ? { tipo: pick(TIPOS.filter(x => x != obj.tipo)), col: Math.random() < .5 ? obj.col : pick(COLS) } : { tipo: obj.tipo, col: pick(COLS.filter(x => x != obj.col)) };
          if (!claves.has(o.tipo + o.col)) { claves.add(o.tipo + o.col); ops.push(o) }
        }
        s.obj = obj; s.ops = mezclar(ops); s.ok = s.ops.indexOf(obj); s.sel = -1;
        s.oculto = r >= 4; s.fase = s.oculto ? 'mira' : 'elige'; s.ft = s.oculto ? 2.8 : 0;
        if (r > 0) PJ.sfx('agua');
      }
      ronda();
      const xs = () => s.ops.length == 2 ? [270, 530] : [170, 400, 630];
      const CW = 190, CH = 190;
      function elegir(i) {
        if (s.fase != 'elige') return;
        s.toco = 1; s.sel = i; const ok = i == s.ok; s.res.push(ok);
        if (ok) { s.ac++; PJ.bien(); PJ.sfx('burbuja'); PJ.reac(s, 'celebra', 1.2); PJ.flota(s, xs()[i], CY - 110, '+1', COL.verde); chispas(s, xs()[i], CY, [s.obj.col, '#fff', '#ffe27a'], 20, 260) }
        else { PJ.mal(); PJ.reac(s, 'auch', .7); PJ.flota(s, xs()[i], CY - 110, '¡Casi!', COL.naranja) }
        s.fase = 'resp'; s.ft = 1.5;
      }
      s.up = dt => {
        if (s.done) return;
        s.ft -= dt;
        if (s.fase == 'mira' && s.ft <= 0) { s.fase = 'elige'; PJ.sfx('pop'); PJ.sfx('burbuja') }
        else if (s.fase == 'resp' && s.ft <= 0) { s.r++; if (s.r >= N) { s.done = 1; PJ.terminar(s.ac); return } ronda() }
        PJ.hud(`${s.ac} aciertos`, `${Math.min(s.r + 1, N)} de ${N}`);
      };
      s.dib = t => {
        fondo(t);
        // modelo arriba, dentro de una burbuja
        const mx = 470, my = 120;
        c.globalAlpha = .35; el(mx, my, 78, 78, '#e6f7ff'); c.globalAlpha = 1;
        c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(mx, my, 78, 0, TAU); c.stroke(); el(mx - 34, my - 40, 12, 8, '#ffffffb0');
        if (s.fase == 'mira' || !s.oculto || s.fase == 'resp') criatura(s.obj.tipo, mx, my, 1.4, s.obj.col, t);
        else texto('?', mx, my + 4, 80, '#fff', 'center', '#2d8fcc');
        if (s.fase == 'mira') { const f = clamp(s.ft / 2.8, 0, 1); c.strokeStyle = COL.amarillo; c.lineWidth = 8; c.beginPath(); c.arc(mx, my, 86, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.stroke() }
        bola(220, 262, 58, '#b9c4cc', '#6d7a86'); el(220, 234, 52, 12, '#3fae6a');   // roca con musgo donde se para Paco
        PJ.pacoReac(s, 220, 238, 100, t, s.fase == 'mira' ? 'saludo' : 'quieto');
        // rondas
        for (let k = 0; k < N; k++) { const x = 620 + k * 20, y = 40; el(x, y, 7, 7, k < s.res.length ? (s.res[k] ? COL.verde : '#ffffff80') : '#ffffff40') }
        if (s.fase != 'mira') {
          const X = xs();
          s.ops.forEach((o, i) => {
            const x = X[i], bob = s.fase == 'elige' ? Math.sin(t * 2 + i) * 4 : 0;
            sombra(x, CY + CH / 2 + 8, CW * .4, .25);
            let borde = '#ffffff', gr = 5;
            if (s.fase == 'resp') { if (i == s.ok) { borde = COL.verde; gr = 10 } else if (i == s.sel) { borde = COL.naranja; gr = 8 } }
            const g = c.createLinearGradient(0, CY - CH / 2, 0, CY + CH / 2); g.addColorStop(0, '#f0fbff'); g.addColorStop(1, '#bfe6f7');
            rr(x - CW / 2, CY - CH / 2 + bob, CW, CH, 30, g);
            c.strokeStyle = borde; c.lineWidth = gr; c.beginPath(); c.roundRect(x - CW / 2, CY - CH / 2 + bob, CW, CH, 30); c.stroke();
            criatura(o.tipo, x, CY + bob, 1.8, o.col, t);
          });
        }
        partes(s);
        if (!s.toco && s.fase == 'elige') PJ.mano(xs()[s.ok], CY + 30, t);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      s.ptr = (x, y, down) => {
        if (!down || s.fase != 'elige') return;
        const X = xs(); for (let i = 0; i < X.length; i++) if (Math.abs(x - X[i]) <= CW / 2 + 10 && Math.abs(y - CY) <= CH / 2 + 10) { elegir(i); return }
      };
      s.tecla = k => { const i = '123'.indexOf(k); if (i >= 0 && i < s.ops.length) elegir(i) };
      return s;
    }
  });

  /* =====================================================================
     3. Cuenta los peces (8 rondas; tocar cada pez lo numera)
     ===================================================================== */
  PJ.registrar({
    id: 'cuenta', nom: 'Cuenta los peces', zona: ZONA, uni: 'aciertos', meta: [3, 5, 7],
    txt: '¿Cuántos peces hay? Toca cada pez para contarlo y luego toca el número.',
    ayuda: 'Toca los peces para contarlos y luego el número',
    crear() {
      const N = 8, BY = 430, BR = 48;
      const s = { r: 0, ac: 0, res: [], fase: 'cuenta', ft: 0, peces: [], ops: [], n: 0, cont: 0, sel: -1, done: 0, fx: [], parts: [], toco: 0, reloj: 0 };
      function ronda() {
        const r = s.r, lo = [1, 2, 2, 3, 3, 4, 5, 5][r], hi = [3, 3, 4, 5, 6, 6, 7, 8][r];
        const n = Math.floor(rnd(lo, hi + 1)), col = pick(COLS);
        s.n = n; s.cont = 0; s.sel = -1; s.peces = []; if (s.r > 0) PJ.sfx('agua');
        // posiciones en cuadrícula para que no se tapen
        const huecos = mezclar([...Array(12).keys()]).slice(0, n);
        for (const h of huecos) s.peces.push({ x: 110 + (h % 6) * 116 + rnd(-14, 14), y: 120 + Math.floor(h / 6) * 120 + rnd(-10, 10), dir: Math.random() < .5 ? 1 : -1, ph: rnd(0, 6), col: r < 4 ? col : pick(COLS), num: 0 });
        const set = new Set([n]);
        for (const v of mezclar([n - 1, n + 1, n - 2, n + 2].filter(v => v >= 1 && v <= 9))) { if (set.size >= 3) break; set.add(v) }
        s.ops = [...set].sort((a, b) => a - b); s.fase = 'cuenta';
      }
      ronda();
      const bx = i => 400 + (i - (s.ops.length - 1) / 2) * 150;
      function elegir(i) {
        if (s.fase != 'cuenta') return;
        s.toco = 1; s.sel = i; const ok = s.ops[i] == s.n; s.res.push(ok);
        if (ok) { s.ac++; PJ.bien(); PJ.sfx('destello'); PJ.reac(s, 'celebra', 1.2); PJ.flota(s, bx(i), BY - 70, '+1', COL.verde); chispas(s, bx(i), BY, ['#ffe27a', '#fff', COL.verde], 20, 260) }
        else { PJ.mal(); PJ.reac(s, 'auch', .7) }
        // al responder se numeran todos los peces para que el niño vea cuántos eran
        let k = 0; for (const p of s.peces) { p.num = ++k; PJ.tono(440 * Math.pow(2, (k * 2) / 12), 440 * Math.pow(2, (k * 2) / 12), .07, 'sine', .07, .5 + k * .1) }
        s.fase = 'resp'; s.ft = 2;
      }
      s.up = dt => {
        if (s.done) return;
        s.reloj += dt; s.ft -= dt;
        if (s.fase == 'resp' && s.ft <= 0) { s.r++; if (s.r >= N) { s.done = 1; PJ.terminar(s.ac); return } ronda() }
        PJ.hud(`${s.ac} aciertos`, `${Math.min(s.r + 1, N)} de ${N}`);
      };
      s.dib = t => {
        fondo(t);
        for (const p of s.peces) {
          const x = p.x + Math.sin(s.reloj * 1.2 + p.ph) * 10, y = p.y + Math.sin(s.reloj * 2 + p.ph) * 5;
          if (p.num) { c.globalAlpha = .45; el(x, y, 42, 36, '#fff6a0'); c.globalAlpha = 1 }
          criatura('pez', x, y, 1.15, p.col, t + p.ph, p.dir);
          if (p.num) { bola(x, y - 42, 17, '#fff', '#ffe27a'); texto(String(p.num), x, y - 41, 24, COL.cafe, 'center', null) }
        }
        rr(0, BY - 66, W, 140, 0, '#0b3c5040');
        s.ops.forEach((v, i) => {
          let col = COL.naranja;
          if (s.fase == 'resp') col = v == s.n ? COL.verde : i == s.sel ? '#b9a48c' : '#8fb3c9';
          botonNum(bx(i), BY + (s.fase == 'cuenta' ? Math.sin(t * 3 + i) * 3 : 0), BR, v, col);
        });
        if (s.fase == 'resp') texto(`¡Eran ${s.n}!`, 400, BY - 92, 34, '#fff', 'center', '#17588f');
        PJ.pacoReac(s, 60, 482, 95, t, 'quieto');
        for (let k = 0; k < N; k++) el(620 + k * 20, 30, 7, 7, k < s.res.length ? (s.res[k] ? COL.verde : '#ffffff80') : '#ffffff40');
        partes(s);
        if (!s.toco && s.fase == 'cuenta') { const p = s.peces.find(p => !p.num); if (p) PJ.mano(p.x, p.y + 14, t); else PJ.mano(bx(s.ops.indexOf(s.n)), BY + 10, t) }
        s.fx = PJ.textos(s.fx, s._dt);
      };
      s.ptr = (x, y, down) => {
        if (!down || s.fase != 'cuenta') return;
        for (let i = 0; i < s.ops.length; i++) if (Math.hypot(x - bx(i), y - BY) <= BR + 12) { elegir(i); return }
        for (const p of s.peces) {
          const px = p.x + Math.sin(s.reloj * 1.2 + p.ph) * 10, py = p.y + Math.sin(s.reloj * 2 + p.ph) * 5;
          if (!p.num && Math.hypot(x - px, y - py) < 52) { p.num = ++s.cont; PJ.sfx('burbuja'); { const f = 392 * Math.pow(2, (s.cont * 2) / 12); PJ.tono(f, f, .12, 'triangle', .12, .04) } chispas(s, px, py, ['#fff', '#ffe27a'], 6, 120); return }
        }
      };
      s.tecla = k => { const i = s.ops.indexOf(+k); if (i >= 0) elegir(i) };
      return s;
    }
  });

  /* =====================================================================
     4. Cofres del tesoro (35 s; toca los cofres y mira qué sale)
     ===================================================================== */
  PJ.registrar({
    id: 'cofres', nom: 'Cofres del tesoro', zona: ZONA, uni: 'puntos', meta: [20, 45, 65],
    txt: 'Cuando un cofre salta y suelta burbujas, ¡tócalo! Salen perlas, monedas y estrellas. El que brilla trae algo especial.',
    ayuda: 'Toca el cofre que salta',
    crear() {
      const T = 35;
      const POS = [[160, 300], [400, 280], [640, 300], [160, 460], [400, 470], [640, 460]];
      const s = { t: T, pts: 0, co: POS.map(([x, y]) => ({ x, y, ab: 0, it: null, listo: 0, brillo: 0, toc: 0 })), sp: .4, fx: [], parts: [], toco: 0, tinta: 0, e: 0 };
      function premio(brillo) {
        if (brillo) return 'estrella';
        const r = Math.random(); return r < .45 ? 'perla' : r < .8 ? 'monedas' : r < .9 ? 'estrella' : 'pulpo';
      }
      s.ptr = (x, y, down) => {
        if (!down) return;
        for (const k of s.co) {
          if (k.ab > 0 || Math.abs(x - k.x) > 80 || y < k.y - 120 || y > k.y + 24) continue;
          s.toco = 1;
          if (k.listo <= 0) { k.toc = .3; PJ.sfx('golpe'); return }   // cofre dormido: solo hace "toc"
          k.it = premio(k.brillo > 0); k.listo = 0; k.brillo = 0; k.ab = 1.1;
          PJ.sfx('boing');
          if (k.it == 'pulpo') { s.tinta = .9; PJ.reac(s, 'auch', .8); PJ.sfx('agua'); PJ.sfx('uhoh'); PJ.flota(s, k.x, k.y - 120, '¡Splash!', COL.lila); chispas(s, k.x, k.y - 60, ['#382B26', '#5a4a6a', '#1d1d1b'], 18, 260) }
          else {
            const v = k.it == 'perla' ? 1 : k.it == 'monedas' ? 2 : 3; s.pts += v;
            if (v == 1) PJ.sfx('campana'); else if (v == 2) PJ.sfx('moneda'); if (v == 3) { PJ.sfx('destello'); PJ.bien(); PJ.reac(s, 'celebra', 1) }
            PJ.flota(s, k.x, k.y - 120, '+' + v, v == 3 ? COL.naranja : COL.verde);
            chispas(s, k.x, k.y - 60, v == 1 ? ['#fff', '#e6dff0'] : ['#ffe27a', '#f5c13a', '#fff'], 16, 240);
          }
          return;
        }
      };
      s.up = dt => {
        s.t -= dt; s.e += dt; s.sp -= dt; s.tinta = Math.max(0, s.tinta - dt);
        for (const k of s.co) { if (k.ab > 0) k.ab -= dt; if (k.listo > 0) { k.listo -= dt; if (k.listo <= 0) k.brillo = 0 } k.toc = Math.max(0, k.toc - dt) }
        if (s.sp <= 0) {
          const k = pick(s.co.filter(k => k.ab <= 0 && k.listo <= 0));
          if (k) { k.listo = Math.max(1.6, 2.6 - s.e * .025); k.brillo = Math.random() < .15 ? 1 : 0; if (PJ.tono) { PJ.sfx('burbuja'); if (k.brillo) PJ.sfx('destello') } }
          s.sp = Math.max(.5, rnd(.8, 1.2) - s.e * .012);
        }
        PJ.hud(`${s.pts} puntos`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) PJ.terminar(s.pts);
      };
      s.dib = t => {
        fondo(t);
        PJ.pacoReac(s, 400, 150, 100, t, 'saludo');
        for (const k of s.co) {
          const abierto = k.ab > 0, salta = k.listo > 0 ? Math.abs(Math.sin(t * 9)) * 12 : 0, wob = k.toc > 0 ? Math.sin(k.toc * 60) * .06 : 0;
          c.save(); c.translate(k.x, k.y); c.rotate(wob);
          cofre(0, -salta, 130, abierto, '#a0662f', t, k.brillo);
          c.restore();
          if (k.listo > 0) for (let b = 0; b < 3; b++) { const yy = k.y - 90 - ((t * 60 + b * 25) % 70); c.globalAlpha = .7; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(k.x - 20 + b * 20, yy, 6 + b * 2, 0, TAU); c.stroke(); c.globalAlpha = 1 }
          if (abierto) {
            const sube = clamp((1.1 - k.ab) * 4, 0, 1), y = k.y - 70 - sube * 40;
            if (k.it == 'perla') perla(k.x, y, 18);
            else if (k.it == 'monedas') { moneda(k.x - 16, y + 6, 15); moneda(k.x + 14, y, 15); moneda(k.x, y - 14, 15) }
            else if (k.it == 'estrella') { c.globalAlpha = .4; el(k.x, y, 40, 40, '#fff7a8'); c.globalAlpha = 1; criatura('estrella', k.x, y, 1.1, COL.amarillo, t) }
            else criatura('pulpo', k.x, y, .9, COL.lila, t);
          }
        }
        if (s.tinta > 0) { c.globalAlpha = s.tinta * .35; c.fillStyle = '#2a2340'; c.fillRect(0, 0, W, H); c.globalAlpha = 1 }
        partes(s);
        if (!s.toco) { const k = s.co.find(k => k.listo > 0); if (k) PJ.mano(k.x, k.y - 30, t) }
        PJ.barra(s.t / T);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });
})();
