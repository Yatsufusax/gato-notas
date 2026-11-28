const q = new URLSearchParams(location.search);
const id = q.get('id');
const $ = (x) => document.getElementById(x);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- íconos ----------
const P = {
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>',
  bellOff: '<path d="M6 9a6 6 0 0 1 9.5-4.8M18 9c0 3 .7 4.9 1.5 6.1M3.5 16.5S6 15 6 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/><path d="M3 3l18 18"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/>',
  cal: '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 3v3M16 3v3"/>',
  clip: '<path d="M21.4 11.1l-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8"/>',
  lock: '<rect x="4" y="10.5" width="16" height="10.5" rx="3"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  copiar: '<rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  izq: '<path d="M15 5l-7 7 7 7"/>', der: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24">${P[n]}</svg>`;

$('campana').innerHTML = ic('bell');
$('silenciar').innerHTML = ic('bellOff') + 'Silenciar';
$('ojo').innerHTML = ic('eyeOff');
$('copiar').innerHTML = ic('copiar') + 'Copiar';
$('zPrev').innerHTML = ic('izq'); $('zNext').innerHTML = ic('der'); $('zCerrar').innerHTML = ic('x');

// ---------- alarma (un pitido repetido, generado en el momento; se corta con "Silenciar") ----------
let ac = null, timer = null, fin = null;
function pitido() {
  ac = ac || new AudioContext();
  ac.resume();
  const t0 = ac.currentTime;
  [0, 0.22, 0.44].forEach((d, i) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = i === 2 ? 1175 : 880;
    g.gain.setValueAtTime(0.0001, t0 + d);
    g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.18);
    o.connect(g); g.connect(ac.destination);
    o.start(t0 + d); o.stop(t0 + d + 0.2);
  });
}
function detenerAlarma() {
  clearInterval(timer); clearTimeout(fin); timer = fin = null;
  $('alarma').classList.remove('on');
}
function iniciarAlarma() {
  detenerAlarma();
  $('alarma').classList.add('on');
  pitido();
  timer = setInterval(pitido, 1800);
  fin = setTimeout(detenerAlarma, 90000);   // se calla sola a los 90 s
}
$('silenciar').onclick = detenerAlarma;
api.on('lector:alarma', iniciarAlarma);
if (q.get('alarma') === '1') iniciarAlarma();

// ---------- tamaño de letra (se recuerda) ----------
let fs = 18;
try { fs = Math.min(30, Math.max(14, parseInt(localStorage.getItem('gn-fs'), 10) || 18)); } catch {}
function aplicarFs() { $('texto').style.fontSize = fs + 'px'; try { localStorage.setItem('gn-fs', fs); } catch {} }
$('fMenos').onclick = () => { fs = Math.max(14, fs - 2); aplicarFs(); };
$('fMas').onclick = () => { fs = Math.min(30, fs + 2); aplicarFs(); };
aplicarFs();

// ---------- mostrar la nota ----------
let textoActual = '';
let fotosActual = [];
function tag(cls, icono, txt) { const t = document.createElement('span'); t.className = 'tag ' + cls; t.innerHTML = icono ? ic(icono) : ''; t.append(txt); return t; }
function mostrar(n, conClave) {
  if (conClave) detenerAlarma();   // si hubo que escribir la clave, la persona ya está acá: se calla la alarma
  $('candado').hidden = true; $('msg').hidden = true; $('nota').hidden = false;
  $('herr').hidden = false;
  textoActual = n.texto || ''; fotosActual = n.fotos || [];

  const chips = $('chips'); chips.textContent = '';
  chips.append(tag('', 'cal', new Date(n.fecha).toLocaleString('es-PY', { dateStyle: 'full', timeStyle: 'short' })));
  if (n.recordatorio) chips.append(tag('al', 'bell', new Date(n.recordatorio).toLocaleString('es-PY', { dateStyle: 'medium', timeStyle: 'short' })));
  if (conClave) chips.append(tag('ac', 'lock', 'Protegida con clave'));
  if (fotosActual.length) chips.append(tag('', 'clip', fotosActual.length + (fotosActual.length === 1 ? ' foto' : ' fotos')));
  const palabras = textoActual.trim() ? textoActual.trim().split(/\s+/).length : 0;
  if (palabras > 150) chips.append(tag('', 'reloj', Math.max(1, Math.round(palabras / 200)) + ' min de lectura'));

  $('texto').textContent = textoActual;
  $('texto').hidden = !textoActual;
  $('copiar').hidden = !textoActual;

  const g = $('galeria'); g.textContent = '';
  fotosActual.forEach((src, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.title = 'Ampliar';
    b.style.animationDelay = Math.min(i, 6) * 60 + 'ms';
    const im = document.createElement('img'); im.src = src; im.alt = 'Foto ' + (i + 1);
    b.append(im); b.onclick = () => abrirZoom(i);
    g.append(b);
  });
}
function mensaje(t, emoji) {
  $('candado').hidden = true; $('nota').hidden = true; $('herr').hidden = true;
  $('msg').hidden = false; $('msg').innerHTML = `<span class="gran">${emoji || '🐾'}</span>`; $('msg').append(t);
}

