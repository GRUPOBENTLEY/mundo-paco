/* Juegos Paco · motor común.
   Cada minijuego se registra con PJ.registrar({...}) desde juegos/*.js (ver juegos/LEEME.md).
   El tablero y el orden de los niveles viven en index.html (MUNDO). */
(function () {
  const $ = i => document.getElementById(i);
  const W = 800, H = 500;
  const cv = $('lienzo'), c = cv.getContext('2d');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const mezclar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };

  /* ---------- Paleta Bentley ---------- */
  const COL = {
    caramelo: '#8A5016', cafe: '#382B26', beige: '#DBAD81', negro: '#1D1D1B', crema: '#F6EBDD', arena: '#EBD7BC',
    rojo: '#d94a4a', azul: '#3a7bd5', verde: '#3f9a52', amarillo: '#f5c13a', rosa: '#ef7fa8', lila: '#9b72d0', naranja: '#f08a2c', gris: '#9aa3ad'
  };
  const COLORES = [['Rojo', COL.rojo], ['Azul', COL.azul], ['Verde', COL.verde], ['Amarillo', COL.amarillo], ['Rosado', COL.rosa], ['Morado', COL.lila]];

  /* ---------- Paco ---------- */
  const P = window.crearPacoAnim ? window.crearPacoAnim() : null;
  const RET = P ? P.retrato() : '';
  function sombra(x, y, w, a = .28) { c.globalAlpha = a; el(x, y, w, w * .22, '#2a1a10'); c.globalAlpha = 1 }
  /* o = {st:'quieto'|'camina'|'arriba'|'salto'|'auch'|'celebra'|'saludo', t: segundos, face: -1..1 (camina/salto miran a ese lado)} */
  function paco(x, y, alto, o, suelo) {
    sombra(x, suelo ?? y, alto * .26 * (suelo != null ? clamp(1 - (suelo - y) / 260, .4, 1) : 1));
    if (!P) return; P.pose(o); P.dib(c, x, y, alto);
  }
  /* Reacción temporal: PJ.reac(s,'celebra',1.2) y luego PJ.pacoReac(s, x, y, alto, t, 'quieto') en dib */
  function reac(s, st, dur = 1) { s._reac = { st, t: dur } }
  function pacoReac(s, x, y, alto, t, base = 'quieto', face = 0) {
    const r = s._reac; let st = base;
    if (r && r.t > 0) { st = r.st; r.t -= s._dt || 0 }
    paco(x, y, alto, { st, t, face });
  }

  /* ---------- Sonido ---------- */
  /* En celular (sobre todo iPhone) el sonido solo arranca dentro de un toque del niño y se apaga al salir de la app:
     se crea y se "despierta" en cada toque. audioSession 'playback' hace que suene aunque el iPhone esté en silencio. */
  let ac, mudo = false;
  const AC = window.AudioContext || window.webkitAudioContext;
  function despertar() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      if (!ac && AC) { ac = new AC(); const b = ac.createBuffer(1, 1, 22050), s0 = ac.createBufferSource(); s0.buffer = b; s0.connect(ac.destination); s0.start(0) }
      if (ac && ac.state !== 'running') ac.resume();
    } catch (e) { }
  }
  for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, despertar, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) despertar() });
  /* Todo el sonido pasa por "maestro": así el botón 🔊 apaga los efectos de una vez */
  let maestro = null;
  function salida() { if (!ac) despertar(); if (!ac) return null; if (ac.state !== 'running') ac.resume(); if (!maestro) { const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination); maestro = ac.createGain(); maestro.gain.value = 1.6; maestro.connect(comp) } return maestro }
  /* tono que va de f0 a f1 Hz */
  function tono(f0, f1, dur, tipo = 'sine', vol = .16, espera = 0) {
    const out = salida(); if (!out || mudo) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + espera;
    o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .05);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .08);
  }
  /* ruido filtrado (agua, viento, mordiscos) */
  let ruidoB = null;
  function ruido(dur, frec, vol = .2, espera = 0, tipoF = 'bandpass', frec2) {
    const out = salida(); if (!out || mudo) return;
    if (!ruidoB) { ruidoB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruidoB.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1 }
    const s0 = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + espera;
    s0.buffer = ruidoB; f.type = tipoF; f.frequency.setValueAtTime(frec, t); if (frec2) f.frequency.exponentialRampToValueAtTime(frec2, t + dur); f.Q.value = 1.2;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s0.connect(f).connect(g).connect(out); s0.start(t); s0.stop(t + dur + .02);
  }
  function son(f, d = .08, tipo = 'triangle') { tono(f, f, d, tipo, .14) }
  /* Efectos con nombre: PJ.sfx('pop'). Hechos con el sintetizador del navegador (no son archivos) */
  const SFX = {
    toque: () => tono(620, 520, .04, 'sine', .07),                      // toque suave en cualquier parte
    pop: () => { tono(380, 1100, .07, 'sine', .2); ruido(.05, 2500, .05) }, // reventar burbuja/globo
    burbuja: () => { tono(300, 1300, .12, 'sine', .14); tono(500, 1700, .08, 'sine', .07, .07) },
    boing: () => { tono(180, 420, .12, 'triangle', .18); tono(420, 200, .22, 'triangle', .12, .12) },
    salto: () => tono(280, 720, .16, 'square', .08),
    golpe: () => { tono(160, 55, .16, 'sine', .3); ruido(.08, 300, .12) },
    agua: () => { ruido(.35, 900, .22, 0, 'bandpass', 300); tono(700, 250, .12, 'sine', .08) },
    mordisco: () => { ruido(.05, 1800, .25); ruido(.05, 1400, .22, .09); ruido(.05, 1600, .18, .18) },
    whoosh: () => ruido(.3, 400, .2, 0, 'bandpass', 2500),
    rugido: () => { tono(110, 70, .5, 'sawtooth', .12); ruido(.45, 250, .14, 0, 'lowpass') },
    zap: () => tono(1400, 260, .18, 'sawtooth', .07),
    destello: () => [1318, 1568, 2093, 2637].forEach((f, k) => tono(f, f, .1, 'sine', .08, k * .05)),
    campana: () => { tono(1046, 1046, .5, 'sine', .14); tono(2093, 2093, .35, 'sine', .05) },
    moneda: () => { tono(988, 988, .06, 'square', .07); tono(1319, 1319, .2, 'square', .07, .07) },
    clic: () => tono(1500, 1100, .025, 'square', .05),
    uhoh: () => { tono(420, 400, .14, 'triangle', .16); tono(330, 300, .24, 'triangle', .16, .17) },
    error: () => tono(200, 150, .2, 'square', .08),
    tambor: () => { tono(140, 60, .12, 'sine', .3) },
    fiesta: () => [523, 659, 784, 1046, 1318].forEach((f, k) => tono(f, f, .14, 'triangle', .12, k * .08)),
  };
  function sfx(n) { try { (SFX[n] || SFX.toque)() } catch (e) { } }
  const bien = () => { tono(660, 660, .07, 'triangle', .14); tono(880, 880, .1, 'triangle', .14, .07); tono(1320, 1320, .14, 'sine', .07, .14) };
  const mal = () => sfx('uhoh');

  /* ---------- Música de fondo (archivo, suena aunque el iPhone esté en silencio) ---------- */
  const KM = 'pacoJuegos.musica';
  let sinMusica = localStorage.getItem(KM) === '0';
  /* Cada mundo tiene su música; el tablero tiene la suya. Volumen bajo: lo que más suena son los efectos */
  const PISTAS = { inicio: 'musica', bosque: 'bosque', mar: 'mar', dulces: 'dulces', dinos: 'dinos', espacio: 'espacio' };
  const VOL_MUSICA = { inicio: .16, juego: .11 };
  let pista = 'inicio';
  const musica = new Audio('sonidos/musica.m4a?v=2'); musica.loop = true; musica.preload = 'auto'; musica.volume = VOL_MUSICA.inicio;
  function pistaDeZona(z) { z = (z || '').toLowerCase(); return z.includes('bosque') ? 'bosque' : z.includes('mar') ? 'mar' : z.includes('dulce') ? 'dulces' : z.includes('dino') ? 'dinos' : z.includes('espacio') ? 'espacio' : 'inicio' }
  function ponerPista(p) {
    if (p === pista) return tocarMusica();
    pista = p; musica.src = 'sonidos/' + PISTAS[p] + '.m4a?v=2'; musica.currentTime = 0; tocarMusica();
  }
  function tocarMusica() {
    if (sinMusica || document.hidden) return;
    musica.volume = pista === 'inicio' ? VOL_MUSICA.inicio : VOL_MUSICA.juego;
    if (musica.paused) musica.play().catch(() => { });
  }
  addEventListener('pointerdown', tocarMusica, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) musica.pause(); else tocarMusica() });
  function verMusica() { const b = $('musica'); if (b) { b.textContent = sinMusica ? '🎵✕' : '🎵'; b.setAttribute('aria-label', sinMusica ? 'Poner música' : 'Quitar música'); b.classList.toggle('apagado', sinMusica) } }

  /* ---------- Dibujo ---------- */
  function el(x, y, rx, ry, f) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2); c.fill() }
  function rr(x, y, w, h, r, f) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
  function bola(x, y, r, c1, c2) { const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, c1); g.addColorStop(1, c2); el(x, y, r, r, g) }
  function aclarar(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(r)},${f(g)},${f(b)})` }
  function texto(t, x, y, tam = 28, col = COL.cafe, al = 'center', borde = '#fff') {
    c.font = `800 ${tam}px "Baloo 2",sans-serif`; c.textAlign = al; c.textBaseline = 'middle';
    if (borde) { c.lineWidth = Math.max(3, tam / 6); c.strokeStyle = borde; c.lineJoin = 'round'; c.strokeText(t, x, y) }
    c.fillStyle = col; c.fillText(t, x, y); c.textBaseline = 'alphabetic';
  }
  /* Textos flotantes: s.fx=[] ; PJ.flota(s,x,y,'+1','#3f9a52') ; en dib: s.fx=PJ.textos(s.fx,s._dt) */
  function flota(s, x, y, txt, col = COL.verde) { (s.fx = s.fx || []).push({ x, y, txt, col, t: .8 }) }
  function textos(fx, dt) {
    for (const f of fx) { f.t -= dt; f.y -= 40 * dt; c.globalAlpha = Math.max(0, f.t / .8); texto(f.txt, f.x, f.y, 28, f.col); c.globalAlpha = 1 }
    return fx.filter(f => f.t > 0);
  }
  function cielo(gy, a = '#7cc4f5', b = '#e3f4ff') { const g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, gy) }
  function suelo(gy, a = '#8bd66a', b = '#4fa53f') { const n = c.createLinearGradient(0, gy, 0, H); n.addColorStop(0, a); n.addColorStop(1, b); c.fillStyle = n; c.fillRect(0, gy, W, H - gy) }
  function cieloPrado(gy) { cielo(gy); suelo(gy) }
  function colinas(off, y, col, alto) { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = -240; x <= W + 240; x += 40) { const xx = x - (off % 240); c.lineTo(xx, y - Math.sin((x / 240) * Math.PI * 2) * alto) } c.lineTo(W, H); c.fill() }
  function arbolC(x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); sombra(0, 4, 34, .22); rr(-6, -30, 12, 34, 4, '#7a4a26'); bola(0, -56, 32, '#8be070', '#2f7d34'); bola(-18, -40, 20, '#8be070', '#2f7d34'); bola(18, -42, 19, '#8be070', '#2f7d34'); c.restore() }
  function nubeC(x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); el(0, 0, 40, 18, '#fff'); el(-24, 6, 26, 14, '#fff'); el(26, 6, 28, 14, '#fff'); el(0, 12, 54, 7, '#dbeefc'); c.restore() }
  function sol(x, y, r = 40) { c.globalAlpha = .3; el(x, y, r * 1.6, r * 1.6, '#ffe066'); c.globalAlpha = 1; bola(x, y, r, '#fff6b0', '#ffd23c') }
  /* Interior del taller/tienda Bentley: pared crema con zócalo de madera y piso */
  function interior(gy, pared = COL.crema) {
    c.fillStyle = pared; c.fillRect(0, 0, W, gy);
    c.globalAlpha = .07; for (let x = 0; x < W; x += 40) { c.fillStyle = COL.caramelo; c.fillRect(x, 0, 20, gy) } c.globalAlpha = 1;
    rr(0, gy - 26, W, 26, 0, COL.beige); rr(0, gy - 26, W, 5, 0, '#c99a6b');
    const g = c.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#c9935f'); g.addColorStop(1, '#9a6a3c'); c.fillStyle = g; c.fillRect(0, gy, W, H - gy);
    c.globalAlpha = .12; c.fillStyle = COL.cafe; for (let x = 0; x < W; x += 90) c.fillRect(x, gy, 3, H - gy); c.globalAlpha = 1;
  }
  /* Letrero de marca: tablero café con texto beige */
  function letrero(x, y, txt, tam = 22) { c.font = `800 ${tam}px "Baloo 2",sans-serif`; const w = c.measureText(txt).width + 30; rr(x - w / 2, y - tam * .8, w, tam * 1.6, 10, COL.cafe); texto(txt, x, y, tam, COL.beige, 'center', null) }

  /* Prendas (mismas siluetas que las tarjetas de memoria), centradas en x,y; tam = alto aprox. en px */
  const RUTAS = {
    camiseta: 'M20 10L28 14Q32 18 36 14L44 10L56 20L50 28L46 25V54H18V25L14 28L8 20Z',
    chaqueta: 'M20 10L28 13L32 18L36 13L44 10L54 18L58 50H50L47 26V56H17V26L14 50H6L10 18Z',
    buzo: 'M18 12Q32 4 46 12L56 22L58 52H50L47 30V56H17V30L14 52H6L8 22Z',
    pantalon: 'M18 8H46L50 58H36L32 26L28 58H14Z',
    vestido: 'M24 8H40L42 22L54 58H10L22 22Z',
    gorro: 'M12 44Q12 16 32 16Q52 16 52 44Z',
    medias: 'M22 6H40V36L50 46Q54 56 44 58H26Q16 58 18 46L22 38Z',
    falda: 'M20 14H44L54 52H10Z'
  };
  const PRENDAS = Object.keys(RUTAS);
  const NOMBRE = { camiseta: 'Camiseta', chaqueta: 'Chaqueta', buzo: 'Buzo', pantalon: 'Pantalón', vestido: 'Vestido', gorro: 'Gorro', medias: 'Medias', falda: 'Falda' };
  const P2 = {}; for (const k in RUTAS) P2[k] = new Path2D(RUTAS[k]);
  function prenda(x, y, tipo, col = COL.caramelo, tam = 60, rot = 0) {
    c.save(); c.translate(x, y); c.rotate(rot); const k = tam / 56; c.scale(k, k); c.translate(-32, -32);
    c.save(); c.translate(2, 3); c.fillStyle = '#0003'; c.fill(P2[tipo]); c.restore();
    const g = c.createLinearGradient(0, 6, 0, 58); g.addColorStop(0, aclarar(col, .25)); g.addColorStop(1, aclarar(col, -.15));
    c.fillStyle = g; c.fill(P2[tipo]); c.lineWidth = 1.5; c.strokeStyle = aclarar(col, -.35); c.stroke(P2[tipo]);
    c.strokeStyle = '#fff8'; c.setLineDash([2, 3]);
    if (tipo == 'chaqueta') { c.beginPath(); c.moveTo(32, 18); c.lineTo(32, 56); c.stroke() }
    if (tipo == 'gorro') { c.setLineDash([]); rr(10, 42, 44, 11, 5, aclarar(col, -.2)); el(32, 12, 6, 6, '#fff') }
    c.restore();
  }
  function caja(x, y, w, h, col = '#c9935f', tapa = true) {
    rr(x, y, w, h, 4, col); c.fillStyle = '#0002'; c.fillRect(x + w * .6, y, w * .4, h);
    if (tapa) { rr(x - 3, y - 6, w + 6, 10, 3, aclarar(col, .12)); c.fillStyle = '#e9d3a6'; c.fillRect(x + w / 2 - 5, y - 6, 10, h + 6) }
  }
  function boton(x, y, r, col) { bola(x, y, r, aclarar(col, .4), aclarar(col, -.2)); for (const [a, b] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) el(x + a * r, y + b * r, r * .13, r * .13, aclarar(col, -.45)) }
  function carrete(x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); rr(-16, -22, 32, 6, 2, '#c99a6b'); rr(-16, 16, 32, 6, 2, '#c99a6b'); rr(-12, -16, 24, 32, 3, col); c.strokeStyle = '#0002'; for (let i = -12; i < 16; i += 5) { c.beginPath(); c.moveTo(-12, i); c.lineTo(12, i + 3); c.stroke() } c.restore() }
  function miel(x, y) { const g = c.createLinearGradient(x - 16, 0, x + 16, 0); g.addColorStop(0, '#ffcf4a'); g.addColorStop(.6, '#f0a020'); g.addColorStop(1, '#b86e0a'); rr(x - 16, y - 14, 32, 30, 10, g); el(x - 8, y - 4, 4, 7, '#fff8'); rr(x - 18, y - 21, 36, 9, 4, '#8a5a34'); rr(x - 18, y - 21, 36, 3, 2, '#b07a4a') }
  function fresa(x, y) { const g = c.createRadialGradient(x - 5, y - 5, 2, x, y, 18); g.addColorStop(0, '#ff8a96'); g.addColorStop(1, '#c81d32'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 15, y - 8); c.quadraticCurveTo(x, y - 16, x + 15, y - 8); c.quadraticCurveTo(x + 12, y + 10, x, y + 17); c.quadraticCurveTo(x - 12, y + 10, x - 15, y - 8); c.fill(); el(x - 6, y - 12, 7, 3.5, '#3fa34d'); el(x + 6, y - 12, 7, 3.5, '#2f8a3d'); for (const [a, b] of [[-6, -2], [5, 0], [-1, 6], [6, 7], [-6, 7]]) el(x + a, y + b, 1.3, 1.8, '#ffe08a') }
  function abeja(x, y, t) { const w = 6 + Math.abs(Math.sin(t * 30)) * 5; c.globalAlpha = .75; el(x - 6, y - 13, 7, w, '#fff'); el(x + 6, y - 13, 7, w, '#fff'); c.globalAlpha = 1; bola(x, y, 15, '#fff08a', '#e0a800'); c.fillStyle = '#222'; c.fillRect(x - 6, y - 12, 4, 24); c.fillRect(x + 3, y - 11, 4, 22); el(x + 13, y - 3, 2, 2, '#222') }
  function estrella(x, y, r, col = '#ffc93c') { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2) } c.closePath(); c.fill(); c.strokeStyle = '#c8901a'; c.lineWidth = 2; c.stroke() }
  /* Barra de tiempo arriba: PJ.barra(frac) */
  function barra(f, col = COL.caramelo) { rr(20, 14, W - 40, 12, 6, '#0002'); rr(20, 14, (W - 40) * clamp(f, 0, 1), 12, 6, col) }
  /* Mano guía para niños que no leen: PJ.mano(x, y, t, dx, dy) dibuja un dedo que toca (dx/dy ≠ 0: va y viene para enseñar a arrastrar) */
  function mano(x, y, t, dx = 0, dy = 0) {
    const k = (Math.sin(t * 3) + 1) / 2, px = x + dx * (k - .5) * 2, py = y + dy * (k - .5) * 2;
    const toque = dx || dy ? .6 : (t * 1.5) % 1;
    c.globalAlpha = .45 * (1 - toque); el(px, py, 16 + toque * 30, 16 + toque * 30, '#fff'); c.globalAlpha = 1;
    c.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
    c.save(); c.shadowColor = '#0006'; c.shadowBlur = 8; c.fillText('👆', px + 8, py - 4 + (dx || dy ? 0 : Math.sin(t * 6) * 6)); c.restore(); c.textBaseline = 'alphabetic';
  }

  /* ---------- Registro, progreso y flujo ---------- */
  const JUEGOS = {};
  let MUNDO = [];
  let prog = { st: {}, best: {}, pos: 0 };
  const KEY = 'pacoJuegos.v2';
  /* Jugadores: cada niño tiene su nombre, su animalito y su propio progreso. Todo se guarda solo en este celular (localStorage). */
  const KP = 'pacoJuegos.perfiles', KA = 'pacoJuegos.actual';
  const AVAS = ['🐻', '🦊', '🐰', '🐸', '🦄', '🦖', '🐱', '🐶', '🐼', '🐯'];
  let perfil = null;
  const esc = t => String(t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const lsGet = (k, def) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? def } catch (e) { return def } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  const perfiles = () => lsGet(KP, []);
  const keyDe = id => KEY + '.' + id;
  const guardar = () => lsSet(perfil ? keyDe(perfil.id) : KEY, prog);
  function usarPerfil(p) {
    perfil = p; try { localStorage.setItem(KA, p.id) } catch (e) { }
    const g = lsGet(keyDe(p.id), null); prog = g && g.st ? g : { st: {}, best: {}, pos: 0 };
    PJ.onPerfil && PJ.onPerfil(p);
  }
  function crearPerfil(nom, ava) {
    const ps = perfiles(), p = { id: Date.now().toString(36), nom: nom.trim().slice(0, 14), ava };
    if (!ps.length) { const viejo = lsGet(KEY, null); if (viejo && viejo.st) lsSet(keyDe(p.id), viejo) } // el primer jugador hereda el progreso de antes
    ps.push(p); lsSet(KP, ps); usarPerfil(p);
  }
  function cargar(d) {
    const s = lsGet(KEY, null); if (s && s.st) prog = s;
    if (d && d.st && !Array.isArray(d.st)) prog = d;
    const ps = perfiles(), a = (() => { try { return localStorage.getItem(KA) } catch (e) { return null } })(), p = ps.find(x => x.id == a);
    if (p) { perfil = p; const g = lsGet(keyDe(p.id), null); prog = g && g.st ? g : { st: {}, best: {}, pos: 0 } }
  }
  /* Pantalla "¿Quién va a jugar?" (o "¿Cómo te llamas?" si es la primera vez) */
  function elegirJugador() {
    const ps = perfiles();
    if (!ps.length) return nuevoJugador(true);
    const acc = { nuevo: () => nuevoJugador(false) };
    ps.forEach(p => acc['p' + p.id] = () => usarPerfil(p));
    if (perfil) acc.cerrar = () => { };
    modal(`<img class="mlogo-top" src="img/logo-bentley-kids.png" alt="Bentley Kids"><h3>¿Quién va a jugar?</h3>
      <div class="jugadores">${ps.map(p => `<button class="jug" data-a="p${p.id}"><span>${p.ava}</span>${esc(p.nom)}</button>`).join('')}
      <button class="jug nuevo" data-a="nuevo"><span>＋</span>Nuevo</button></div>`, acc, true);
  }
  function nuevoJugador(primera) {
    const acc = {
      listo: () => {
        const nom = ($('pnom').value || '').trim(), ava = (document.querySelector('input[name=pava]:checked') || {}).value || '🐻';
        if (!nom) return nuevoJugador(primera);
        crearPerfil(nom, ava); bien();
      }
    };
    if (!primera) acc.volver = elegirJugador; else acc.bloq = 1;
    modal(`<img class="mlogo-top" src="img/logo-bentley-kids.png" alt="Bentley Kids">${RET ? `<img src="${RET}" alt="Paco">` : ''}<h3>${primera ? '¡Hola! Soy Paco' : 'Nuevo jugador'}</h3><p>¿Cómo te llamas?</p>
      <input id="pnom" class="pnom" maxlength="14" autocomplete="off" placeholder="Tu nombre" aria-label="Tu nombre">
      <p class="peq">Escoge tu animalito</p>
      <div class="avas">${AVAS.map((a, i) => `<label><input type="radio" name="pava" value="${a}" ${i ? '' : 'checked'}><span>${a}</span></label>`).join('')}</div>
      <div class="acc"><button class="btn" data-a="listo">¡A jugar!</button>${primera ? '' : '<button class="btn2" data-a="volver">Volver</button>'}</div>`, acc, true);
    const i = $('pnom'); if (!matchMedia('(pointer:coarse)').matches) i.focus(); i.onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); $('mcard').querySelector('[data-a=listo]').click() } };
  }
  const estrellas = (n, v) => n.inv ? (v <= n.meta[2] ? 3 : v <= n.meta[1] ? 2 : v <= n.meta[0] ? 1 : 0) : n.meta.filter(m => v >= m).length;

  let juego = null, actual = null, raf = 0, ult = 0; const teclas = {};
  const hud = (a, b) => { $('h1').textContent = a; $('h2').textContent = b };
  function loop(ts) {
    if (!juego || juego.fin) return;
    const dt = clamp((ts - ult) / 1000 || 0, 0, .05); ult = ts; juego._dt = dt;
    juego.up && juego.up(dt); if (juego.fin) return;
    c.save(); juego.dib && juego.dib(ts / 1000); c.restore();
    raf = requestAnimationFrame(loop);
  }
  function empezar(id) {
    const n = JUEGOS[id]; actual = id;
    $('mapa').hidden = true; $('juego').hidden = false; document.body.classList.add('jugando'); pantallaCompleta(true); ponerPista(pistaDeZona(n.zona)); $('modal').hidden = true; $('jtit').textContent = n.nom;
    $('escena').classList.toggle('html', !!n.html);
    $('capa').innerHTML = ''; $('capa').onclick = null;
    $('ayuda').textContent = n.ayuda || ''; hud('', '');
    for (const k in teclas) teclas[k] = 0;
    juego = n.crear(); juego.fx = juego.fx || [];
    cancelAnimationFrame(raf); ult = performance.now(); raf = requestAnimationFrame(loop);
    window.scrollTo({ top: 0 }); const d = document.getElementById('desliza'); if (d) d.scrollTop = 0;
  }
  function terminar(v) {
    if (!juego || juego.fin) return; juego.fin = 1; cancelAnimationFrame(raf);
    v = Math.round(v);
    const n = JUEGOS[actual], e = estrellas(n, v), prev = prog.st[actual] || 0;
    if (e > prev) prog.st[actual] = e;
    const b = prog.best[actual]; if (b == null || (n.inv ? v < b : v > b)) prog.best[actual] = v;
    const idx = MUNDO.indexOf(actual), sig = MUNDO[idx + 1];
    guardar(); e > 0 ? bien() : mal();
    const n2 = perfil ? ', ' + esc(perfil.nom) : '';
    const tit = [`¡Casi${n2}! Inténtalo otra vez`, `¡Lo lograste${n2}!`, `¡Muy bien${n2}!`, `¡Increíble${n2}!`][e];
    PJ.onFin && PJ.onFin({ id: actual, v, e, prev, sig });
    modal(`${RET ? `<img src="${RET}" alt="Paco">` : ''}<h3>${tit}</h3>${est(e)}<p><b style="font-size:26px">${v}</b> ${n.uni}</p><div class="metas">${metasTxt(n)}</div>
      <div class="acc">${sig && e > 0 ? '<button class="btn" data-a="sig">Siguiente juego</button>' : ''}<button class="${sig && e > 0 ? 'btn2' : 'btn'}" data-a="otra">Otra vez</button><button class="btn2" data-a="mapa">Mundo</button></div>`,
      { otra: () => empezar(actual), mapa: salir, sig: () => { salir(); PJ.irA && PJ.irA(sig) }, cerrar: salir });
  }
  const appInstalada = () => matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone;
  function pantallaCompleta(si) {
    if (!matchMedia('(pointer:coarse)').matches || appInstalada()) return;
    try {
      const d = document;
      if (si && !d.fullscreenElement && d.documentElement.requestFullscreen) d.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { })).catch(() => { });
      if (!si && d.fullscreenElement && d.exitFullscreen) d.exitFullscreen().catch(() => { });
    } catch (e) { }
  }
  function salir() { if (juego) juego.fin = 1; cancelAnimationFrame(raf); $('juego').hidden = true; $('mapa').hidden = false; document.body.classList.remove('jugando'); pantallaCompleta(false); ponerPista('inicio'); PJ.onSalir && PJ.onSalir() }

  /* ---------- Modal ---------- */
  let accion = {};
  /* Todas las ventanas llevan el logo Bentley Kids abajo (sinLogo=true cuando ya lo llevan arriba) */
  function modal(html, acc = {}, sinLogo) { accion = acc; $('mcard').innerHTML = html + (sinLogo ? '' : '<img class="mlogo" src="img/logo-bentley-kids.png" alt="Bentley Kids">'); $('modal').hidden = false; const b = $('mcard').querySelector('button'); b && b.focus() }
  function cerrar() { $('modal').hidden = true }
  $('mcard').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; cerrar(); if (accion[a]) accion[a]() });
  const est = s => `<div class="est" aria-label="${s} de 3 estrellas">${[0, 1, 2].map(k => k < s ? '★' : '<i>★</i>').join('')}</div>`;
  function metasTxt(n) {
    return n.inv ? n.meta.map((m, k) => `<span>${'★'.repeat(k + 1)} ${m} ${n.uni} o menos</span>`).join('')
      : n.meta.map((m, k) => `<span>${'★'.repeat(k + 1)} ${m} ${n.uni}</span>`).join('');
  }
  function intro(id) {
    const n = JUEGOS[id], b = prog.best[id];
    modal(`${RET ? `<img src="${RET}" alt="Paco">` : ''}<p class="zona">${n.zona || ''}</p><h3>${n.nom}</h3><p>${n.txt}</p><div class="metas">${metasTxt(n)}</div>${est(prog.st[id] || 0)}${b != null ? `<p>Tu mejor marca: <b>${b} ${n.uni}</b></p>` : ''}
    <div class="acc"><button class="btn" data-a="jugar">¡A jugar!</button><button class="btn2" data-a="cerrar">Volver</button></div>`, { jugar: () => empezar(id) });
  }

  /* ---------- Entrada ---------- */
  /* Si el juego está girado 90° (celular vertical), el lienzo se ve más alto que ancho: se convierte el toque a coordenadas del juego */
  function pos(e) {
    const r = cv.getBoundingClientRect();
    if (r.height > r.width) return { x: (e.clientY - r.top) * W / r.height, y: (r.right - e.clientX) * H / r.width };
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  cv.addEventListener('pointerdown', e => { if (juego && !juego.fin && juego.ptr) { cv.setPointerCapture(e.pointerId); const p = pos(e); juego.ptr(p.x, p.y, 1) } });
  cv.addEventListener('pointermove', e => { if (juego && !juego.fin && juego.ptr && (e.pointerType == 'mouse' || e.buttons)) { const p = pos(e); juego.ptr(p.x, p.y, 0, !!e.buttons) } });
  cv.addEventListener('pointerup', e => { if (juego && !juego.fin && juego.suelta) { const p = pos(e); juego.suelta(p.x, p.y) } });
  addEventListener('keydown', e => {
    if (e.key == 'Escape' && !$('modal').hidden) { if (accion.bloq) return; cerrar(); if (accion.cerrar) accion.cerrar(); return }
    if ($('juego').hidden || !juego || juego.fin || !$('modal').hidden) return;
    teclas[e.key] = 1;
    if ((e.key == ' ' || e.key == 'ArrowUp') && juego.salto) { e.preventDefault(); juego.salto() }
    if (juego.tecla) juego.tecla(e.key);
    if (e.key.startsWith('Arrow') || e.key == ' ') e.preventDefault();
  });
  addEventListener('keyup', e => { teclas[e.key] = 0 });
  $('volver').onclick = salir;
  mudo = localStorage.getItem('pacoJuegos.mudo') === '1';
  const verMudo = () => { $('mudo').textContent = mudo ? '🔇' : '🔊'; $('mudo').setAttribute('aria-label', mudo ? 'Activar sonidos' : 'Quitar sonidos') };
  verMudo(); verMusica();
  $('mudo').onclick = () => { mudo = !mudo; localStorage.setItem('pacoJuegos.mudo', mudo ? '1' : '0'); verMudo(); if (!mudo) sfx('pop') };
  if ($('musica')) $('musica').onclick = () => { sinMusica = !sinMusica; localStorage.setItem(KM, sinMusica ? '0' : '1'); verMusica(); if (sinMusica) musica.pause(); else tocarMusica() };
  /* toque suave cuando el niño toca el juego, para que nada se sienta mudo */
  cv.addEventListener('pointerdown', () => { if (juego && !juego.fin) sfx('toque') }, true);
  $('capa').addEventListener('pointerdown', e => { if (juego && !juego.fin && e.target.closest('button,.carta,[data-v],[role=button]')) sfx('toque') }, true);

  window.PJ = {
    W, H, c, cv, $, clamp, rnd, pick, mezclar, COL, COLORES, PRENDAS, NOMBRE, RET, teclas,
    paco, reac, pacoReac, son, sfx, tono, ruido, bien, mal, hud, terminar, modal, intro, empezar, salir, guardar, cargar,
    el, rr, bola, aclarar, texto, flota, textos, cielo, suelo, cieloPrado, colinas, arbolC, nubeC, sol, interior, letrero,
    prenda, caja, boton, carrete, miel, fresa, abeja, estrella, barra, sombra, mano,
    capa: () => $('capa'),
    JUEGOS, get prog() { return prog }, set prog(p) { prog = p }, estrellas,
    get perfil() { return perfil }, perfiles, elegirJugador, esc,
    setMundo(m) { MUNDO = m },
    registrar(def) { JUEGOS[def.id] = def },
  };
})();
