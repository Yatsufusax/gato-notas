const $ = (id) => document.getElementById(id);
const lista = $('lista'), vacio = $('vacio'), texto = $('texto'), aviso = $('aviso');
const MAX_FOTOS = 6;

// ---------- íconos (SVG en línea, heredan el color del texto) ----------
const P = {
  clip: '<path d="M21.4 11.1l-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8"/>',
  foto: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.8"/><path d="M21 15l-5-5L5 21"/>',
  lock: '<rect x="4" y="10.5" width="16" height="10.5" rx="3"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>',
  bellOff: '<path d="M6 9a6 6 0 0 1 9.5-4.8M18 9c0 3 .7 4.9 1.5 6.1M3.5 16.5S6 15 6 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/><path d="M3 3l18 18"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/>',
  dado: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  enviar: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  abierta: '<path d="M3 10l9-6 9 6v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 10l9 6 9-6"/>',
  leida: '<path d="M2 12.5l4.5 4.5L14 8.5M10 16l1 1L21 7.5"/>',
  sinleer: '<circle cx="12" cy="12" r="4.5"/>'
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24">${P[n]}</svg>`;
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

// ---------- fechas ----------
const fmt = (iso, estilo) => new Date(iso).toLocaleString('es-PY', estilo || { dateStyle: 'medium', timeStyle: 'short' });
function hace(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 45) return 'ahora';
  const m = Math.round(s / 60); if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24); if (d < 7) return d === 1 ? 'ayer' : `hace ${d} días`;
  return fmt(iso, { dateStyle: 'medium' });
}
function en(iso) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'ahora';
  const m = Math.ceil(ms / 60000); if (m < 60) return `en ${m} min`;
  const h = Math.floor(m / 60), mm = m % 60; if (h < 24) return `en ${h} h${mm ? ' ' + mm + ' min' : ''}`;
  const d = Math.floor(h / 24); return `en ${d} ${d === 1 ? 'día' : 'días'}`;
}
const p2 = (x) => String(x).padStart(2, '0');
const paraInput = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;

// ---------- lista de notas ----------
let notas = [];
let filtro = 'todas';
let primera = true;
const vistas = new Set();

const FILTROS = [
  ['todas', 'Todas', () => true],
  ['sinleer', 'Sin leer', (n) => !n.leida && !n.pendiente],
  ['alarma', 'Con alarma', (n) => n.pendiente],
  ['clave', 'Con clave', (n) => n.bloqueada]
];

function pintarFiltros() {
  const nav = $('filtros'); nav.textContent = '';
  FILTROS.forEach(([id, nombre, f]) => {
    const b = el('button', 'filtro' + (filtro === id ? ' on' : ''), `${nombre}<span class="c">${notas.filter(f).length}</span>`);
    b.onclick = () => { filtro = id; pintarFiltros(); pintarLista(true); };
    nav.append(b);
  });
}

function pintarSub() {
  const sl = notas.filter((n) => !n.leida && !n.pendiente).length;
  const al = notas.filter((n) => n.pendiente).length;
  const partes = [];
  partes.push(sl ? `<b>${sl} sin leer</b>` : 'Todo leído');
  if (al) partes.push(`${al} con alarma`);
  partes.push(`${notas.length} en total`);
  $('sub').innerHTML = partes.join(' · ');
}

