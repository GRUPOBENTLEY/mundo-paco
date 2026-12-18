/* Juegos Paco · Mundo 5: Espacio (niños de 3 a 6 años).
   Cohete de Paco, Estrellas fugaces, Alimenta al marciano y Planetas en orden.
   Mismas reglas que bosque.js: se entiende sin leer (mano guía), fallar no quita puntos, 1★ muy fácil.
   Se carga después de los juegos viejos: estos registros reemplazan los ids con el mismo nombre. */
(function () {
  const { W, H, c, clamp, rnd, pick, COL, el, rr, bola, aclarar, texto, sombra } = PJ;
  const TAU = Math.PI * 2;
  const ZONA = 'Espacio';
  /* Sonidos del espacio: sfx con límite (máx. uno cada 80 ms por tipo) para que no sature */
  const ultSon = {};
  function suena(n, f) { const a = performance.now(); if (a - (ultSon[n] || 0) < 80) return; ultSon[n] = a; try { f ? f() : PJ.sfx(n) } catch (e) { } }
  const risita = () => [0, 1, 2].forEach(k => PJ.tono(900 + k * 140, 1200 + k * 160, .07, 'sine', .1, k * .08));

  /* ---------- Escenario espacial ---------- */
  const FONDO_EST = Array.from({ length: 90 }, (_, i) => [(i * 137.5) % W, (i * 71.3) % H, 1 + (i % 3) * .7, i * .7]);
  function cieloEsp(t, off = 0) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a2466'); g.addColorStop(.6, '#1a1650'); g.addColorStop(1, '#0f0d33');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalAlpha = .18; el(620, 120, 220, 120, '#b06cff'); el(150, 360, 200, 110, '#3fd0ff'); c.globalAlpha = 1;
    for (const [x0, y, r, f] of FONDO_EST) {
      const x = ((x0 - off * r * .15) % W + W) % W;
      c.globalAlpha = .45 + .45 * Math.sin(t * 2 + f); el(x, y, r, r, '#fff'); c.globalAlpha = 1;
    }
  }
  function planeta(x, y, r, col, anillo, t = 0) {
    c.globalAlpha = .25; el(x, y, r * 1.25, r * 1.25, aclarar(col, .3)); c.globalAlpha = 1;
    if (anillo) { c.strokeStyle = anillo; c.lineWidth = Math.max(3, r * .12); c.beginPath(); c.ellipse(x, y, r * 1.75, r * .45, -.2, Math.PI, TAU); c.stroke() }
    bola(x, y, r, aclarar(col, .45), aclarar(col, -.3));
    c.globalAlpha = .18; for (let i = 0; i < 3; i++) { c.fillStyle = aclarar(col, -.4); c.beginPath(); c.ellipse(x - r * .1, y - r * .45 + i * r * .42, r * .8, r * .1, 0, 0, TAU); c.fill() } c.globalAlpha = 1;
    if (anillo) { c.strokeStyle = anillo; c.lineWidth = Math.max(3, r * .12); c.beginPath(); c.ellipse(x, y, r * 1.75, r * .45, -.2, 0, Math.PI); c.stroke() }
  }
  function luna(x, y, w) {
    c.fillStyle = '#d9d6ea'; c.beginPath(); c.ellipse(x, y + w * .5, w, w * .62, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#c3bfd9'; for (const [a, b, r] of [[-.5, .22, .09], [.1, .12, .06], [.55, .26, .08], [-.15, .32, .05]]) { c.beginPath(); c.ellipse(x + a * w, y + b * w, r * w, r * w * .4, 0, 0, TAU); c.fill() }
  }
  function chispas(s, x, y, cols, n = 14, vel = 240) {
    s.parts = s.parts || [];
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(vel * .4, vel); s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: rnd(3, 7), col: pick(cols), t: rnd(.45, .85), t0: .85 }) }
  }
  function partes(s, grav = 300) {
    const dt = s._dt || .016; if (!s.parts) return;
    for (const p of s.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += grav * dt; c.globalAlpha = clamp(p.t / p.t0, 0, 1); el(p.x, p.y, p.r, p.r, p.col) }
    c.globalAlpha = 1; s.parts = s.parts.filter(p => p.t > 0);
  }
  const ORO = ['#ffe27a', '#f5c13a', '#fff6c8'];

  /* =====================================================================
     1. Cohete de Paco (45 s, sin vidas: chocar con un asteroide solo lo sacude)
     ===================================================================== */
  PJ.registrar({
    id: 'cohete', nom: 'Cohete de Paco', zona: ZONA, uni: 'puntos', meta: [15, 50, 80],
    txt: 'Paco vuela en su cohete. Mueve el dedo hacia arriba y hacia abajo para atrapar estrellas y planetitas. Si choca con una roca, ¡no pasa nada!',
    ayuda: 'Arrastra el dedo arriba y abajo',
    crear() {
      const T = 45, RX = 180;
      const s = { y: H / 2, ty: H / 2, vy: 0, it: [], t: T, pts: 0, sp: .4, off: 0, golpe: 0, fx: [], parts: [], humo: [], toco: 0 };
      let ultImp = 0;
      s.ptr = (x, y, down) => { const ny = clamp(y, 70, H - 60); if (down || Math.abs(ny - s.ty) > 60) { const a = performance.now(); if (a - ultImp > 600) { ultImp = a; PJ.ruido(.18, 500, .1, 0, 'bandpass', 1800) } } s.ty = ny; s.toco = 1 };
      s.up = dt => {
        s.t -= dt; s.golpe -= dt;
        const e = T - s.t, v = 200 + e * 2.5; s.off += v * dt;
        const k = (PJ.teclas.ArrowDown ? 1 : 0) - (PJ.teclas.ArrowUp ? 1 : 0); if (k) { s.ty = clamp(s.y + k * 70, 70, H - 60); s.toco = 1 }
        const d = s.ty - s.y, mv = Math.sign(d) * Math.min(Math.abs(d), 520 * dt); s.y += mv; s.vy = dt ? mv / dt : 0;
        s.sp -= dt;
        if (s.sp <= 0) {
          const r = Math.random(), tipo = r < .5 ? 'est' : r < .7 ? 'plan' : 'roca';
          s.it.push({ x: W + 50, y: rnd(80, H - 70), tipo, ph: rnd(0, TAU), col: pick(['#ff8ab3', '#7ad3ff', '#b08cff', '#7ad36a', '#ffb347']), r: tipo == 'roca' ? rnd(24, 32) : tipo == 'plan' ? 22 : 18 });
          s.sp = rnd(.45, .75) - Math.min(e, T) * .004;
        }
        for (const i of s.it) {
          i.x -= v * dt * (i.tipo == 'roca' ? 1.1 : 1); i.ph += dt * 2;
          if (i.ok) continue;
          const dx = i.x - (RX + 20), dy = i.y - s.y;
          if (dx * dx / 1.6 + dy * dy < (i.r + 34) ** 2) {
            if (i.tipo == 'roca') { if (s.golpe <= 0) { i.ok = 1; s.golpe = 1; suena('golpe'); setTimeout(() => PJ.sfx('uhoh'), 120); PJ.reac(s, 'auch', .6); PJ.flota(s, RX, s.y - 70, '¡Uy!', COL.naranja); chispas(s, i.x, i.y, ['#b9a89a', '#8a7a6c', '#fff'], 10, 180) } continue }
            i.ok = 1; const p = i.tipo == 'plan' ? 3 : 1; s.pts += p;
            if (p > 1) suena('planeta', () => { PJ.sfx('moneda'); PJ.tono(500, 1400, .18, 'sine', .08, .05) }); else suena('destello'); PJ.flota(s, i.x, i.y - 24, '+' + p, p > 1 ? COL.naranja : '#7ad36a');
            chispas(s, i.x, i.y, p > 1 ? [i.col, aclarar(i.col, .4), '#fff'] : ORO, 14, 220);
            if (p > 1) PJ.reac(s, 'celebra', .8);
          }
        }
        s.it = s.it.filter(i => !i.ok && i.x > -60);
        if (Math.random() < dt * 30) s.humo.push({ x: RX - 70, y: s.y + 18 + rnd(-6, 6), r: rnd(6, 10), t: 0 });
        for (const h of s.humo) { h.t += dt; h.x -= 180 * dt; h.r += 14 * dt } s.humo = s.humo.filter(h => h.t < .6);
        PJ.hud(`${s.pts} puntos`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) PJ.terminar(s.pts);
      };
      function cohete(x, y, t, ang) {
        c.save(); c.translate(x, y); c.rotate(ang);
        // fuego
        const f = 1 + Math.sin(t * 30) * .15;
        c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(-62, 4); c.lineTo(-62 - 40 * f, 18); c.lineTo(-62, 32); c.fill();
        c.fillStyle = '#fff3a0'; c.beginPath(); c.moveTo(-62, 10); c.lineTo(-62 - 22 * f, 18); c.lineTo(-62, 26); c.fill();
        // aletas
        c.fillStyle = '#e8453c'; c.beginPath(); c.moveTo(-40, -4); c.lineTo(-66, -26); c.lineTo(-58, 4); c.fill();
        c.beginPath(); c.moveTo(-40, 40); c.lineTo(-66, 60); c.lineTo(-58, 32); c.fill();
        // cuerpo (abierto arriba para que Paco vaya sentado)
        const g = c.createLinearGradient(0, -6, 0, 44); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c9c4dc');
        c.fillStyle = g; c.beginPath(); c.moveTo(-62, -2); c.lineTo(40, -2); c.quadraticCurveTo(90, 18, 40, 44); c.lineTo(-62, 44); c.quadraticCurveTo(-70, 21, -62, -2); c.fill();
        rr(-62, 10, 102, 8, 3, '#e8453c');
        el(56, 20, 9, 9, '#7ad3ff'); el(54, 17, 3, 3, '#fff');
        c.restore();
      }
      s.dib = t => {
        cieloEsp(t, s.off);
        planeta(((620 - s.off * .05) % 1000 + 1000) % 1000 - 100, 120, 46, '#ffb347', '#ffe0a8');
        planeta(((300 - s.off * .03) % 1000 + 1000) % 1000 - 100, 400, 30, '#7ad3ff');
        for (const h of s.humo) { c.globalAlpha = clamp(.6 - h.t, 0, .6); el(h.x, h.y, h.r, h.r, '#e9e6ee'); c.globalAlpha = 1 }
        for (const i of s.it) {
          const y = i.y + Math.sin(i.ph) * 6;
          if (i.tipo == 'est') { c.globalAlpha = .35 + .15 * Math.sin(t * 6); el(i.x, y, 26, 26, '#fff3a0'); c.globalAlpha = 1; c.save(); c.translate(i.x, y); c.rotate(i.ph * .4); PJ.estrella(0, 0, 20); c.restore() }
          else if (i.tipo == 'plan') planeta(i.x, y, i.r, i.col, '#fff8');
          else { bola(i.x, y, i.r, '#b9a89a', '#5e5048'); el(i.x - i.r * .3, y - i.r * .1, i.r * .22, i.r * .18, '#6e6058'); el(i.x + i.r * .3, y + i.r * .3, i.r * .16, i.r * .12, '#6e6058') }
        }
        const ang = clamp(s.vy / 1600, -.25, .25), sac = s.golpe > .6 ? Math.sin(t * 50) * 4 : 0;
        // Paco sentado en el cohete: se dibuja primero y el cuerpo del cohete le tapa las piernas
        c.save(); c.translate(RX + sac, s.y); c.rotate(ang);
        PJ.pacoReac(s, -6, 30, 92, t, 'arriba');
        c.restore();
        cohete(RX + sac, s.y - 2, t, ang);
        partes(s);
        if (!s.toco) PJ.mano(RX + 140, s.y, t, 0, 90);
        PJ.barra(s.t / T, '#b08cff');
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     2. Estrellas fugaces
     ===================================================================== */
  PJ.registrar({
    id: 'estrellas', nom: 'Estrellas fugaces', zona: ZONA, uni: 'puntos', meta: [20, 70, 160],
    txt: 'Las estrellas fugaces cruzan el cielo. ¡Tócalas para atraparlas! Las doradas grandes valen más.',
    ayuda: 'Toca las estrellas',
    crear() {
      const T = 40;
      const s = { t: T, reloj: 0, pts: 0, e: [], sp: .2, combo: 0, ult: -9, mult: 1, aviso: 0, avisoTxt: '', parts: [], fx: [], listo: 0, toco: 0 };
      const COLS = ['#fff6c8', '#bfe9ff', '#ffd1ec', '#d9c8ff'];
      function nueva() {
        const k = 1 - s.t / T, oro = Math.random() < .15;
        const x = rnd(250, W + 120), y = rnd(-40, 120), v = rnd(110, 160) + k * 110;
        s.e.push({ x, y, vx: -v, vy: v * rnd(.45, .7), r: oro ? 30 : 24, oro, col: oro ? '#ffd23c' : pick(COLS), rot: rnd(0, TAU) });
      }
      s.up = dt => {
        if (s.listo) return;
        s.reloj += dt; s.t -= dt; s.sp -= dt; s.aviso -= dt;
        const k = 1 - s.t / T;
        if (s.sp <= 0) { nueva(); s.sp = rnd(.55, .9) - k * .25 }
        for (const e of s.e) { e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * 3 }
        s.e = s.e.filter(e => e.x > -80 && e.y < H - 60);
        if (s.reloj - s.ult > 1.2 && s.combo) { s.combo = 0; s.mult = 1 }
        PJ.hud(`${s.pts} puntos`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) { s.listo = 1; PJ.terminar(s.pts) }
      };
      s.ptr = (x, y, down) => {
        if (!down || s.listo) return;
        for (let i = s.e.length - 1; i >= 0; i--) {
          const e = s.e[i];
          if ((x - e.x) ** 2 + (y - e.y) ** 2 > (e.r + 26) ** 2) continue;
          s.e.splice(i, 1); s.toco = 1;
          s.combo = s.reloj - s.ult < 1.2 ? s.combo + 1 : 1; s.ult = s.reloj;
          const m0 = s.mult; s.mult = s.combo >= 8 ? 3 : s.combo >= 4 ? 2 : 1;
          if (s.mult > m0) { s.aviso = 1.1; s.avisoTxt = `¡Combo ×${s.mult}!`; PJ.reac(s, 'celebra', 1.2); setTimeout(() => PJ.sfx('fiesta'), 60) }
          const v = (e.oro ? 3 : 1) * s.mult; s.pts += v;
          suena('estrella', () => { const b = 1 + Math.min(s.combo, 10) * .08; [1318, 1568, 2093].forEach((f, k) => PJ.tono(f * b, f * b, .09, 'sine', .08, k * .045)) });
          if (e.oro) PJ.sfx('campana');
          PJ.flota(s, e.x, e.y, '+' + v, e.oro ? COL.naranja : '#7ad36a');
          chispas(s, e.x, e.y, e.oro ? ORO : [e.col, '#fff', '#bfe9ff'], 18, 260);
          if (e.oro) PJ.reac(s, 'celebra', 1);
          return;
        }
      };
      s.dib = t => {
        cieloEsp(t);
        planeta(690, 110, 44, '#ffb347', '#ffe0a8');
        planeta(110, 150, 26, '#ff8ab3');
        luna(400, 440, 520);
        for (const e of s.e) {
          // estela
          const g = c.createLinearGradient(e.x, e.y, e.x - e.vx * .5, e.y - e.vy * .5);
          g.addColorStop(0, e.oro ? '#ffd23ccc' : '#ffffffaa'); g.addColorStop(1, '#ffffff00');
          c.strokeStyle = g; c.lineWidth = e.r * .9; c.lineCap = 'round'; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x - e.vx * .5, e.y - e.vy * .5); c.stroke(); c.lineCap = 'butt';
          c.globalAlpha = .35 + .15 * Math.sin(t * 8); el(e.x, e.y, e.r * 1.5, e.r * 1.5, e.oro ? '#fff3a0' : '#ffffff'); c.globalAlpha = 1;
          c.save(); c.translate(e.x, e.y); c.rotate(e.rot); PJ.estrella(0, 0, e.r, e.col); c.restore();
        }
        PJ.pacoReac(s, 400, 470, 115, t, 'arriba');
        partes(s);
        if (s.combo >= 2 && s.reloj - s.ult < 1.2) {
          const f = 1 - (s.reloj - s.ult) / 1.2;
          rr(W / 2 - 92, 40, 184, 44, 22, '#382B26cc'); rr(W / 2 - 78, 74, 156 * f, 5, 3, COL.amarillo);
          texto(`${s.combo} seguidas  ×${s.mult}`, W / 2, 59, 24, '#fff', 'center', null);
        }
        if (s.aviso > 0) { const k = 1 + Math.max(0, s.aviso - .8) * 1.5; texto(s.avisoTxt, W / 2, 130, 46 * k, COL.naranja) }
        if (!s.toco && s.e.length) { const e = s.e.find(e => e.x > 60 && e.x < W - 60 && e.y > 40) ; if (e) PJ.mano(e.x, e.y + 8, t) }
        PJ.barra(s.t / T, '#b08cff');
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     3. Alimenta al marciano
     ===================================================================== */
  /* Comidas dibujadas, centradas en x,y; k = escala (1 ≈ 60 px) */
  const COMIDAS = {
    manzana(x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); bola(-8, 4, 20, '#ff7a6a', '#c81d32'); bola(8, 4, 20, '#ff7a6a', '#c81d32'); rr(-2, -24, 4, 12, 2, '#6b4422'); el(8, -18, 9, 4, '#3fa34d'); el(-8, -6, 5, 8, '#fff6'); c.restore() },
    banano(x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.strokeStyle = '#f5c13a'; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.arc(0, -22, 34, .5, Math.PI - .5); c.stroke(); c.strokeStyle = '#fff3a0'; c.lineWidth = 5; c.beginPath(); c.arc(0, -26, 34, .7, Math.PI - .9); c.stroke(); c.lineCap = 'butt'; el(-29, -4, 4, 4, '#6b4422'); c.restore() },
    fresa(x, y, k) { c.save(); c.translate(x, y); c.scale(k * 1.7, k * 1.7); PJ.fresa(0, 0); c.restore() },
    zanahoria(x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#f08a2c'; c.beginPath(); c.moveTo(-14, -18); c.quadraticCurveTo(0, -24, 14, -18); c.lineTo(2, 30); c.quadraticCurveTo(0, 34, -2, 30); c.closePath(); c.fill(); c.strokeStyle = '#c56a18'; c.lineWidth = 2; for (const yy of [-6, 6, 16]) { c.beginPath(); c.moveTo(-8, yy); c.lineTo(-2, yy); c.stroke() } for (const a of [-8, 0, 8]) { c.fillStyle = '#3fa34d'; c.beginPath(); c.ellipse(a, -26, 4, 11, a * .05, 0, TAU); c.fill() } c.restore() },
    galleta(x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); bola(0, 0, 26, '#e6b377', '#a8712f'); for (const [a, b] of [[-10, -8], [8, -12], [12, 6], [-6, 10], [0, -1]]) el(a, b, 4, 4, '#5a3a20'); c.restore() },
    uvas(x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); for (const [a, b] of [[-12, -12], [0, -14], [12, -12], [-6, 0], [6, 0], [0, 12], [-12, 2], [12, 2]]) bola(a, b + 4, 9, '#c79cff', '#6a3fa8'); rr(-2, -28, 4, 10, 2, '#6b4422'); el(8, -24, 8, 4, '#3fa34d'); c.restore() },
    sandia(x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#3f9a52'; c.beginPath(); c.arc(0, -8, 30, 0, Math.PI); c.fill(); c.fillStyle = '#ff6a7a'; c.beginPath(); c.arc(0, -8, 24, 0, Math.PI); c.fill(); for (const [a, b] of [[-12, 0], [0, 4], [12, 0], [-6, 8], [6, 8]]) el(a, b, 2, 3.5, '#222'); c.restore() }
  };
  const LISTA_COMIDAS = Object.keys(COMIDAS);
  PJ.registrar({
    id: 'marciano', nom: 'Alimenta al marciano', zona: ZONA, uni: 'comidas', meta: [6, 18, 32],
    txt: 'El marciano tiene hambre. Mira la nube: ¿qué quiere comer? Arrastra esa comida hasta su boca.',
    ayuda: 'Arrastra la comida a la boca del marciano',
    crear() {
      const T = 60, MX = 560, MY = 250, BOCA = { x: MX, y: MY + 30 };
      const s = { t: T, pts: 0, op: [], quiere: '', tam: 1, hue: 110, feliz: 0, no: 0, arr: null, fx: [], parts: [], toco: 0, espera: 0 };
      const HUECOS = [[180, 420], [320, 420], [460, 420]];
      function ronda() {
        const tres = PJ.mezclar(LISTA_COMIDAS).slice(0, 3);
        s.quiere = pick(tres);
        s.op = PJ.mezclar(tres).map((k, i) => ({ k, x: HUECOS[i][0], y: HUECOS[i][1], hx: HUECOS[i][0], hy: HUECOS[i][1], vuela: 0 }));
      }
      ronda();
      function comer(o) {
        if (o.k == s.quiere) {
          s.pts++; s.feliz = 1.2; s.tam = Math.min(1.5, s.tam + .05); s.hue = (s.hue + 40) % 360;
          PJ.sfx('mordisco'); setTimeout(risita, 260); setTimeout(() => PJ.bien(), 520); PJ.reac(s, 'celebra', 1); PJ.flota(s, MX, MY - 110, '+1', '#7ad36a');
          chispas(s, BOCA.x, BOCA.y, ['#7ad36a', '#fff', '#ffd23c', '#ff8ab3'], 22, 260);
          s.op = []; s.espera = .7;
        } else {
          s.no = .8; PJ.sfx('uhoh'); PJ.tono(240, 180, .25, 'sawtooth', .05, .3); o.vuela = 0; o.x = o.hx; o.y = o.hy;
        }
      }
      const cerca = (x, y) => s.op.find(o => (x - o.x) ** 2 + (y - o.y) ** 2 < 62 * 62);
      s.ptr = (x, y, down, arr) => {
        if (down) { const o = cerca(x, y); if (o && !o.vuela) { s.arr = { o, x0: x, y0: y, mov: 0 }; s.toco = 1; suena('burbuja') } return }
        if (s.arr && arr) { const a = s.arr; a.o.x = x; a.o.y = y; a.mov = Math.max(a.mov, Math.hypot(x - a.x0, y - a.y0)) }
      };
      s.suelta = (x, y) => {
        const a = s.arr; s.arr = null; if (!a) return;
        if (Math.hypot(a.o.x - BOCA.x, a.o.y - BOCA.y) < 110) return comer(a.o);
        if (a.mov < 18) { a.o.vuela = 1; suena('zap'); return }   // tocó sin arrastrar: la comida vuela sola a la boca
        a.o.x = a.o.hx; a.o.y = a.o.hy; suena('boing');
      };
      s.up = dt => {
        s.t -= dt; s.feliz -= dt; s.no -= dt;
        if (s.espera > 0) { s.espera -= dt; if (s.espera <= 0) ronda() }
        for (const o of s.op) if (o.vuela) {
          const dx = BOCA.x - o.x, dy = BOCA.y - o.y, d = Math.hypot(dx, dy), v = 700 * dt;
          if (d < v + 4) { comer(o); break } o.x += dx / d * v; o.y += dy / d * v;
        }
        PJ.hud(`${s.pts} comidas`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) PJ.terminar(s.pts);
      };
      function marciano(t) {
        const k = s.tam, sac = s.no > 0 ? Math.sin(t * 40) * 8 * s.no : 0, sal = s.feliz > 0 ? Math.abs(Math.sin(t * 12)) * 14 : 0;
        const col = `hsl(${s.hue} 65% 55%)`, osc = `hsl(${s.hue} 60% 38%)`, cla = `hsl(${s.hue} 75% 72%)`;
        c.save(); c.translate(MX + sac, MY - sal); c.scale(k, k);
        sombra(0, 120 + sal / k, 70, .25);
        // antenas
        c.strokeStyle = osc; c.lineWidth = 5;
        for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 22, -52); c.quadraticCurveTo(sx * 40, -90, sx * 34 + Math.sin(t * 4 + sx) * 6, -104); c.stroke(); bola(sx * 34 + Math.sin(t * 4 + sx) * 6, -106, 10, '#fff6a0', '#ffb347') }
        // cuerpo y cabeza
        bola(0, 70, 50, cla, osc); rr(-38, 104, 22, 20, 10, osc); rr(16, 104, 22, 20, 10, osc);
        for (const sx of [-1, 1]) { c.strokeStyle = col; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx * 42, 56); c.lineTo(sx * (s.feliz > 0 ? 74 : 64), s.feliz > 0 ? 14 : 86); c.stroke(); c.lineCap = 'butt' }
        bola(0, -6, 66, cla, osc);
        // tres ojos
        for (const [ex, ey, r] of [[-28, -20, 15], [28, -20, 15], [0, -44, 11]]) { el(ex, ey, r, r, '#fff'); const pk = s.no > 0 ? Math.sin(t * 40) * 3 : 0; el(ex + pk + 2, ey + 2, r * .5, r * .5, '#222'); el(ex - r * .2, ey - r * .3, r * .2, r * .2, '#fff') }
        // boca: abierta y feliz si comió, temblorosa si no le gustó, redonda esperando
        c.fillStyle = '#5a1a2a';
        if (s.feliz > 0) { c.beginPath(); c.arc(0, 26, 24, 0, Math.PI); c.fill(); el(0, 40, 12, 6, '#ff8fb0') }
        else if (s.no > 0) { c.strokeStyle = '#5a1a2a'; c.lineWidth = 5; c.beginPath(); c.moveTo(-18, 32); for (let i = 0; i <= 6; i++) c.lineTo(-18 + i * 6, 32 + (i % 2 ? -5 : 5)); c.stroke() }
        else { el(0, 32, 16, 14 + Math.sin(t * 5) * 3, '#5a1a2a'); el(0, 38, 9, 5, '#ff8fb0') }
        c.globalAlpha = .45; el(-46, 14, 10, 6, '#ff8fb0'); el(46, 14, 10, 6, '#ff8fb0'); c.globalAlpha = 1;
        c.restore();
      }
      function nube(t) {
        if (!s.quiere || s.espera > 0) return;
        const x = MX + 110, y = 92 + Math.sin(t * 2) * 4;
        el(MX + 60, 175, 8, 8, "#fff"); el(MX + 80, 148, 12, 12, "#fff");
        el(x, y, 70, 52, '#fff'); el(x - 50, y + 10, 40, 32, '#fff'); el(x + 50, y + 10, 40, 32, '#fff');
        COMIDAS[s.quiere](x, y + 8, 1);
      }
      s.dib = t => {
        cieloEsp(t);
        planeta(110, 90, 40, '#ff8ab3', '#ffd1ec');
        luna(400, 450, 560);
        nube(t);
        marciano(t);
        PJ.pacoReac(s, 90, 480, 110, t, 'quieto');
        for (const o of s.op) {
          const enMano = s.arr && s.arr.o == o;
          c.globalAlpha = .3; el(o.hx, o.hy + 8, 56, 50, '#fff'); c.globalAlpha = 1;
          const k = enMano ? 1.15 : 1 + Math.sin(t * 3 + o.hx) * .03;
          COMIDAS[o.k](o.x, o.y, k);
        }
        partes(s);
        if (!s.toco && s.op.length) { const o = s.op.find(o => o.k == s.quiere); PJ.mano(o.x, o.y + 10, t) }
        PJ.barra(s.t / T, '#7ad36a');
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     4. Planetas en orden (del más pequeño al más grande)
     ===================================================================== */
  PJ.registrar({
    id: 'planetas', nom: 'Planetas en orden', zona: ZONA, uni: 'rondas', meta: [3, 8, 13],
    txt: 'Toca los planetas en orden: primero el más pequeño, después el mediano y al final el más grande.',
    ayuda: 'Toca del más pequeño al más grande',
    crear() {
      const T = 60, HY = 420;
      const s = { t: T, pts: 0, pl: [], sig: 0, ronda: 0, espera: 0, fx: [], parts: [], toco: 0, guia: 1 };
      const COLS = [['#ff8ab3', 0], ['#7ad3ff', '#d9f3ff'], ['#ffb347', '#ffe0a8'], ['#7ad36a', 0], ['#b08cff', '#e3d6ff'], ['#ff7a6a', 0]];
      function nueva() {
        const n = s.ronda < 3 ? 3 : 4, radios = n == 3 ? [26, 44, 64] : [22, 36, 50, 64];
        const cols = PJ.mezclar(COLS).slice(0, n);
        const xs = PJ.mezclar(n == 3 ? [190, 400, 610] : [140, 310, 490, 660]);
        s.pl = radios.map((r, i) => ({ r, orden: i, col: cols[i][0], an: cols[i][1], x: xs[i], y: rnd(170, 230), hx: 0, hy: HY, puesto: 0, no: 0 }));
        const huecos = n == 3 ? [250, 400, 570] : [170, 300, 450, 620];
        s.pl.forEach((p, i) => p.hx = huecos[i]);
        s.sig = 0;
      }
      nueva();
      s.ptr = (x, y, down) => {
        if (!down || s.espera > 0) return;
        const p = s.pl.filter(p => !p.puesto).find(p => (x - p.x) ** 2 + (y - p.y) ** 2 < (Math.max(p.r, 40) + 18) ** 2);
        if (!p) return; s.toco = 1;
        if (p.orden == s.sig) {
          p.puesto = 1; s.sig++; suena('campana', () => { const f = 660 * Math.pow(1.25, s.sig - 1); PJ.tono(f, f, .35, 'sine', .14); PJ.tono(f * 2, f * 2, .2, 'sine', .05) }); PJ.ruido(.2, 600, .06, 0, 'bandpass', 2000); chispas(s, p.x, p.y, [p.col, '#fff', '#ffd23c'], 12, 200);
          if (s.sig == s.pl.length) {
            s.pts++; s.ronda++; s.guia = 0; s.espera = 1.1; setTimeout(() => PJ.sfx('fiesta'), 250); PJ.reac(s, 'celebra', 1.2); PJ.flota(s, W / 2, 300, '¡Muy bien!', COL.naranja);
          }
        } else { p.no = .6; suena('uhoh'); PJ.reac(s, 'auch', .5) }
      };
      s.up = dt => {
        s.t -= dt;
        if (s.espera > 0) { s.espera -= dt; if (s.espera <= 0) nueva() }
        for (const p of s.pl) { p.no -= dt; if (p.puesto) { p.x += (p.hx - p.x) * Math.min(1, dt * 9); p.y += (p.hy - p.y) * Math.min(1, dt * 9) } }
        PJ.hud(`${s.pts} rondas`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) PJ.terminar(s.pts);
      };
      s.dib = t => {
        cieloEsp(t);
        luna(400, 470, 600);
        // huecos en la luna, del más pequeño al más grande
        for (const p of s.pl) { c.globalAlpha = .55; el(p.hx, HY + p.r * .55, p.r * 1.05, p.r * .3, '#9b96b8'); c.globalAlpha = 1; c.strokeStyle = '#ffffff88'; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); c.arc(p.hx, HY, p.r + 4, 0, TAU); c.stroke(); c.setLineDash([]) }
        for (const p of s.pl) {
          const sac = p.no > 0 ? Math.sin(t * 50) * 7 * p.no : 0, fl = p.puesto ? 0 : Math.sin(t * 2 + p.hx) * 5;
          planeta(p.x + sac, p.y + fl, p.r, p.col, p.an);
        }
        PJ.pacoReac(s, 60, 480, 100, t, 'quieto');
        partes(s);
        if (s.guia && s.espera <= 0) { const p = s.pl.find(p => p.orden == s.sig); if (p && !p.puesto) PJ.mano(p.x, p.y + p.r * .3, t) }
        PJ.barra(s.t / T, '#ffb347');
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });
})();
