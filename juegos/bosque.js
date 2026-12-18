/* Juegos Paco · Mundo 1: Bosque mágico (niños de 3 a 6 años).
   Atrapa la miel, Globos mágicos, Memoria de animales y Paco corre.
   Reglas de este mundo: se entiende sin leer (mano guía), fallar no quita puntos, 1★ muy fácil.
   Se carga después de base.js y aire.js: estos registros reemplazan las versiones viejas con el mismo id. */
(function () {
  const { W, H, c, clamp, rnd, pick, COL, el, rr, bola, aclarar, texto, sombra } = PJ;
  const TAU = Math.PI * 2;
  const ZONA = 'Bosque mágico';

  /* ---------- Escenario del bosque ---------- */
  function hongo(x, y, s, col = '#e8453c') {
    c.save(); c.translate(x, y); c.scale(s, s);
    sombra(0, 2, 26, .22);
    rr(-9, -30, 18, 32, 8, '#fff4df'); rr(-9, -30, 7, 32, 6, '#fffaf0');
    c.fillStyle = col; c.beginPath(); c.ellipse(0, -30, 30, 22, 0, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = aclarar(col, -.25); c.fillRect(-30, -31, 60, 3);
    for (const [a, b, r] of [[-15, -40, 5], [4, -46, 6], [17, -36, 4.5], [-4, -35, 3.5]]) el(a, b, r, r, '#fff');
    c.restore();
  }
  function flor(x, y, col, s = 1) {
    c.strokeStyle = '#3f8f33'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 14 * s); c.stroke();
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; el(x + Math.cos(a) * 5 * s, y - 14 * s + Math.sin(a) * 5 * s, 4 * s, 4 * s, col) }
    el(x, y - 14 * s, 3 * s, 3 * s, '#ffd23c');
  }
  /* Fondo: cielo mágico, árboles lejanos, árboles, flores y luciérnagas. off = desplazamiento (para correr) */
  function fondo(gy, t, off = 0) {
    PJ.cielo(gy, '#86d3c9', '#f2fbe4');
    c.globalAlpha = .18; for (let i = 0; i < 5; i++) { c.fillStyle = '#fff8c8'; c.beginPath(); c.moveTo(640, -20); c.lineTo(500 + i * 90 - 60, gy); c.lineTo(540 + i * 90 - 60, gy); c.closePath(); c.fill() } c.globalAlpha = 1;
    for (let i = 0; i < 12; i++) { const x = ((i * 83 - off * .15) % 1000 + 1000) % 1000 - 100; bola(x, gy - 40 - (i % 3) * 18, 58 + (i % 2) * 14, '#79c79a', '#3f8a63') }
    for (let i = 0; i < 6; i++) { const x = ((i * 170 + 40 - off * .4) % 1020 + 1020) % 1020 - 110; PJ.arbolC(x, gy + 6, 1.5 + (i % 3) * .25) }
    PJ.suelo(gy, '#97e070', '#4f9e3f');
    for (let i = 0; i < 18; i++) { const x = ((i * 61 + 13 - off) % 860 + 860) % 860 - 30; flor(x, gy + 22 + (i * 37) % (H - gy - 30), ['#ff8ab3', '#fff', '#b08cff', '#ffd23c'][i % 4], .9) }
    for (let i = 0; i < 9; i++) { const x = (i * 97 + Math.sin(t * .7 + i) * 30) % W, y = 60 + (i * 53) % (gy - 80) + Math.cos(t * .9 + i * 2) * 14; c.globalAlpha = .35 + .35 * Math.sin(t * 4 + i); el(x, y, 9, 9, '#fff6a0'); c.globalAlpha = 1; el(x, y, 3, 3, '#fffbe0') }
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
  /* sonido con freno: si el mismo sonido pide sonar muy seguido (menos de ms), se salta */
  const ultSon = {};
  function sonar(k, f, ms = 80) { const n = performance.now(); if (n - (ultSon[k] || 0) < ms) return; ultSon[k] = n; f() }
  function mariposa(x, y, t, col) {
    const a = Math.abs(Math.sin(t * 14)) * .8 + .2;
    c.fillStyle = col; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(x + sx * 9 * a, y - 4, 10 * a, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + sx * 7 * a, y + 7, 7 * a, 6, 0, 0, TAU); c.fill() }
    rr(x - 2, y - 9, 4, 20, 2, '#382B26');
  }

  /* =====================================================================
     1. Atrapa la miel
     ===================================================================== */
  PJ.registrar({
    id: 'miel', nom: 'Atrapa la miel', zona: ZONA, uni: 'puntos', meta: [10, 25, 40],
    txt: 'Mueve a Paco con el dedo y atrapa la miel y las fresas que caen de los árboles. Si te pica una abeja, ¡no pasa nada!',
    ayuda: 'Arrastra el dedo para mover a Paco',
    crear() {
      const SUELO = H - 36, PH = 125, T = 40;
      const s = { px: W / 2, tx: W / 2, vx: 0, it: [], t: T, pts: 0, sp: .5, e: 0, fx: [], hurt: 0, face: 0, toco: 0 };
      s.ptr = (x, y, down) => { s.tx = x; s.toco = 1; if (down) sonar('paso', () => PJ.tono(420, 640, .07, 'sine', .1), 160) };
      s.up = dt => {
        s.e += dt; s.t -= dt; s.hurt -= dt;
        const k = (PJ.teclas.ArrowRight ? 1 : 0) - (PJ.teclas.ArrowLeft ? 1 : 0); if (k) { s.tx = s.px + k * 60; s.toco = 1 }
        const d = s.tx - s.px, mv = Math.sign(d) * Math.min(Math.abs(d), 600 * dt); s.px = clamp(s.px + mv, 50, W - 50);
        s.vx = dt ? mv / dt : 0; s.face += (clamp(s.vx / 600, -1, 1) * .7 - s.face) * Math.min(1, dt * 10);
        s.sp -= dt;
        if (s.sp <= 0) {
          s.sp = Math.max(.4, .7 - s.e * .006); const r = Math.random();
          s.it.push({ x: rnd(60, W - 60), y: -24, k: r < .6 ? 'm' : r < .85 ? 'f' : 'a', v: rnd(120, 170) + s.e * 2.5, o: rnd(0, 6) });
        }
        const top = SUELO - PH * 1.08, bot = SUELO - PH * .6;
        for (const i of s.it) {
          i.y += i.v * dt; if (i.k == 'a') i.x += Math.sin(s.e * 3 + i.o) * 60 * dt;
          if (i.y > top && i.y < bot && Math.abs(i.x - s.px) < 56) {
            i.ok = 1;
            if (i.k == 'a') { s.hurt = .5; sonar('bzz', () => { PJ.tono(260, 200, .28, 'sawtooth', .06); PJ.tono(300, 240, .2, 'sawtooth', .04, .05) }, 300); PJ.flota(s, i.x, i.y - 30, '¡Bzz!', COL.naranja); continue }
            const p = i.k == 'm' ? 1 : 2; s.pts += p;
            PJ.flota(s, i.x, i.y - 30, '+' + p, COL.verde);
            if (i.k == 'm') sonar('miel', () => PJ.sfx('moneda')); else sonar('fresa', () => { PJ.sfx('mordisco'); PJ.sfx('destello') });
            if (Math.floor(s.pts / 10) > Math.floor((s.pts - p) / 10)) PJ.sfx('campana');   // cada 10 puntos
            chispas(s, i.x, i.y, i.k == 'm' ? ['#ffcf4a', '#f0a020', '#fff'] : ['#ff8a96', '#c81d32', '#fff'], 10, 180);
          }
        }
        s.it = s.it.filter(i => !i.ok && i.y < H + 30);
        PJ.hud(`${s.pts} puntos`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) PJ.terminar(s.pts);
      };
      s.dib = t => {
        fondo(SUELO - 60, t);
        for (const i of s.it) PJ.sombra(i.x, SUELO + 6, 10 * (.4 + i.y / H), .12);
        for (const i of s.it) {
          c.save(); c.translate(i.x, i.y); c.scale(1.3, 1.3);
          i.k == 'm' ? PJ.miel(0, 0) : i.k == 'f' ? PJ.fresa(0, 0) : PJ.abeja(0, 0, s.e); c.restore();
        }
        PJ.paco(s.px, SUELO, PH, { st: s.hurt > 0 ? 'auch' : 'arriba', t, face: s.face });
        partes(s);
        if (!s.toco) PJ.mano(s.px, SUELO - 40, t, 120, 0);
        PJ.barra(s.t / T);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     2. Globos mágicos
     ===================================================================== */
  PJ.registrar({
    id: 'globos', nom: 'Globos mágicos', zona: ZONA, uni: 'puntos', meta: [20, 70, 160],
    txt: 'Toca los globos para reventarlos. ¡Los que tienen regalo sueltan una mariposa y valen más!',
    ayuda: 'Toca los globos',
    crear() {
      const T = 40, GY = 400;
      const s = { t: T, reloj: 0, pts: 0, g: [], sp: .2, combo: 0, ult: -9, mult: 1, aviso: 0, avisoTxt: '', parts: [], fx: [], mar: [], listo: 0, toco: 0 };
      const COLS = [COL.rojo, COL.azul, COL.verde, COL.amarillo, COL.rosa, COL.lila, COL.naranja];
      function nuevo() {
        const k = 1 - s.t / T, r = Math.random();
        const tipo = r < .1 ? 'estrella' : r < .22 ? 'regalo' : 'n';
        s.g.push({ x: rnd(80, W - 80), y: H + 70, r: rnd(40, 48), col: tipo == 'estrella' ? '#f5c13a' : pick(COLS), tipo, vy: rnd(55, 80) + k * 90, ph: rnd(0, TAU), sw: rnd(8, 20) });
      }
      const gx = b => b.x + Math.sin(b.ph) * b.sw;
      s.up = dt => {
        if (s.listo) return;
        s.reloj += dt; s.t -= dt; s.sp -= dt; s.aviso -= dt;
        const k = 1 - s.t / T;
        if (s.sp <= 0) { nuevo(); s.sp = rnd(.55, .85) - k * .25 }
        for (const b of s.g) { b.y -= b.vy * dt; b.ph += dt * 1.6 }
        s.g = s.g.filter(b => b.y > -110);
        for (const m of s.mar) { m.x += m.vx * dt; m.y -= 90 * dt; m.t += dt }
        s.mar = s.mar.filter(m => m.y > -40);
        if (s.reloj - s.ult > 1.2 && s.combo) { s.combo = 0; s.mult = 1 }
        PJ.hud(`${s.pts} puntos`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) { s.listo = 1; PJ.terminar(s.pts) }
      };
      s.ptr = (x, y, down) => {
        if (!down || s.listo) return;
        for (let i = s.g.length - 1; i >= 0; i--) {
          const b = s.g[i], bx = gx(b);
          if ((x - bx) ** 2 / (b.r + 16) ** 2 + (y - b.y) ** 2 / (b.r * 1.15 + 16) ** 2 > 1) continue;
          s.g.splice(i, 1); s.toco = 1;
          s.combo = s.reloj - s.ult < 1.2 ? s.combo + 1 : 1; s.ult = s.reloj;
          const m0 = s.mult; s.mult = s.combo >= 8 ? 3 : s.combo >= 4 ? 2 : 1;
          if (s.mult > m0) { s.aviso = 1.1; s.avisoTxt = `¡Combo ×${s.mult}!`; PJ.reac(s, 'celebra', 1.2); PJ.sfx('fiesta') }
          const v = (b.tipo == 'n' ? 1 : 3) * s.mult; s.pts += v;
          { const k = Math.min(s.combo, 10); sonar('pop', () => { PJ.tono(380 + k * 60, 1100 + k * 90, .07, 'sine', .2); PJ.ruido(.05, 2500, .06) }, 40) }   // pop que sube con el combo
          PJ.flota(s, bx, b.y, '+' + v, b.tipo == 'n' ? COL.verde : COL.naranja);
          chispas(s, bx, b.y, b.tipo == 'estrella' ? ['#ffe27a', '#f5c13a', '#fff6c8'] : [b.col, aclarar(b.col, .4), '#fff'], 18, 260);
          if (b.tipo == 'regalo') { PJ.sfx('destello'); s.mar.push({ x: bx, y: b.y, vx: rnd(-60, 60), t: 0, col: pick(['#ff8ab3', '#b08cff', '#5cc8ff', '#ffb347']) }); PJ.reac(s, 'celebra', 1) }
          if (b.tipo == 'estrella') { PJ.reac(s, 'celebra', 1); PJ.sfx('campana') }
          return;
        }
      };
      function globo(b, t) {
        const x = gx(b), y = b.y, r = b.r;
        c.strokeStyle = '#ffffffb0'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y + r * 1.2);
        c.bezierCurveTo(x + 9, y + r * 1.7, x - 9, y + r * 2.2, x + 3 + Math.sin(t * 3 + b.ph) * 4, y + r * 2.9); c.stroke();
        c.fillStyle = aclarar(b.col, -.25); c.beginPath(); c.moveTo(x - 6, y + r * 1.25); c.lineTo(x + 6, y + r * 1.25); c.lineTo(x, y + r * 1.08); c.fill();
        c.globalAlpha = .15; el(x + r * .25, y + r * .25, r, r * 1.15, '#000'); c.globalAlpha = 1;
        const g = c.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r * 1.3);
        g.addColorStop(0, aclarar(b.col, .55)); g.addColorStop(.5, b.col); g.addColorStop(1, aclarar(b.col, -.35));
        c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * 1.15, 0, 0, TAU); c.fill();
        c.globalAlpha = .6; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x - r * .38, y - r * .48, r * .17, r * .3, -.4, 0, TAU); c.fill(); c.globalAlpha = 1;
        if (b.tipo == 'estrella') { c.globalAlpha = .35 + .2 * Math.sin(t * 6); el(x, y, r * 1.5, r * 1.6, '#fff3a0'); c.globalAlpha = 1; PJ.estrella(x, y + 2, r * .55, '#fff6c8') }
        if (b.tipo == 'regalo') { rr(x - 15, y - 10, 30, 24, 4, '#fff'); rr(x - 3, y - 10, 6, 24, 2, aclarar(b.col, -.3)); rr(x - 15, y - 1, 30, 5, 2, aclarar(b.col, -.3)); el(x - 6, y - 14, 6, 4, aclarar(b.col, -.3)); el(x + 6, y - 14, 6, 4, aclarar(b.col, -.3)) }
      }
      s.dib = t => {
        fondo(GY, t);
        PJ.pacoReac(s, 400, 480, 120, t, 'arriba');
        for (const b of s.g) globo(b, t);
        for (const m of s.mar) mariposa(m.x + Math.sin(m.t * 5) * 20, m.y, t, m.col);
        partes(s);
        if (s.combo >= 2 && s.reloj - s.ult < 1.2) {
          const f = 1 - (s.reloj - s.ult) / 1.2;
          rr(W / 2 - 92, 40, 184, 44, 22, '#382B26cc'); rr(W / 2 - 78, 74, 156 * f, 5, 3, COL.amarillo);
          texto(`${s.combo} seguidos  ×${s.mult}`, W / 2, 59, 24, '#fff', 'center', null);
        }
        if (s.aviso > 0) { const k = 1 + Math.max(0, s.aviso - .8) * 1.5; texto(s.avisoTxt, W / 2, 130, 46 * k, COL.naranja) }
        if (!s.toco && s.g.length) { const b = s.g.reduce((a, z) => z.y < a.y && z.y < H - 40 ? z : a, s.g[0]); if (b.y < H - 20) PJ.mano(gx(b), b.y + 10, t) }
        PJ.barra(s.t / T);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });

  /* =====================================================================
     3. Memoria de animales (4 parejas, tarjetas grandes)
     ===================================================================== */
  const ANI = {
    conejo: ['Conejo', `<ellipse cx="24" cy="14" rx="6" ry="15" fill="#f4f1ee"/><ellipse cx="40" cy="14" rx="6" ry="15" fill="#f4f1ee"/><ellipse cx="24" cy="15" rx="3" ry="10" fill="#ffc2d4"/><ellipse cx="40" cy="15" rx="3" ry="10" fill="#ffc2d4"/><circle cx="32" cy="38" r="18" fill="#f4f1ee"/><circle cx="25" cy="35" r="3" fill="#222"/><circle cx="39" cy="35" r="3" fill="#222"/><ellipse cx="32" cy="42" rx="3" ry="2" fill="#ff8fb0"/><circle cx="22" cy="43" r="3" fill="#ffc2d4"/><circle cx="42" cy="43" r="3" fill="#ffc2d4"/>`],
    buho: ['Búho', `<ellipse cx="32" cy="36" rx="20" ry="22" fill="#a0693a"/><path d="M14 20L20 10L26 18ZM50 20L44 10L38 18Z" fill="#a0693a"/><ellipse cx="32" cy="44" rx="12" ry="12" fill="#e8c9a0"/><circle cx="24" cy="30" r="8" fill="#fff"/><circle cx="40" cy="30" r="8" fill="#fff"/><circle cx="24" cy="30" r="4" fill="#222"/><circle cx="40" cy="30" r="4" fill="#222"/><path d="M29 37L35 37L32 42Z" fill="#f5a623"/>`],
    rana: ['Rana', `<ellipse cx="32" cy="40" rx="22" ry="16" fill="#5cc65a"/><circle cx="21" cy="24" r="9" fill="#5cc65a"/><circle cx="43" cy="24" r="9" fill="#5cc65a"/><circle cx="21" cy="24" r="5" fill="#fff"/><circle cx="43" cy="24" r="5" fill="#fff"/><circle cx="21" cy="25" r="2.6" fill="#222"/><circle cx="43" cy="25" r="2.6" fill="#222"/><path d="M22 44Q32 50 42 44" stroke="#2f7d34" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="16" cy="40" r="3" fill="#ff9fb5" opacity=".7"/><circle cx="48" cy="40" r="3" fill="#ff9fb5" opacity=".7"/>`],
    mariquita: ['Mariquita', `<circle cx="32" cy="16" r="9" fill="#222"/><circle cx="32" cy="38" r="20" fill="#e8453c"/><path d="M32 18V58" stroke="#222" stroke-width="2.5"/><circle cx="23" cy="32" r="4" fill="#222"/><circle cx="41" cy="32" r="4" fill="#222"/><circle cx="24" cy="46" r="3.5" fill="#222"/><circle cx="40" cy="46" r="3.5" fill="#222"/><circle cx="28" cy="15" r="2" fill="#fff"/><circle cx="36" cy="15" r="2" fill="#fff"/>`],
    pollito: ['Pollito', `<circle cx="32" cy="38" r="19" fill="#ffd84a"/><circle cx="32" cy="20" r="12" fill="#ffd84a"/><path d="M30 8Q32 2 34 8" stroke="#f0b400" stroke-width="3" fill="none"/><circle cx="27" cy="19" r="2.6" fill="#222"/><circle cx="37" cy="19" r="2.6" fill="#222"/><path d="M29 24L35 24L32 29Z" fill="#f08a2c"/><ellipse cx="16" cy="38" rx="5" ry="9" fill="#f5c13a"/><ellipse cx="48" cy="38" rx="5" ry="9" fill="#f5c13a"/>`],
    zorro: ['Zorro', `<path d="M12 16L22 34H8ZM52 16L42 34H56Z" fill="#f08a2c"/><path d="M10 26Q32 18 54 26L40 50Q32 56 24 50Z" fill="#f08a2c"/><path d="M22 40Q32 58 42 40L36 50Q32 54 28 50Z" fill="#fff"/><circle cx="24" cy="33" r="3" fill="#222"/><circle cx="40" cy="33" r="3" fill="#222"/><circle cx="32" cy="48" r="3" fill="#222"/>`],
    ardilla: ['Ardilla', `<path d="M46 54Q62 40 54 22Q48 10 40 20Q50 30 42 48Z" fill="#c06a2b"/><ellipse cx="28" cy="42" rx="14" ry="15" fill="#d9823a"/><circle cx="28" cy="24" r="11" fill="#d9823a"/><path d="M19 16L21 8L26 15ZM31 15L35 8L37 16Z" fill="#d9823a"/><circle cx="24" cy="23" r="2.4" fill="#222"/><circle cx="32" cy="23" r="2.4" fill="#222"/><ellipse cx="28" cy="44" rx="8" ry="9" fill="#f2c79a"/><circle cx="28" cy="28" r="1.8" fill="#382B26"/>`],
    cerdito: ['Cerdito', `<circle cx="32" cy="36" r="20" fill="#ffb3c6"/><path d="M15 20L20 30L26 22ZM49 20L44 30L38 22Z" fill="#ff9ab4"/><ellipse cx="32" cy="42" rx="9" ry="7" fill="#ff8fb0"/><circle cx="29" cy="42" r="2" fill="#c45b7a"/><circle cx="35" cy="42" r="2" fill="#c45b7a"/><circle cx="24" cy="31" r="2.8" fill="#222"/><circle cx="40" cy="31" r="2.8" fill="#222"/>`]
  };
  PJ.registrar({
    id: 'memo', nom: 'Memoria de animales', zona: ZONA, uni: 'jugadas', meta: [14, 9, 6], inv: true, html: true,
    txt: 'Voltea dos tarjetas. Si son el mismo animal, ¡se quedan! Encuentra las 4 parejas.',
    ayuda: 'Toca dos tarjetas',
    crear() {
      const sel = PJ.mezclar(Object.keys(ANI)).slice(0, 4), cartas = PJ.mezclar([...sel, ...sel]);
      const s = { sel: [], par: 0, jug: 0, bloq: 0 };
      const m = PJ.capa();
      m.innerHTML = `<style>.bk-memo .carta{background:linear-gradient(160deg,#5fbf7a,#2f7d4c);box-shadow:0 6px 0 #1f5a35,0 10px 16px #0004}.bk-memo .carta.ver{background:linear-gradient(#fff,#f0f9ec)}.bk-memo{grid-template-columns:repeat(4,minmax(0,1fr));max-width:720px}.bk-memo .cara svg{width:80%}.bk-memo .carta.ok{animation:bkSalta .5s}@keyframes bkSalta{40%{transform:scale(1.12) rotate(-4deg)}}</style>
      <div class="memo bk-memo">${cartas.map((k, i) => `<button class="carta" data-k="${k}" aria-label="Carta ${i + 1}"><span class="dorso">${PJ.RET ? `<img src="${PJ.RET}" alt="">` : '?'}</span><span class="cara"><svg viewBox="0 0 64 64">${ANI[k][1]}</svg><b>${ANI[k][0]}</b></span></button>`).join('')}</div>`;
      m.onclick = e => {
        const b = e.target.closest('.carta'); if (!b || s.bloq || s.fin || b.classList.contains('ver')) return;
        b.classList.add('ver'); b.setAttribute('aria-label', ANI[b.dataset.k][0]); PJ.sfx('whoosh'); PJ.tono(520, 780, .08, 'triangle', .1); s.sel.push(b);
        if (s.sel.length < 2) return;
        s.jug++; const [a, z] = s.sel;
        if (a.dataset.k == z.dataset.k) { a.classList.add('ok'); z.classList.add('ok'); s.sel = []; s.par++; PJ.bien(); PJ.sfx('destello'); if (s.par == 4) { setTimeout(() => PJ.sfx('fiesta'), 250); setTimeout(() => PJ.terminar(s.jug), 700) } }
        else { s.bloq = 1; setTimeout(() => PJ.sfx('uhoh'), 350); setTimeout(() => { PJ.sfx('whoosh'); for (const x of [a, z]) { x.classList.remove('ver'); x.setAttribute('aria-label', 'Carta') } s.sel = []; s.bloq = 0 }, 1100) }
      };
      s.up = () => PJ.hud(`${s.jug} jugadas`, `${s.par}/4 parejas`);
      return s;
    }
  });

  /* =====================================================================
     4. Paco corre por el bosque (45 s, sin vidas: chocar solo lo frena)
     ===================================================================== */
  PJ.registrar({
    id: 'corre', nom: 'Paco corre', zona: ZONA, uni: 'mieles', meta: [8, 25, 40],
    txt: 'Paco corre por el bosque. Toca la pantalla para saltar troncos y hongos, y recoge toda la miel que puedas.',
    ayuda: 'Toca para saltar',
    crear() {
      const G = 440, PX = 160, PH = 115, T = 45;
      const s = { y: G, vy: 0, ob: [], mi: [], v: 300, d: 0, mel: 0, golpe: 0, gap: 600, t: T, fx: [], parts: [], toco: 0 };
      s.salto = () => { s.toco = 1; if (s.y >= G - .5) { s.vy = -900; s.aire = 1; PJ.sfx('salto') } };
      s.ptr = (x, y, down) => { if (down) s.salto() };
      s.up = dt => {
        s.t -= dt; s.golpe -= dt;
        const vel = s.golpe > 0 ? s.v * .45 : s.v;
        s.v = Math.min(520, s.v + 6 * dt); const dx = vel * dt; s.d += dx;
        s.vy += 2300 * dt; s.y += s.vy * dt; if (s.y > G) { s.y = G; s.vy = 0; if (s.aire) { s.aire = 0; PJ.sfx('tambor') } }   // aterriza
        s.gap -= dx;
        if (s.gap <= 0) {
          s.ob.push({ x: W + 40, w: rnd(44, 64), h: rnd(34, 58), k: Math.random() < .5 ? 'tronco' : 'hongo' });
          s.gap = s.v * rnd(1.4, 2.3);
          if (Math.random() < .7) s.mi.push({ x: W + 40 + s.gap * .45, y: G - 60 });              // en el piso: cualquiera la coge
          if (Math.random() < .6) for (let k = 0; k < 3; k++) s.mi.push({ x: W + 40 + k * 46, y: G - 150 - Math.sin(k / 2 * Math.PI) * 50 }); // en arco sobre el obstáculo
        }
        for (const o of s.ob) o.x -= dx; for (const m of s.mi) m.x -= dx;
        for (const o of s.ob) if (!o.hit && s.golpe <= 0 && PX + 20 > o.x + 10 && PX - 20 < o.x + o.w - 10 && s.y > G - o.h + 10) {
          o.hit = 1; s.golpe = 1; PJ.sfx('golpe'); PJ.sfx('uhoh'); PJ.flota(s, PX, s.y - PH - 10, '¡Uy!', COL.naranja);
        }
        for (const m of s.mi) if (!m.ok && Math.abs(m.x - PX) < 44 && Math.abs(m.y - (s.y - PH * .55)) < 70) {
          m.ok = 1; s.mel++; sonar('miel', () => PJ.sfx('moneda'), 70); PJ.flota(s, m.x, m.y - 20, '+1'); chispas(s, m.x, m.y, ['#ffcf4a', '#f0a020', '#fff'], 8, 160);
          if (s.mel % 5 == 0) { PJ.reac(s, 'celebra', .6); PJ.sfx('destello') }
        }
        s.ob = s.ob.filter(o => o.x > -90); s.mi = s.mi.filter(m => !m.ok && m.x > -40);
        PJ.hud(`${s.mel} mieles`, `${Math.max(0, Math.ceil(s.t))} s`);
        if (s.t <= 0) PJ.terminar(s.mel);
      };
      s.dib = t => {
        fondo(G - 40, t, s.d);
        for (const o of s.ob) {
          const cx = o.x + o.w / 2; sombra(cx, G + 4, o.w * .6, .25);
          if (o.k == 'hongo') hongo(cx, G + 2, o.h / 48);
          else { rr(o.x, G - o.h * .7, o.w, o.h * .7, o.h * .35, '#8a5a34'); el(o.x + o.w - 4, G - o.h * .35, o.h * .3, o.h * .35, '#d9a86a'); el(o.x + o.w - 4, G - o.h * .35, o.h * .16, o.h * .19, '#b98550'); rr(o.x + 8, G - o.h * .6, o.w * .5, 3, 2, '#6e4426') }
        }
        for (const m of s.mi) { sombra(m.x, G + 4, 8, .12); c.save(); c.translate(m.x, m.y); c.scale(1.2, 1.2); PJ.miel(0, 0); c.restore() }
        const r = s._reac && s._reac.t > 0 ? (s._reac.t -= s._dt, s._reac.st) : null;
        const st = s.golpe > .6 ? 'auch' : s.y < G - 1 ? 'salto' : r || 'camina';
        PJ.paco(PX, s.y, PH, { st, t, face: 1 }, G);
        partes(s);
        if (!s.toco) PJ.mano(W / 2, H / 2 - 20, t);
        PJ.barra(s.t / T);
        s.fx = PJ.textos(s.fx, s._dt);
      };
      return s;
    }
  });
})();
