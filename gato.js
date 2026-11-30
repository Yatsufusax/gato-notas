(async () => {
  const W = 1140, H = 1260;
  const cv = document.getElementById('gato');
  let ctx = cv.getContext('2d');                           // let: brazo() dibuja un momento en un canvas auxiliar para difuminar el hombro
  const ctxReal = ctx;
  cv.width = W; cv.height = H;

  // Todo el gato está dibujado con formas (sin imágenes). Las medidas están en "unidades de diseño"
  // (calcadas de la referencia) y F/OX/OY las pasan al canvas.
  const F = 1.2, OX = 600 - 502 * F, OY = 200 - 55 * F;
  const toC = (p) => ({ x: OX + p.x * F, y: OY + p.y * F });

  // ---------- posiciones (unidades de diseño) ----------
  const BASE = { x: 502, y: 715 };                        // pie del cuerpo: pivote de la inclinación
  const CUELLO = { x: 515, y: 330 };
  const COLA_P = { x: 690, y: 595 };                      // donde nace la cola
  const HEAD_C = { x: 515, y: 215 };                      // centro de la cabeza (mirada y caricia)
  const MIRAR_CURSOR = true;                              // true: ojos y cabeza siguen al cursor · false: miran siempre recto
  const OJOS = {                                          // ojos iguales, a la misma altura y centrados en la cabeza (eje x = 515)
    izq: { x: 447, y: 205, rx: 46, ry: 39, rot: 0 },
    der: { x: 583, y: 205, rx: 46, ry: 39, rot: 0 }
  };
  const KB = { x0: 230, w: 680, y0: 745, fila: 33 };      // teclado
  const KBS = { s: 0.82 };                                 // escala del teclado (anclada arriba al centro: la parte de arriba queda donde estaba)
  const kbm = (x, y) => ({ x: 515 + (x - 515) * KBS.s, y: 750 + (y - 750) * KBS.s });   // punto del teclado (sin escalar) → dónde queda
  const MOUSE = { x: 186, y: 792 };                       // más a la izquierda = más separado del teclado
  const MOUSE_C = { x: 220, y: 772 };                     // donde apoya la pata: sobre el borde derecho del mouse, para que el mouse se vea
  const HOMBRO = { izq: { x: 441, y: 513 }, der: { x: 563, y: 513 } };   // acá empiezan las líneas de las patas
  const REPOSO = { izq: { x: 441, y: 720 }, der: { x: 563, y: 720 } };   // reposo: dos patas rectas, juntas, apoyadas en el teclado
  const PIES_BLANCOS = true;                              // true: patitas traseras del color del guante (blanco; en el siamés, marrón) · false: del color del cuerpo
  const HEAD_ESC = 0.86;                                   // escala de la cabeza desde el cuello (1 = como antes)
  const CABEZA = { ...toC(HEAD_C), rx: 210 * HEAD_ESC, ry: 165 * HEAD_ESC };    // zona (en canvas) para acariciar y para mirar
  const SUENO_MS = 60000;
  // lamerse la patita: tras ~30 s sin hacer nada alza la pata del lado del teclado (la derecha), se la lame y la vuelve a apoyar.
  // Cualquier movimiento, tecla o clic la corta. Se repite recién después de volver a usar la PC.
  const LAMER = { tras: 30000, golpes: 6, periodo: 650, sube: 900, baja: 800 };   // tras: ms de inactividad (varía ±10 %) · golpes: lamidas · periodo: ms por lamida · sube/baja: ms para alzar/apoyar la pata
  const LAMER_DUR = LAMER.sube + LAMER.golpes * LAMER.periodo + LAMER.baja;
  // tomar leche: tras la misma inactividad (a veces en vez de lamerse) el teclado se va, el gato trae un platito, toma y lo devuelve.
  const LECHE = { prob: 0.5, entra: 1500, lamidas: 8, periodo: 720, sale: 1500, baja: 340, plato: { x: 525, y: 808 }, desde: 560 };   // prob: chance de elegir leche en vez de lamerse · entra/sale: ms que tarda en llegar/irse el plato · baja: cuánto baja la cabeza · desde: de qué tan a la derecha viene el plato
  const LECHE_BEBE = LECHE.lamidas * LECHE.periodo;
  const LECHE_DUR = LECHE.entra + LECHE_BEBE + LECHE.sale;
  // travesuras en reposo: al cumplirse la inactividad el gato elige una al azar (pesos = chance relativa, nunca repite la anterior).
  // Si después de terminar sigue sin pasar nada, hace otra a los 'entre' ms, hasta que se duerma. Cada una tiene su duración (dur, ms).
  const TRAV = {
    pesos: { lamer: 1.2, leche: 1.2, bostezo: 1, estirar: 1, rascar: 1, pelota: 1.1, caja: 1 },
    entre: [7000, 12000],
    bostezo: { dur: 2800 },
    estirar: { dur: 3800, baja: 900 },
    rascar: { dur: 3800, sube: 700, baja: 700, periodo: 200 },
    pelota: { dur: 12000 },                                 // el teclado y el mouse se corren, llega una pelota roja y la va golpeando de un lado a otro
    caja: { dur: 14000 },                                   // el teclado y el mouse se corren, sube una caja y el gato se asoma (se esconde y vuelve a asomarse)
    limpiar: { dur: 4600 }                                  // lavarse la carita después de tomar leche
  };
  const PEL = { entra: 950, golpe: 1500, n: 6, xi: 395, xd: 635, y: 806, r: 30 };   // pelota: ms que tarda en llegar · ms por golpe · golpes · extremos izquierdo y derecho · altura del piso · radio
  const CAJA = { x0: 262, w: 500, rim: 398, h: 310, baja: 110 };                      // caja: borde izquierdo, ancho, altura del borde de arriba, alto · baja: cuánto se hunde el gato dentro
  // ronroneo al acariciarlo (sonido sintetizado, no usa archivos): vol = volumen · hz = velocidad del ronroneo · espera = ms de caricia antes de empezar
  const RONRONEO = { vol: 0.5, hz: 24, espera: 400, entra: 0.45, sale: 0.5 };
  const BOCA = { x: 532, y: 301 };                        // boca (en coordenadas de la cabeza), de donde sale la lengua
  const PATA_LAMER = { dx: 98, dy: 2 };                   // dónde queda la patita respecto de la boca mientras se lame
  // estilo: contorno = grosor del borde oscuro (0 = sin contorno) · sombras = 1 con sombreado, luz, orejas rosadas, brillo en los ojos y sombra en el suelo (0 = dibujo plano de antes)
  const ESTILO = { contorno: 5, sombras: 1 };
  const CONTORNO_BASE = ESTILO.contorno;                   // el grosor que se usa cuando el contorno está activado (bandeja → Contorno del gato)
  const LUZ = { rgb: '255,196,90', ms: 650 };             // iluminado de la tecla que se pisa (color y cuánto dura)
  // pose de trabajo: cuánto se adelanta el pecho (mouseBx, en unidades de diseño) y cuánto se agacha (0..1)
  const POSE = { mouseBx: -125, mouseCr: 1, teclaCr: 0.75, suenoCr: 0.9, suenoBx: -20, baseCr: 0 };   // baseCr: 0 = erguido como el original · 0.3 = algo encorvado

  // ---------- skins (paletas propias; los ids tienen que coincidir con los de main.js) ----------
  // pelo: cuerpo y cabeza · ojos: iris · cierre: ojos cerrados · guante: manitas y patitas · sombra: bajo los guantes
  // bigote / linea: bigotes y rayitas de los brazos · rayas: dibujo atigrado · puntas: antifaz, orejas, cola y patas (siamés)
  const SKINS = {
    negro:      { pelo: '#131313', ojos: '#e2b32c', cierre: '#e2b32c', pupila: '#0e0e0e', guante: '#f7f4ec', sombra: '#8e9694', bigote: '#a9b0b2', linea: '#5b6062' },
    'negro-azul': { pelo: '#131313', ojos: '#6fb4ec', cierre: '#6fb4ec', pupila: '#0b0f14', guante: '#f7f4ec', sombra: '#8e9694', bigote: '#a9b0b2', linea: '#5b6062' },
    gris:       { pelo: '#7f8995', ojos: '#b9d36b', cierre: '#2b3038', pupila: '#14171a', guante: '#f1efe9', sombra: '#a7aaa8', bigote: '#eef1f3', linea: '#5a626c' },
    naranja:    { pelo: '#e9973f', ojos: '#7fb96a', cierre: '#7a4a1a', pupila: '#1a1209', guante: '#fbf3e4', sombra: '#c9b9a2', bigote: '#fff3dc', linea: '#b8681f' },
    atigrado:   { pelo: '#9a6a3f', ojos: '#a9c95a', cierre: '#3a2512', pupila: '#16110a', guante: '#f6efe2', sombra: '#b9a78f', bigote: '#f3e8d4', linea: '#6b4524', rayas: '#5a3a1f' },
    chocolate:  { pelo: '#5a3a2a', ojos: '#e2b93b', cierre: '#e2b93b', pupila: '#120c08', guante: '#f3e7d6', sombra: '#a8978a', bigote: '#e8d9c5', linea: '#8a6a55' },
    blanco:     { pelo: '#f3f0e8', ojos: '#74b9ec', cierre: '#7a7a74', pupila: '#101820', guante: '#ffffff', sombra: '#cfcabe', bigote: '#9d9a93', linea: '#cdc8bb' },
    // tricolor y india llevan parches (parches.cabeza / parches.cuerpo: trazos SVG en unidades de diseño), nariz y colores propios por lado
    tricolor:   { pelo: '#f5f0e6', ojos: '#a8cf68', cierre: '#2b2b2b', cierreLado: { izq: '#e9d9b0', der: '#6b3b12' }, pupila: '#101410', guante: '#ffffff', sombra: '#cfc8bb', bigote: '#a49d92', linea: '#9a8f80',
                  bd: '#3a2f2a', cola: '#e08a2e', patas: '#ffffff', brazoC: { izq: '#1f1f22', der: '#e08a2e' }, parp: { izq: '#1f1f22', der: '#e08a2e' },
                  parches: { cabeza: [{ c: '#1f1f22', d: 'M 326 30 L 502 40 L 506 118 C 492 168 482 214 452 236 C 420 256 376 252 342 232 L 326 30 Z' }, { c: '#e08a2e', d: 'M 706 30 L 532 40 L 528 108 C 532 160 544 202 574 236 C 608 256 658 252 690 226 L 706 30 Z' }, { c: '#1f1f22', d: 'M 590 330 C 600 312 626 318 628 336 C 630 352 604 358 590 346 Z' }],
                             cuerpo: [{ c: '#1f1f22', d: 'M 296 330 C 296 296 366 296 402 328 C 436 360 444 440 424 520 C 404 598 352 646 318 604 C 290 552 292 420 296 330 Z' }, { c: '#e08a2e', d: 'M 704 360 C 694 326 640 326 608 360 C 588 402 598 474 624 540 C 650 612 692 604 706 540 C 718 470 716 400 704 360 Z' }, { c: '#1f1f22', d: 'M 636 650 C 616 662 622 706 650 706 C 682 706 692 668 670 650 Z' }, { c: '#e08a2e', d: 'M 330 640 C 320 664 342 706 380 706 C 412 706 420 670 396 650 C 372 634 340 626 330 640 Z' }] } },
    india:      { pelo: '#151517', ojos: '#dcb83c', cierre: '#dcb83c', pupila: '#0c0c0c', guante: '#f7f4ec', sombra: '#8e9694', bigote: '#d5d8dc', linea: '#4a4e52', patas: '#f7f4ec', nariz: '#0b0b0d', narizK: 1.25, sinBoca: true, sinRubor: true,
                  parches: { cabeza: [{ c: '#f6f3ec', s: 5, d: 'M 509 148 C 512 180 506 208 502 230 C 496 246 480 254 473 270 C 467 286 474 302 488 316 C 497 330 505 347 515 353 C 525 347 533 330 542 316 C 556 302 563 286 557 270 C 550 254 534 246 528 230 C 524 208 518 180 521 148 Z' }],
                             cuerpo: [{ c: '#f4f1ea', s: 9, d: 'M 446 296 C 432 340 440 392 470 440 C 490 472 500 520 515 600 C 530 520 540 472 560 440 C 590 392 598 340 584 296 Z' }] } },
    siames:     { pelo: '#eadfcb', ojos: '#74b9ec', cierre: '#2d231d', pupila: '#101820', guante: '#2e2521', sombra: '#1f1816', bigote: '#8d7b6b', linea: '#cdbfa6', puntas: '#2e2521' }
  };
  let S = SKINS.negro;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ahora = () => performance.now();
  const easeIO = (k) => k * k * (3 - 2 * k);
  // colores derivados de cada skin: bd = contorno · oreja = interior rosado · hl = fuerza de la luz (más en los gatos oscuros)
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mezcla = (a, b, k) => { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',') + ')'; };
  const luminosidad = (h) => { const [r, g, b] = hex(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  Object.values(SKINS).forEach((sk) => {
    const osc = luminosidad(sk.pelo) < 0.2;
    sk.bd = sk.bd || (sk.puntas ? mezcla(sk.puntas, '#000000', 0.35) : osc ? '#050505' : mezcla(sk.pelo, '#000000', 0.55));
    sk.oreja = mezcla(sk.puntas || sk.pelo, '#ff9db4', osc ? 0.55 : 0.5);
    sk.hl = osc ? 0.16 : 0.09;
  });
  function path2(d, f) {                                   // trazo SVG (M L C Q Z) → Path2D, pasando cada punto por f (así los parches del cuerpo se doblan con el lomo)
    const p = new Path2D(), t = d.split(/\s+/); let i = 0, c;
    while (i < t.length) {
      if (/[A-Z]/.test(t[i])) c = t[i++];
      if (c === 'Z') { p.closePath(); continue; }
      const n = c === 'C' ? 3 : c === 'Q' ? 2 : 1, q = [];
      for (let k = 0; k < n; k++) { q.push(...f(+t[i], +t[i + 1])); i += 2; }
      if (c === 'M') p.moveTo(...q); else if (c === 'L') p.lineTo(...q); else if (c === 'C') p.bezierCurveTo(...q); else p.quadraticCurveTo(...q);
    }
    return p;
  }
  const plano = (x, y) => [x, y];
  let sombraCab = null;                                    // dónde cae la sombra de la cabeza sobre el pecho

  let arrastre = null;
  let menuAbierto = false;                                 // con el menú ＋ abierto el gato no reacciona al mouse
  const e = {
    ultimo: ahora(), presion: 0, clic: 0, rueda: 0, mx: 0, my: 0, cur: null, prev: null,
    gx: 0, gy: 0, dist: 999, parpIni: -1, proxParp: ahora() + 3000, sacudida: 0, dormido: false,
    zs: [], proxZ: 0, caricia: false, cariciaV: 0, teclas: [], privado: false,
    mouseT: -1e9, curT: -1e9, hx: 0, hy: 0, hvx: 0, hvy: 0, cs: null, fx: 0, fy: 0, msx: 0, msy: 0, proxMs: 0, ptx: 0, pty: 0, blinkCd: 0,
    // cuerpo flexible: bx = cuánto se adelanta el pecho (x) · cr = cuánto se agacha (0..1) · br = respiración
    bx: 0, bv: 0, cr: 0, crv: 0, br: 0,
    // la cabeza llega primero: hm = se mete hacia el mouse · hk = se asoma al teclear
    hm: 0, hmv: 0, hk: 0, hkv: 0,
    somn: 0,                                               // 0 = despierto · 1 = dormido (transición suave)
    keyT: -1e9, keyX: 0, keyP: null, sw: 0, luces: [], corazones: [], proxCor: 0,
    // movimiento secundario: cola con retraso, orejas con resorte
    tl: 0, tlv: 0, oi: 0, oiv: 0, od: 0, odv: 0, proxOreja: ahora() + 2500,
    // vida en reposo: mirar alrededor, ladear la cabeza
    purrT0: 0, dormForz: 0, mouseIgn: 0, demoCar: false, gorroObj: 0, proxIdle: 0, idleX: 0, idleY: 0, tiltO: 0, tilt: 0,
    // lamerse la patita: lamAct = en curso · lam = pata arriba (0..1) · lamK = lamiendo (0..1) · lamPh = fase de la lamida · lamLen = largo de la lengua (0..1)
    lamAct: false, lamListo: true, lamTras: LAMER.tras, lamT0: 0, lam: 0, lamK: 0, lamPh: 0, lamLen: 0,
    // leche: leAct = en curso · leS = platito presente · leK = teclado guardado · leH = cabeza abajo · leL = lamiendo · leP = patas en el plato · leM = nivel de leche
    // travesuras cortas: travAct = nombre · bos = bostezo (0..1) · est = estirarse · ras = rascarse la oreja · lav = lavarse la carita · lc = leche en la carita
    travAct: null, travT0: 0, travForzada: false, travPrev: null, lamForzada: false, lamChain: false,
    escK: 0, pelS: 0, pelP: 0, pelX: -90, pelY: 806, pelXp: -90, pelAng: 0, pelTt: 0, cajB: 0, cajD: 0, cajH: 0, escR: -1, largaAct: false, largaVista: -1,
    bos: 0, est: 0, ras: 0, rasK: 0, rasPh: 0, rasLado: 1, rasOi: 0, rasOd: 0, lav: 0, lavK: 0, lavPh: 0, limK: 0, limPh: 0, lc: 0, lcIni: 0, lcT: 0,
    // gorrito (según la hora y la fecha) y música
    gorroTipo: null, gorroK: 0, proxGorro: 0, wm: 0, wb: 0, musica: false, sonando: false, reel: 0, notasMus: [], proxNota: 0, parts: [], proxPart: 0,
    leAct: false, leForzada: false, leT0: 0, leS: 0, leK: 0, leH: 0, leL: 0, lePh: 0, leLen: 0, leP: 0, leM: 1, leOnda: 0, ondas: []
  };
  const brz = {
    izq: { x: REPOSO.izq.x, y: REPOSO.izq.y, t: -1e9, obj: null, press: 0 },
    der: { x: REPOSO.der.x, y: REPOSO.der.y, t: -1e9, obj: null, press: 0 }
  };
  // El gato ignora el mouse mientras el menú ＋ está abierto y durante las animaciones que se lanzaron desde ahí (así la patita no se va al mouse)
  function ignorarMouse() {
    return menuAbierto || ahora() < e.mouseIgn || ahora() < e.dormForz || e.demoCar
      || (e.travAct && e.travForzada) || (e.leAct && e.leForzada) || (e.lamAct && e.lamForzada);
  }
  const mouseActivo = () => !ignorarMouse() && ahora() - e.mouseT < 1600;

  // ---------- teclado: dónde cae cada letra ----------
  // El teclado está dibujado desde el lado del gato, o sea girado 180°: la tira larga de arriba es la barra
  // espaciadora y la fila de abajo es la de los números, con la Esc en la tecla naranja de la esquina
  // inferior derecha. Por eso cada fila se lee de DERECHA a IZQUIERDA y las filas van de abajo hacia arriba.
  // Columnas dibujadas: 0 (izquierda) a 15 (derecha). Filas dibujadas: 0 (arriba) a 3 (abajo).
  const COLS = 16;
  const MAPA = {};
  const fila = (nro, teclas, cDerecha) => teclas.split('').forEach((ch, i) => { MAPA[ch] = { c: cDerecha - i, fila: nro }; });
  fila(3, '1234567890', 14);         // Esc = c15 (naranja), 1 = c14, 2 = c13 ... 0 = c5
  fila(2, 'QWERTYUIOP', 12);         // Tab = beige de la derecha, después Q W E R T Y U I O P
  fila(1, 'ASDFGHJKL', 13);          // Caps = beige de la derecha, después A S D F G H J K L, y Enter = naranja ancha de la izquierda
  fila(0, 'ZXCVBNM', 11);            // sobre la tira larga
  Object.assign(MAPA, { 'Esc': { c: 15, fila: 3 }, '⌫': { c: 1, fila: 3 }, '⇥': { c: 14, fila: 2 }, '↵': { c: 0.5, fila: 1 }, '␣': { c: 7, fila: 0 } });
  function posTecla(et) {
    const m = MAPA[et];
    if (m) return { f: (m.c + 0.5) / COLS, c: m.c, fila: m.fila };
    const c = 2 + Math.random() * 12;
    return { f: (c + 0.5) / COLS, c, fila: Math.floor(Math.random() * 4) };   // teclas sin mapear: una al azar
  }

  // ---------- entradas ----------
  const despertar = () => { if (ahora() < e.dormForz) return; e.ultimo = ahora(); if (e.dormido) { e.dormido = false; e.sacudida = 1; } };
  const normTecla = (et) => {                              // teclado numérico: Numpad1 / Num 1 / KP_1 / Keypad1 / Digit1 → '1' (y los operadores del numpad)
    if (et && typeof et === 'object') et = et.key ?? et.label ?? et.etiqueta ?? et.code ?? '';
    if (et == null) return et;
    const t = String(et).trim();
    let m = t.match(/^(?:num(?:pad|eric)?|kp|keypad)[\s_\-]*([0-9])$/i) || t.match(/^digit([0-9])$/i);
    if (m) return m[1];
    const ops = { numpadadd: '+', numpadsubtract: '-', numpadmultiply: '*', numpaddivide: '/', numpaddecimal: '.', numpadenter: '↵', kp_add: '+', kp_subtract: '-', kp_multiply: '*', kp_divide: '/', kp_decimal: '.', kp_enter: '↵', add: '+', subtract: '-', multiply: '*', divide: '/', decimal: '.', 'num+': '+', 'num-': '-', 'num*': '*', 'num/': '/', 'num.': '.' };
    return ops[t.toLowerCase().replace(/[\s_]/g, '')] || ops[t.toLowerCase()] || et;
  };
  api.on('key', (etiquetaOrig) => {
    const etiqueta = normTecla(etiquetaOrig);
    despertar(); e.presion = 1;
    const p = posTecla(etiqueta);
    let lado = p.f < 0.5 ? 'izq' : 'der';
    if (mouseActivo()) lado = 'der';                       // la izquierda está ocupada con el mouse
    const r = Math.round(p.fila), xl = 238 - 4 * r, pw = (904 + 4 * r - xl) / 16;   // misma geometría que usa teclado() al dibujar cada fila
    const kx = xl + (p.c + 0.5) * pw;
    const ky = KB.y0 + 8 + KB.fila * p.fila;
    const kq = kbm(kx, ky);                                  // dónde queda la tecla con el teclado achicado
    const a = brz[lado]; a.obj = { x: kq.x, y: kq.y }; a.t = ahora(); a.press = 1;
    {                                                      // la tecla se ilumina (misma geometría que teclado())
      let gx = xl + Math.round(p.c) * pw, gw = pw - 3;
      if (etiqueta === '↵') { gx = xl; gw = pw * 2 - 4; }
      else if (etiqueta === '␣') { gx = kx - pw * 2; gw = pw * 4; }
      e.luces.push({ x: gx, y: 744 + 33 * r, w: gw, t0: ahora() });
      if (e.luces.length > 24) e.luces.shift();
    }
    e.keyP = { x: kq.x, y: kq.y }; e.keyT = ahora(); e.keyX = clamp((kq.x - 515) * 0.3, -70, 70);   // el pecho se corre hacia donde teclea
    if (etiqueta) {
      const c = toC({ x: kq.x, y: kq.y - 20 });
      if (e.teclas.length > 14) e.teclas.shift();
      e.teclas.push({ x: c.x, y: c.y, vx: (Math.random() - 0.5) * 520, vy: -(520 + Math.random() * 380),
        rot: (Math.random() - 0.5) * 0.6, vr: (Math.random() - 0.5) * 6, t0: ahora(), vida: 900 + Math.random() * 450, et: etiqueta });
    }
  });
  api.on('click', () => { if (ignorarMouse()) return; despertar(); e.clic = 1; e.mouseT = ahora(); });
  api.on('wheel', () => { if (ignorarMouse()) return; despertar(); e.rueda = 1; e.mouseT = ahora(); });
  api.on('skin', (id) => { if (SKINS[id]) S = SKINS[id]; });
  api.on('privado', (v) => { e.privado = !!v; document.getElementById('priv').classList.toggle('on', !!v); });
  api.on('cursor', (c) => {
    if (ignorarMouse()) { e.prev = c; return; }               // sin reaccionar: ni mirada, ni patita, ni despertar
    if (e.prev && (c.x !== e.prev.x || c.y !== e.prev.y)) {
      e.mx = clamp(e.mx + (c.x - e.prev.x) * 1.2, -40, 40);
      e.my = clamp(e.my + (c.y - e.prev.y) * 1.2, -24, 24);
      e.mouseT = ahora(); e.curT = ahora();
      despertar();
    }
    e.prev = c; e.cur = c;
  });

  // ---------- dibujo ----------
  // Cuerpo flexible: las caderas (abajo) quedan clavadas y cuanto más arriba está el punto, más se mueve.
  // El pecho se adelanta (bx) y baja (cr), y el torso se ensancha un poco al agacharse. En vez de girar
  // todo el gato como un cono, el lomo se curva.
  const FLEX = { alto: 415, exp: 1.3, baja: 78, panza: 0.12, resp: 6, ancho: 0.84, anchoSueno: 0.06 };   // ancho: 1 = como el original · más de 1 = más rechoncho · 0.84 = más delgado
  const flexRigid = (p) => {                                // deformación "dura" (la de siempre): es el objetivo que persigue el rig
    const s = clamp((BASE.y - p.y) / FLEX.alto, 0, 1.4), k = Math.pow(s, FLEX.exp);
    return {
      x: 515 + (p.x - 515) * (FLEX.ancho + FLEX.anchoSueno * e.somn) + e.bx * k + (p.x - 515) * FLEX.panza * e.cr * Math.sin(Math.PI * Math.min(s, 1)),
      y: p.y + e.cr * FLEX.baja * k - e.br * FLEX.resp * s
    };
  };
  // RIG: columna vertebral de 6 articulaciones (cadera → cuello). Cada articulación persigue su objetivo
  // rígido arrastrada por la de arriba con un resorte propio: la cabeza llega primero y la espalda la sigue
  // con retardo, así el lomo se curva de verdad al agacharse (con squash & stretch leve por los resortes).
  const SPINE_P = [{ x: 502, y: 715 }, { x: 510, y: 648 }, { x: 515, y: 568 }, { x: 515, y: 482 }, { x: 515, y: 402 }, { x: 515, y: 330 }];   // cadera → cuello (unidades de diseño)
  const SPINE_N = SPINE_P.length;
  const SPINE_S = SPINE_P.map((p) => clamp((BASE.y - p.y) / FLEX.alto, 0, 1.4));   // "altura" s de cada articulación
  const SPINE_SPD = [4.5, 5.5, 7, 8.5, 10.5, 13];          // más arriba = resorte más rápido: la cabeza llega primero
  const SPINE_FOL = 0.45;                                   // cuánto arrastra a la articulación de abajo el desfase de la de arriba
  const rig = {
    pos: SPINE_P.map((p) => ({ x: p.x, y: p.y })), T: SPINE_P.map((p) => ({ x: p.x, y: p.y })),
    ox: new Array(SPINE_N).fill(0), oy: new Array(SPINE_N).fill(0)
  };
  function rigUpdate(dt) {                                  // se integra en frame(), después de las posees (bx/cr/br)
    for (let i = 0; i < SPINE_N; i++) rig.T[i] = flexRigid(SPINE_P[i]);
    for (let i = SPINE_N - 1; i >= 0; i--) {                // de la cabeza a la cadera: cada una hereda el desfase de la de arriba
      const T = rig.T[i];
      let dx = 0, dy = 0;
      if (i < SPINE_N - 1) { dx = (rig.pos[i + 1].x - rig.T[i + 1].x) * SPINE_FOL; dy = (rig.pos[i + 1].y - rig.T[i + 1].y) * SPINE_FOL; }
      const k = Math.min(1, dt * SPINE_SPD[i]);
      rig.pos[i].x += (T.x + dx - rig.pos[i].x) * k;
      rig.pos[i].y += (T.y + dy - rig.pos[i].y) * k;
    }
    for (let i = 0; i < SPINE_N; i++) { rig.ox[i] = rig.pos[i].x - rig.T[i].x; rig.oy[i] = rig.pos[i].y - rig.T[i].y; }
  }
  function spineOff(s) {                                    // desfase del rig interpolado por altura: lomo, parches y hombros se doblan con él
    if (s <= SPINE_S[0]) return [rig.ox[0], rig.oy[0]];
    for (let i = 1; i < SPINE_N; i++) {
      if (s <= SPINE_S[i]) {
        const k = (s - SPINE_S[i - 1]) / (SPINE_S[i] - SPINE_S[i - 1]);
        return [rig.ox[i - 1] + (rig.ox[i] - rig.ox[i - 1]) * k, rig.oy[i - 1] + (rig.oy[i] - rig.oy[i - 1]) * k];
      }
    }
    return [rig.ox[SPINE_N - 1], rig.oy[SPINE_N - 1]];
  }
  const flex = (p) => {                                     // igual que antes + el desfase de la columna (0 al inicio: compatible)
    const s = clamp((BASE.y - p.y) / FLEX.alto, 0, 1.4);
    const [ox, oy] = spineOff(s);
    const r = flexRigid(p);
    return { x: r.x + ox, y: r.y + oy };
  };
  const P = (x, y) => { const q = flex({ x, y }); return [q.x, q.y]; };
  const mundo = flex;
  const hs = (p) => ({ x: CUELLO.x + (p.x - CUELLO.x) * HEAD_ESC, y: CUELLO.y + (p.y - CUELLO.y) * HEAD_ESC });   // punto de la cabeza (sin mover) → dónde queda con la escala
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

  const COLA_T = [[660, 598], [730, 606, 752, 585, 775, 538], [796, 495, 835, 478, 868, 480]];
  const COLA_S = [[660, 622], [730, 634, 812, 656, 850, 612], [884, 574, 842, 540, 806, 558]];   // dormido: apoyada abajo y la punta en gancho
  // La cola es una cadena de TAIL_N eslabones: cada ángulo persigue el objetivo con retardo y hereda el
  // movimiento del eslabón anterior, así la onda viaja de la base a la punta y la cola reacciona al cuerpo.
  const TAIL_N = 8;
  function colaRest(shape) {                                // muestrea la forma (2 curvas cúbicas) → ángulos y largos de reposo
    const cub = (p0, c1, c2, p3, t) => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]]; };
    const pts = [];
    for (let i = 0; i <= TAIL_N; i++) {
      const u = i / TAIL_N;
      pts.push(u <= 0.5 ? cub(shape[0], shape[1].slice(0, 2), shape[1].slice(2, 4), shape[1].slice(4, 6), u * 2)
                        : cub(shape[1].slice(4, 6), shape[2].slice(0, 2), shape[2].slice(2, 4), shape[2].slice(4, 6), (u - 0.5) * 2));
    }
    const ang = [], len = [];
    for (let i = 0; i < TAIL_N; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1]; len.push(Math.hypot(dx, dy)); ang.push(Math.atan2(dy, dx)); }
    return { ang, len };
  }
  const COLA_R = colaRest(COLA_T), COLA_RS = colaRest(COLA_S);
  const tailA = COLA_R.ang.slice();                         // ángulos dinámicos de la cadena (se inicializan en la forma despierta)
  function sombraSuelo() {                                 // sombra suave bajo el teclado
    ctx.save(); ctx.translate(575, 906); ctx.scale(1, 0.085);
    const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 470);
    g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(0.6, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-470, -470, 940, 940); ctx.restore();
  }
  function cola(ang, dt, t) {
    const k = e.somn * e.somn * (3 - 2 * e.somn);
    const prev = tailA.slice();
    const pts = [];
    const base = flex(COLA_P);                              // nace del cuerpo flexible (con el rig)
    pts.push([base.x, base.y]);
    for (let i = 0; i < TAIL_N; i++) {
      const rest = COLA_R.ang[i] + (COLA_RS.ang[i] - COLA_R.ang[i]) * k;   // mezcla entre la cola despierta y la dormida
      const wave = Math.sin(t / 320 - i * 0.6) * 0.05 * (1 - 0.75 * k);    // ondulación de reposo (dormida casi no se ondula)
      const swing = ang * (1 - i / (TAIL_N - 1)) * 0.9;                    // el balanceo se amortigua hacia la punta
      const tgt = rest + wave + swing;
      const m = Math.min(1, dt * (11 - i * 0.8));                          // la base reacciona antes que la punta
      const inherit = i > 0 ? (tailA[i - 1] - prev[i - 1]) * 0.55 : 0;     // la onda viaja hacia la punta con retardo
      tailA[i] += (tgt - tailA[i]) * m + inherit;
      const L = COLA_R.len[i] + (COLA_RS.len[i] - COLA_R.len[i]) * k;
      const p = pts[i];
      pts.push([p[0] + Math.cos(tailA[i]) * L, p[1] + Math.sin(tailA[i]) * L]);
    }
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const colaCol = S.cola || S.puntas || S.pelo;
    const mu = [], SUB = 4;                                 // curva suave (Catmull-Rom) por los eslabones, con grosor que afina hacia la punta
    for (let i = 0; i < TAIL_N; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(TAIL_N, i + 2)];
      for (let j = 0; j < SUB; j++) {
        const t = j / SUB, t2 = t * t, t3 = t2 * t;
        const f = (a0, a1, a2, a3) => 0.5 * ((2 * a1) + (-a0 + a2) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t2 + (-a0 + 3 * a1 - 3 * a2 + a3) * t3);
        mu.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]), w: 47 + (21 - 47) * ((i + t) / (TAIL_N - 1 + 0.001)) });
      }
    }
    mu.push({ x: pts[TAIL_N][0], y: pts[TAIL_N][1], w: 21 });
    const pasada = (col, extra) => { ctx.strokeStyle = col; for (let j = 0; j < mu.length - 1; j++) { ctx.lineWidth = mu[j].w + extra; ctx.beginPath(); ctx.moveTo(mu[j].x, mu[j].y); ctx.lineTo(mu[j + 1].x, mu[j + 1].y); ctx.stroke(); } };
    if (ESTILO.contorno) pasada(S.bd, ESTILO.contorno * 2);   // primero todos los contornos...
    pasada(colaCol, 0);                                       // ...y después todos los rellenos: sin anillos en las uniones
    if (ESTILO.sombras) {                                   // sombra abajo y luz arriba, de una sola pasada (sin dobles en las uniones)
      const linea = (dx, dy) => { ctx.beginPath(); mu.forEach((q, j) => (j ? ctx.lineTo(q.x + dx, q.y + dy) : ctx.moveTo(q.x + dx, q.y + dy))); ctx.stroke(); };
      ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = 12; linea(2, 9);
      ctx.strokeStyle = `rgba(255,255,255,${S.hl})`; ctx.lineWidth = 7; linea(-1, -10);
    }
    if (S.rayas) {                                          // anillos del gato atigrado en cada unión de eslabón
      ctx.strokeStyle = S.rayas; ctx.lineWidth = 8; ctx.lineCap = 'butt';
      for (let i = 1; i < TAIL_N; i++) {
        const a = tailA[i] + Math.PI / 2, w = (47 + (21 - 47) * (i / (TAIL_N - 1))) / 2 + 3, p = pts[i];
        ctx.beginPath(); ctx.moveTo(p[0] - Math.cos(a) * w, p[1] - Math.sin(a) * w); ctx.lineTo(p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function cuerpo() {                                      // pera: angosta arriba y ancha abajo
    ctx.fillStyle = S.pelo;
    ctx.beginPath();
    ctx.moveTo(...P(394, 300));
    ctx.bezierCurveTo(...P(366, 380), ...P(334, 470), ...P(312, 560));
    ctx.bezierCurveTo(...P(300, 640), ...P(340, 700), ...P(420, 712));
    ctx.bezierCurveTo(...P(480, 720), ...P(560, 718), ...P(610, 705));
    ctx.bezierCurveTo(...P(670, 690), ...P(702, 640), ...P(698, 570));
    ctx.bezierCurveTo(...P(688, 480), ...P(662, 380), ...P(636, 300));   // el cuerpo arranca simétrico a la cabeza (eje x = 515)
    ctx.bezierCurveTo(...P(630, 245), ...P(585, 205), ...P(515, 205));  // lomo redondeado arriba: se ve cuando la cabeza se agacha
    ctx.bezierCurveTo(...P(445, 205), ...P(400, 245), ...P(394, 300));
    ctx.closePath();
    if (ESTILO.contorno) { ctx.strokeStyle = S.bd; ctx.lineWidth = ESTILO.contorno * 2; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.fill();
    if (S.parches && S.parches.cuerpo) {                    // parches de color (tricolor) o pechito blanco (india)
      ctx.save(); ctx.clip();
      for (const pc of S.parches.cuerpo) { ctx.fillStyle = pc.c; if (pc.s) { ctx.shadowColor = pc.c; ctx.shadowBlur = pc.s; } ctx.fill(path2(pc.d, P)); ctx.shadowBlur = 0; }   // s = suavizado del borde
      ctx.restore();
    }
    if (ESTILO.sombras) {                                   // volumen: más oscuro abajo y a los costados, luz arriba a la izquierda, sombra de la cabeza en el pecho
      ctx.save(); ctx.clip();
      let g = ctx.createLinearGradient(0, 205, 0, 715);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,.26)');
      ctx.fillStyle = g; ctx.fillRect(280, 190, 450, 540);
      g = ctx.createLinearGradient(300, 0, 700, 0);
      g.addColorStop(0, 'rgba(0,0,0,.22)'); g.addColorStop(0.24, 'rgba(0,0,0,0)'); g.addColorStop(0.68, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
      ctx.fillStyle = g; ctx.fillRect(280, 190, 450, 540);
      g = ctx.createRadialGradient(440, 380, 10, 440, 380, 190);
      g.addColorStop(0, `rgba(255,255,255,${S.hl})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(250, 190, 450, 400);
      if (sombraCab) {
        ctx.save(); ctx.translate(sombraCab.x, sombraCab.y); ctx.scale(1, 0.42);
        g = ctx.createRadialGradient(0, 0, 10, 0, 0, 180);
        g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(-180, -180, 360, 360); ctx.restore();
      }
      ctx.restore();
    }
    if (S.rayas) {
      ctx.save(); ctx.clip();
      ctx.strokeStyle = S.rayas; ctx.lineWidth = 13; ctx.lineCap = 'round';
      [400, 465, 530, 595, 655].forEach((y) => {
        ctx.beginPath(); ctx.moveTo(...P(295, y)); ctx.quadraticCurveTo(...P(335, y + 6), ...P(372, y + 30)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(...P(712, y)); ctx.quadraticCurveTo(...P(672, y + 6), ...P(632, y + 30)); ctx.stroke();
      });
      ctx.restore();
    }
  }

  function pie(x, y, rot) {                                // patas traseras que asoman abajo
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    if (PIES_BLANCOS) {
      if (ESTILO.contorno) { ctx.strokeStyle = S.bd; ctx.lineWidth = ESTILO.contorno * 1.6; ctx.beginPath(); ctx.ellipse(0, 5, 40, 31, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = S.sombra; ctx.beginPath(); ctx.ellipse(0, 5, 40, 31, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = S.guante; ctx.beginPath(); ctx.ellipse(0, 0, 40, 31, 0, 0, Math.PI * 2); ctx.fill();
    } else {                                               // del color del cuerpo, con un contorno oscuro abajo
      ctx.fillStyle = S.pelo; ctx.beginPath(); ctx.ellipse(0, 0, 42, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = S.linea; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(0, 0, 42, 28, 0, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
    }
    ctx.restore();
  }

  function teclado() {
    ctx.save(); ctx.translate(515, 750); ctx.scale(KBS.s, KBS.s); ctx.translate(-515, -750);   // teclado más chico
    ctx.fillStyle = '#20211a';
    ctx.beginPath();
    ctx.moveTo(232, 750); ctx.lineTo(906, 750);
    ctx.quadraticCurveTo(916, 750, 918, 760); ctx.lineTo(946, 888);
    ctx.quadraticCurveTo(949, 905, 930, 905); ctx.lineTo(214, 905);
    ctx.quadraticCurveTo(195, 905, 198, 888); ctx.lineTo(224, 760);
    ctx.quadraticCurveTo(226, 750, 232, 750);
    ctx.closePath(); ctx.fill();
    const CREMA = '#faf8ee', BEIGE = '#dedbcc', NARANJA = '#f0b060';
    const beige = [[0, 1, 2, 12, 13, 14, 15], [14, 15], [0, 1, 13, 14, 15], [0, 1]];
    for (let r = 0; r < 4; r++) {
      const xl = 238 - 4 * r, xr = 904 + 4 * r, p = (xr - xl) / 16, y = 744 + 33 * r;
      for (let c = 0; c < 16; c++) {
        let col = beige[r].includes(c) ? BEIGE : CREMA, x = xl + c * p, w = p - 3;
        if (r === 1 && c <= 1) { if (c === 1) continue; col = NARANJA; w = p * 2 - 4; }
        if (r === 3 && c === 15) col = NARANJA;
        if (r === 0 && col === CREMA) { x -= 2; w = p; }       // la fila de arriba se ve como una sola tira
        ctx.fillStyle = col; rr(x, y, w, 29, 4); ctx.fill();
        if (col === CREMA && r > 0) { ctx.fillStyle = '#2c2c28'; ctx.beginPath(); ctx.arc(x + w / 2, y + 14, 1.8, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    // iluminado: la tecla pisada se enciende de golpe y se apaga suave, con un resplandor alrededor
    const ahoraT = ahora();
    for (const g of e.luces) {
      const k = 1 - clamp((ahoraT - g.t0) / LUZ.ms, 0, 1), a = k * k * (3 - 2 * k);
      if (a <= 0.01) continue;
      ctx.save();
      ctx.shadowColor = `rgba(${LUZ.rgb},${(a * 0.9).toFixed(3)})`; ctx.shadowBlur = 22;
      ctx.fillStyle = `rgba(${LUZ.rgb},${(a * 0.6).toFixed(3)})`;
      rr(g.x, g.y, g.w, 29, 4); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function mouseDib(dx, dy, clic) {
    ctx.save(); ctx.translate(MOUSE.x + dx, MOUSE.y + dy);
    ctx.fillStyle = '#f7f4ec'; ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, 54, 52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = clic ? '#d98a2a' : '#f0a040'; ctx.save(); ctx.rotate(0.2); ctx.fillRect(-9, -22, 8, 14); ctx.restore();
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-12, 12); ctx.stroke();
    ctx.restore();
  }

  function ojo(lado, lid) {
    const o = OJOS[lado];
    // el ojo que queda "del lado lejano" al girar la cabeza se ve más angosto
    const giro = lado === 'der' ? Math.max(0, e.hx) : Math.max(0, -e.hx);
    const rx = o.rx * (1 - 0.16 * giro);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rx, o.ry, o.rot, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = S.ojos; ctx.fillRect(o.x - rx - 4, o.y - o.ry - 4, rx * 2 + 8, o.ry * 2 + 8);
    const cerca = 1 - clamp(e.dist / 300, 0, 1);
    // las pupilas miran un poco más lejos que la cabeza: los ojos se adelantan y la cabeza los sigue
    const px = clamp(e.gx - e.hx * 0.55, -1, 1), py = clamp(e.gy - e.hy * 0.5, -1, 1);
    const prx = (18 + 3 * cerca) * (1 - 0.12 * giro), pry = 24 - cerca;           // pupila más chica: tiene recorrido dentro del ojo
    const topeX = Math.max(0, rx - prx - 4), topeY = Math.max(0, o.ry - pry - 2);   // y nunca se sale del iris
    const conv = (lado === 'izq' ? 1 : -1) * cerca * 3;                           // al mirar de cerca los ojos convergen un poco
    ctx.fillStyle = S.pupila;
    ctx.beginPath();
    ctx.ellipse(o.x + px * topeX + conv, o.y + py * topeY, prx, pry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (ESTILO.sombras) {                                  // sombra del párpado arriba del iris y dos brillitos (se ven como reflejo de la luz)
      const gs = ctx.createLinearGradient(0, o.y - o.ry, 0, o.y + o.ry * 0.2);
      gs.addColorStop(0, `rgba(0,0,0,${(0.34 * (1 - 0.85 * clamp(e.gy, 0, 1))).toFixed(3)})`); gs.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gs; ctx.fillRect(o.x - rx - 4, o.y - o.ry - 4, rx * 2 + 8, o.ry * 1.2 + 4);
      ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.arc(o.x - rx * 0.3, o.y - o.ry * 0.34, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.arc(o.x + rx * 0.24, o.y + o.ry * 0.32, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    // (al mirar hacia abajo ya NO baja el párpado: tapaba la parte de arriba del iris y daba cara de enojado; solo la pupila se mueve)
    ctx.restore();
    if (ESTILO.contorno) { ctx.save(); ctx.globalAlpha = 0.75; ctx.strokeStyle = S.bd; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.ellipse(o.x, o.y, rx, o.ry, o.rot, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    if (lid > 0) {                                                                 // párpado con borde curvo: al bajar deja una media luna de color
      ctx.save();
      ctx.beginPath(); ctx.ellipse(o.x, o.y, rx + 2, o.ry + 2, o.rot, 0, Math.PI * 2); ctx.clip();   // un poquito más grande que el ojo: tapa el halo del borde
      const top = o.y - o.ry - 4, yb = top + (o.ry * 2 + 8) * lid, bomba = 10 * Math.min(1, lid * 1.3);
      ctx.fillStyle = (S.parp && S.parp[lado]) || S.puntas || S.pelo;
      ctx.beginPath(); ctx.moveTo(o.x - rx - 4, top - 2); ctx.lineTo(o.x + rx + 4, top - 2); ctx.lineTo(o.x + rx + 4, yb);
      ctx.quadraticCurveTo(o.x, yb + 2 * bomba, o.x - rx - 4, yb); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  function arcosOjos() {                                   // ojos cerrados (dormido / acariciado)
    ctx.lineWidth = 8; ctx.lineCap = 'round';
    ['izq', 'der'].forEach((l) => {
      const o = OJOS[l];
      ctx.strokeStyle = (S.cierreLado && S.cierreLado[l]) || S.cierre;
      ctx.beginPath(); ctx.arc(o.x, o.y - 16, o.rx * 0.75, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
    });
  }

  let mCara = null;                                        // transformación de la cara en este cuadro: la lengua se dibuja después, encima de la patita
  function cabeza(lid, cerrados) {
    ctx.fillStyle = S.pelo;
    ctx.beginPath();
    const oi = e.oi + e.rasOi, od = e.od + e.rasOd, ai = Math.abs(oi) * 7, ad = Math.abs(od) * 7;   // orejas: la punta se corre y se agacha con el resorte
    ctx.moveTo(515, 101);
    ctx.bezierCurveTo(500, 101, 480, 102, 465, 104);
    ctx.bezierCurveTo(451 + oi * 4, 87 + ai * 0.5, 426 + oi * 10, 58 + ai, 408 + oi * 18, 46 + ai);
    ctx.bezierCurveTo(395 + oi * 18, 43 + ai, 377 + oi * 6, 69 + ai * 0.4, 370, 94);
    ctx.bezierCurveTo(366, 115, 363, 142, 364, 169);
    ctx.bezierCurveTo(350, 186, 342, 213, 343, 242);
    ctx.bezierCurveTo(345, 273, 355, 301, 370, 318);
    ctx.bezierCurveTo(403, 335, 465, 350, 515, 350);
    ctx.bezierCurveTo(565, 350, 627, 335, 660, 318);
    ctx.bezierCurveTo(675, 301, 685, 273, 687, 242);
    ctx.bezierCurveTo(688, 213, 680, 186, 666, 169);
    ctx.bezierCurveTo(667, 142, 664, 115, 660, 94);
    ctx.bezierCurveTo(653 + od * 6, 69 + ad * 0.4, 635 + od * 18, 43 + ad, 622 + od * 18, 46 + ad);
    ctx.bezierCurveTo(604 + od * 10, 58 + ad, 579 + od * 4, 87 + ad * 0.5, 565, 104);
    ctx.bezierCurveTo(550, 102, 530, 101, 515, 101);
    ctx.closePath();
    if (ESTILO.contorno) { ctx.strokeStyle = S.bd; ctx.lineWidth = ESTILO.contorno * 2; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.fill();
    if (S.parches && S.parches.cabeza) {                    // manchas de la cara (antifaz blanco de india, parches del tricolor)
      if (!S._pcab) S._pcab = S.parches.cabeza.map((pc) => ({ c: pc.c, s: pc.s, p: path2(pc.d, plano) }));
      ctx.save(); ctx.clip();
      for (const pc of S._pcab) { ctx.fillStyle = pc.c; if (pc.s) { ctx.shadowColor = pc.c; ctx.shadowBlur = pc.s; } ctx.fill(pc.p); ctx.shadowBlur = 0; }
      ctx.restore();
    }
    if (ESTILO.sombras) {
      ctx.save(); ctx.clip();
      ctx.fillStyle = S.oreja; ctx.globalAlpha = 0.85;       // interior rosado de las orejas
      const pi = new Path2D(), pd = new Path2D();            // Path2D: así no se pisa el trazo de la cabeza, que se usa después para recortar el antifaz y las rayas
      pi.moveTo(407 + oi * 14, 64 + ai); pi.lineTo(388, 97); pi.lineTo(448, 102); pi.closePath(); ctx.fill(pi);
      pd.moveTo(623 + od * 14, 64 + ad); pd.lineTo(642, 97); pd.lineTo(582, 102); pd.closePath(); ctx.fill(pd);
      ctx.globalAlpha = 1;
      let g = ctx.createLinearGradient(0, 190, 0, 350);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.2)');
      ctx.fillStyle = g; ctx.fillRect(330, 190, 370, 170);
      g = ctx.createLinearGradient(343, 0, 687, 0);
      g.addColorStop(0, 'rgba(0,0,0,.16)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(0.78, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.2)');
      ctx.fillStyle = g; ctx.fillRect(330, 90, 370, 270);
      g = ctx.createRadialGradient(490, 150, 8, 490, 150, 130);
      g.addColorStop(0, `rgba(255,255,255,${S.hl})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(340, 90, 300, 200);
      ctx.fillStyle = S.sinRubor ? 'rgba(0,0,0,0)' : 'rgba(255,120,150,.13)';                // mejillas
      [[425, 292], [606, 292]].forEach(([x, y]) => { const pm = new Path2D(); pm.ellipse(x, y, 34, 20, 0, 0, Math.PI * 2); ctx.fill(pm); });
      ctx.restore();
    }
    const kSobre = Math.max(e.leH, e.somn * e.somn * (3 - 2 * e.somn));   // cabeza sobre el pecho (leche o dormido)
    if (kSobre > 0.05) {                                    // con la cabeza sobre el pecho se dibuja un contorno finito para que no se funda con el cuerpo
      ctx.save(); ctx.globalAlpha = Math.min(1, kSobre) * 0.9; ctx.strokeStyle = S.puntas || S.linea; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
    }
    if (S.rayas || S.puntas) {
      ctx.save(); ctx.clip();
      if (S.rayas) {                                        // rayitas de la frente
        ctx.strokeStyle = S.rayas; ctx.lineWidth = 10; ctx.lineCap = 'round';
        [[515, 100, 515, 160], [482, 104, 476, 158], [548, 104, 554, 156]].forEach(([x1, y1, x2, y2]) => {
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        });
      }
      if (S.puntas) {                                       // orejas oscuras y antifaz que se difumina
        const mancha = (cx, cy, r, fuerte) => {
          const g = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
          g.addColorStop(0, S.puntas); g.addColorStop(fuerte, S.puntas + 'dd'); g.addColorStop(1, S.puntas + '00');
          ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        };
        mancha(515 + e.hx * 16, 262 + e.hy * 7, 150, 0.45);
        mancha(404, 98, 80, 0.6);
        mancha(626, 98, 80, 0.6);
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(e.hx * 30, e.hy * 13);
    mCara = ctx.getTransform();
    if (e.lc > 0.02) {                                      // bigote de leche: se queda en la carita hasta que se lava
      const a = Math.min(1, e.lc * 1.5);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fffef9'; ctx.strokeStyle = 'rgba(112,134,172,.8)'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(520, 290);
      ctx.bezierCurveTo(500, 280, 462, 282, 446, 300); ctx.bezierCurveTo(440, 312, 452, 319, 466, 315);
      ctx.bezierCurveTo(488, 309, 506, 313, 520, 321); ctx.bezierCurveTo(536, 313, 556, 309, 578, 315);
      ctx.bezierCurveTo(592, 319, 603, 312, 597, 300); ctx.bezierCurveTo(580, 282, 540, 280, 520, 290);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      const gota = (x, y, r) => { ctx.beginPath(); ctx.moveTo(x, y - r * 1.5); ctx.bezierCurveTo(x + r, y - r * 0.2, x + r, y + r, x, y + r); ctx.bezierCurveTo(x - r, y + r, x - r, y - r * 0.2, x, y - r * 1.5); ctx.fill(); ctx.stroke(); };
      gota(497, 328 + 4 * Math.sin(ahora() / 900), 6); if (e.lc > 0.6) gota(556, 326, 5);
      ctx.fillStyle = 'rgba(176,204,236,.55)'; ctx.beginPath(); ctx.ellipse(486, 301, 16, 4, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (S.nariz) {                                          // nariz (negrita en india, rosada en el tricolor) y boquita
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const nk = S.narizK || 1; ctx.translate(516, 282); ctx.scale(nk, nk); ctx.translate(-516, -282);   // narizK: tamaño de la nariz
      ctx.strokeStyle = 'rgba(35,26,26,.6)'; ctx.lineWidth = 2.6;
      if (!S.sinBoca) { ctx.beginPath(); ctx.moveTo(516, 298); ctx.lineTo(516, 306); ctx.moveTo(516, 306); ctx.quadraticCurveTo(508, 314, 497, 310); ctx.moveTo(516, 306); ctx.quadraticCurveTo(524, 314, 535, 310); ctx.stroke(); }   // sinBoca: sin la boquita
      ctx.fillStyle = S.nariz; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(501, 281); ctx.quadraticCurveTo(516, 273, 531, 281); ctx.quadraticCurveTo(527, 294, 516, 300); ctx.quadraticCurveTo(505, 294, 501, 281); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(509, 281, 4.5, 2, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (e.bos > 0.02) {                                     // bostezo: boca grande, lengüita y dientitos
      const b = e.bos, cy = 307 + 4 * b, rx = 8 + 18 * b, ry = 4 + 22 * b;
      ctx.save();
      ctx.beginPath(); ctx.ellipse(515, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = '#4a1d2a'; ctx.fill();
      ctx.clip();
      ctx.fillStyle = '#ff8fa6'; ctx.beginPath(); ctx.ellipse(515, cy + ry * 0.62, rx * 0.72, ry * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffdf5'; [-1, 1].forEach((sg) => { ctx.beginPath(); ctx.moveTo(515 + sg * rx * 0.42 - 5, cy - ry); ctx.lineTo(515 + sg * rx * 0.42 + 5, cy - ry); ctx.lineTo(515 + sg * rx * 0.42, cy - ry + 12 * b); ctx.closePath(); ctx.fill(); });
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(515, cy, rx, ry, 0, 0, Math.PI * 2); ctx.strokeStyle = '#2a0f18'; ctx.lineWidth = 3.5; ctx.stroke();
    }
    const abre = Math.max(e.lamLen, e.leLen);
    if (abre > 0.02) {                                      // boca entreabierta al lamerse o al tomar leche
      ctx.fillStyle = '#4a1d2a'; ctx.beginPath(); ctx.ellipse(BOCA.x, BOCA.y, 6 + 9 * abre, 4 + 6 * abre, 0.28, 0, Math.PI * 2); ctx.fill();
    }                      // la cara "gira": ojos, bigotes y antifaz se deslizan más que la cabeza
    if (cerrados) arcosOjos(); else { ojo('izq', lid); ojo('der', lid); }
    ctx.strokeStyle = S.bigote; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const bl = 1 - 0.22 * Math.max(0, -e.hx), br = 1 - 0.22 * Math.max(0, e.hx);   // los bigotes del lado lejano se acortan al girar
    const dz = e.somn;                                                              // dormido: los bigotes se aflojan y caen hacia abajo
    [[430, 275, 430 - 64 * bl, 282 + 30 * dz], [430, 295, 430 - 62 * bl, 313 + 32 * dz], [430, 313, 430 - 58 * bl, 346 + 24 * dz],        // bigotes simétricos respecto del centro (x = 515)
     [600, 275, 600 + 64 * br, 282 + 30 * dz], [600, 295, 600 + 62 * br, 313 + 32 * dz], [600, 313, 600 + 58 * br, 346 + 24 * dz]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });
    ctx.restore();
  }

  function lengua(L) {                                     // se dibuja debajo de la patita: la punta queda tapada por el guante, como si lo lamiera
    ctx.save(); ctx.setTransform(mCara);
    ctx.translate(BOCA.x, BOCA.y); ctx.rotate(0.28);        // sale de la boca hacia la patita, un poco inclinada hacia abajo
    const len = 8 + L * 64, h = 20 + L * 3;
    ctx.fillStyle = '#ff8fa6'; ctx.strokeStyle = '#b8405f'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.roundRect(-4, -h / 2, len, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(Math.max(4, len - 12), 0); ctx.stroke();   // surquito central
    ctx.restore();
  }

  function lenguaLeche(L, plX, plY) {                      // la lengua baja hasta la leche (se dibuja después del plato, así no queda detrás)
    ctx.save(); ctx.setTransform(mCara);
    const objetivo = mCara.inverse().transformPoint(new DOMPoint(OX + plX * F, OY + (plY + 4) * F));   // el centro de la leche, en coordenadas de la cara
    const dx = objetivo.x - BOCA.x, dy = Math.max(20, objetivo.y - BOCA.y), dist = Math.hypot(dx, dy);
    ctx.translate(BOCA.x, BOCA.y); ctx.rotate(clamp(-Math.atan2(dx, dy), -0.45, 0.45));
    const len = 16 + L * (dist - 6), w = 28;
    ctx.fillStyle = '#ff8fa6'; ctx.strokeStyle = '#b8405f'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.roundRect(-w / 2, -4, w, len, w / 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, Math.max(6, len - 16)); ctx.stroke();
    ctx.restore();
    const c = clamp((L - 0.78) / 0.22, 0, 1);               // al tocar la leche: un labio de leche tapa la punta y se abre un anillito
    if (c > 0.01) {
      ctx.save(); ctx.globalAlpha = c;
      ctx.fillStyle = '#fffef9'; ctx.strokeStyle = 'rgba(150,164,190,.8)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(plX + dx * 0.0, plY + 6, 34, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  function platito(cx, cy, t) {                            // plato blanco con leche; el nivel baja mientras toma
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(10, 26, 168, 38, 0, 0, Math.PI * 2); ctx.fill();            // sombra sobre el escritorio
    ctx.fillStyle = '#cfc8b8'; ctx.beginPath(); ctx.ellipse(0, 14, 158, 44, 0, 0, Math.PI * 2); ctx.fill();                       // pared del plato
    ctx.fillStyle = '#f8f5ee'; ctx.beginPath(); ctx.ellipse(0, 0, 158, 44, 0, 0, Math.PI * 2); ctx.fill();                        // borde
    ctx.strokeStyle = '#b9b2a0'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#e4dfd2'; ctx.beginPath(); ctx.ellipse(0, 3, 128, 32, 0, 0, Math.PI * 2); ctx.fill();                        // hondo
    const rx = 90 + 36 * e.leM, ry = 18 + 12 * e.leM;
    ctx.fillStyle = '#fffef9'; ctx.beginPath(); ctx.ellipse(0, 4, rx, ry, 0, 0, Math.PI * 2); ctx.fill();                         // leche
    ctx.fillStyle = 'rgba(176,204,236,.45)'; ctx.beginPath(); ctx.ellipse(-rx * 0.35, 4 - ry * 0.38, rx * 0.42, ry * 0.26, 0, 0, Math.PI * 2); ctx.fill();   // brillito
    for (const o of e.ondas) {                             // ondas que se abren desde donde toca la lengua
      const k = (t - o.t0) / 1100;
      ctx.strokeStyle = `rgba(190,200,215,${(0.75 * (1 - k)).toFixed(3)})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 2, rx * (0.14 + 0.5 * k), ry * (0.14 + 0.5 * k), 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- gorritos según la hora y la fecha ----------
  // 'auto': cumpleaños (config) y Año Nuevo → fiesta · 18–26 de diciembre → Navidad · de 22 a 6 h → gorro de dormir. Se cambia desde la bandeja.
  let aj = { collar: 'ninguno', gorro: 'auto', cumple: '', sonido: true, contorno: true, sombras: true };
  function gorroActual(d = new Date()) {
    if (aj.gorro === 'ninguno') return null;
    if (aj.gorro !== 'auto') return aj.gorro;
    const md = (d.getMonth() + 1) * 100 + d.getDate(), h = d.getHours(), cm = /^(\d\d)-(\d\d)$/.exec(aj.cumple || '');
    if (cm && md === +cm[1] * 100 + +cm[2]) return 'fiesta';
    if (md === 1231 || md === 101) return 'fiesta';
    if (md >= 1218 && md <= 1226) return 'navidad';
    return h >= 22 || h < 6 ? 'noche' : null;
  }
  function gorro(tipo, k, t) {                             // en coordenadas de la cabeza, entre las orejas
    if (!tipo || k < 0.01) return;
    ctx.save(); ctx.globalAlpha = k;
    ctx.translate(515, 108); ctx.translate(0, -70 * (1 - k)); ctx.rotate((tipo === 'fiesta' ? 0.1 : 0.04) + Math.sin(t / 1100) * 0.012); ctx.translate(-515, -108);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 5;
    if (tipo === 'fiesta') {
      const cono = () => { ctx.beginPath(); ctx.moveTo(452, 110); ctx.lineTo(520, 8); ctx.lineTo(578, 110); ctx.quadraticCurveTo(515, 126, 452, 110); ctx.closePath(); };
      cono(); ctx.fillStyle = '#ff5d8a'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 11;
      for (let i = -1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(425 + i * 38, 130); ctx.lineTo(500 + i * 38, 0); ctx.stroke(); }
      ctx.fillStyle = '#5ad1e6'; [[492, 84], [540, 70], [514, 40], [556, 100]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
      ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 5; cono(); ctx.stroke();
      ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(520, 8, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {                                                // gorro de dormir (azul con estrellitas) o de Navidad (rojo): cae hacia un costado
      const rojo = tipo === 'navidad';
      ctx.beginPath(); ctx.moveTo(446, 112);
      ctx.bezierCurveTo(440, 66, 470, 26, 530, 22); ctx.bezierCurveTo(590, 18, 640, 52, 654, 118);
      ctx.bezierCurveTo(636, 84, 600, 66, 570, 68); ctx.bezierCurveTo(560, 80, 566, 96, 572, 112); ctx.quadraticCurveTo(509, 124, 446, 112); ctx.closePath();
      ctx.fillStyle = rojo ? '#d62f3a' : '#4a5fc1'; ctx.fill();
      if (!rojo) {
        ctx.save(); ctx.clip(); ctx.fillStyle = '#ffe14d';
        [[480, 70, 9], [526, 44, 8], [575, 40, 7], [610, 70, 8]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.3, y - r * 0.3); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.3, y + r * 0.3); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.3, y + r * 0.3); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.3, y - r * 0.3); ctx.closePath(); ctx.fill(); });
        ctx.restore();
      }
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(440, 106); ctx.quadraticCurveTo(509, 130, 580, 108);               // ribete blanco
      ctx.lineWidth = 24; ctx.strokeStyle = '#1a1a1a'; ctx.stroke(); ctx.lineWidth = 15; ctx.strokeStyle = '#fffdf5'; ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = '#1a1a1a'; ctx.fillStyle = '#fffdf5';
      ctx.beginPath(); ctx.arc(654 + Math.sin(t / 700) * 2, 126, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();   // pompón
    }
    ctx.restore();
  }

  // ---------- auriculares (cuando suena música) ----------
  // Dos earbuds blancos metidos en las orejas; el cable baja por el costado de la cabeza y se esconde detrás del cuerpo.
  const AURICULARES = 'earbuds';                              // 'casco' (vincha + almohadillas en la base de las orejas) · 'earbuds' (botoncitos dentro de la oreja)
  const CASCO = { izq: { x: 364, y: 112, rot: 0.18, cable: [[360, 140]] }, der: { x: 666, y: 112, rot: -0.18, cable: [[670, 140]] } };
  const BUD = { izq: { x: 414, y: 86, borde: [[376, 100], [350, 170], [343, 262]], tuck: [[-8, 70], [-14, 138], [32, 208]] },
                der: { x: 616, y: 86, borde: [[654, 100], [680, 170], [688, 262]], tuck: [[8, 70], [14, 138], [-30, 208]] } };
  const cableBlanco = (trazo) => {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#8d9199'; ctx.lineWidth = 6.5; trazo(); ctx.stroke();
    ctx.strokeStyle = '#fffdf5'; ctx.lineWidth = 3.4; trazo(); ctx.stroke();
  };
  function auriculares(k) {                                 // en coordenadas de la cabeza: el earbud y el cable pegado a la cabeza
    if (k < 0.01) return;
    ctx.save(); ctx.globalAlpha = k;
    if (AURICULARES === 'casco') {
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(372, 112); ctx.bezierCurveTo(376, 82, 446, 84, 515, 84); ctx.bezierCurveTo(584, 84, 654, 82, 658, 112);   // vincha entre las orejas
      ctx.strokeStyle = '#111'; ctx.lineWidth = 17; ctx.stroke(); ctx.strokeStyle = '#464652'; ctx.lineWidth = 10; ctx.stroke();
      for (const lado of ['izq', 'der']) {
        const d = CASCO[lado];
        ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot);
        ctx.fillStyle = '#2b2b33'; ctx.strokeStyle = '#111'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(0, 0, 19, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f2a02b'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 21, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.ellipse(-6, -10, 3.5, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore(); return;
    }
    for (const lado of ['izq', 'der']) {
      const d = BUD[lado];
      cableBlanco(() => { ctx.beginPath(); ctx.moveTo(d.x, d.y + 8); ctx.bezierCurveTo(d.x + (lado === 'izq' ? -10 : 10), d.y + 16, ...d.borde[0], ...d.borde[0]); ctx.bezierCurveTo(...d.borde[1], ...d.borde[1], ...d.borde[2]); });
      ctx.fillStyle = '#fffdf5'; ctx.strokeStyle = '#8d9199'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(d.x, d.y, 10, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();               // el earbud
      ctx.fillStyle = '#d9dde2'; ctx.beginPath(); ctx.ellipse(d.x, d.y, 4.5, 4, 0, 0, Math.PI * 2); ctx.fill();   // la rejillita
    }
    ctx.restore();
  }
  function cableCasco(k) {                                  // casco: el cable sale de la almohadilla izquierda y baja por el costado de la cabeza
    if (k < 0.01) return;
    ctx.save(); ctx.globalAlpha = k;
    cableBlanco(() => { ctx.beginPath(); ctx.moveTo(360, 140); ctx.bezierCurveTo(352, 160, 350, 170, 350, 170); ctx.bezierCurveTo(...BUD.izq.borde[1], ...BUD.izq.borde[1], ...BUD.izq.borde[2]); });
    ctx.restore();
  }
  function cableAtras(mh, k) {                              // sigue desde el borde de la cabeza y se mete detrás del cuerpo (se dibuja antes que el cuerpo)
    if (k < 0.01) return;
    ctx.save(); ctx.globalAlpha = k;
    for (const lado of (AURICULARES === 'casco' ? ['izq'] : ['izq', 'der'])) {
      const d = BUD[lado], J = mh.transformPoint(new DOMPoint(d.borde[2][0], d.borde[2][1]));
      cableBlanco(() => { ctx.beginPath(); ctx.moveTo(J.x, J.y); ctx.bezierCurveTo(J.x + d.tuck[0][0], J.y + d.tuck[0][1], J.x + d.tuck[1][0], J.y + d.tuck[1][1], J.x + d.tuck[2][0], J.y + d.tuck[2][1]); });
    }
    ctx.restore();
  }
  function notaMus(n, t) {                                  // corchea que sube y se mece
    const q = clamp((t - n.t0) / n.vida, 0, 1);
    ctx.save(); ctx.globalAlpha = Math.min(1, (1 - q) * 2.2, q * 8);
    ctx.translate(n.x + Math.sin(q * 5 + n.ph) * 18, n.y - q * 230); ctx.rotate(Math.sin(q * 4 + n.ph) * 0.2); ctx.scale(n.s, n.s);
    ctx.lineCap = 'round'; ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(13, -52); ctx.bezierCurveTo(13, -40, 38, -38, 36, -18); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 11, -0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = n.col; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(13, -52); ctx.bezierCurveTo(13, -40, 38, -38, 36, -18); ctx.stroke();
    ctx.fillStyle = n.col; ctx.beginPath(); ctx.ellipse(0, 0, 14, 9.5, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function particula(p, t) {                                // copos de nieve (Navidad) o papelitos (fiesta)
    ctx.save(); ctx.globalAlpha = Math.min(1, p.a * e.gorroK);
    ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    if (p.nieve) { ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(90,110,150,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    else { ctx.fillStyle = p.col; ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); }
    ctx.restore();
  }

  // ---------- lengua que limpia el bigote de leche (se lame los costados de la boca) ----------
  function lenguaLimpia(ph, k) {
    ctx.save(); ctx.setTransform(mCara); ctx.globalAlpha = k;
    const s = Math.sin(ph), len = 10 + 40 * Math.abs(s);
    ctx.translate(BOCA.x, BOCA.y + 6); ctx.rotate(s > 0 ? 0.25 : Math.PI - 0.25);
    ctx.fillStyle = '#ff8fa6'; ctx.strokeStyle = '#b8405f'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.roundRect(-4, -9, len, 18, 9); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ---------- ronroneo: ruido grave modulado a ~24 Hz + un zumbido grave (sintetizado, sin archivos) ----------
  const ronroneo = (() => {
    let ac = null, master = null, lfo = null, suena = false, apagar = null;
    function crear() {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
        let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }   // ruido marrón
        const ruido = ac.createBufferSource(); ruido.buffer = buf; ruido.loop = true;
        const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 170; bp.Q.value = 0.8;
        const pulso = ac.createGain(); pulso.gain.value = 0.5;
        lfo = ac.createOscillator(); lfo.frequency.value = RONRONEO.hz;
        const prof = ac.createGain(); prof.gain.value = 0.5; lfo.connect(prof); prof.connect(pulso.gain);
        ruido.connect(bp); bp.connect(pulso);
        const zum = ac.createOscillator(); zum.type = 'sawtooth'; zum.frequency.value = RONRONEO.hz;
        const zf = ac.createBiquadFilter(); zf.type = 'bandpass'; zf.frequency.value = 230; zf.Q.value = 1.1;
        const zg = ac.createGain(); zg.gain.value = 0.35; zum.connect(zf); zf.connect(zg);
        const mezcla = ac.createGain(); mezcla.gain.value = 0.2; pulso.connect(mezcla); zg.connect(mezcla);
        const resp = ac.createOscillator(); resp.frequency.value = 0.42;                       // respiración: sube y baja despacito
        const rg = ac.createGain(); rg.gain.value = 0.2; resp.connect(rg);
        master = ac.createGain(); master.gain.value = 0; rg.connect(master.gain);
        mezcla.connect(master); master.connect(ac.destination);
        ruido.start(); lfo.start(); zum.start(); resp.start();
      } catch { ac = null; }
    }
    return {
      preparar() { if (!ac) crear(); },
      poner(v) {
        if (v === suena) return;
        suena = v;
        if (v) {
          if (!aj.sonido) { suena = false; return; }
          if (!ac) crear(); if (!ac) return;
          clearTimeout(apagar); ac.resume();
          master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(RONRONEO.vol, ac.currentTime, RONRONEO.entra / 3);
        } else if (ac) {
          master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(0, ac.currentTime, RONRONEO.sale / 3);
          apagar = setTimeout(() => { if (!suena && ac) ac.suspend(); }, RONRONEO.sale * 1000 + 400);
        }
      }
    };
  })();

  // ---------- travesuras ----------
  function terminaTrav(t) {                                // terminó sola: si sigue sin pasar nada, prepara otra
    e.lamListo = true; e.lamChain = true;
    e.lamTras = (t - e.ultimo) + TRAV.entre[0] + Math.random() * (TRAV.entre[1] - TRAV.entre[0]);
  }
  function elegirTrav() {
    if (e.lc > 0.05) return 'limpiar';                     // si quedó con leche en la carita, primero se lava
    const op = Object.entries(TRAV.pesos).filter(([n]) => n !== e.travPrev);
    let r = Math.random() * op.reduce((a, [, p]) => a + p, 0);
    for (const [n, p] of op) if ((r -= p) <= 0) return n;
    return op[0][0];
  }
  function empezarTrav(nom, manual) {
    e.travPrev = nom;
    if (nom === 'leche') { empezarLeche(manual); return; }
    const t0 = ahora();
    if (manual) { e.dormido = false; e.ultimo = t0; e.lamAct = false; e.leAct = false; e.travAct = null; }
    if (nom === 'lamer') { e.lamAct = true; e.lamT0 = t0; e.lamPh = 0; e.lamForzada = !!manual; return; }
    if (!TRAV[nom]) return;
    e.travAct = nom; e.travT0 = t0; e.travForzada = !!manual; e.rasPh = 0; e.lavPh = 0;
    e.rasLado = Math.random() < 0.5 ? 1 : -1;
    if (nom === 'pelota') { e.pelX = -90; e.pelXp = -90; e.pelY = PEL.y; e.pelAng = 0; e.pelTt = 0; }
    if (nom === 'limpiar') { if (manual && e.lc < 0.05) e.lc = 1; e.lcIni = e.lc; }
  }
  api.on('trav', (n) => empezarTrav(n, true));
  api.on('ajustes', (a) => { aj = { ...aj, ...a }; e.proxGorro = 0; ESTILO.contorno = aj.contorno === false ? 0 : CONTORNO_BASE; ESTILO.sombras = aj.sombras === false ? 0 : 1; if (typeof marcarCollar === 'function') { try { marcarCollar(); } catch (err) {} } });

  const LARGA = { caja: 150000, pelota: 60000 };            // versión "larga" (cuando nadie usa la PC): ms que dura antes de dormirse. Cualquier movimiento del mouse o del teclado la corta
  function empezarLarga(nom) {
    e.lamAct = false; e.leAct = false; e.travAct = null;
    empezarTrav(nom, false);
    e.largaAct = true;
  }
  function empezarLeche(manual) {
    if (e.leAct && manual) return;                           // ya está tomando
    e.leAct = true; e.leForzada = !!manual; e.leT0 = ahora(); e.leM = 1; e.lePh = 0; e.leOnda = 0; e.ondas = [];
    if (manual) { e.dormido = false; e.ultimo = e.leT0; e.lamAct = false; }
  }
  api.on('leche', () => empezarLeche(true));

  const ARM_FADE = 64;                                     // largo (unidades de diseño) del difuminado del hombro · 0 = sin difuminar
  const armCv = document.createElement('canvas'); armCv.width = W; armCv.height = H;
  const armCtx = armCv.getContext('2d');
  const PATA_CURVA = 0.06;                                 // cuánto se curva la pata (0 = recta)
  function brazo(lado, tip, extra = 0, agarre = 0) {   // agarre 0..1: la pata del mouse se orienta a lo largo del brazo y cubre la parte de arriba del mouse                              // pata de 2 huesos (hombro-codo-pata) con IK: el codo se dobla solo
    let sh = mundo(HOMBRO[lado]);
    const rp = mundo(REPOSO[lado]);
    const reposo = 1 - clamp(Math.hypot(tip.x - rp.x, tip.y - rp.y) / 70, 0, 1);   // 1 = apoyada en reposo
    const dx0 = tip.x - sh.x, dy0 = tip.y - sh.y, dist0 = Math.hypot(dx0, dy0) || 1;
    const adelanto = clamp((dist0 - 170) / 260, 0, 1) * 0.14;          // el hombro acompaña el estirón
    sh = { x: sh.x + dx0 * adelanto, y: sh.y + dy0 * adelanto };
    // --- IK de 2 huesos: hombro → codo → pata ---
    let L1 = 100, L2 = 112;                                          // largos de los huesos (unidades de diseño)
    let dx = tip.x - sh.x, dy = tip.y - sh.y, d0 = Math.hypot(dx, dy) || 1;
    if (d0 > L1 + L2) {                                              // estirón máximo: los huesos crecen un poco (squash & stretch) en vez de quedar tiesos
      const st = Math.min(1.6, d0 / (L1 + L2)); L1 *= st; L2 *= st;
    }
    const ux = dx / d0, uy = dy / d0;
    const d = Math.min(d0, (L1 + L2) * 0.999);
    tip = { x: sh.x + ux * d, y: sh.y + uy * d };
    const base = Math.atan2(uy, ux);
    const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));   // apertura del codo
    const sOut = lado === 'izq' ? 1 : -1;                              // el codo abre hacia afuera del cuerpo
    const aE = clamp(a + extra * 0.004, 0.01, Math.PI * 0.92);       // extra: lo abre más (rascarse, lamerse, lavarse)
    const e1 = { x: sh.x + Math.cos(base + aE) * L1, y: sh.y + Math.sin(base + aE) * L1 };
    const e2 = { x: sh.x + Math.cos(base - aE) * L1, y: sh.y + Math.sin(base - aE) * L1 };
    const elb = (((e1.x - sh.x) * -uy + (e1.y - sh.y) * ux) * sOut) > (((e2.x - sh.x) * -uy + (e2.y - sh.y) * ux) * sOut) ? e1 : e2;
    elb.x += -uy * sOut * extra * 0.15; elb.y += ux * sOut * extra * 0.15;
    // curvas suaves por hueso (como antes, pero con vértice en el codo)
    const bendK = Math.sin(a);
    const d1 = Math.hypot(elb.x - sh.x, elb.y - sh.y), d2 = Math.hypot(tip.x - elb.x, tip.y - elb.y);
    const mx = -uy * sOut, my = ux * sOut;                             // normal aproximada "hacia afuera"
    const c1 = { x: (sh.x + elb.x) / 2 + mx * (1 - clamp((d1 - 120) / 220, 0, 1)) * 20 * (0.3 + 0.7 * bendK),
                 y: (sh.y + elb.y) / 2 + my * (1 - clamp((d1 - 120) / 220, 0, 1)) * 20 * (0.3 + 0.7 * bendK) };
    const c2 = { x: (elb.x + tip.x) / 2 - mx * (1 - clamp((d2 - 120) / 220, 0, 1)) * 12,
                 y: (elb.y + tip.y) / 2 - my * (1 - clamp((d2 - 120) / 220, 0, 1)) * 12 };
    const fino = clamp((d0 - 200) / 300, 0, 1);
    const wTop = 126 - fino * 10 - reposo * 22, wTip = 60 - fino * 4, wEl = wTip + (wTop - wTip) * 0.42;   // muslo ancho arriba (se redondea y se funde con el pecho), afinando progresivo hasta la mano
    // contorno de la pata muestreando la curva (hombro → codo → punta)
    const N1 = 9, N2 = 9, A = [], B = [];
    const muestrear = (p0, cp, p1, w0, w1, n) => {
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t;
        const px = u * u * p0.x + 2 * u * t * cp.x + t * t * p1.x, py = u * u * p0.y + 2 * u * t * cp.y + t * t * p1.y;
        const tx = 2 * u * (cp.x - p0.x) + 2 * t * (p1.x - cp.x), ty = 2 * u * (cp.y - p0.y) + 2 * t * (p1.y - cp.y);
        const tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, w = (w0 + (w1 - w0) * t) / 2;
        A.push([px + nx * w, py + ny * w]); B.push([px - nx * w, py - ny * w]);
      }
    };
    {                                                              // una sola curva suave hombro → codo → pata (el codo queda redondeado, sin esquina)
      const mxx = (sh.x + tip.x) / 2, myy = (sh.y + tip.y) / 2;                    // PATA_CURVA: 0 = pata recta · 1 = el codo se dobla del todo
      const cpx = mxx + (2 * (elb.x - mxx)) * PATA_CURVA, cpy = myy + (2 * (elb.y - myy)) * PATA_CURVA, NN = N1 + N2;
      for (let i = 0; i <= NN; i++) {
        const t = i / NN, u = 1 - t;
        const px = u * u * sh.x + 2 * u * t * cpx + t * t * tip.x, py = u * u * sh.y + 2 * u * t * cpy + t * t * tip.y;
        const tx = 2 * u * (cpx - sh.x) + 2 * t * (tip.x - cpx), ty = 2 * u * (cpy - sh.y) + 2 * t * (tip.y - cpy);
        const tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
        const w = (wTip + (wTop - wTip) * Math.pow(1 - t, 1.3)) / 2;                // afinado continuo (sin quiebre en el codo)
        A.push([px + nx * w, py + ny * w]); B.push([px - nx * w, py - ny * w]);
      }
    }
    // La pata se dibuja aparte y su hombro se difumina (transparente en el hombro → sólida más abajo): así nace del cuerpo y no se ve el borde recto "recortado"
    const FADE = ARM_FADE;
    let mat = null, bb = null;
    if (FADE > 0) {
      mat = ctxReal.getTransform();
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const q of A.concat(B)) { const c = mat.transformPoint(new DOMPoint(q[0], q[1])); x0 = Math.min(x0, c.x); y0 = Math.min(y0, c.y); x1 = Math.max(x1, c.x); y1 = Math.max(y1, c.y); }
      const mg = 70 * mat.a + 8;
      bb = { x: Math.max(0, Math.floor(x0 - mg)), y: Math.max(0, Math.floor(y0 - mg)) };
      bb.w = Math.min(W, Math.ceil(x1 + mg)) - bb.x; bb.h = Math.min(H, Math.ceil(y1 + mg)) - bb.y;
      if (bb.w < 2 || bb.h < 2) bb = null;
    }
    if (bb) {
      armCtx.setTransform(1, 0, 0, 1, 0, 0); armCtx.clearRect(bb.x, bb.y, bb.w, bb.h);
      armCtx.setTransform(mat); armCtx.globalAlpha = 1; armCtx.globalCompositeOperation = 'source-over';
      ctx = armCtx;
    }
    let relleno = (S.brazoC && S.brazoC[lado]) || S.pelo;
    if (S.puntas) {                                                  // siamés: del color del cuerpo arriba a marrón oscuro abajo
      relleno = ctx.createLinearGradient(sh.x, sh.y, tip.x, tip.y);
      relleno.addColorStop(0, S.pelo); relleno.addColorStop(0.12, S.pelo); relleno.addColorStop(0.46, S.puntas); relleno.addColorStop(1, S.puntas);
    } else if (S.patas) {                                            // patitas de otro color (calcetines blancos): del color del brazo a blanco abajo
      const gr = ctx.createLinearGradient(sh.x, sh.y, tip.x, tip.y);
      gr.addColorStop(0, relleno); gr.addColorStop(0.46, relleno); gr.addColorStop(0.64, S.patas); gr.addColorStop(1, S.patas);
      relleno = gr;
    }
    const N = N1 + N2;
    if (ESTILO.contorno) {
      ctx.strokeStyle = S.bd; ctx.lineWidth = ESTILO.contorno * 2; ctx.lineJoin = 'round';
      ctx.lineCap = 'butt';                                 // solo los dos costados (sin cerrar arriba): la pata no se ve "pegada" al pecho
      [A, B].forEach((lado) => { ctx.beginPath(); lado.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); });
      ctx.beginPath(); ctx.arc(tip.x, tip.y, wTip / 2, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = relleno;
    ctx.beginPath(); A.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); B.slice().reverse().forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(tip.x, tip.y, wTip / 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sh.x, sh.y, wTop / 2, 0, Math.PI * 2); ctx.fill();   // tapa redonda del hombro: el muslo nace curvo, no con borde recto (el difuminado lo funde)
    // una línea fina en cada borde de la pata
    ctx.strokeStyle = S.puntas || S.linea; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.globalAlpha = 0.85;
    [A, B].forEach((P) => { ctx.beginPath(); P.slice(1, N - 2).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); });
    ctx.globalAlpha = 1;
    if (bb) {                                                        // difuminar el hombro y pegar la pata sobre el cuerpo
      ctx = ctxReal;
      const sP = mat.transformPoint(new DOMPoint(sh.x, sh.y)), fP = mat.transformPoint(new DOMPoint(sh.x + ux * FADE, sh.y + uy * FADE));
      const sB = mat.transformPoint(new DOMPoint(sh.x - ux * wTop * 0.3, sh.y - uy * wTop * 0.3));   // el difuminado arranca un poco detrás del hombro para que se vea redondeado
      armCtx.setTransform(1, 0, 0, 1, 0, 0); armCtx.globalCompositeOperation = 'destination-in';
      const gf = armCtx.createLinearGradient(sB.x, sB.y, fP.x, fP.y);
      gf.addColorStop(0, 'rgba(0,0,0,0)'); gf.addColorStop(1, 'rgba(0,0,0,1)');
      armCtx.fillStyle = gf; armCtx.fillRect(bb.x, bb.y, bb.w, bb.h); armCtx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(armCv, bb.x, bb.y, bb.w, bb.h, bb.x, bb.y, bb.w, bb.h); ctx.restore();
    }
    // botita: chica y apoyada en reposo, más grande al trabajar
    const trabaja = 1 - reposo, kg = agarre, lerp = (a, b) => a + (b - a) * kg;
    const w = lerp(76 + 4 * trabaja, 78), h = lerp(48 + 16 * trabaja, 60);
    const cx = lerp(tip.x, tip.x + ux * 10), cy = lerp(tip.y + 22 + 9 * trabaja - (48 + 16 * trabaja) / 2, tip.y + uy * 10 - 2);
    let ang = base; if (ang > Math.PI / 2) ang -= Math.PI; else if (ang < -Math.PI / 2) ang += Math.PI;   // eje largo de la pata a lo largo del brazo
    ang *= kg;
    const patita = (dy) => { ctx.save(); ctx.translate(cx, cy + dy); ctx.rotate(ang); rr(-w / 2, -h / 2, w, h, h * 0.48); };
    if (ESTILO.contorno) { ctx.strokeStyle = S.bd; ctx.lineWidth = ESTILO.contorno * 1.6; patita(5); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = S.sombra; patita(5); ctx.fill(); ctx.restore();
    ctx.fillStyle = S.guante; patita(0); ctx.fill(); ctx.restore();
  }

  function corazon(h, t) {                                 // corazoncito que sube, se mece y se desvanece
    const q = clamp((t - h.t0) / h.vida, 0, 1);
    const pop = q < 0.15 ? q / 0.15 : 1, tam = h.s * (0.3 + 0.7 * (1 - (1 - pop) * (1 - pop)));
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - q) * 2.2);
    ctx.translate(h.x + Math.sin(q * 6 + h.ph) * 16, h.y - q * 190); ctx.rotate(h.rot + Math.sin(q * 5 + h.ph) * 0.18); ctx.scale(tam, tam);
    ctx.beginPath();
    ctx.moveTo(0, 14); ctx.bezierCurveTo(-36, -8, -22, -40, 0, -19); ctx.bezierCurveTo(22, -40, 36, -8, 0, 14); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = 6.5; ctx.strokeStyle = '#1a1a1a'; ctx.stroke();
    ctx.fillStyle = h.col; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(-13, -17, 6, 3.6, -0.7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function teclita(k, t) {
    const a = 1 - clamp((t - k.t0) / k.vida, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(1, a * 2.2);
    ctx.translate(k.x, k.y); ctx.rotate(k.rot);
    ctx.fillStyle = '#1a1a1c'; ctx.beginPath(); ctx.roundRect(-38, -38, 76, 76, 14); ctx.fill();
    ctx.fillStyle = '#c9c9d0'; ctx.beginPath(); ctx.roundRect(-32, -32, 64, 64, 10); ctx.fill();
    ctx.fillStyle = '#f3f3f5'; ctx.beginPath(); ctx.roundRect(-32, -32, 64, 52, 10); ctx.fill();
    ctx.fillStyle = '#2b2b30'; ctx.font = `bold ${k.et.length > 1 ? 27 : 40}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(k.et, 0, -6);
    ctx.restore();
  }

  // ---------- pelota roja y caja (travesuras "pelota" y "caja") ----------
  function pelotaDib(x, y, ang, a) {
    const R = PEL.r, TAU = Math.PI * 2;
    ctx.save(); ctx.globalAlpha = a;
    if (ESTILO.sombras) {                                   // sombra en el piso: se achica cuando la pelota salta
      const alto = clamp((PEL.y - y) / 30, 0, 1);
      ctx.save(); ctx.translate(x, PEL.y + R - 2); ctx.scale(1 - alto * 0.25, 1);
      ctx.fillStyle = `rgba(0,0,0,${(0.34 - alto * 0.14).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(0, 0, R * 1.05, 7, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.translate(x, y); ctx.rotate(ang);
    const g = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R * 1.1);
    g.addColorStop(0, '#ff6f60'); g.addColorStop(1, '#d42d28');
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU);
    if (ESTILO.contorno) { ctx.strokeStyle = '#2a0e0c'; ctx.lineWidth = ESTILO.contorno * 1.6; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R - 1, 0, TAU); ctx.clip();      // franja blanca: se nota cómo gira
    ctx.strokeStyle = 'rgba(255,255,255,.88)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -R * 1.2, R * 0.98, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, R * 1.2, R * 0.98, 1.12 * Math.PI, 1.88 * Math.PI); ctx.stroke();
    ctx.restore(); ctx.restore();
    ctx.save(); ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#fff';                 // brillo fijo (no gira)
    ctx.beginPath(); ctx.ellipse(x - R * 0.36, y - R * 0.42, R * 0.2, R * 0.12, -0.6, 0, TAU); ctx.fill(); ctx.restore();
  }

  const easeBack = (x) => 1 + 1.9 * Math.pow(x - 1, 3) + 0.9 * Math.pow(x - 1, 2);   // llega con un rebotecito
  const cajaTopY = () => CAJA.rim + (1 - easeBack(clamp(e.cajB, 0, 1))) * 620;      // dónde está el borde de arriba de la caja (sube desde abajo)
  function cajaDib(t) {
    const x0 = CAJA.x0, x1 = x0 + CAJA.w, y0 = cajaTopY(), y1 = y0 + CAJA.h, a = clamp(e.cajB * 3, 0, 1);
    const lw = ESTILO.contorno ? Math.max(ESTILO.contorno, 4) * 1.5 : 0;
    ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = 'round';
    if (ESTILO.sombras) {
      ctx.save(); ctx.translate((x0 + x1) / 2, CAJA.rim + CAJA.h + 8); ctx.scale(1, 0.07);
      const gs = ctx.createRadialGradient(0, 0, 20, 0, 0, 330);
      gs.addColorStop(0, 'rgba(0,0,0,.5)'); gs.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gs; ctx.fillRect(-330, -330, 660, 660); ctx.restore();
    }
    const KRAFT = '#d9ab72', LABIO = '#c58f52', TAPA = '#ecc998';
    for (const d of [-1, 1]) {                              // solapas abiertas a los costados
      const bx = d < 0 ? x0 : x1;
      ctx.beginPath(); ctx.moveTo(bx, y0); ctx.lineTo(bx + d * 60, y0 + 66); ctx.lineTo(bx - d * 2, y0 + 78); ctx.closePath();
      if (lw) { ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = lw; ctx.stroke(); }
      ctx.fillStyle = TAPA; ctx.fill();
    }
    ctx.beginPath(); ctx.roundRect(x0, y0, CAJA.w, CAJA.h, 10);                       // frente
    if (lw) { ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = lw; ctx.stroke(); }
    ctx.fillStyle = KRAFT; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, CAJA.w, CAJA.h, 10); ctx.clip();
    ctx.fillStyle = LABIO; ctx.fillRect(x0, y0, CAJA.w, 30);                                // labio de arriba
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x0 + CAJA.w / 2 - 28, y0, 56, CAJA.h);   // cinta
    if (ESTILO.sombras) {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.2)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, CAJA.w, CAJA.h);
    }
    ctx.restore();
    if (lw) { ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = lw * 0.55; ctx.beginPath(); ctx.moveTo(x0 + 3, y0 + 30); ctx.lineTo(x1 - 3, y0 + 30); ctx.stroke(); }
    const hx = x1 - 86, hy = y1 - 82;                                                       // corazoncito abajo a la derecha
    ctx.beginPath(); ctx.moveTo(hx, hy + 24); ctx.bezierCurveTo(hx - 44, hy - 6, hx - 24, hy - 38, hx, hy - 15); ctx.bezierCurveTo(hx + 24, hy - 38, hx + 44, hy - 6, hx, hy + 24);
    if (lw) { ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = lw * 0.6; ctx.stroke(); }
    ctx.fillStyle = '#e8566c'; ctx.fill();
    ctx.restore();
  }

  let tPrev = ahora();
  function frame(t) {
    const dt = Math.min(0.05, (t - tPrev) / 1000); tPrev = t;
    if (t - e.ultimo > SUENO_MS && !e.dormido && !e.caricia && !e.largaAct) {
      if (e.largaVista !== e.ultimo) {                       // pasó un rato sin que nadie use la PC: a veces se mete en la caja o juega con la pelota en vez de dormirse
        e.largaVista = e.ultimo;
        const r = Math.random();
        if (r < 0.34) empezarLarga('caja'); else if (r < 0.54) empezarLarga('pelota'); else e.dormido = true;
      } else e.dormido = true;
    }

    e.presion = Math.max(0, e.presion - dt / 0.16);
    e.clic = Math.max(0, e.clic - dt / 0.16);
    e.rueda = Math.max(0, e.rueda - dt / 0.2);
    e.mx *= Math.pow(0.03, dt); e.my *= Math.pow(0.03, dt);
    e.sacudida = Math.max(0, e.sacudida - dt / 0.5);
    e.cariciaV += ((e.caricia ? 1 : 0) - e.cariciaV) * Math.min(1, dt * 10);
    if (e.caricia) e.ultimo = t;
    e.br = Math.sin(t / 950) * (e.dormido ? 1.6 : 1);                 // respiración: sube y baja el pecho

    // lamerse la patita (inactividad)
    const inactivo = t - e.ultimo;
    if (inactivo < 2000 && (!e.lamListo || e.lamChain)) { e.lamListo = true; e.lamChain = false; e.lamTras = LAMER.tras * (0.9 + Math.random() * 0.2); e.travPrev = null; }   // hubo actividad: queda habilitada otra vez
    if (!e.lamAct && !e.leAct && !e.travAct && e.lamListo && !e.dormido && !e.caricia && inactivo > e.lamTras) {
      e.lamListo = false; e.lamChain = false;
      empezarTrav(elegirTrav(), false);
    }
    if (e.lamAct) {
      const fin = ahora() - e.lamT0 > LAMER_DUR;
      if ((e.ultimo > e.lamT0 && !e.lamForzada) || e.dormido || e.caricia || fin) { e.lamAct = false; if (fin) terminaTrav(t); }   // cualquier actividad la corta
    }
    const lamT = e.lamAct ? ahora() - e.lamT0 : 0;
    const lamArriba = e.lamAct && lamT < LAMER_DUR - LAMER.baja ? 1 : 0;
    const lamLamiendo = lamArriba && lamT > LAMER.sube ? 1 : 0;
    e.lam += (lamArriba - e.lam) * Math.min(1, dt * (lamArriba ? 4.2 : 6));
    e.lamK += (lamLamiendo - e.lamK) * Math.min(1, dt * 9);
    e.lamPh += dt * ((Math.PI * 2 * 1000) / LAMER.periodo) * lamLamiendo;
    e.lamLen = (0.5 - 0.5 * Math.cos(e.lamPh)) * e.lamK;

    // tomar leche (si es manual, mover el mouse no la corta)
    if (e.leAct) {
      const fin = ahora() - e.leT0 > LECHE_DUR;
      if ((e.ultimo > e.leT0 && !e.leForzada) || e.dormido || e.caricia || fin) {
        e.leAct = false;
        if (fin && !e.dormido && !e.caricia) empezarTrav('limpiar', e.leForzada);   // terminó: se lava la carita
      }
    }
    const leT = e.leAct ? ahora() - e.leT0 : 0;
    const lePlato = e.leAct && leT < LECHE.entra + LECHE_BEBE;
    const leBebe = e.leAct && leT > LECHE.entra * 0.75 && leT < LECHE.entra + LECHE_BEBE;
    const leLame = e.leAct && leT > LECHE.entra + 250 && leT < LECHE.entra + LECHE_BEBE - 150 ? 1 : 0;
    e.leS += ((lePlato ? 1 : 0) - e.leS) * Math.min(1, dt * 3.4);
    e.leK += (((e.leAct && leT < LECHE.entra + LECHE_BEBE + 600) ? 1 : 0) - e.leK) * Math.min(1, dt * 4.5);
    e.leH += ((leBebe ? 1 : 0) - e.leH) * Math.min(1, dt * 3.6);
    e.leL += (leLame - e.leL) * Math.min(1, dt * 8);
    e.lePh += dt * ((Math.PI * 2 * 1000) / LECHE.periodo) * e.leL;
    e.leLen = (0.5 - 0.5 * Math.cos(e.lePh)) * e.leL;
    e.leM = Math.max(0.45, e.leM - dt * 0.085 * e.leL);                     // la leche va bajando
    const lap = Math.floor((e.lePh + Math.PI) / (Math.PI * 2));              // cada lamida deja una ondita
    if (lap !== e.leOnda) { e.leOnda = lap; if (e.leL > 0.5) e.ondas.push({ t0: t }); }
    e.ondas = e.ondas.filter((o) => t - o.t0 < 1100);
    const platoX = LECHE.plato.x + LECHE.desde * (1 - easeIO(e.leS));
    if (e.leL > 0.1) { e.lc = Math.min(1, e.lc + dt * 0.3 * e.leL); e.lcT = t; }   // tomando: se va manchando la carita de leche

    // travesuras cortas: bostezo, estirarse, rascarse la oreja, lavarse la carita
    if (e.travAct && ((e.ultimo > e.travT0 && !e.travForzada) || e.dormido || e.caricia)) e.travAct = null;
    let tt = 0;
    if (e.travAct) { tt = ahora() - e.travT0; if (tt > (e.largaAct ? LARGA[e.travAct] : TRAV[e.travAct].dur)) { e.travAct = null; terminaTrav(t); } }
    const trav = e.travAct;
    if (!trav) e.largaAct = false;
    const env = (x, a, h, d) => (x < a ? easeIO(x / a) : x < a + h ? 1 : x < a + h + d ? easeIO(1 - (x - a - h) / d) : 0);
    const dE = TRAV.estirar, dR = TRAV.rascar, dL = TRAV.limpiar;
    e.bos = trav === 'bostezo' ? env(tt, 700, 1000, 800) : trav === 'estirar' ? Math.sin(Math.PI * clamp((tt - 500) / (dE.dur - dE.baja - 500), 0, 1)) : 0;
    const estArriba = trav === 'estirar' && tt < dE.dur - dE.baja ? 1 : 0;
    e.est += (estArriba - e.est) * Math.min(1, dt * (estArriba ? 4.5 : 5.5));
    // pelota y caja: el teclado (y el mouse) se corren a un costado y llega algo para jugar; al terminar vuelven saltando desde abajo
    const enPel = trav === 'pelota', enCaj = trav === 'caja';
    const durEsc = enPel ? (e.largaAct ? LARGA.pelota : TRAV.pelota.dur) : enCaj ? (e.largaAct ? LARGA.caja : TRAV.caja.dur) : 0;
    const nHit = e.largaAct ? 1e9 : PEL.n;                   // en la versión larga la pelota se sigue golpeando sin parar
    const tc = enCaj && e.largaAct && tt > 900 ? 900 + ((tt - 900) % 12000) : tt;   // en la versión larga, asomarse y esconderse se repite
    const escFuera = (enPel || enCaj) && tt < durEsc - (enCaj ? 700 : 500) ? 1 : 0;
    if (escFuera) { e.escK += (1 - e.escK) * Math.min(1, dt * 4.2); e.escR = -1; }
    else if (e.escR >= 0) { e.escR += dt / 0.95; if (e.escR >= 1) { e.escR = -1; e.escK = 0; } }   // volviendo con un salto
    else if (e.escK > 0.5) { e.escR = 0; e.escK = 0; }                                             // ya estaban afuera: arranca el salto de vuelta
    else e.escK += (0 - e.escK) * Math.min(1, dt * 5);                                              // lo cortaron enseguida: vuelven por el costado
    if (enPel) {                                            // dónde está la pelota ahora
      let px, py = PEL.y;
      if (tt < PEL.entra) { const r = tt / PEL.entra; px = -90 + (PEL.xi + 90) * (1 - Math.pow(1 - r, 3)); }
      else {
        const Lp = tt - PEL.entra, fin = nHit * PEL.golpe;
        if (Lp >= fin) { const r = clamp((Lp - fin) / 1000, 0, 1); px = PEL.xi - (PEL.xi + 90) * r * r; }
        else {
          const i = Math.floor(Lp / PEL.golpe), u = (Lp % PEL.golpe) / PEL.golpe, a0 = i % 2 ? PEL.xd : PEL.xi, a1 = i % 2 ? PEL.xi : PEL.xd;
          const r = clamp((u - 0.3) / 0.62, 0, 1);
          px = a0 + (a1 - a0) * (1 - Math.pow(1 - r, 2.4)); py = PEL.y - 14 * Math.sin(Math.PI * clamp(r * 1.7, 0, 1));
        }
      }
      e.pelAng += (px - e.pelXp) / PEL.r; e.pelXp = px; e.pelX = px; e.pelY = py; e.pelTt = tt;
    }
    e.pelS += (((enPel && tt < durEsc - 700) ? 1 : 0) - e.pelS) * Math.min(1, dt * 6);
    e.pelP += (((enPel && tt > PEL.entra * 0.6 && tt < PEL.entra + nHit * PEL.golpe + 300 && tt < durEsc - 700) ? 1 : 0) - e.pelP) * Math.min(1, dt * 5);
    const bump = (x, a, d) => Math.sin(Math.PI * clamp((x - a) / d, 0, 1));
    const cajaAfuera = enCaj && tt < durEsc - 1700;           // la caja se va hacia abajo un poco antes de que vuelvan el teclado y el mouse
    e.cajB += ((cajaAfuera ? 1 : 0) - e.cajB) * Math.min(1, dt * (cajaAfuera ? 3.2 : 4.5));
    e.cajD += (((enCaj && tt > 900 && tt < durEsc - 1500) ? 1 : 0) - e.cajD) * Math.min(1, dt * 3.4);
    e.cajH += ((enCaj ? Math.max(bump(tc, 5600, 1700), bump(tc, 9300, 1500)) : 0) - e.cajH) * Math.min(1, dt * 7);          // se agacha dentro de la caja y vuelve a asomarse
    const rasArriba = trav === 'rascar' && tt < dR.dur - dR.baja ? 1 : 0, rasRasca = trav === 'rascar' && tt > dR.sube && tt < dR.dur - dR.baja - 100 ? 1 : 0;
    e.ras += (rasArriba - e.ras) * Math.min(1, dt * (rasArriba ? 6 : 7)); e.rasK += (rasRasca - e.rasK) * Math.min(1, dt * 10);
    e.rasPh += dt * ((Math.PI * 2 * 1000) / dR.periodo) * e.rasK;
    e.rasOi = e.rasLado < 0 ? Math.sin(e.rasPh) * 0.9 * e.rasK : 0; e.rasOd = e.rasLado > 0 ? Math.sin(e.rasPh) * 0.9 * e.rasK : 0;   // la oreja se sacude con cada rascada
    const lavArriba = trav === 'limpiar' && tt > 1500 && tt < dL.dur - 600 ? 1 : 0, lavFrota = trav === 'limpiar' && tt > 1900 && tt < dL.dur - 900 ? 1 : 0;
    e.lav += (lavArriba - e.lav) * Math.min(1, dt * 7); e.lavK += (lavFrota - e.lavK) * Math.min(1, dt * 10);
    e.lavPh += dt * ((Math.PI * 2 * 1000) / 560) * e.lavK;
    e.limK = trav === 'limpiar' ? clamp((tt - 250) / 150, 0, 1) * clamp((1500 - tt) / 150, 0, 1) : 0;
    e.limPh = trav === 'limpiar' ? ((tt - 250) / 650) * Math.PI * 2 : 0;
    if (trav === 'limpiar') { e.lc = e.lcIni * (tt < 400 ? 1 : tt < 1500 ? 1 - 0.35 * (tt - 400) / 1100 : tt < 3600 ? 0.65 * (1 - (tt - 1500) / 2100) : 0); e.lcT = t; }
    else if (e.lc > 0 && !e.leAct && t - e.lcT > 180000) e.lc = Math.max(0, e.lc - dt / 15);   // si nadie lo limpia, se seca solo a los 3 min

    // gorrito y música
    if (t > e.proxGorro) { e.proxGorro = t + 5000; const g = gorroActual(); if (g) e.gorroTipo = g; e.gorroObj = g ? 1 : 0; }
    e.gorroK += ((e.gorroObj || 0) - e.gorroK) * Math.min(1, dt * 3);
    e.wm += ((e.musica ? 1 : 0) - e.wm) * Math.min(1, dt * 5);
    e.wb += ((e.sonando ? 1 : 0) - e.wb) * Math.min(1, dt * 4);
    
    const bailo = e.wb * (1 - e.somn);
    ronroneo.poner(e.caricia && e.cariciaV > 0.5 && t - e.purrT0 > RONRONEO.espera);
    if (!e.caricia) e.purrT0 = t;

    // mirada
    const r = cv.getBoundingClientRect();
    const hx = r.left + (CABEZA.x * r.width) / W, hy = r.top + (CABEZA.y * r.height) / H;
    let tx = 0, ty = 0;
    if (e.cur) {
      if (!e.cs) e.cs = { x: e.cur.x, y: e.cur.y };
      e.cs.x += (e.cur.x - e.cs.x) * Math.min(1, dt * 7); e.cs.y += (e.cur.y - e.cs.y) * Math.min(1, dt * 7);   // el cursor se suaviza: un barrido rápido no hace saltar los ojos
      const dx = e.cs.x - hx, dy = e.cs.y - hy;
      e.dist = Math.hypot(dx, dy);
      if (MIRAR_CURSOR) { tx = clamp(dx / 420, -1, 1); ty = clamp(dy / 300, -1, 1); }
    }
    const quieto = !e.dormido && e.cariciaV <= 0.3 && t - e.curT > 4000 && t - e.keyT > 1300 && !e.lamAct && !e.leAct && !e.travAct;
    const mirandoTecla = !e.dormido && e.cariciaV <= 0.3 && e.keyP && t - e.keyT < 1300 && !mouseActivo();
    if (e.dormido || e.cariciaV > 0.3) { tx = 0; ty = 0; }            // dormido o acariciado: mira al frente
    else if (e.lamAct) { tx = 0.55; ty = 0.75; }                       // lamiéndose: mira la patita
    else if (e.leAct) { tx = 0; ty = 0.8; }
    else if (e.pelP > 0.05) { tx = clamp((e.pelX - 515) / 240, -1, 1); ty = 0.75; }                        // sigue la pelota con la mirada
    else if (trav === 'caja') { tx = Math.sin(tt / 2100) * 0.8; ty = -0.1; }                               // curiosea de un lado a otro
    else if (e.travAct) { tx = 0; ty = e.travAct === 'limpiar' ? 0.6 : 0.1; }                            // tomando leche: mira el platito
    else if (mirandoTecla) {                                          // tecleando: los ojos y la cabeza van a la tecla que pisa
      const kc = toC(e.keyP);
      tx = clamp((kc.x - CABEZA.x) / 330, -1, 1) * 0.95; ty = 0.9;
    }
    else if (quieto && !mirandoTecla) {                                                // cursor quieto: mira alrededor y ladea la cabeza de vez en cuando
      if (t > e.proxIdle) {
        e.proxIdle = t + 2200 + Math.random() * 4300;
        if (Math.random() < 0.3) { e.idleX = 0; e.idleY = 0; e.tiltO = 0; }
        else { e.idleX = (Math.random() * 2 - 1) * 0.85; e.idleY = (Math.random() * 2 - 1) * 0.4; e.tiltO = (Math.random() * 2 - 1) * 0.13; }
      }
      tx = e.idleX; ty = e.idleY;
    }
    if (!quieto) e.tiltO = 0;
    e.tilt += (e.tiltO - e.tilt) * Math.min(1, dt * 3);
    if (Math.abs(tx - e.fx) < 0.04 && Math.abs(ty - e.fy) < 0.04) { tx = e.fx; ty = e.fy; } else { e.fx = tx; e.fy = ty; }   // fijación: ignora los temblores chicos
    if (Math.hypot(tx - e.ptx, ty - e.pty) > 0.5 && t > e.blinkCd && e.parpIni < 0 && !e.dormido) {                      // al cambiar de punto de mira a veces parpadea
      e.ptx = tx; e.pty = ty; e.blinkCd = t + 1500;
      if (Math.random() < 0.45) { e.parpIni = t; e.proxParp = t + 2500 + Math.random() * 3000; }
    } else if (Math.hypot(tx - e.ptx, ty - e.pty) > 0.5) { e.ptx = tx; e.pty = ty; }
    if (t > e.proxMs) { e.proxMs = t + 500 + Math.random() * 1400; e.msx = (Math.random() * 2 - 1) * 0.07; e.msy = (Math.random() * 2 - 1) * 0.05; }   // microsacadas: los ojos nunca están del todo quietos
    const ms = (e.dormido || e.cariciaV > 0.3) ? 0 : 1;
    e.gx += (tx + e.msx * ms - e.gx) * Math.min(1, dt * 11);          // los ojos se adelantan, pero ya no saltan
    e.gy += (ty + e.msy * ms - e.gy) * Math.min(1, dt * 11);
    e.hvx += ((tx - e.hx) * 55 - e.hvx * 9) * dt; e.hx += e.hvx * dt; // ...y la cabeza los sigue con un resorte más lento
    e.hvy += ((ty * 0.8 - e.hy) * 55 - e.hvy * 9) * dt; e.hy += e.hvy * dt;

    // cuerpo flexible: la cabeza llega primero (resorte rápido) y el cuerpo la sigue más despacio
    const usaMouse = mouseActivo() && !e.dormido && !e.caricia;
    const tecleando = t - e.keyT < 900 && !e.dormido && !e.caricia;
    e.sw += ((tecleando && !usaMouse ? e.keyX : 0) - e.sw) * Math.min(1, dt * 5);
    const bxObj = usaMouse ? POSE.mouseBx + clamp(e.mx * 0.8, -24, 24) + clamp(e.hx, -1, 1) * 8 : e.sw + (e.dormido ? POSE.suenoBx : Math.sin(t / 1900) * 7);   // siempre cambia un poco el peso
    const crObj = e.caricia ? 0 : e.leH > 0.3 ? 1 : e.pelP > 0.3 ? 0.9 : e.est > 0.3 ? -0.5 : usaMouse ? POSE.mouseCr : tecleando ? POSE.teclaCr : e.dormido ? POSE.suenoCr : POSE.baseCr;
    e.bv += ((bxObj - e.bx) * 42 - e.bv * 9.5) * dt; e.bx += e.bv * dt;
    e.crv += ((crObj + e.presion * 0.2 - e.cr) * 48 - e.crv * 10) * dt; e.cr += e.crv * dt;
    e.hmv += (((usaMouse ? 1 : 0) - e.hm) * 150 - e.hmv * 14) * dt; e.hm += e.hmv * dt;
    e.hkv += (((tecleando && !usaMouse ? 1 : 0) - e.hk) * 120 - e.hkv * 13) * dt; e.hk += e.hkv * dt;
    // cola: contrapeso con retraso (resorte flojo: se pasa un poco y vuelve)
    e.tlv += ((-e.bx * 0.0017 - e.tl) * 16 - e.tlv * 2.6) * dt; e.tl += e.tlv * dt;
    // orejas: se atrasan cuando la cabeza se mueve, y de vez en cuando una se sacude
    if (t > e.proxOreja) {
      e.proxOreja = t + 2500 + Math.random() * 6500;
      if (Math.random() < 0.5) e.oiv -= 15; else e.odv += 15;
    }
    const otg = clamp(-e.hvx * 0.25 - e.bv * 0.004, -1, 1);
    e.oiv += ((otg - e.oi) * 150 - e.oiv * 7) * dt; e.oi = clamp(e.oi + e.oiv * dt, -1.6, 1.6);
    e.odv += ((otg - e.od) * 150 - e.odv * 7) * dt; e.od = clamp(e.od + e.odv * dt, -1.6, 1.6);

    rigUpdate(dt);                                          // la columna persigue la pose con retardo por articulación

    // parpadeo
    let lid = 0;
    if (t > e.proxParp) { e.parpIni = t; e.proxParp = t + 2500 + Math.random() * 3500; }
    if (e.parpIni > 0) { const k = (t - e.parpIni) / 160; if (k >= 1) e.parpIni = -1; else lid = 1 - Math.abs(k * 2 - 1); }
    e.somn += ((e.dormido ? 1 : 0) - e.somn) * Math.min(1, dt * (e.dormido ? 1.8 : 6));
    lid = Math.max(lid, e.somn * 0.76, e.lam * 0.8, e.leH * 0.8, e.est * 0.8, e.bos * 0.8, e.ras * 0.8, e.lav * 0.8);                               // dormido: ojos entrecerrados, con una finita media luna abajo
    const cerrados = e.cariciaV > 0.5 || e.lam > 0.7 || e.leH > 0.6 || e.est > 0.55 || e.bos > 0.4 || (e.ras > 0.6 && e.rasK > 0.3) || e.lav > 0.5 || e.limK > 0.3;                  // acariciado o lamiéndose: ojos cerrados contentos

    // Zs y teclitas
    if (e.dormido && t > e.proxZ) { e.zs.push({ x: 850 + Math.random() * 40, t0: t }); e.proxZ = t + 1600; }
    e.zs = e.zs.filter((z) => t - z.t0 < 3200);
    e.teclas.forEach((k) => { k.x += k.vx * dt; k.vy += 1500 * dt; k.y += k.vy * dt; k.rot += k.vr * dt; });
    e.teclas = e.teclas.filter((k) => t - k.t0 < k.vida);
    if (e.caricia && e.cariciaV > 0.3 && t > e.proxCor) {      // acariciándolo: salen corazones de alrededor de la cabeza
      e.proxCor = t + 170 + Math.random() * 150;
      e.corazones.push({ x: CABEZA.x + (Math.random() * 2 - 1) * 150, y: CABEZA.y - 150 + Math.random() * 40, t0: t, vida: 1300 + Math.random() * 500,
        s: 0.8 + Math.random() * 0.6, rot: (Math.random() - 0.5) * 0.5, ph: Math.random() * 6, col: Math.random() < 0.3 ? '#ff8fb1' : '#ff5d8a' });
      if (e.corazones.length > 16) e.corazones.shift();
    }
    e.corazones = e.corazones.filter((h) => t - h.t0 < h.vida);
    e.luces = e.luces.filter((g) => t - g.t0 < LUZ.ms);

    // patas: en el mouse, en la última tecla o en reposo (pegada al cuerpo)
    const puntas = {};
    ['izq', 'der'].forEach((l) => {
      const a = brz[l];
      let obj = mundo(REPOSO[l]);
      if (l === 'izq' && mouseActivo() && !e.dormido) obj = { x: MOUSE_C.x + e.mx * 0.5 + 4, y: MOUSE_C.y + e.my * 0.5 - 6 + e.clic * 5 + e.rueda * 3 };
      else if (a.obj && t - a.t < 700) obj = a.obj;
      const haciaMouse = l === 'izq' && mouseActivo() && !e.dormido;
      const k1 = Math.min(1, dt * (haciaMouse ? 9 : 18));
      a.x += (obj.x - a.x) * k1; a.y += (obj.y - a.y) * k1;
      a.press = Math.max(0, a.press - dt / 0.14);
      const falta = Math.hypot(obj.x - a.x, obj.y - a.y);
      const levanta = Math.min(falta * 0.22, 30);                      // la pata se levanta al viajar y apoya al llegar
      puntas[l] = { x: a.x, y: a.y + a.press * 12 - levanta };
    });

    // plato: las patitas lo sujetan por los costados (la derecha lo empuja mientras entra)
    if (e.leS > 0.003) {
      const kp = easeIO(clamp((e.leS - 0.3) / 0.7, 0, 1));
      const ty0 = LECHE.plato.y - 2;
      puntas.izq = { x: puntas.izq.x + (platoX - 182 - puntas.izq.x) * kp, y: puntas.izq.y + (ty0 - puntas.izq.y) * kp };
      puntas.der = { x: puntas.der.x + (platoX + 182 - puntas.der.x) * kp, y: puntas.der.y + (ty0 - puntas.der.y) * kp };
    }

    // pelota: una patita la golpea hacia un lado, después la otra hacia el otro
    if (e.pelP > 0.002) {
      const Lp = (e.pelTt || 0) - PEL.entra, entre = (A, B, k) => ({ x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k });
      for (const [lado, par] of [['izq', 0], ['der', 1]]) {
        const dir = par ? -1 : 1, sx = par ? PEL.xd : PEL.xi, p0 = puntas[lado];
        const iAct = Math.floor(Lp / PEL.golpe);
        for (let i = Math.max(0, iAct - 2); i <= Math.min(nHit - 1, iAct + 2); i++) {
          if (i % 2 !== par) continue;
          const u = (Lp - i * PEL.golpe) / PEL.golpe;
          if (u < -0.5 || u > 0.75) continue;
          const alto = { x: sx - dir * 112, y: PEL.y - 44 }, toque = { x: sx - dir * 54, y: PEL.y }, sigue = { x: sx - dir * 6, y: PEL.y - 4 };
          let g;
          if (u < 0.2) g = entre(p0, alto, easeIO((u + 0.5) / 0.7));          // la lleva atrás y arriba para tomar impulso
          else if (u < 0.3) g = entre(alto, toque, easeIO((u - 0.2) / 0.1));  // golpe
          else if (u < 0.42) g = entre(toque, sigue, easeIO((u - 0.3) / 0.12));
          else g = entre(sigue, p0, easeIO((u - 0.42) / 0.33));               // vuelve a su lugar
          puntas[lado] = entre(p0, g, easeIO(clamp(e.pelP, 0, 1)));
        }
      }
    }

    // cabeza y cuello: la cabeza va sobre la última articulación del rig (con retardo propio) y sigue la curva del lomo
    const cu = rig.pos[SPINE_N - 1], lomo = rig.pos[2];
    const espina = Math.atan2(cu.x - lomo.x, lomo.y - cu.y);
    const sm = e.somn * e.somn * (3 - 2 * e.somn);                                  // dormido (suavizado): la cabeza se hunde sobre el pecho
    const rot = espina * 0.6 + e.hx * 0.16 + e.sw * 0.0022 - 0.16 * e.hm + e.tilt + Math.sin(t / 2300) * 0.025 + e.cariciaV * 0.07 - sm * 0.17 + Math.sin(t / 2900) * 0.022 * sm + e.lam * 0.1 - 0.05 * e.est - 0.05 * e.bos + e.rasLado * 0.14 * e.ras + Math.sin(t * 0.00683) * 0.025 * bailo;                  // dormido: ladeada (la oreja izquierda más abajo)
    const htx = e.hx * 24 - 42 * e.hm + e.sw * 0.3 - 16 * sm + 12 * e.lam + e.leH * 4 + e.rasLado * 10 * e.ras + (e.pelX - 515) * 0.05 * e.pelP;
    const hty = e.hy * 11 + 30 * e.hm + 14 * e.hk + e.cariciaV * 8 + sm * 74 + Math.sin(t / 3400 + 1) * 5 * sm + e.presion * 13 + Math.sin(t / 1300) * 1.5 + e.lam * 20 + e.lamLen * 9 + e.leH * LECHE.baja + 24 * e.pelP + e.leLen * 12 - 18 * e.est - 12 * e.bos + 6 * e.ras + Math.sin(t * 0.01366) * 3.2 * bailo + Math.sin(t / 38) * 1.4 * e.cariciaV;   // al lamer baja la cabeza y cabecea con cada lamida   // cada tecla: la cabeza pega un golpecito hacia abajo
    const hcE = hs(HEAD_C);
    const hc = toC({ x: hcE.x + (cu.x - CUELLO.x) + htx, y: hcE.y + (cu.y - CUELLO.y) + hty });
    CABEZA.x = hc.x; CABEZA.y = hc.y;                        // la zona de caricia acompaña a la cabeza

    // patita del lado del teclado: sube hasta la boca (pegada a la cabeza) y se mece con cada lamida
    let codoDer = 0, codoIzq = 0;
    if (e.lam > 0.002) {
      const k = e.lam * e.lam * (3 - 2 * e.lam), s = 0.5 - 0.5 * Math.cos(e.lamPh), p0 = puntas.der;
      const bocaE = hs(BOCA);
      const gx = bocaE.x + (cu.x - CUELLO.x) + htx + PATA_LAMER.dx * HEAD_ESC + 5 * Math.sin(e.lamPh) * e.lamK;
      const gy = bocaE.y + (cu.y - CUELLO.y) + hty + PATA_LAMER.dy - 5 * s * e.lamK;
      puntas.der = { x: p0.x + (gx - p0.x) * k, y: p0.y + (gy - p0.y) * k };
      codoDer = 55 * k;
    }

    const setCodo = (lado, v) => { if (lado === 'der') codoDer = v; else codoIzq = v; };
    const haciaPunta = (lado, g, k) => { const p0 = puntas[lado]; puntas[lado] = { x: p0.x + (g.x - p0.x) * k, y: p0.y + (g.y - p0.y) * k }; };
    if (e.est > 0.002) {                                    // estirarse: las dos patitas al cielo, temblando un poquito
      const k = easeIO(e.est), tr = Math.sin(t / 42) * 3 * e.est;
      haciaPunta('izq', { x: 262 + tr, y: 100 }, k); haciaPunta('der', { x: 768 - tr, y: 100 }, k);
    }
    if (e.ras > 0.002) {                                    // rascarse la oreja con la pata de ese lado (el codo sale hacia afuera)
      const k = easeIO(e.ras), L = e.rasLado, lado = L > 0 ? 'der' : 'izq';
      haciaPunta(lado, { x: 515 + L * 192 * HEAD_ESC + (cu.x - CUELLO.x) + htx + 9 * Math.sin(e.rasPh) * e.rasK, y: hs({ x: 515, y: 108 }).y + (cu.y - CUELLO.y) + hty + 9 * Math.sin(e.rasPh + 1.3) * e.rasK }, k);
    }
    if (e.lav > 0.002) {                                    // lavarse la carita: la pata pasa de un lado a otro por la boca
      const k = easeIO(e.lav), L = e.rasLado, lado = L > 0 ? 'der' : 'izq';
      haciaPunta(lado, { x: 515 + L * 14 * HEAD_ESC + (cu.x - CUELLO.x) + htx + 52 * HEAD_ESC * Math.sin(e.lavPh) * e.lavK, y: hs(BOCA).y + (cu.y - CUELLO.y) + hty + 14 + 6 * Math.cos(e.lavPh * 2) * e.lavK }, k);
      setCodo(lado, L * 55 * k);
    }

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    const pv = toC(BASE);
    ctx.translate(pv.x, pv.y); ctx.rotate(Math.sin(t / 35) * 0.04 * e.sacudida); ctx.translate(-pv.x, -pv.y);
    if (e.dormido) ctx.translate(0, Math.sin(t / 700) * 4);

    ctx.save();
    ctx.translate(OX, OY); ctx.scale(F, F);                 // de acá hasta el restore: unidades de diseño

    const cajaTop = cajaTopY(), dropC = (CAJA.baja + 112 * e.cajH) * easeIO(clamp(e.cajD, 0, 1));
    const catIni = () => {                                   // con la caja: el gato se hunde y solo se ve lo que queda por encima del borde
      ctx.save();
      if (e.cajB > 0.003) {
        ctx.beginPath(); ctx.rect(-400, -400, W + 800, cajaTop + 402); ctx.clip();                  // solo se ve lo que queda por encima del borde: la cabecita
        ctx.translate(0, dropC);
      }
    };
    const catFin = () => ctx.restore();
    if (ESTILO.sombras) sombraSuelo();
    catIni();
    cola((Math.sin(t / (e.dormido ? 2200 : 900)) * (e.dormido ? 2 : 7) * Math.PI) / 180 + e.tl, dt, t);
    sombraCab = { x: 515 + (cu.x - CUELLO.x) + htx, y: hs({ x: 515, y: 365 }).y + (cu.y - CUELLO.y) + hty };
    cableAtras(new DOMMatrix().translateSelf(cu.x + htx, cu.y + hty).rotateSelf((rot * 180) / Math.PI).scaleSelf(HEAD_ESC).translateSelf(-CUELLO.x, -CUELLO.y), e.wm);
    cuerpo();
    if (aj.collar && aj.collar !== 'ninguno' && window.COLLARES) window.COLLARES.dibujar(ctx, aj.collar, P, t, !!ESTILO.contorno);   // el collar va sobre el cuerpo y debajo de la cabeza
    { const p1 = flex({ x: 375, y: 703 }), p2 = flex({ x: 631, y: 703 }); pie(p1.x, p1.y, -0.35); pie(p2.x, p2.y, 0.35); }               // las patitas traseras quedan clavadas: las caderas no se mueven

    catFin();

    const escK = easeIO(clamp(e.escK, 0, 1)), volv = e.escR >= 0 && e.escR < 1;
    if (volv) {                                              // vuelven con un salto desde abajo, igual que la caja (el mouse un poquito después)
      const rk = easeBack(clamp(e.escR, 0, 1)), rm = easeBack(clamp((e.escR - 0.14) / 0.86, 0, 1));
      ctx.save(); ctx.translate(0, (1 - rk) * 640); ctx.globalAlpha = clamp(e.escR * 4, 0, 1); teclado(); ctx.restore();
      ctx.save(); ctx.translate(0, (1 - rm) * 640); ctx.globalAlpha = clamp((e.escR - 0.14) * 5, 0, 1); mouseDib(e.mx * 0.5, e.my * 0.5, e.clic > 0.3); ctx.restore();
    } else {
      if (e.leK > 0.003 || escK > 0.003) {                   // el teclado se desliza (abajo con el platito, a la derecha con la pelota y la caja) y se desvanece
        const kk = easeIO(e.leK);
        ctx.save(); ctx.translate(460 * escK, 200 * kk); ctx.globalAlpha = (1 - kk) * (1 - escK); teclado(); ctx.restore();
      } else teclado();
      if (escK > 0.003) { ctx.save(); ctx.translate(-320 * escK, 0); ctx.globalAlpha = 1 - escK; mouseDib(e.mx * 0.5, e.my * 0.5, e.clic > 0.3); ctx.restore(); }   // el mouse se va hacia la izquierda
      else mouseDib(e.mx * 0.5, e.my * 0.5, e.clic > 0.3);
    }
    if (ESTILO.sombras && e.leK < 0.5 && escK < 0.5 && !(volv && e.escR < 0.7)) {                     // el gato apoya sobre el teclado: sombra de contacto
      ctx.save(); ctx.translate(505, 760); ctx.scale(KBS.s, 0.07 * KBS.s);
      const gc = ctx.createRadialGradient(0, 0, 10, 0, 0, 290);
      gc.addColorStop(0, 'rgba(0,0,0,.5)'); gc.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gc; ctx.fillRect(-290, -290, 580, 580); ctx.restore();
    }

    if (e.pelS > 0.01) pelotaDib(e.pelX, e.pelY, e.pelAng, easeIO(clamp(e.pelS, 0, 1)));
    const dibBrazos = () => { brazo('izq', puntas.izq, codoIzq, clamp(e.hm, 0, 1)); brazo('der', puntas.der, codoDer); };
    const brazosAntes = e.leH > 0.3 || e.est > 0.3 || e.ras > 0.3 || e.somn > 0.3;                        // con la cabeza abajo, las patas quedan detrás de ella
    catIni();
    if (brazosAntes) dibBrazos();
    ctx.save();
    ctx.translate(cu.x + htx, cu.y + hty); ctx.rotate(rot); ctx.scale(HEAD_ESC, HEAD_ESC); ctx.translate(-CUELLO.x, -CUELLO.y);   // escala desde el cuello: gorros, auriculares, bigotes y leche escalan juntos
    cabeza(lid, cerrados);
    if (AURICULARES === 'casco') { cableCasco(e.wm); }
    auriculares(e.wm);
    gorro(e.gorroTipo, e.gorroK, t);
    ctx.restore();

    if (mCara && e.lamLen > 0.02) lengua(e.lamLen);
    if (mCara && e.limK > 0.02) lenguaLimpia(e.limPh, e.limK);
    if (e.leS > 0.003) platito(platoX, LECHE.plato.y, t);
    if (mCara && e.leLen > 0.02) lenguaLeche(e.leLen, platoX, LECHE.plato.y);   // después del plato: la lengua entra en la leche, no queda detrás
    if (!brazosAntes) dibBrazos();
    catFin();
    if (e.cajB > 0.003) cajaDib(t);                          // la caja va por delante del gato: tapa el cuerpo y deja asomar la cabeza
    for (const g of (e.escK > 0.3 || e.leK > 0.3 || volv ? [] : e.luces)) {   // resplandor suave por encima, para que se note aunque la patita tape la tecla
      const k = 1 - clamp((t - g.t0) / LUZ.ms, 0, 1), a = k * k * (3 - 2 * k);
      if (a <= 0.01) continue;
      const gm = kbm(g.x + g.w / 2, g.y + 14), cx = gm.x, cy = gm.y, rad = (34 + g.w * 0.7) * KBS.s;
      const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      gr.addColorStop(0, `rgba(${LUZ.rgb},${(a * 0.55).toFixed(3)})`); gr.addColorStop(0.5, `rgba(${LUZ.rgb},${(a * 0.2).toFixed(3)})`); gr.addColorStop(1, `rgba(${LUZ.rgb},0)`);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';    // suma luz en vez de teñir
      ctx.fillStyle = gr; ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); ctx.restore();
    }
    ctx.restore();

    // efectos (en píxeles del canvas)
    if (e.sonando && e.wm > 0.6 && t > e.proxNota) {          // salen notas musicales de los auriculares
      e.proxNota = t + 650 + Math.random() * 500;
      const lado = Math.random() < 0.5 ? -1 : 1;
      e.notasMus.push({ x: CABEZA.x + lado * (150 + Math.random() * 30), y: CABEZA.y - 110, t0: t, vida: 2300, s: 0.8 + Math.random() * 0.35, ph: Math.random() * 6, col: ['#5ad1e6', '#ff8fb1', '#ffd23f', '#9be564'][Math.floor(Math.random() * 4)] });
      if (e.notasMus.length > 8) e.notasMus.shift();
    }
    e.notasMus = e.notasMus.filter((n) => t - n.t0 < n.vida);
    if ((e.gorroTipo === 'navidad' || e.gorroTipo === 'fiesta') && e.gorroK > 0.5 && t > e.proxPart && e.parts.length < 26) {   // nieve (Navidad) o papelitos (fiesta)
      e.proxPart = t + 450 + Math.random() * 500;
      const nieve = e.gorroTipo === 'navidad';
      e.parts.push({ x: 60 + Math.random() * (W - 120), y: 120, vy: nieve ? 70 + Math.random() * 50 : 140 + Math.random() * 90, vx: (Math.random() - 0.5) * 30, rot: Math.random() * 6, vr: (Math.random() - 0.5) * (nieve ? 1 : 8),
        r: nieve ? 5 + Math.random() * 4 : 7 + Math.random() * 4, nieve, col: ['#ff5d8a', '#ffd23f', '#5ad1e6', '#9be564', '#b58cff'][Math.floor(Math.random() * 5)], t0: t, a: 1 });
    }
    e.parts.forEach((p) => { p.x += (p.vx + (p.nieve ? Math.sin((t - p.t0) / 700 + p.rot) * 18 : 0)) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.a = clamp((H - 40 - p.y) / 200, 0, 1); });
    e.parts = e.parts.filter((p) => p.y < H - 40);
    e.parts.forEach((p) => particula(p, t));
    e.notasMus.forEach((n) => notaMus(n, t));
    e.corazones.forEach((h) => corazon(h, t));
    for (const z of e.zs) {
      const a = (t - z.t0) / 3200;
      ctx.globalAlpha = 1 - a;
      ctx.font = `bold ${60 + a * 50}px "Segoe UI", sans-serif`; ctx.textAlign = 'left';
      ctx.lineWidth = 8; ctx.strokeStyle = '#1a1a1a'; ctx.fillStyle = '#fff';
      const y = 320 - a * 170;
      ctx.strokeText('Z', z.x + a * 40, y); ctx.fillText('Z', z.x + a * 40, y);
    }
    ctx.globalAlpha = 1;
    e.teclas.forEach((k) => teclita(k, t));
    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- globito de notas ----------
  // El gato NO muestra el texto: solo avisa cuántas notas hay para leer.
  //  · "Entendido" esconde el cartel y deja el globito verde con el número (hasta que llegue otra nota nueva).
  //  · "Abrir" (o tocar el globito) abre el panel de notas.
  const bubble = document.getElementById('bubble');
  const badge = document.getElementById('badge');
  let notas = [];
  let descartadas = 0;   // cuántas notas había cuando tocó "Entendido"
  let previas = 0;
  const contar = () => notas.filter((n) => !n.leida && !n.pendiente).length;   // las alarmas futuras no cuentan todavía
  function pintarGlobito() {
    const n = contar();
    if (n < descartadas) descartadas = n;
    if (!n) { bubble.classList.remove('visible'); badge.classList.remove('visible'); previas = 0; return; }
    document.getElementById('bTexto').textContent = n === 1 ? 'Tienes 1 nota para leer' : `Tienes ${n} notas para leer`;
    const cartel = n > descartadas;
    bubble.classList.toggle('visible', cartel);
    badge.textContent = n > 99 ? '99+' : String(n);
    if (cartel) {
      badge.classList.remove('visible');
      if (n > previas) despertar();
    } else if (!badge.classList.contains('visible') || n !== previas) {
      badge.classList.remove('visible'); void badge.offsetWidth; badge.classList.add('visible');   // vuelve a "saltar"
    }
    previas = n;
  }
  api.on('notes:changed', (n) => { notas = n; pintarGlobito(); });
  document.getElementById('bOk').onclick = () => { descartadas = contar(); pintarGlobito(); };
  const abrirNotas = () => { descartadas = contar(); pintarGlobito(); api.abrirPanel(false); };
  document.getElementById('bAbrir').onclick = abrirNotas;
  badge.onclick = abrirNotas;
  // aviso de actualización (lo manda main.js cuando ya bajó una versión nueva)
  const upd = document.getElementById('upd');
  api.on('update:estado', (d) => {
    document.getElementById('uVer').textContent = d && d.version ? 'Versión ' + d.version : '';
    upd.dataset.prueba = d && d.prueba ? '1' : '';
    upd.classList.toggle('on', !!d);
  });
  document.getElementById('uOk').onclick = () => { upd.classList.remove('on'); if (!upd.dataset.prueba) api.actualizar(); };
  document.getElementById('uNo').onclick = () => upd.classList.remove('on');
  document.getElementById('btnNueva').onclick = () => api.abrirPanel(true);
  document.getElementById('btnVer').onclick = () => api.abrirPanel(false);
  document.getElementById('btnSkin').onclick = () => api.siguienteSkin();

  // ---------- menú ＋ para probar las animaciones ----------
  // Todo lo que se lanza desde acá va "forzado": mover el mouse o hacer clic no lo corta, así se ve completo.
  const mas = document.getElementById('mas'), menu = document.getElementById('menuAnim');
  let demoCarT = null;
  const probar = {
    leche: () => empezarTrav('leche', true), lamer: () => empezarTrav('lamer', true), bostezo: () => empezarTrav('bostezo', true),
    estirar: () => empezarTrav('estirar', true), rascar: () => empezarTrav('rascar', true), pelota: () => empezarTrav('pelota', true), caja: () => empezarTrav('caja', true), limpiar: () => empezarTrav('limpiar', true),
    dormir: () => { e.dormido = true; e.dormForz = ahora() + 9000; e.lamAct = false; e.leAct = false; e.travAct = null; },
    caricia: () => {                                       // caricia de 6 s con corazones y ronroneo
      e.dormForz = 0; despertar(); ronroneo.preparar(); e.demoCar = true; e.caricia = true;
      clearTimeout(demoCarT); demoCarT = setTimeout(() => { e.demoCar = false; e.caricia = false; }, 6000);
    },
    walkman: () => { demoMus = !demoMus; aplicarMus(); },
    g_auto: () => { aj.gorro = 'auto'; e.proxGorro = 0; }, g_ninguno: () => { aj.gorro = 'ninguno'; e.proxGorro = 0; },
    g_noche: () => { aj.gorro = 'noche'; e.proxGorro = 0; }, g_fiesta: () => { aj.gorro = 'fiesta'; e.proxGorro = 0; }, g_navidad: () => { aj.gorro = 'navidad'; e.proxGorro = 0; }
  };
  const ITEMS = [
    ['Travesuras', 4, [['leche', '🥛 Leche'], ['limpiar', '🧼 Carita'], ['lamer', '👅 Lamerse'], ['bostezo', '🥱 Bostezo'], ['estirar', '🙆 Estirarse'], ['rascar', '🐾 Rascarse'], ['pelota', '🔴 Pelota'], ['caja', '📦 Caja']]],
    ['Estados', 3, [['dormir', '😴 Dormir'], ['caricia', '💗 Caricia'], ['walkman', '🎧 Música']]],
    ['Gorritos (de prueba)', 4, [['g_noche', '🌙 Noche'], ['g_fiesta', '🎉 Fiesta'], ['g_navidad', '🎄 Navidad'], ['g_ninguno', '🚫 Ninguno'], ['g_auto', '🕒 Auto']]]
  ];
  for (const [titulo, cols, lista] of ITEMS) {
    const h = document.createElement('h4'); h.textContent = titulo; menu.appendChild(h);
    const g = document.createElement('div'); g.className = 'chips'; g.style.gridTemplateColumns = `repeat(${cols}, 1fr)`; menu.appendChild(g);
    for (const [id, texto] of lista) {
      const b = document.createElement('button'); b.textContent = texto; b.dataset.id = id;
      b.onclick = () => { cerrarMenu(); probar[id](); };
      g.appendChild(b);
    }
  }
  const cerrarMenu = () => { if (menuAbierto) { e.mouseIgn = ahora() + 900; e.prev = null; } menuAbierto = false; menu.classList.remove('on'); mas.classList.remove('abierto'); };
  mas.onclick = (ev) => {
    ev.stopPropagation();
    if (menuAbierto) { cerrarMenu(); return; }
    menuAbierto = true; e.mouseT = -1e9; menu.classList.add('on'); mas.classList.add('abierto'); mostrarTools();   // al abrir: la patita suelta el mouse
  };
  document.addEventListener('click', (ev) => { if (!ev.target.closest('#menuAnim, #mas')) cerrarMenu(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarMenu(); });

  // ---------- mini reproductor ----------
  // main.js (media.ps1) avisa qué se está reproduciendo. Playing → visible; Paused → visible 60 s más (por si volvés a darle play); si no hay nada → oculto
  // (salvo que se abra el buscador con 🎵 Música). Buscar muestra resultados acá mismo y la canción elegida suena dentro del gato (ventana oculta, ver main.js).
  const mediaBar = document.getElementById('media');
  const mPlay = document.getElementById('mPlay'), mTit = document.getElementById('mTit'), mArt = document.getElementById('mArt'), mProg = document.getElementById('mProg');
  const mInput = document.getElementById('mInput');
  const mCover = document.getElementById('mCover'), mImg = document.getElementById('mImg');
  const resBox = document.getElementById('resultados');
  const ICO_PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>';
  const ICO_PAUSA = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
  const ICO_VOL = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICO_MUDO = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  let mediaOcultar = null, hayMedia = false, buscando = false, volumenAbierto = false, mediaAct = null, busqSeq = 0;
  let realMus = { m: false, s: false }, demoMus = false;   // música de verdad / walkman de prueba (menú ＋)
  const aplicarMus = () => { e.musica = realMus.m || demoMus; e.sonando = realMus.s || demoMus; };
  function refrescarBarra() {
    if (!hayMedia && !buscando) volumenAbierto = false;
    if (!hayMedia && buscando) { ponerTxt(mTit, 'Buscar música'); ponerTxt(mArt, 'Escribí una canción o artista'); ponerPortada(''); }
    mediaBar.classList.toggle('on', hayMedia || buscando);
    mediaBar.classList.toggle('buscando', buscando);
    mediaBar.classList.toggle('volumen', volumenAbierto);
    mediaBar.classList.toggle('con-prog', hayMedia && !!mediaAct && mediaAct.dur > 0);
  }
  // portada (minifoto): llega como imagen chica ya descargada por main.js; si no hay, queda el cuadrito de color con la nota
  function ponerPortada(url) {
    if (url) { if (mImg.dataset.u !== url) { mImg.src = url; mImg.dataset.u = url; } mCover.classList.add('foto'); }
    else { mImg.removeAttribute('src'); mImg.dataset.u = ''; mCover.classList.remove('foto'); }
  }
  // título y artista en una línea angosta: si no entran, se deslizan (ver .marq en index.html)
  function ponerTxt(el, txt) {
    const sp = el.firstElementChild;
    if (sp.textContent === txt) return;
    sp.textContent = txt; el.classList.remove('marq');
    requestAnimationFrame(() => {
      const d = sp.offsetWidth - el.clientWidth;
      if (d > 2) { el.style.setProperty('--d', d + 'px'); el.style.setProperty('--t', Math.round(d / 22 + 3) + 's'); el.classList.add('marq'); }
    });
  }
  function pintarProg() {
    if (!hayMedia || !mediaAct || !(mediaAct.dur > 0)) return;
    let p = mediaAct.pos + (mediaAct.estado === 'Playing' ? (Date.now() - mediaAct.t0) / 1000 : 0);
    p = Math.max(0, Math.min(mediaAct.dur, p));
    mProg.style.width = Math.round((p / mediaAct.dur) * 1000) / 10 + '%';
  }
  setInterval(pintarProg, 500);
  function pintarMedia(m) {
    clearTimeout(mediaOcultar);
    const suena = m && m.estado === 'Playing', pausa = m && m.estado === 'Paused';
    realMus = { m: !!(suena || pausa), s: !!suena }; aplicarMus();   // el gatito se pone el walkman mientras haya música
    hayMedia = !!(suena || pausa);
    if (!hayMedia) { mediaAct = null; refrescarBarra(); return; }
    mediaAct = { estado: m.estado, pos: Number(m.pos) || 0, dur: Number(m.dur) || 0, t0: Date.now(), app: m.app || '' };
    ponerPortada(typeof m.portada === 'string' && m.portada.startsWith('data:image/') ? m.portada : '');
    mPlay.innerHTML = suena ? ICO_PAUSA : ICO_PLAY;
    ponerTxt(mTit, m.titulo || 'Reproduciendo');
    ponerTxt(mArt, m.artista || '');
    mediaBar.title = [m.titulo, m.artista].filter(Boolean).join(' — ');
    if (pausa) mediaOcultar = setTimeout(() => { hayMedia = false; mediaAct = null; realMus.m = false; aplicarMus(); refrescarBarra(); }, 60000);
    refrescarBarra(); pintarProg();
  }
  api.on('media:estado', pintarMedia);
  api.media().then(pintarMedia);
  for (const [id, cmd] of [['mPrev', 'prev'], ['mPlay', 'playpause'], ['mNext', 'next']]) {
    document.getElementById(id).onclick = () => api.mediaCmd(cmd);
  }
  // buscador: para escribir hay que darle el foco del teclado a la ventana del gato (se suelta al cerrar)
  function abrirBusqueda() {
    buscando = true; refrescarBarra();
    if (api.enfocar) api.enfocar(true);
    setTimeout(() => mInput.focus(), 60);
  }
  function ocultarResultados() { resBox.classList.remove('on'); resBox.textContent = ''; busqSeq++; }
  function cerrarBusqueda() {
    buscando = false; mInput.value = ''; mInput.classList.remove('err'); mInput.blur(); ocultarResultados();
    if (api.enfocar) api.enfocar(false);
    refrescarBarra();
  }
  const mensajeRes = (txt, q) => {
    resBox.textContent = '';
    const d = document.createElement('div'); d.className = 'msg'; d.textContent = txt;
    if (q) {
      const b = document.createElement('button'); b.textContent = 'Abrir en el navegador';
      b.onclick = () => { api.buscarNavegador(q); cerrarBusqueda(); };
      d.appendChild(b);
    }
    resBox.appendChild(d); resBox.classList.add('on');
  };
  async function buscarAhora() {
    const q = mInput.value.trim();
    if (!q) { mInput.classList.add('err'); mInput.focus(); return; }
    const mi = ++busqSeq;
    mensajeRes('Buscando…');
    let r = null;
    try { r = await api.buscarMusica(q); } catch { r = null; }
    if (mi !== busqSeq || !buscando) return;   // cerraron o buscaron otra cosa mientras tanto
    if (!r || !r.ok) { mensajeRes('No pude buscar ahora. Revisá tu conexión o probá en el navegador.', q); return; }
    if (!r.items.length) { mensajeRes('No encontré canciones con eso. Probá con otras palabras.'); return; }
    resBox.textContent = '';
    for (const it of r.items) {
      const b = document.createElement('button'); b.className = 'res'; b.title = [it.titulo, it.artista].filter(Boolean).join(' — ');
      const pl = document.createElement('span'); pl.className = 'pl'; pl.innerHTML = ICO_PLAY;
      const tx = document.createElement('span'); tx.className = 'tx';
      const t = document.createElement('div'); t.className = 't'; t.textContent = it.titulo;
      const a = document.createElement('div'); a.className = 'a'; a.textContent = it.artista;
      tx.append(t, a);
      b.append(pl, tx);
      if (it.dur) { const d = document.createElement('span'); d.className = 'd'; d.textContent = it.dur; b.appendChild(d); }
      b.onclick = () => { api.reproducirMusica(it.id); cerrarBusqueda(); };
      resBox.appendChild(b);
    }
    resBox.classList.add('on');
  }
  document.getElementById('mBuscar').onclick = abrirBusqueda;
  document.getElementById('btnMus').onclick = abrirBusqueda;
  document.getElementById('mIr').onclick = buscarAhora;
  document.getElementById('mCerrar').onclick = cerrarBusqueda;
  // volumen: con la música del gato se ajusta con un deslizador (se recuerda); con otra app (Spotify, YouTube en el navegador…) el botón silencia/activa el sonido de Windows
  const mVolR = document.getElementById('mVolR'), mMute = document.getElementById('mMute');
  let volumen = 100, volAntes = 100, volCierre = null;
  try { const v = Number(localStorage.getItem('gatoVol')); if (isFinite(v) && v >= 0 && v <= 100 && localStorage.getItem('gatoVol') !== null) volumen = v; } catch {}
  mVolR.value = volumen;
  api.volumenMusica(volumen / 100);
  const pintarVol = () => { mMute.innerHTML = Number(mVolR.value) === 0 ? ICO_MUDO : ICO_VOL; mMute.title = Number(mVolR.value) === 0 ? 'Activar sonido' : 'Silenciar'; document.getElementById('mVol').innerHTML = Number(mVolR.value) === 0 ? ICO_MUDO : ICO_VOL; };
  const cerrarVolumen = () => { clearTimeout(volCierre); volumenAbierto = false; refrescarBarra(); };
  const programarCierreVol = () => { clearTimeout(volCierre); volCierre = setTimeout(cerrarVolumen, 4000); };
  function ponerVol(v) {
    volumen = Math.max(0, Math.min(100, Math.round(v))); mVolR.value = volumen; pintarVol();
    api.volumenMusica(volumen / 100);
    try { localStorage.setItem('gatoVol', String(volumen)); } catch {}
  }
  document.getElementById('mVol').onclick = () => {
    if (mediaAct && mediaAct.app && mediaAct.app !== 'gato') { api.mediaCmd('mute'); return; }
    volumenAbierto = !volumenAbierto; refrescarBarra(); if (volumenAbierto) programarCierreVol();
  };
  mVolR.addEventListener('input', () => { ponerVol(Number(mVolR.value)); programarCierreVol(); });
  mMute.onclick = () => { if (volumen > 0) { volAntes = volumen; ponerVol(0); } else ponerVol(volAntes || 60); programarCierreVol(); };
  document.getElementById('mVolX').onclick = cerrarVolumen;
  pintarVol();
  mInput.addEventListener('input', () => mInput.classList.remove('err'));
  mInput.addEventListener('keydown', (ev) => {
    ev.stopPropagation();
    if (ev.key === 'Enter') buscarAhora();
    else if (ev.key === 'Escape') cerrarBusqueda();
  });
  // ---------- collares ----------
  // El botón 🧣 Collar (sale al pasar el cursor por el gato) abre una cuadrícula con una miniatura de cada diseño (collares.js). Al elegir uno,
  // main.js lo guarda en la configuración y el gato se lo pone al instante.
  const menuCol = document.getElementById('menuCollar'), gridCol = document.getElementById('colGrid'), btnCollar = document.getElementById('btnCollar');
  let collarAbierto = false;
  // miniatura: pecho del gato (con el color de su skin) + collar + la barbilla encima, igual que en el gato de verdad
  function miniCollar(cnv, tipo) {
    const c = cnv.getContext('2d'), k = cnv.width / 300;
    c.clearRect(0, 0, cnv.width, cnv.height);
    c.save(); c.scale(k, k); c.translate(-365, -296);
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(386, 290); c.lineTo(644, 290); c.bezierCurveTo(660, 360, 676, 430, 690, 500); c.lineTo(340, 500); c.bezierCurveTo(354, 430, 370, 360, 386, 290); c.closePath();
    if (ESTILO.contorno) { c.strokeStyle = S.bd; c.lineWidth = 9; c.stroke(); }
    c.fillStyle = S.pelo; c.fill();
    window.COLLARES.dibujar(c, tipo, (x, y) => [x, y], 0, !!ESTILO.contorno);
    c.beginPath(); c.moveTo(343, 242); c.bezierCurveTo(345, 273, 355, 301, 370, 318); c.bezierCurveTo(403, 335, 465, 350, 515, 350); c.bezierCurveTo(565, 350, 627, 335, 660, 318); c.bezierCurveTo(675, 301, 685, 273, 687, 242); c.lineTo(687, 200); c.lineTo(343, 200); c.closePath();
    if (ESTILO.contorno) { c.strokeStyle = S.bd; c.lineWidth = 9; c.stroke(); }
    c.fillStyle = S.pelo; c.fill();
    c.restore();
  }
  function armarCollares() {
    gridCol.textContent = '';
    for (const [id, nombre] of window.COLLARES.LISTA) {
      const b = document.createElement('button'); b.className = 'col'; b.dataset.id = id; b.title = nombre;
      const cnv = document.createElement('canvas'); cnv.width = 112; cnv.height = 72;
      miniCollar(cnv, id);
      const l = document.createElement('span'); l.textContent = nombre;
      b.append(cnv, l);
      b.onclick = () => { aj.collar = id; marcarCollar(); api.ponerCollar(id); };
      gridCol.appendChild(b);
    }
    marcarCollar();
  }
  function marcarCollar() { for (const b of gridCol.children) b.classList.toggle('sel', b.dataset.id === (aj.collar || 'ninguno')); }
  function abrirCollares() { armarCollares(); collarAbierto = true; menuCol.classList.add('on'); mostrarTools(); }
  function cerrarCollares() { collarAbierto = false; menuCol.classList.remove('on'); }
  btnCollar.onclick = (ev) => { ev.stopPropagation(); if (collarAbierto) cerrarCollares(); else abrirCollares(); };
  document.getElementById('colX').onclick = cerrarCollares;
  document.addEventListener('click', (ev) => { if (collarAbierto && !ev.target.closest('#menuCollar, #btnCollar, #guia')) cerrarCollares(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarCollares(); });

  // ---------- guía de novedades ----------
  // Se muestra sola la primera vez después de actualizar (main.js manda 'guia') y cuando se elige "Ver novedades" en la bandeja.
  // Cada paso con 🔘 pide que el usuario lo pruebe de verdad (abre el buscador, abre los collares) antes de dejar seguir.
  // Para la próxima versión: cambiá el contenido de PASOS (y poné en package.json la versión nueva: así se vuelve a mostrar una vez).
  const guiaEl = document.getElementById('guia'), gTit = document.getElementById('gTit'), gTxt = document.getElementById('gTxt'), gDemo = document.getElementById('gDemo');
  const gPista = document.getElementById('gPista'), gProbar = document.getElementById('gProbar'), gSig = document.getElementById('gSig'), gPuntos = document.getElementById('gPuntos');
  const demoMusica = () => { const d = document.createElement('div'); d.className = 'g-mini'; d.innerHTML = '<span class="cov"></span><span class="ls"><i></i><i></i></span><span class="bt"><b></b><b class="p"></b><b></b></span>'; return d; };
  const demoCollares = () => {
    const d = document.createElement('div'); d.className = 'g-collares';
    for (const id of ['clasico', 'corazon', 'lazo', 'perlas', 'punk']) { const cnv = document.createElement('canvas'); cnv.width = 116; cnv.height = 74; miniCollar(cnv, id); d.appendChild(cnv); }
    return d;
  };
  const PASOS = [
    { t: '¡Gato Notas se actualizó!', x: 'Esta versión trae dos novedades: un reproductor de música y collares para el gato. Te las muestro tocando, así sabés dónde están.', sig: 'Empezar' },
    { t: '🎵 Ahora el gato tiene música', x: 'Buscá una canción y suena dentro del gato. Abajo del teclado aparece una barrita con la portada, el título y los botones: anterior, pausa, siguiente, volumen y buscar.',
      demo: demoMusica, btn: 'Probar el buscador', pista: 'Tocá «Probar el buscador»: se abre la lupa abajo. Escribí una canción y apretá Enter.', pista2: '¡Eso es! Al elegir un resultado, la canción suena y aparece la barrita. Seguimos →',
      accion: () => { cerrarCollares(); abrirBusqueda(); }, resaltar: 'btnMus', sig: 'Siguiente' },
    { t: '🧣 Collares para el gato', x: 'Elegí entre 8 diseños: cascabel, corazón, lazo, pañuelo, perlas, cadena, punk… El gato se lo pone al instante y queda guardado.',
      demo: demoCollares, btn: 'Elegir un collar', pista: 'Tocá «Elegir un collar» y después uno de los diseños: mirá cómo se lo pone.', pista2: '¡Qué lindo! Podés cambiarlo o sacarlo cuando quieras con el botón 🧣 Collar.',
      accion: () => { if (buscando) cerrarBusqueda(); abrirCollares(); }, resaltar: 'btnCollar', sig: 'Siguiente' },
    { t: '¡Listo, a usarlo!', x: 'Los botones 🎵 Música y 🧣 Collar aparecen cuando pasás el cursor por el gato. Si querés ver esta guía de nuevo: ícono de la bandeja → «Ver novedades de esta versión».', sig: '¡A usarlo!', firma: 'Gracias por leer 💛 · creado por Aleiiisiii' }
  ];
  let gPaso = 0, gHecho = false, gActiva = false, gTimer = null;
  function pintarPaso() {
    const p = PASOS[gPaso];
    gTit.textContent = p.t; gTxt.textContent = p.x;
    gDemo.textContent = ''; if (p.demo) gDemo.appendChild(p.demo());
    gPista.textContent = p.pista || '';
    document.getElementById('gFirma').textContent = p.firma || '';
    gProbar.classList.toggle('on', !!p.btn); gProbar.textContent = p.btn || '';
    gSig.textContent = p.sig; gSig.disabled = !!p.accion && !gHecho;
    gPuntos.textContent = '';
    PASOS.forEach((_, i) => { const d = document.createElement('i'); if (i <= gPaso) d.className = 'on'; gPuntos.appendChild(d); });
    for (const id of ['btnMus', 'btnCollar']) document.getElementById(id).classList.toggle('pulso', !!p.resaltar && p.resaltar === id);
    if (p.resaltar) mostrarTools();
  }
  function iniciarGuia(d) {
    if (gActiva) return;
    gActiva = true; gPaso = 0; gHecho = false;
    document.getElementById('gVer').textContent = (d && d.version) || '';
    guiaEl.classList.add('on');
    clearInterval(gTimer); gTimer = setInterval(() => { if (PASOS[gPaso].resaltar) mostrarTools(); }, 4000);   // los botones laterales se quedan a la vista mientras se explican
    pintarPaso();
  }
  function cerrarGuia() {
    gActiva = false; clearInterval(gTimer);
    guiaEl.classList.remove('on');
    for (const id of ['btnMus', 'btnCollar']) document.getElementById(id).classList.remove('pulso');
    if (buscando) cerrarBusqueda();
    cerrarCollares();
    api.guiaVista();
  }
  gProbar.onclick = () => {
    const p = PASOS[gPaso];
    p.accion(); gHecho = true; gSig.disabled = false;
    gPista.textContent = p.pista2 || '';
  };
  gSig.onclick = () => {
    if (gPaso >= PASOS.length - 1) { cerrarGuia(); return; }
    if (buscando) cerrarBusqueda();
    cerrarCollares();
    gPaso++; gHecho = false; pintarPaso();
  };
  document.getElementById('gSaltar').onclick = cerrarGuia;
  api.on('guia', (d) => iniciarGuia(d));

  notas = await api.notas();
  setTimeout(pintarGlobito, 1500);

  // ---------- zonas transparentes, caricia y arrastre ----------
  const aCanvas = (ev) => {
    const r = cv.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
  };
  const enCabeza = (p) => ((p.x - CABEZA.x) / CABEZA.rx) ** 2 + ((p.y - CABEZA.y) / CABEZA.ry) ** 2 <= 1;

  // Los botones laterales aparecen al pasar el cursor por el gato y se esconden solos
  // TOOLS_MS después de la última vez que el cursor estuvo sobre el gato o sobre los botones.
  const TOOLS_MS = 10000;
  const tools = document.getElementById('tools');
  let toolsTimer = null;
  function mostrarTools() {
    tools.classList.add('on');
    clearTimeout(toolsTimer);
    toolsTimer = setTimeout(() => tools.classList.remove('on'), TOOLS_MS);
  }


  // ---------- tareas del día (ventana con recordatorio automático) ----------
  // Lista con casilla para marcar lo hecho. Se puede programar cada cuánto aparece sola (con un zumbido leve de la ventana y de cada tarea pendiente).
  // Se guarda en localStorage. Config: ⚙ en la ventana.
  const TAR_KEY = 'gato.tareas.v1';
  const tar = { items: [], cfg: { cada: 30, soloPend: true, sonido: false, limpiar: true, dia: '' } };
  const diaHoy = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  try { const g = JSON.parse(localStorage.getItem(TAR_KEY) || 'null'); if (g) { tar.items = Array.isArray(g.items) ? g.items : []; Object.assign(tar.cfg, g.cfg || {}); } } catch {}
  const tarGuardar = () => { try { localStorage.setItem(TAR_KEY, JSON.stringify(tar)); } catch {} };
  const tarDia = () => { const h = diaHoy(); if (tar.cfg.dia !== h) { if (tar.cfg.dia && tar.cfg.limpiar) tar.items = tar.items.filter((i) => !i.hecha); tar.cfg.dia = h; tarGuardar(); return true; } return false; };
  tarDia();

  const st = document.createElement('style');
  st.textContent = `
  #tareas{position:fixed;top:4px;left:0;right:0;margin:0 auto;width:min(340px,calc(100vw - 16px));z-index:60;pointer-events:none;font-family:"Segoe UI",system-ui,sans-serif;color:#23231d}
  #tareas.zum{animation:tZum .8s linear 1}
  @keyframes tZum{0%,100%{transform:translate(0,0) rotate(0)}8%{transform:translate(-3px,1px) rotate(-.5deg)}16%{transform:translate(3px,-1px) rotate(.5deg)}24%{transform:translate(-2px,-1px) rotate(-.4deg)}32%{transform:translate(3px,1px) rotate(.4deg)}40%{transform:translate(-3px,0) rotate(-.5deg)}48%{transform:translate(2px,-1px) rotate(.3deg)}56%{transform:translate(-2px,1px) rotate(-.3deg)}64%{transform:translate(2px,0) rotate(.3deg)}72%{transform:translate(-1px,-1px) rotate(-.2deg)}84%{transform:translate(1px,1px) rotate(.2deg)}}
  #tareas .tCard{pointer-events:none;opacity:0;transform:translateY(-14px) scale(.94);transform-origin:50% 0;transition:opacity .22s,transform .28s cubic-bezier(.2,1.4,.4,1);background:#faf8ee;border:3px solid #1d1d19;border-radius:20px;box-shadow:0 10px 28px rgba(0,0,0,.35),0 3px 0 #1d1d19;overflow:hidden;max-height:min(268px,calc(100vh - 8px));display:flex;flex-direction:column}
  #tareas.on .tCard{pointer-events:auto;opacity:1;transform:none}
  .tHead{display:flex;align-items:center;gap:8px;padding:6px 10px;background:linear-gradient(135deg,#19c3b1,#0fa596);color:#fff;cursor:default;user-select:none}
  .tHead b{flex:1;font-size:15px;letter-spacing:.2px;text-shadow:0 1px 0 rgba(0,0,0,.18)}
  .tBtn{border:0;background:rgba(255,255,255,.22);color:#fff;width:26px;height:26px;border-radius:50%;font-size:14px;cursor:pointer;display:grid;place-items:center;transition:background .15s,transform .15s}
  .tBtn:hover{background:rgba(255,255,255,.4);transform:scale(1.1)}
  .tProg{height:6px;background:#e3dfcc}.tProg i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffb84d,#f0a040);transition:width .4s ease}
  .tSub{padding:5px 14px 0;font-size:12px;color:#6b6a5c;font-weight:600}
  .tLista{list-style:none;margin:0;padding:4px 8px 6px;overflow:auto;flex:1;min-height:20px}
  .tLista li{display:flex;align-items:center;gap:10px;padding:5px 6px;border-radius:12px;transition:background .15s,opacity .25s}
  .tLista li:hover{background:#efebd9}
  .tLista li.buzz{animation:tZum .55s linear 1;animation-delay:var(--d,0s)}
  .tChk{flex:none;width:26px;height:26px;border-radius:8px;border:2.5px solid #1d1d19;background:#fff;cursor:pointer;display:grid;place-items:center;padding:0;transition:background .15s,transform .15s}
  .tChk:hover{transform:scale(1.1)}
  .tChk svg{width:16px;height:16px;stroke:#fff;stroke-width:3.4;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:22;stroke-dashoffset:22;transition:stroke-dashoffset .28s ease .05s}
  li.hecha .tChk{background:#19c3b1;animation:tPop .32s}
  li.hecha .tChk svg{stroke-dashoffset:0}
  @keyframes tPop{50%{transform:scale(1.28)}}
  .tTxt{flex:1;font-size:14.5px;line-height:1.25;word-break:break-word;outline:0;border-radius:6px;padding:1px 3px;background-image:linear-gradient(#8a897a,#8a897a);background-repeat:no-repeat;background-position:0 55%;background-size:0 2px;transition:background-size .3s,color .25s}
  li.hecha .tTxt{color:#9a9988;background-size:100% 2px}
  .tTxt[contenteditable=true]{background:#fff;box-shadow:0 0 0 2px #19c3b1;color:#23231d}
  .tDel{flex:none;border:0;background:none;color:#b7b5a2;font-size:16px;cursor:pointer;opacity:0;transition:opacity .15s,color .15s;width:24px;height:24px;border-radius:50%}
  li:hover .tDel{opacity:1}.tDel:hover{color:#e5484d;background:#f6e1df}
  .tVacio{padding:8px 14px;text-align:center;color:#8a897a;font-size:13px}
  .tAdd{display:flex;gap:8px;padding:6px 10px 6px;border-top:2px dashed #e0dcc8}
  .tAdd input[type=text]{flex:1;min-width:0;border:2.5px solid #1d1d19;border-radius:12px;padding:5px 10px;font-size:14px;background:#fff;outline:0;font-family:inherit}
  .tAdd input[type=text]:focus{border-color:#19c3b1;box-shadow:0 0 0 3px rgba(25,195,177,.25)}
  .tAdd button{flex:none;border:2.5px solid #1d1d19;background:#f0a040;color:#1d1d19;font-weight:800;font-size:18px;border-radius:12px;width:38px;cursor:pointer;transition:transform .12s,background .15s}
  .tAdd button:hover{background:#ffb84d;transform:translateY(-1px)}
  .tPie{display:flex;gap:6px;padding:0 10px 8px;font-size:12px}
  .tPie button{flex:1;border:2px solid #1d1d19;background:#fff;border-radius:10px;padding:5px 6px;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;transition:background .15s}
  .tPie button:hover{background:#efebd9}
  .tCfg{display:none;padding:8px 14px 10px;background:#f1eedd;border-bottom:2px solid #e0dcc8;font-size:13px}
  #tareas.cfg .tCfg{display:block;overflow:auto;flex:1}
  #tareas.cfg .tLista,#tareas.cfg .tAdd,#tareas.cfg .tPie,#tareas.cfg .tSub{display:none}   /* los ajustes se ven como una página aparte */
  .tCfg h5{margin:2px 0 6px;font-size:12px;color:#6b6a5c;text-transform:uppercase;letter-spacing:.6px}
  .tChips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
  .tChips button{border:2px solid #1d1d19;background:#fff;border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit;transition:background .15s,transform .12s}
  .tChips button:hover{transform:translateY(-1px)}
  .tChips button.sel{background:#19c3b1;color:#fff;border-color:#0b7f74}
  .tCfg label{display:flex;align-items:center;gap:8px;margin:5px 0;cursor:pointer}
  .tCfg input[type=checkbox]{accent-color:#19c3b1;width:16px;height:16px}
  .tCfg input[type=number]{width:62px;border:2px solid #1d1d19;border-radius:8px;padding:3px 6px;font-size:13px;font-family:inherit}
  .tProx{margin-top:6px;font-size:12px;color:#6b6a5c}
  `;
  document.head.appendChild(st);

  const pan = document.createElement('div');
  pan.id = 'tareas';
  pan.innerHTML = `<div class="tCard">
    <div class="tHead"><span style="font-size:18px">📝</span><b>Para hoy</b><button class="tBtn" id="tCfgBtn" title="Programar recordatorio">⚙</button><button class="tBtn" id="tCerrar" title="Cerrar">✕</button></div>
    <div class="tProg"><i id="tBarra"></i></div>
    <div class="tCfg" id="tCfg">
      <h5>Recordarme cada</h5>
      <div class="tChips" id="tChips"></div>
      <label>Otro valor: <input type="number" id="tMin" min="1" max="1440" placeholder="min"> minutos</label>
      <label><input type="checkbox" id="tSoloPend"> Solo avisar si hay pendientes</label>
      <label><input type="checkbox" id="tSonido"> Sonidito al aparecer</label>
      <label><input type="checkbox" id="tLimpiar"> Borrar las hechas al día siguiente</label>
      <div class="tProx" id="tProx"></div>
    </div>
    <div class="tSub" id="tSub"></div>
    <ul class="tLista" id="tLista"></ul>
    <div class="tAdd"><input type="text" id="tNueva" maxlength="120" placeholder="Agregar una tarea…" autocomplete="off"><button id="tMas" title="Agregar">+</button></div>
    <div class="tPie"><button id="tPosp">⏰ Recordar en 10 min</button><button id="tLimp">🧹 Quitar hechas</button></div>
  </div>`;
  document.body.appendChild(pan);
  const $t = (id) => pan.querySelector('#' + id);
  const lista = $t('tLista'), barra = $t('tBarra'), sub = $t('tSub'), inp = $t('tNueva');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let nextAt = 0, autoMostrada = false, ultUso = Date.now(), sobrePan = false;

  // botón en el panel lateral (copia el estilo de Skin)
  let btnT = null;
  const baseBtn = document.getElementById('btnSkin');
  if (baseBtn) {
    btnT = baseBtn.cloneNode(true); btnT.id = 'btnTareas';
    const w = document.createTreeWalker(btnT, NodeFilter.SHOW_TEXT); let tn = null, nd;
    while ((nd = w.nextNode())) if (nd.textContent.trim()) tn = nd;
    if (tn) { const ic = btnT.querySelector('svg,img'); if (ic) { const sp = document.createElement('span'); sp.textContent = '✅'; ic.replaceWith(sp); } btnT._tn = tn; tn.textContent = ' Tareas'; }
    else btnT.textContent = '✅ Tareas';
    baseBtn.after(btnT);
    btnT.onclick = () => (pan.classList.contains('on') ? tarOcultar() : tarMostrar(false));
  }
  const tarEtiqueta = () => { const p = tar.items.filter((i) => !i.hecha).length; if (btnT && btnT._tn) btnT._tn.textContent = ' Tareas' + (p ? ` (${p})` : ''); };

  function tarRender() {
    lista.textContent = '';
    const total = tar.items.length, hechas = tar.items.filter((i) => i.hecha).length, pend = total - hechas;
    barra.style.width = total ? (hechas / total) * 100 + '%' : '0%';
    sub.textContent = !total ? 'Nada anotado todavía' : pend ? `${hechas} de ${total} hechas · faltan ${pend}` : '¡Todo listo por hoy! 🎉';
    if (!total) { const v = document.createElement('div'); v.className = 'tVacio'; v.textContent = 'Anotá lo de hoy y te lo recuerdo 🐾'; lista.appendChild(v); }
    for (const it of tar.items) {
      const li = document.createElement('li'); li.dataset.id = it.id; if (it.hecha) li.className = 'hecha';
      const c = document.createElement('button'); c.className = 'tChk'; c.title = it.hecha ? 'Marcar como pendiente' : 'Marcar como hecha';
      c.innerHTML = '<svg viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9"/></svg>';
      const tx = document.createElement('span'); tx.className = 'tTxt'; tx.textContent = it.t; tx.title = 'Doble clic para editar';
      const d = document.createElement('button'); d.className = 'tDel'; d.textContent = '✕'; d.title = 'Borrar';
      c.onclick = () => {
        it.hecha = !it.hecha; tarGuardar(); li.classList.toggle('hecha', it.hecha); c.title = it.hecha ? 'Marcar como pendiente' : 'Marcar como hecha';
        const t2 = tar.items.length, h2 = tar.items.filter((i) => i.hecha).length;
        barra.style.width = (h2 / t2) * 100 + '%'; sub.textContent = h2 === t2 ? '¡Todo listo por hoy! 🎉' : `${h2} de ${t2} hechas · faltan ${t2 - h2}`; tarEtiqueta();
        if (it.hecha && h2 === t2) tarFiesta();
      };
      d.onclick = () => { tar.items = tar.items.filter((x) => x !== it); tarGuardar(); tarRender(); };
      tx.ondblclick = () => {
        tx.contentEditable = 'true'; tx.focus(); const r = document.createRange(); r.selectNodeContents(tx); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r);
        const fin = (ok) => { tx.contentEditable = 'false'; const v = tx.textContent.trim(); if (ok && v) { it.t = v.slice(0, 120); tarGuardar(); } tx.textContent = it.t; };
        tx.onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); fin(true); } else if (ev.key === 'Escape') { ev.stopPropagation(); fin(false); } };
        tx.onblur = () => fin(true);
      };
      li.append(c, tx, d); lista.appendChild(li);
    }
    tarEtiqueta();
  }
  function tarFiesta() {                                   // todo hecho: al gato le salen corazones
    const t = ahora();
    for (let i = 0; i < 10; i++) e.corazones.push({ x: CABEZA.x + (Math.random() * 2 - 1) * 170, y: CABEZA.y - 140 + Math.random() * 60, t0: t + i * 70, vida: 1500 + Math.random() * 500, s: 0.8 + Math.random() * 0.6, rot: (Math.random() - 0.5) * 0.5, ph: Math.random() * 6, col: Math.random() < 0.3 ? '#ff8fb1' : '#ff5d8a' });
    despertar();
  }
  function tarSonido() {
    if (!tar.cfg.sonido) return;
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)(); const t0 = ac.currentTime;
      [[880, 0], [1175, 0.14]].forEach(([f, dt]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.16, t0 + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.25); o.connect(g); g.connect(ac.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.3); });
      setTimeout(() => ac.close(), 800);
    } catch {}
  }
  function tarZumbido() {                                  // zumbido leve de la ventana y, en cascada, de cada tarea pendiente
    pan.classList.remove('zum'); void pan.offsetWidth; pan.classList.add('zum');
    let n = 0;
    lista.querySelectorAll('li:not(.hecha)').forEach((li) => { li.classList.remove('buzz'); void li.offsetWidth; li.style.setProperty('--d', (0.18 + n * 0.14).toFixed(2) + 's'); li.classList.add('buzz'); n++; });
    tarSonido();
  }
  function tarMostrar(auto) {
    tarDia(); tarRender();
    autoMostrada = !!auto; ultUso = Date.now();
    pan.classList.add('on');
    if (auto) { despertar(); setTimeout(tarZumbido, 120); }
  }
  function tarOcultar() { if (api.enfocar) api.enfocar(false); pan.classList.remove('on', 'cfg'); autoMostrada = false; if (document.activeElement && pan.contains(document.activeElement)) document.activeElement.blur(); }
  function tarProgramar(min) { tar.cfg.cada = min; nextAt = min > 0 ? Date.now() + min * 60000 : 0; tarGuardar(); tarCfgPintar(); }
  const CHIPS = [[0, 'No avisar'], [15, '15 min'], [30, '30 min'], [60, '1 hora'], [120, '2 horas']];
  function tarCfgPintar() {
    const ch = $t('tChips'); ch.textContent = '';
    for (const [m, tx] of CHIPS) { const b = document.createElement('button'); b.textContent = tx; if (tar.cfg.cada === m) b.className = 'sel'; b.onclick = () => tarProgramar(m); ch.appendChild(b); }
    $t('tMin').value = CHIPS.some(([m]) => m === tar.cfg.cada) ? '' : tar.cfg.cada;
    $t('tSoloPend').checked = !!tar.cfg.soloPend; $t('tSonido').checked = !!tar.cfg.sonido; $t('tLimpiar').checked = !!tar.cfg.limpiar;
    $t('tProx').textContent = tar.cfg.cada > 0 ? `Próximo aviso a las ${new Date(nextAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Los avisos automáticos están apagados';
  }
  const tarAgregar = () => { const v = inp.value.trim(); if (!v) return; tar.items.push({ id: uid(), t: v.slice(0, 120), hecha: false }); inp.value = ''; tarGuardar(); tarRender(); lista.scrollTop = lista.scrollHeight; inp.focus(); };
  $t('tMas').onclick = tarAgregar;
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') tarAgregar(); };
  $t('tCerrar').onclick = tarOcultar;
  $t('tCfgBtn').onclick = () => { pan.classList.toggle('cfg'); tarCfgPintar(); };
  $t('tMin').onchange = () => { const v = Math.round(+$t('tMin').value); if (v > 0) tarProgramar(Math.min(v, 1440)); };
  $t('tSoloPend').onchange = (ev) => { tar.cfg.soloPend = ev.target.checked; tarGuardar(); };
  $t('tSonido').onchange = (ev) => { tar.cfg.sonido = ev.target.checked; tarGuardar(); if (ev.target.checked) tarSonido(); };
  $t('tLimpiar').onchange = (ev) => { tar.cfg.limpiar = ev.target.checked; tarGuardar(); };
  $t('tLimp').onclick = () => { tar.items = tar.items.filter((i) => !i.hecha); tarGuardar(); tarRender(); };
  $t('tPosp').onclick = () => { if (tar.cfg.cada > 0 || true) { nextAt = Date.now() + 10 * 60000; } tarOcultar(); };
  pan.addEventListener('mouseenter', () => { sobrePan = true; ultUso = Date.now(); });
  pan.addEventListener('mouseleave', () => { sobrePan = false; ultUso = Date.now(); });
  pan.addEventListener('pointerdown', () => { ultUso = Date.now(); autoMostrada = false; if (api.enfocar) api.enfocar(true); });   // para poder escribir en el campo hay que darle el foco a la ventana
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && pan.classList.contains('on') && !menuAbierto && !(ev.target && ev.target.isContentEditable)) tarOcultar(); });
  if (tar.cfg.cada > 0) nextAt = Date.now() + tar.cfg.cada * 60000;
  setInterval(() => {                                      // reloj del recordatorio
    const ahoraMs = Date.now();
    if (tarDia()) tarRender();
    if (nextAt && ahoraMs >= nextAt) {
      nextAt = tar.cfg.cada > 0 ? ahoraMs + tar.cfg.cada * 60000 : 0;
      const pend = tar.items.some((i) => !i.hecha);
      if (pend || !tar.cfg.soloPend) { if (pan.classList.contains('on')) { tarZumbido(); despertar(); } else tarMostrar(true); }
    }
    if (pan.classList.contains('on') && autoMostrada && !sobrePan && ahoraMs - ultUso > 120000) tarOcultar();   // aparecida sola y sin tocarla: se esconde a los 2 min
  }, 1000);
  tarRender();

  let interactivo = false;
  const poner = (v) => { if (v !== interactivo) { interactivo = v; api.interactivo(v); } };
  document.addEventListener('mousemove', (ev) => {
    if (arrastre) { api.mover(arrastre.wx + ev.screenX - arrastre.sx, arrastre.wy + ev.screenY - arrastre.sy); return; }
    if (e.caricia && !e.demoCar) return;
    const sobre = ev.target.closest && ev.target.closest('#bubble, #upd, #tools, #badge, #media, #resultados, #mas, #menuAnim, #tareas, #menuCollar, #guia');
    if (sobre && ev.target.closest('#tareas')) e.mouseT = -1e9;   // sobre la ventana de tareas la patita suelta el mouse
    let sobreGato = false;
    if (ev.target === cv) {
      const p = aCanvas(ev);
      try { sobreGato = ctx.getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data[3] > 20; } catch {}
    }
    if (sobreGato || (ev.target.closest && ev.target.closest('#tools'))) mostrarTools();
    poner(!!sobre || sobreGato);
  });
  document.addEventListener('mouseleave', () => { if (!arrastre && (!e.caricia || e.demoCar)) poner(false); });

  cv.addEventListener('mousedown', async (ev) => {
    if (ev.button !== 0) return;
    const p = aCanvas(ev);
    if (enCabeza(p)) { e.caricia = true; despertar(); ronroneo.preparar(); cv.style.cursor = 'grabbing'; return; }
    const [wx, wy] = await api.posicion();
    arrastre = { sx: ev.screenX, sy: ev.screenY, wx, wy };
    cv.classList.add('arrastrando');
  });
  document.addEventListener('mouseup', () => {
    if (e.caricia && !e.demoCar) { e.caricia = false; cv.style.cursor = ''; }
    if (arrastre) { arrastre = null; cv.classList.remove('arrastrando'); api.soltar(); }
  });
})();
