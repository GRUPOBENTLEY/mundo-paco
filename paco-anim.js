/* Paco animado: hojas de cuadros sacadas de clips de video del Paco oficial (Higgsfield + Kling).
   Misma interfaz que usaba el modelo 3D: pose(o), dib(ctx,x,y,alto), lienzo(ctx,w,h), retrato().
   Las hojas van como <img data-anim="nombre" data-n data-w data-h data-fps data-oso> en el HTML. */
(function () {
  const ESTADO = { quieto: 'quieto', saludo: 'saludo', camina: 'camina', arriba: 'atrapa',
                   salto: 'salto', auch: 'auch', celebra: 'celebra' };
  window.crearPacoAnim = function () {
    const A = {};
    document.querySelectorAll('img[data-anim]').forEach(im => {
      const d = im.dataset;
      A[d.anim] = { im, n: +d.n, w: +d.w, h: +d.h, fps: +d.fps, oso: +d.oso || 0.95,
                    loop: d.loop !== 'no' };
    });
    if (!A.quieto) return null;
    let o = { st: 'quieto', t: 0, face: 0 }, lado = 1, ultSt = '', t0 = 0;
    const lien = document.createElement('canvas');
    function cuadro() {
      const a = A[ESTADO[o.st]] || A.quieto;
      if (o.st !== ultSt) { ultSt = o.st; t0 = o.t || 0 }
      let k = Math.floor(((o.t || 0) - (a.loop ? 0 : t0)) * a.fps);
      k = a.loop ? ((k % a.n) + a.n) % a.n : Math.min(Math.max(k, 0), a.n - 1);
      if (o.face > 0.15) lado = 1; else if (o.face < -0.15) lado = -1;
      return { a, k };
    }
    function dibujar(ctx, x, y, alto) {
      const { a, k } = cuadro();
      if (!a.im.complete || !a.im.naturalWidth) return;
      const h = alto / a.oso, w = h * a.w / a.h;
      const espejo = o.st === 'camina' || o.st === 'salto' ? lado < 0 : false;
      ctx.save();
      ctx.translate(x, y);
      if (espejo) ctx.scale(-1, 1);
      ctx.drawImage(a.im, k * a.w, 0, a.w, a.h, -w / 2, -h, w, h);
      ctx.restore();
    }
    return {
      pose(n) { o = n || o },
      dib(ctx, x, y, alto) { dibujar(ctx, x, y, alto) },
      lienzo(ctx, W, H) { ctx.clearRect(0, 0, W, H); dibujar(ctx, W / 2, H * 0.97, H * 0.88) },
      retrato() { const r = document.querySelector('img[data-retrato]'); return r ? r.getAttribute('src') : '' },
      canvas: lien,
    };
  };
})();