function tarjeta(n, i, animar) {
  const sl = !n.leida && !n.pendiente;
  const d = el('article', 'nota' + (sl ? ' sinleer' : '') + (n.leida ? ' leida' : '') + (n.pendiente ? ' alarma' : ''));
  d.tabIndex = 0;
  if (animar) { d.classList.add('entra'); d.style.animationDelay = Math.min(i, 8) * 45 + 'ms'; }
  if (n.recien) d.classList.add('recien');

  // fila superior: estado + hora
  const cab = el('div', 'cab-n');
  const est = el('span', 'estado' + (n.pendiente ? ' al' : sl ? ' sl' : ''));
  if (n.pendiente) { est.innerHTML = ic('bell'); const t = el('span'); t.dataset.rec = n.recordatorio; t.textContent = 'Alarma ' + en(n.recordatorio); est.append(t); }
  else if (sl) { est.innerHTML = '<i class="pto"></i>'; est.append('Sin leer'); }
  else { est.innerHTML = ic('check'); est.append('Leída'); }
  const hora = el('span', 'hora'); hora.dataset.fecha = n.fecha; hora.title = fmt(n.fecha, { dateStyle: 'full', timeStyle: 'short' }); hora.textContent = hace(n.fecha);
  cab.append(est, hora);
  d.append(cab);

  // cuerpo: las notas con clave nunca muestran su texto
  if (n.bloqueada) {
    const b = el('div', 'bloq', `<div class="cand">${ic('lock')}</div><div class="lin"><i></i><i></i><i></i></div>`);
    d.append(b, el('p', 'bloq-t', 'Nota protegida: hace falta la clave para leerla.'));
  } else {
    const t = el('div', 'texto' + (n.texto ? '' : ' vacio'));
    t.textContent = n.texto || (n.fotos ? 'Solo fotos' : '');
    d.append(t);
  }

  // pie: etiquetas + acciones
  const pie = el('div', 'pie-n');
  const meta = el('div', 'meta-n');
  if (n.bloqueada) meta.append(el('span', 'tag', ic('lock') + 'Con clave'));
  if (n.fotos) meta.append(el('span', 'tag', ic('clip') + n.fotos + (n.fotos === 1 ? ' foto' : ' fotos')));
  if (n.pendiente) { const t = el('span', 'tag al', ic('bell')); t.append(fmt(n.recordatorio, { dateStyle: 'medium', timeStyle: 'short' })); meta.append(t); }
  const a = el('div', 'acciones');

  const bAbrir = el('button', 'btn chico', ic('abierta') + 'Abrir');
  bAbrir.onclick = (e) => { e.stopPropagation(); api.abrirLector(n.id); };
  const bLeida = el('button', 'btn sec icono', ic(n.leida ? 'sinleer' : 'leida'));
  bLeida.title = n.leida ? 'Marcar sin leer' : 'Marcar leída';
  bLeida.onclick = (e) => { e.stopPropagation(); api.marcar(n.id, !n.leida); };
  a.append(bAbrir, bLeida);
  if (n.pendiente) {
    const bq = el('button', 'btn sec icono', ic('bellOff')); bq.title = 'Quitar alarma';
    bq.onclick = (e) => { e.stopPropagation(); api.quitarAlarma(n.id); };
    a.append(bq);
  }
  // borrar en dos pasos (primer clic pide confirmación)
  const bb = el('button', 'btn sec icono peligro', ic('trash')); bb.title = 'Borrar';
  bb.onclick = (e) => {
    e.stopPropagation();
    if (bb.dataset.c) { api.borrar(n.id); return; }
    bb.dataset.c = '1'; bb.classList.add('confirmar'); bb.classList.remove('icono');
    bb.innerHTML = ic('trash') + (n.bloqueada ? 'Tiene clave, ¿borrar?' : '¿Borrar?');
    setTimeout(() => {
      if (!bb.isConnected) return;
      delete bb.dataset.c; bb.classList.remove('confirmar'); bb.classList.add('icono'); bb.innerHTML = ic('trash');
    }, 3000);
  };
  a.append(bb);
  pie.append(meta, a);
  d.append(pie);

  d.onclick = () => api.abrirLector(n.id);
  d.onkeydown = (e) => { if (e.key === 'Enter' && e.target === d) api.abrirLector(n.id); };
  return d;
}

function pintarLista(animar) {
  const f = FILTROS.find((x) => x[0] === filtro)[2];
  const ver = [...notas].reverse().filter(f);
  lista.textContent = '';
  ver.forEach((n, i) => lista.append(tarjeta(n, i, animar || primera)));
  vacio.hidden = ver.length > 0;
  if (!ver.length) {
    const sinNada = notas.length === 0;
    vacio.innerHTML = sinNada
      ? '<span class="gran">🐾</span><b>Todavía no hay notas</b>Escribí la primera arriba y el gato se la avisa a quien prenda la PC.'
      : '<span class="gran">🔎</span><b>Nada por acá</b>No hay notas en este filtro.';
  }
}

function pintar(lst) {
  // las notas que no se habían visto antes (y no es la carga inicial) se resaltan
  lst.forEach((n) => { n.recien = !primera && !vistas.has(n.id); vistas.add(n.id); });
  notas = lst;
  pintarSub(); pintarFiltros(); pintarLista(false);
  primera = false;
}

// que "hace 5 min" y "en 20 min" sigan al día sin recargar
setInterval(() => {
  document.querySelectorAll('[data-fecha]').forEach((e) => { e.textContent = hace(e.dataset.fecha); });
  document.querySelectorAll('[data-rec]').forEach((e) => { e.textContent = 'Alarma ' + en(e.dataset.rec); });
}, 30000);