// ---------- clave ----------
let esperaTimer = null;
function esperar(seg) {
  clearInterval(esperaTimer);
  const pintar = () => { $('err').textContent = `Demasiados intentos. Probá de nuevo en ${seg} s.`; };
  $('clave').disabled = true; $('abrir').disabled = true; pintar();
  esperaTimer = setInterval(() => {
    seg -= 1;
    if (seg <= 0) { clearInterval(esperaTimer); $('clave').disabled = false; $('abrir').disabled = false; $('err').textContent = ''; $('clave').focus(); return; }
    pintar();
  }, 1000);
}
function sacudir() {
  const c = $('candado'); c.classList.remove('sacude'); void c.offsetWidth; c.classList.add('sacude');
}

async function abrir(claveIngresada) {
  const r = await api.abrirNota(id, claveIngresada);
  if (r.ok) {
    if (claveIngresada) { $('llave').classList.add('abierta'); await sleep(520); }   // el candado se abre antes de mostrar la nota
    return mostrar(r.nota, !!claveIngresada);
  }
  if (r.error === 'no-existe') return mensaje('Esta nota ya no existe.', '🫥');
  $('nota').hidden = true; $('herr').hidden = true; $('candado').hidden = false;
  if (r.error === 'espera') { esperar(r.segundos); sacudir(); return; }
  if (r.error === 'clave') { $('err').textContent = 'Clave incorrecta.'; sacudir(); $('clave').select(); }
  else $('err').textContent = '';
  $('clave').focus();
}
$('abrir').onclick = () => { const v = $('clave').value; if (v.trim()) abrir(v); };
$('clave').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('abrir').click(); });
$('clave').addEventListener('input', () => { if (!$('clave').disabled) $('err').textContent = ''; });
$('ojo').onclick = () => {
  const ver = $('clave').type === 'password';
  $('clave').type = ver ? 'text' : 'password';
  $('ojo').innerHTML = ic(ver ? 'eye' : 'eyeOff');
  $('clave').focus();
};

// ---------- copiar el texto ----------
let copiarT = null;
$('copiar').onclick = async () => {
  try { await navigator.clipboard.writeText(textoActual); }
  catch { const t = document.createElement('textarea'); t.value = textoActual; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  $('copiar').classList.add('ok'); $('copiar').innerHTML = ic('check') + 'Copiado';
  clearTimeout(copiarT);
  copiarT = setTimeout(() => { $('copiar').classList.remove('ok'); $('copiar').innerHTML = ic('copiar') + 'Copiar'; }, 1400);
};

// ---------- fotos ampliadas (con flechas y teclado) ----------
let zi = 0;
const zoomOn = () => $('zoom').classList.contains('on');
function verZoom() {
  $('zoom').querySelector('img').src = fotosActual[zi];
  $('zCont').textContent = `${zi + 1} / ${fotosActual.length}`;
  const varias = fotosActual.length > 1;
  $('zPrev').hidden = $('zNext').hidden = $('zCont').hidden = !varias;
}
function abrirZoom(i) { zi = i; verZoom(); $('zoom').classList.add('on'); }
function moverZoom(d) { zi = (zi + d + fotosActual.length) % fotosActual.length; verZoom(); }
$('zoom').onclick = (e) => { if (e.target.tagName !== 'IMG' && !e.target.closest('.zb')) $('zoom').classList.remove('on'); };
$('zCerrar').onclick = () => $('zoom').classList.remove('on');
$('zPrev').onclick = () => moverZoom(-1);
$('zNext').onclick = () => moverZoom(1);

$('cerrar').onclick = () => window.close();
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (zoomOn()) $('zoom').classList.remove('on'); else window.close(); return; }
  if (zoomOn() && fotosActual.length > 1) {
    if (e.key === 'ArrowLeft') moverZoom(-1);
    if (e.key === 'ArrowRight') moverZoom(1);
  }
});

abrir('');
