// Collares del gato: se dibujan con código (sin imágenes), en las mismas unidades de diseño que el cuerpo del gato.
// dibujar(c, tipo, pt, t, contorno): c = contexto del canvas · pt(x, y) → [x, y] (el cuerpo se dobla al respirar y al agacharse, y el collar con él)
//                                    t = tiempo en ms (para el balanceo del colgante) · contorno = si el gato lleva borde oscuro
// Se usa tanto sobre el gato (gato.js) como en las miniaturas del selector y de la guía de novedades.
(function (g) {
  const LISTA = [
    ['ninguno', 'Sin collar'], ['clasico', 'Cascabel'], ['turquesa', 'Plaquita'], ['corazon', 'Corazón'], ['lazo', 'Lazo'],
    ['panuelo', 'Pañuelo'], ['perlas', 'Perlas'], ['cadena', 'Cadena'], ['punk', 'Punk']
  ];

  function dibujar(c, tipo, pt, t, contorno) {
    if (!tipo || tipo === 'ninguno') return;
    const A = pt(390, 339), B1 = pt(428, 386), B2 = pt(602, 386), Z = pt(640, 339);   // el collar es una curva que rodea el cuello, justo debajo de la barbilla
    const ct = contorno ? 4 : 0, BD = '#1a1415';
    const bez = (u) => {
      const m = 1 - u;
      return [m * m * m * A[0] + 3 * m * m * u * B1[0] + 3 * m * u * u * B2[0] + u * u * u * Z[0],
              m * m * m * A[1] + 3 * m * m * u * B1[1] + 3 * m * u * u * B2[1] + u * u * u * Z[1]];
    };
    const curva = () => { c.beginPath(); c.moveTo(A[0], A[1]); c.bezierCurveTo(B1[0], B1[1], B2[0], B2[1], Z[0], Z[1]); };
    const banda = (w, col, sinBorde) => {
      c.lineCap = 'round'; c.lineJoin = 'round';
      if (ct && !sinBorde) { curva(); c.strokeStyle = BD; c.lineWidth = w + ct * 2; c.stroke(); }
      curva(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
    };
    const brillo = (w, col, dy) => { c.save(); c.translate(0, dy); curva(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); c.restore(); };
    const circ = (x, y, r, rel, borde, sw) => {
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
      if (borde) { c.strokeStyle = borde; c.lineWidth = sw || 2; c.stroke(); }
      if (rel) { c.fillStyle = rel; c.fill(); }
    };
    const medio = bez(0.5), sw = Math.sin((t || 0) / 650) * 2.5;
    const colgX = medio[0] + sw;

    switch (tipo) {
      case 'clasico': {            // banda roja con cascabel dorado
        banda(17, '#d6342c'); brillo(4, 'rgba(255,255,255,.32)', -4);
        const bx = colgX, by = medio[1] + 31;
        circ(bx, by, 17, '#f4c430', ct ? BD : '#b98a10', 3.6);
        circ(bx - 5.5, by - 6.5, 4.4, 'rgba(255,255,255,.7)');
        c.beginPath(); c.moveTo(bx - 15.5, by + 4); c.lineTo(bx + 15.5, by + 4); c.strokeStyle = '#8a6a10'; c.lineWidth = 2.6; c.lineCap = 'round'; c.stroke();
        circ(bx, by + 4, 3.2, '#5a4308');
        break;
      }
      case 'turquesa': {           // banda turquesa con puntadas y plaquita con huellita
        banda(16, '#1fbfae'); brillo(3.5, 'rgba(255,255,255,.3)', -4);
        for (let u = 0.07; u < 0.95; u += 0.07) { const q = bez(u); circ(q[0], q[1] + 1, 1.9, '#ffffff'); }
        const bx = colgX, by = medio[1] + 29;
        circ(bx, by, 15.5, '#e8eef1', ct ? BD : '#9aa6ad', 3.4);
        circ(bx, by + 3.5, 5.6, '#1fbfae');
        circ(bx - 6.8, by - 3.8, 2.5, '#1fbfae'); circ(bx, by - 7.2, 2.5, '#1fbfae'); circ(bx + 6.8, by - 3.8, 2.5, '#1fbfae');
        break;
      }
      case 'corazon': {            // banda rosa con corazón rojo
        banda(14, '#ff86b0'); brillo(3.5, 'rgba(255,255,255,.4)', -3.5);
        const hx = colgX, hy = medio[1] + 34;
        c.save(); c.translate(hx, hy);
        c.beginPath(); c.moveTo(0, 16); c.bezierCurveTo(-31, -5, -15, -30, 0, -13); c.bezierCurveTo(15, -30, 31, -5, 0, 16); c.closePath();
        if (ct) { c.strokeStyle = BD; c.lineWidth = 7; c.lineJoin = 'round'; c.stroke(); }
        c.fillStyle = '#e5254f'; c.fill();
        circ(-9, -11, 3.8, 'rgba(255,255,255,.6)');
        c.restore();
        break;
      }
      case 'lazo': {               // banda violeta con moño rosa
        banda(9, '#8a5bd6');
        const mx = medio[0], my = medio[1] + 3;
        c.save(); c.translate(mx, my); c.scale(1.22, 1.22); c.lineJoin = 'round';
        for (const L of [-1, 1]) {
          c.beginPath(); c.moveTo(0, 0);
          c.bezierCurveTo(L * 18, -26, L * 49, -24, L * 47, 2); c.bezierCurveTo(L * 49, 28, L * 18, 26, 0, 0); c.closePath();
          if (ct) { c.strokeStyle = BD; c.lineWidth = 7; c.stroke(); }
          c.fillStyle = '#ff5fa3'; c.fill();
          c.beginPath(); c.moveTo(L * 9, 0); c.bezierCurveTo(L * 22, -9, L * 34, -8, L * 38, 1); c.strokeStyle = 'rgba(160,20,90,.45)'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke();
        }
        circ(0, 0, 9, '#e03a86', ct ? BD : '#a02060', 3.4);
        circ(-2.5, -3, 2.6, 'rgba(255,255,255,.55)');
        c.restore();
        break;
      }
      case 'panuelo': {            // pañuelo rojo con lunares
        const I = pt(384, 349), D = pt(646, 349), P = pt(515, 466);
        c.beginPath(); c.moveTo(I[0], I[1]);
        c.bezierCurveTo(I[0] + 38, I[1] + 66, P[0] - 52, P[1] - 34, P[0], P[1]);
        c.bezierCurveTo(P[0] + 52, P[1] - 34, D[0] - 38, D[1] + 66, D[0], D[1]); c.closePath();
        c.lineJoin = 'round';
        if (ct) { c.strokeStyle = BD; c.lineWidth = ct * 2; c.stroke(); }
        c.fillStyle = '#d9382f'; c.fill();
        for (const [x, y] of [[466, 388], [564, 388], [515, 418], [515, 444], [440, 371], [590, 371]]) { const q = pt(x, y); circ(q[0], q[1], 4.6, '#ffffff'); }
        banda(13, '#b52a22'); brillo(3, 'rgba(255,255,255,.28)', -3);
        break;
      }
      case 'perlas': {             // hilo de perlas, más grandes en el centro
        banda(2.6, '#8a8a96', true);
        const n = 15;
        for (let i = 0; i < n; i++) {
          const u = 0.035 + (i * 0.93) / (n - 1), q = bez(u), r = 7 + 3.6 * Math.sin(Math.PI * u);
          circ(q[0], q[1], r, '#fbfaf4', ct ? '#8f8d9c' : '#bdbbc6', 1.9);
          circ(q[0] - r * 0.32, q[1] - r * 0.34, r * 0.3, 'rgba(255,255,255,.95)');
        }
        break;
      }
      case 'cadena': {             // cadena dorada con moneda
        const n = 27, eslabones = [];
        for (let i = 0; i < n; i++) {
          const u = 0.02 + (i * 0.96) / (n - 1), q = bez(u - 0.01), s = bez(u + 0.01), m = bez(u);
          eslabones.push({ x: m[0], y: m[1], a: Math.atan2(s[1] - q[1], s[0] - q[0]), lat: i % 2 === 1 });
        }
        if (ct) for (const k of eslabones) { c.beginPath(); c.ellipse(k.x, k.y, k.lat ? 5.5 : 6.8, k.lat ? 2.2 : 4.4, k.a, 0, Math.PI * 2); c.strokeStyle = BD; c.lineWidth = 6.4; c.stroke(); }
        for (const k of eslabones) { c.beginPath(); c.ellipse(k.x, k.y, k.lat ? 5.5 : 6.8, k.lat ? 2.2 : 4.4, k.a, 0, Math.PI * 2); c.strokeStyle = '#f1c232'; c.lineWidth = 3; c.stroke(); }
        const bx = colgX, by = medio[1] + 28;
        circ(bx, by, 15.5, '#f4c430', ct ? BD : '#b98a10', 3.4);
        circ(bx, by, 10, null, '#b98a10', 1.9);
        c.beginPath();
        for (let i = 0; i < 10; i++) { const rr = i % 2 ? 2.6 : 6, a = -Math.PI / 2 + (i * Math.PI) / 5; (i ? c.lineTo : c.moveTo).call(c, bx + Math.cos(a) * rr, by + Math.sin(a) * rr); }
        c.closePath(); c.fillStyle = '#b98a10'; c.fill();
        break;
      }
      case 'punk': {               // cuero negro con tachas plateadas y aro
        banda(16, '#1d1d23'); brillo(3, 'rgba(255,255,255,.16)', -4);
        for (let u = 0.07; u < 0.94; u += 0.1) { const q = bez(u); circ(q[0], q[1], 5.4, '#d3dae0', '#6a727a', 1.8); circ(q[0] - 1.5, q[1] - 1.6, 1.6, '#ffffff'); }
        const bx = colgX, by = medio[1] + 22;
        circ(bx, by, 11, null, ct ? BD : '#555c63', 6.4);
        circ(bx, by, 11, null, '#d3dae0', 3.4);
        break;
      }
    }
  }

  g.COLLARES = { LISTA, dibujar };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.COLLARES;
})(typeof window !== 'undefined' ? window : globalThis);