// ---------- nota nueva: foto, clave, alarma ----------
const chFoto = $('chFoto'), chClave = $('chClave'), chAlarma = $('chAlarma');
const pClave = $('pClave'), pAlarma = $('pAlarma');
const clave = $('clave'), alarma = $('alarma'), fotosDiv = $('fotos'), enviarBtn = $('enviar');
let fotos = [];
let avisoTimer = null;

$('ojoClave').innerHTML = ic('eyeOff');
$('ojoClave').onclick = () => {
  const ver = clave.type === 'password';
  clave.type = ver ? 'text' : 'password';
  $('ojoClave').innerHTML = ic(ver ? 'eyeOff' : 'eye');
  clave.focus();
};
const abierto = (p) => p.classList.contains('abierto');
function abrirPanel(p, si) { p.classList.toggle('abierto', si); p.inert = !si; }

function pintarAviso(msg, ms) {
  clearTimeout(avisoTimer);
  if (msg) {
    aviso.className = 'error'; aviso.textContent = msg;
    if (ms) avisoTimer = setTimeout(() => pintarAviso(), ms);
    return;
  }
  aviso.className = '';
  const partes = [];
  if (abierto(pClave) && clave.value.trim()) partes.push('<b>Solo quien sepa la clave</b> podrá leerla');
  const f = abierto(pAlarma) && alarma.value ? new Date(alarma.value) : null;
  if (f && !isNaN(f)) partes.push('se abrirá sola <b>' + fmt(f, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</b>');
  aviso.innerHTML = partes.length ? partes.join(' · ').replace(/^./, (c) => c.toUpperCase()) + '.' : 'Cualquiera que use esta PC puede leerla.';
}
function refrescarChips() {
  chFoto.classList.toggle('on', fotos.length > 0);
  chFoto.innerHTML = ic('foto') + (fotos.length ? `<span class="n">${fotos.length}/${MAX_FOTOS}</span> foto${fotos.length === 1 ? '' : 's'}` : 'Foto');
  chClave.classList.toggle('on', abierto(pClave));
  chClave.innerHTML = ic('lock') + 'Clave';
  chAlarma.classList.toggle('on', abierto(pAlarma));
  chAlarma.innerHTML = ic('bell') + 'Alarma';
}
function pintarFotos() {
  fotosDiv.textContent = '';
  fotos.forEach((src, i) => {
    const w = el('div', 'th');
    const im = el('img'); im.src = src; im.alt = 'Foto ' + (i + 1);
    const x = el('button', '', ic('x')); x.title = 'Quitar foto';
    x.onclick = () => { fotos.splice(i, 1); pintarFotos(); };
    w.append(im, x); fotosDiv.append(w);
  });
  refrescarChips();
}
function agregarFotos(lote) {
  const libres = MAX_FOTOS - fotos.length;
  if (lote.length > libres) pintarAviso(`Máximo ${MAX_FOTOS} fotos por nota.`, 2800);
  fotos = fotos.concat(lote.slice(0, Math.max(libres, 0)));
  pintarFotos();
}
const leerArchivo = (f) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(f); });
async function agregarArchivos(archivos) {
  const imgs = archivos.filter((f) => f.type.startsWith('image/'));
  if (!imgs.length) return;
  agregarFotos((await Promise.all(imgs.map(leerArchivo))).filter(Boolean));
}

chFoto.onclick = async () => { const l = await api.elegirFotos(); if (l && l.length) agregarFotos(l); };
chClave.onclick = () => {
  const si = !abierto(pClave);
  abrirPanel(pClave, si);
  if (si) setTimeout(() => clave.focus(), 120); else { clave.value = ''; clave.classList.remove('mal'); }
  refrescarChips(); pintarAviso();
};

// atajos para la alarma
function armarRapidas() {
  const r = $('rapidas'); r.textContent = '';
  const ahora = new Date();
  const a = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d; };
  const opc = [['En 1 hora', new Date(Date.now() + 3600000)]];
  if (ahora.getHours() < 19) opc.push(['Hoy 20:00', a(20, 0)]);
  const man = a(9, 0); man.setDate(man.getDate() + 1); opc.push(['Mañana 9:00', man]);
  const sem = a(9, 0); sem.setDate(sem.getDate() + 7); opc.push(['En 1 semana', sem]);
  opc.forEach(([nombre, d]) => {
    const b = el('button', 'chip', nombre); b.type = 'button';
    b.onclick = () => { alarma.value = paraInput(d); alarma.classList.remove('mal'); marcarRapida(); pintarAviso(); };
    b.dataset.v = paraInput(d);
    r.append(b);
  });
}
function marcarRapida() { document.querySelectorAll('#rapidas .chip').forEach((b) => b.classList.toggle('on', b.dataset.v === alarma.value)); }
chAlarma.onclick = () => {
  const si = !abierto(pAlarma);
  abrirPanel(pAlarma, si);
  if (si) { armarRapidas(); alarma.value = paraInput(new Date(Date.now() + 3600000)); marcarRapida(); }
  else { alarma.value = ''; alarma.classList.remove('mal'); }
  refrescarChips(); pintarAviso();
};
clave.addEventListener('input', () => { clave.classList.remove('mal'); pintarAviso(); });
alarma.addEventListener('input', () => { alarma.classList.remove('mal'); marcarRapida(); pintarAviso(); });

// el cuadro de texto crece solo; el contador aparece cuando te acercás al límite
function ajustarAlto() {
  texto.style.height = 'auto';
  texto.style.height = Math.min(Math.max(texto.scrollHeight, 100), 240) + 'px';
  const n = texto.value.length;
  $('contador').textContent = `${n} / 20000`;
  $('contador').classList.toggle('on', n > 17000);
  $('contador').classList.toggle('lleno', n > 19500);
}
texto.addEventListener('input', ajustarAlto);

// pegar capturas con Ctrl+V (en cualquier parte del panel)
document.addEventListener('paste', (e) => {
  const imgs = [...(e.clipboardData ? e.clipboardData.items : [])].filter((i) => i.type.startsWith('image/'));
  if (!imgs.length) return;
  e.preventDefault();
  agregarArchivos(imgs.map((i) => i.getAsFile()).filter(Boolean));
});

// arrastrar fotos sobre la ventana (y que soltarlas nunca abra el archivo)
let arrastres = 0;
const conArchivos = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
addEventListener('dragenter', (e) => { e.preventDefault(); if (!conArchivos(e)) return; arrastres++; $('soltar').classList.add('on'); });
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('dragleave', () => { arrastres = Math.max(0, arrastres - 1); if (!arrastres) $('soltar').classList.remove('on'); });
addEventListener('drop', (e) => {
  e.preventDefault(); arrastres = 0; $('soltar').classList.remove('on');
  if (e.dataTransfer) agregarArchivos([...e.dataTransfer.files]);
});

function error(msg, campo) {
  pintarAviso(msg, 4000);
  if (campo) { campo.classList.add('mal'); campo.focus(); }
  const c = $('comp'); c.classList.remove('sacude'); void c.offsetWidth; c.classList.add('sacude');
}

let enviando = false;
async function enviar() {
  if (enviando) return;
  const v = texto.value.trim();
  if (!v && !fotos.length) { error('Escribí algo o agregá una foto.', texto); return; }
  let recordatorio = null;
  if (abierto(pAlarma) && alarma.value) {
    const d = new Date(alarma.value);
    if (isNaN(d) || d.getTime() <= Date.now()) { error('Elegí una hora que todavía no pasó.', alarma); return; }
    recordatorio = d.toISOString();
  }
  const k = abierto(pClave) ? clave.value.trim() : '';
  if (abierto(pClave) && !k) { error('Escribí la clave o quitá el candado.', clave); return; }

  enviando = true; enviarBtn.disabled = true;
  await api.agregar({ texto: v, clave: k, fotos, recordatorio });
  texto.value = ''; fotos = []; clave.value = ''; alarma.value = '';
  abrirPanel(pClave, false); abrirPanel(pAlarma, false);
  ajustarAlto(); pintarFotos(); pintarAviso();
  enviarBtn.classList.add('ok'); enviarBtn.innerHTML = ic('check') + 'Nota dejada';
  setTimeout(() => { enviarBtn.classList.remove('ok'); botonEnviar(); enviarBtn.disabled = false; enviando = false; }, 1400);
  texto.focus();
}
function botonEnviar() { enviarBtn.innerHTML = ic('enviar') + 'Dejar nota <kbd>Ctrl ↵</kbd>'; }

enviarBtn.onclick = enviar;
texto.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.ctrlKey) enviar(); });
[clave, alarma].forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') enviar(); }));

api.on('notes:changed', pintar);
api.on('panel:focus', () => texto.focus());
document.querySelectorAll('.dot').forEach((d) => { d.onclick = () => api.ponerTema(d.dataset.tema); });

botonEnviar(); refrescarChips(); pintarAviso(); ajustarAlto();
api.notas().then(pintar);
if (location.hash === '#nueva') texto.focus();
