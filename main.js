const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, globalShortcut, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawn } = require('child_process');

// ---------- medidas ----------
const CAT_W = 340;
const CAT_H = Math.round((CAT_W * 1260) / 1140);
const WIN_W = 360;
const MEDIA_H = 16; // espacio abajo para los controles de música (debajo del teclado)
const WIN_H = CAT_H + 170 + MEDIA_H; // + espacio arriba para el globito

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let catWin = null;
let panelWin = null;
let tray = null;
let hook = null;
let cursorTimer = null;

// ---------- skins (los colores están en gato.js; acá solo id y nombre para el menú) ----------
const SKINS = [
  ['negro', 'Negro'], ['negro-azul', 'Negro ojos azules'], ['gris', 'Gris'], ['naranja', 'Naranja'],
  ['atigrado', 'Atigrado'], ['tricolor', 'Gato tricolor'], ['india', 'India'], ['chocolate', 'Chocolate'], ['blanco', 'Blanco'], ['siames', 'Siamés']
];

// ---------- almacenamiento (todo local, en la carpeta de datos del usuario) ----------
const archivoNotas = () => path.join(app.getPath('userData'), 'notas.json');
const archivoConfig = () => path.join(app.getPath('userData'), 'config.json');

function leerJSON(f, def) {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return def; }
}
function escribirJSON(f, data) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(data, null, 2));
}

let config = {};
let notas = [];

const carpetaImgs = () => path.join(app.getPath('userData'), 'imagenes');

// Lo que ven las ventanas: las notas con clave NUNCA salen de acá con su texto ni sus fotos.
function publica(n) {
  return {
    id: n.id, fecha: n.fecha, leida: !!n.leida,
    bloqueada: !!n.salt,
    texto: n.salt ? null : (n.texto || ''),
    fotos: n.salt ? 0 : (n.imgs || []).length,
    recordatorio: n.recordatorio || null,
    pendiente: !!n.recordatorio && !n.avisada
  };
}
const publicas = () => notas.map(publica);
const sinLeerVisibles = () => notas.filter((n) => !n.leida && !(n.recordatorio && !n.avisada));

function guardarNotas() {
  escribirJSON(archivoNotas(), notas);
  const p = publicas();
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('notes:changed', p);
  actualizarTray();
}

// ---------- claves: las notas protegidas se guardan cifradas (AES-256-GCM, clave derivada con scrypt) ----------
const normalizarClave = (c) => String(c || '').trim();
const claveAKey = (clave, salt) => crypto.scryptSync(normalizarClave(clave), salt, 32);
function cifrar(buf, key) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]);
}
function descifrar(buf, key) {
  const d = crypto.createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]);
}
const intentos = new Map(); // id -> { n, hasta }: tras 5 claves malas seguidas espera 30 s

// ---------- fotos ----------
const MAX_FOTOS = 6;
function procesarImagen(du) {
  const txt = String(du || '');
  const i = txt.indexOf(',');
  const cab = /^data:image\/(png|jpe?g|gif|webp|bmp);base64$/i.exec(txt.slice(0, i));
  if (!cab) return null;
  let tipo = cab[1].toLowerCase(); if (tipo === 'jpg') tipo = 'jpeg';
  let buf = Buffer.from(txt.slice(i + 1), 'base64');
  if (!buf.length || buf.length > 25 * 1024 * 1024) return null;
  try { // las fotos grandes se achican a 1600 px de ancho para no llenar el disco
    let img = nativeImage.createFromBuffer(buf);
    if (!img.isEmpty() && img.getSize().width > 1600 && (tipo === 'png' || tipo === 'jpeg')) {
      img = img.resize({ width: 1600, quality: 'best' });
      buf = tipo === 'png' ? img.toPNG() : img.toJPEG(88);
    }
  } catch {}
  return { buf, mime: 'image/' + tipo, ext: tipo === 'jpeg' ? 'jpg' : tipo };
}

// ---------- inicio con Windows ----------
function aplicarInicioAutomatico() {
  app.setLoginItemSettings({
    openAtLogin: !!config.inicioAuto,
    path: process.execPath,
    args: app.isPackaged ? [] : [app.getAppPath()]
  });
}

// ---------- ventanas ----------
// El gato tiene que quedar dentro de algún monitor; si la pantalla cambió desde la última vez
// (monitor desconectado, otra resolución o escala) vuelve a su esquina en vez de quedar fuera de vista.
function posicionPorDefecto() {
  const wa = screen.getPrimaryDisplay().workArea;
  return [wa.x + wa.width - WIN_W - 20, wa.y + wa.height - WIN_H + 8];
}
function visibleEnPantalla(x, y) {
  const cx = x + WIN_W / 2, cy = y + WIN_H / 2;
  return screen.getAllDisplays().some((d) => {
    const a = d.workArea;
    return cx >= a.x && cx <= a.x + a.width && cy >= a.y && cy <= a.y + a.height;
  });
}
function traerGato() {
  if (!catWin || catWin.isDestroyed()) { crearGato(); return; }
  const [w, h] = catWin.getSize();
  if (w !== WIN_W || h !== WIN_H) catWin.setSize(WIN_W, WIN_H);
  const [x, y] = catWin.getPosition();
  if (!visibleEnPantalla(x, y)) { const p = posicionPorDefecto(); catWin.setPosition(p[0], p[1]); }
  if (!catWin.isVisible()) catWin.showInactive();
}

function crearGato() {
  let [x, y] = posicionPorDefecto();
  if (typeof config.x === 'number' && typeof config.y === 'number' && visibleEnPantalla(config.x, config.y)) {
    x = config.x; y = config.y;
  }

  catWin = new BrowserWindow({
    width: WIN_W, height: WIN_H, x, y,
    frame: false, transparent: true, hasShadow: false,
    alwaysOnTop: true, skipTaskbar: true, resizable: false,
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  catWin.setAlwaysOnTop(true, 'screen-saver');
  // Con ciertas escalas de pantalla de Windows una ventana transparente puede salir más grande de lo pedido:
  // se fija el tamaño exacto para que los botones queden pegados al gato.
  catWin.setMinimumSize(WIN_W, WIN_H);
  catWin.setMaximumSize(WIN_W, WIN_H);
  catWin.setIgnoreMouseEvents(true, { forward: true });
  catWin.loadFile('index.html');
  catWin.once('ready-to-show', () => { catWin.setBounds({ x, y, width: WIN_W, height: WIN_H }); catWin.showInactive(); });
  catWin.on('closed', () => { catWin = null; });
}

function abrirPanel(nueva) {
  if (panelWin && !panelWin.isDestroyed()) {
    panelWin.show(); panelWin.focus();
    if (nueva) panelWin.webContents.send('panel:focus');
    return;
  }
  panelWin = new BrowserWindow({
    width: 440, height: 660, title: 'Notas', autoHideMenuBar: true,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  panelWin.loadFile('notas.html', { hash: nueva ? 'nueva' : '' });
  panelWin.on('closed', () => { panelWin = null; });
}

// Ventana cómoda para leer una nota (larga, con fotos, con clave o por alarma)
const lectores = new Map(); // id de nota -> ventana
function abrirLector(id, alarma) {
  const previa = lectores.get(id);
  if (previa && !previa.isDestroyed()) {
    previa.show(); previa.focus();
    if (alarma) previa.webContents.send('lector:alarma');
    return;
  }
  const w = new BrowserWindow({
    width: 620, height: 700, minWidth: 380, minHeight: 360, title: 'Nota', autoHideMenuBar: true,
    backgroundColor: '#17171c', icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, autoplayPolicy: 'no-user-gesture-required' }
  });
  lectores.set(id, w);
  w.loadFile('lector.html', { query: { id, alarma: alarma ? '1' : '' } });
  w.on('closed', () => lectores.delete(id));
  if (alarma) { // que aparezca por encima de todo aunque haya otra cosa abierta
    w.setAlwaysOnTop(true, 'screen-saver');
    w.flashFrame(true);
    setTimeout(() => { if (!w.isDestroyed()) w.setAlwaysOnTop(false); }, 5000);
  }
}

// ---------- recordatorios: se comparan con la hora de la PC ----------
function revisarRecordatorios() {
  const ahora = Date.now();
  for (const n of notas) {
    if (n.recordatorio && !n.avisada && new Date(n.recordatorio).getTime() <= ahora) {
      n.avisada = true;
      guardarNotas();
      abrirLector(n.id, true);
    }
  }
}

// ---------- bandeja del sistema ----------

// ---------- actualizaciones desde GitHub (electron-updater) ----------
// Solo funcionan en la versión instalada (npm run dist). Busca al abrir y cada 3 minutos, baja la nueva versión en segundo plano
// y la instala sola al cerrar la app; también se puede instalar al momento desde la bandeja.
const REVISAR_CADA_MS = 3 * 60 * 1000;   // cada cuánto busca versiones nuevas en GitHub (3 min)
let autoUpdater = null;
let versionNueva = null;      // versión ya descargada, lista para instalar
let busquedaManual = false;
function iniciarActualizaciones() {
  if (!app.isPackaged) return;
  try { ({ autoUpdater } = require('electron-updater')); } catch (e) { console.error('electron-updater no disponible:', e.message); return; }
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', (info) => {
    versionNueva = info.version; actualizarTray();
    avisarActualizacion({ version: info.version });
    if (busquedaManual) { busquedaManual = false; dialog.showMessageBox({ type: 'info', message: `Versión ${info.version} lista`, detail: 'Se instala sola al cerrar el programa, o ahora desde la bandeja: "Reiniciar para actualizar".' }); }
  });
  autoUpdater.on('update-not-available', () => {
    if (busquedaManual) { busquedaManual = false; dialog.showMessageBox({ type: 'info', message: 'Ya tenés la última versión', detail: `Versión ${app.getVersion()}` }); }
  });
  autoUpdater.on('error', (e) => {
    console.error('Actualizaciones:', e && e.message);
    if (busquedaManual) { busquedaManual = false; dialog.showMessageBox({ type: 'warning', message: 'No se pudo buscar actualizaciones', detail: 'Revisá tu conexión a internet e intentá de nuevo.' }); }
  });
  const buscar = () => autoUpdater.checkForUpdates().catch(() => {});
  setTimeout(buscar, 20000);
  setInterval(buscar, REVISAR_CADA_MS);
}
// cartelito al lado del gato: "Hay una nueva actualización" + botón Actualizar (d = { version, prueba? })
function avisarActualizacion(d) { if (catWin && !catWin.isDestroyed()) catWin.webContents.send('update:estado', d); }
ipcMain.on('update:install', () => { if (autoUpdater && versionNueva) autoUpdater.quitAndInstall(false, true); });
function buscarActualizacion() {
  if (!autoUpdater) { dialog.showMessageBox({ type: 'info', message: 'Las actualizaciones solo funcionan en la versión instalada.' }); return; }
  busquedaManual = true;
  autoUpdater.checkForUpdates().catch(() => {});
}

function actualizarTray() {
  if (!tray) return;
  const sinLeer = sinLeerVisibles().length;
  tray.setToolTip(sinLeer ? `Gato Notas · ${sinLeer} sin leer` : 'Gato Notas');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Dejar una nota…', click: () => abrirPanel(true) },
    { label: 'Traer al gato (si no se ve)', click: () => traerGato() },
    {
      label: '😸 Probar travesuras',
      submenu: [
        ['🥛 Tomar leche', 'leche'], ['🥱 Bostezar', 'bostezo'], ['🙆 Estirarse', 'estirar'],
        ['🐾 Rascarse la oreja', 'rascar'], ['👅 Lamerse la patita', 'lamer'], ['🧼 Lavarse la carita', 'limpiar'],
        ['🔴 Jugar con la pelota', 'pelota'], ['📦 Esconderse en la caja', 'caja']
      ].map(([label, id]) => ({ label, click: () => { if (catWin && !catWin.isDestroyed()) catWin.webContents.send(id === 'leche' ? 'leche' : 'trav', id); } }))
    },
    { label: sinLeer ? `Ver notas (${sinLeer} sin leer)` : 'Ver notas', click: () => abrirPanel(false) },
    { type: 'separator' },
    {
      label: 'Iniciar con Windows', type: 'checkbox', checked: !!config.inicioAuto,
      click: (item) => { config.inicioAuto = item.checked; escribirJSON(archivoConfig(), config); aplicarInicioAutomatico(); }
    },
    {
      label: 'Modo privado (letras al azar) · Ctrl+Alt+P', type: 'checkbox', checked: !!config.privado,
      click: (item) => ponerPrivado(item.checked)
    },
    {
      label: 'Skin del gato',
      submenu: SKINS.map(([id, nombre]) => ({ label: nombre, type: 'radio', checked: (config.skin || 'negro') === id, click: () => ponerSkin(id) }))
    },
    {
      label: 'Gorrito del gato',
      submenu: GORROS.map(([id, nombre]) => ({ label: nombre, type: 'radio', checked: (config.gorro || 'auto') === id, click: () => ponerAjuste('gorro', id) }))
    },
    {
      label: config.cumple ? `Mi cumpleaños: ${config.cumple.split('-')[1]}/${config.cumple.split('-')[0]}` : 'Mi cumpleaños (para el gorro de fiesta)',
      submenu: [
        { label: 'Sin fecha', type: 'radio', checked: !config.cumple, click: () => ponerAjuste('cumple', '') },
        { type: 'separator' },
        ...MESES.map((mes, m) => ({
          label: mes, submenu: Array.from({ length: DIAS_MES[m] }, (_, d) => {
            const v = String(m + 1).padStart(2, '0') + '-' + String(d + 1).padStart(2, '0');
            return { label: String(d + 1), type: 'radio', checked: config.cumple === v, click: () => ponerAjuste('cumple', v) };
          })
        }))
      ]
    },
    {
      label: 'Contorno del gato', type: 'checkbox', checked: config.contorno !== false,
      click: (item) => ponerAjuste('contorno', item.checked)
    },
    {
      label: 'Sombras del gato', type: 'checkbox', checked: config.sombras !== false,
      click: (item) => ponerAjuste('sombras', item.checked)
    },
    {
      label: 'Sonidos del gato (ronroneo)', type: 'checkbox', checked: config.sonido !== false,
      click: (item) => ponerAjuste('sonido', item.checked)
    },
    {
      label: 'Color del tema',
      submenu: TEMAS.map(([id, nombre]) => ({ label: nombre, type: 'radio', checked: (config.tema || 'verde') === id, click: () => ponerTema(id) }))
    },
    {
      label: 'Controles de música (YouTube, Spotify…)', type: 'checkbox', checked: config.media !== false,
      click: (item) => ponerMedia(item.checked)
    },
    {
      label: 'Mostrar / ocultar gato',
      click: () => { if (!catWin) return; catWin.isVisible() ? catWin.hide() : catWin.showInactive(); }
    },
    { type: 'separator' },
    versionNueva
      ? { label: `⬆ Reiniciar para actualizar (v${versionNueva})`, click: () => autoUpdater.quitAndInstall(false, true) }
      : { label: 'Buscar actualizaciones', click: () => buscarActualizacion() },
    { label: `Versión ${app.getVersion()}`, enabled: false },
    { type: 'separator' },
    { label: 'Salir', click: () => app.quit() }
  ]));
}

function crearTray() {
  const img = nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png')).resize({ width: 16, height: 16 });
  tray = new Tray(img);
  tray.on('click', () => abrirPanel(false));
  actualizarTray();
}

// ---------- teclado y mouse globales ----------
// La tecla se usa solo para dibujar la teclita que vuela y se descarta enseguida:
// nunca se guarda en disco, nunca se registra y nunca sale de la PC.
const ESPECIALES = { Space: '␣', Enter: '↵', Backspace: '⌫', Tab: '⇥', Escape: 'Esc' };
// teclado numérico: sin esto las teclas del numpad llegaban al gato sin etiqueta y no se veía el número
for (let i = 0; i <= 9; i++) ESPECIALES['Numpad' + i] = String(i);
Object.assign(ESPECIALES, { NumpadMultiply: '*', NumpadAdd: '+', NumpadSubtract: '-', NumpadDecimal: '.', NumpadDivide: '/', NumpadEnter: '↵' });
const AZAR = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function ponerPrivado(v) {
  config.privado = !!v;
  escribirJSON(archivoConfig(), config);
  if (catWin && !catWin.isDestroyed()) catWin.webContents.send('privado', config.privado);
  actualizarTray();
}

function ponerSkin(id) {
  if (!SKINS.some(([i]) => i === id)) id = 'negro';
  config.skin = id;
  escribirJSON(archivoConfig(), config);
  if (catWin && !catWin.isDestroyed()) catWin.webContents.send('skin', id);
  actualizarTray();
}

// ---------- ajustes del gato: gorrito, cumpleaños y sonido ----------
const GORROS = [['auto', 'Automático (según la hora y la fecha)'], ['ninguno', 'Sin gorrito'], ['noche', '🌙 De dormir'], ['fiesta', '🎉 De fiesta'], ['navidad', '🎄 De Navidad']];
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const ajustesGato = () => ({ gorro: config.gorro || 'auto', cumple: config.cumple || '', sonido: config.sonido !== false, contorno: config.contorno !== false, sombras: config.sombras !== false });
function enviarAjustes() { if (catWin && !catWin.isDestroyed()) catWin.webContents.send('ajustes', ajustesGato()); }
function ponerAjuste(k, v) {
  config[k] = v;
  escribirJSON(archivoConfig(), config);
  enviarAjustes();
  actualizarTray();
}

const TEMAS = [['verde', 'Verde'], ['rosa', 'Rosa'], ['rojo', 'Rojo'], ['turquesa', 'Turquesa']];   // los colores están en tema.js
function ponerTema(id) {
  if (!TEMAS.some(([i]) => i === id)) id = 'verde';
  config.tema = id;
  escribirJSON(archivoConfig(), config);
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('tema:changed', id);
  actualizarTray();
}

// ---------- controles de música ----------
// Un PowerShell chico (media.ps1) pregunta a Windows qué se está reproduciendo (YouTube en Chrome/Edge, Spotify, etc.)
// y manda play / siguiente / anterior / volumen. Solo se usa el título para mostrarlo en el gato; no sale de la PC.
let media = null;
let mediaEstado = { estado: 'none' };
let mediaReintentos = 0;
function enviarMedia(est) {
  mediaEstado = est;
  if (catWin && !catWin.isDestroyed()) catWin.webContents.send('media:estado', est);
}
function iniciarMedia() {
  if (process.platform !== 'win32' || media) return;
  try {
    const script = fs.readFileSync(path.join(__dirname, 'media.ps1'), 'utf8');
    const ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    media = ps;
    let buf = '';
    ps.stdout.setEncoding('utf8');
    ps.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const linea = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!linea) continue;
        try { enviarMedia(JSON.parse(linea)); mediaReintentos = 0; } catch {}
      }
    });
    ps.stdin.on('error', () => {});
    ps.on('error', () => { if (media === ps) media = null; });
    ps.on('exit', () => {
      if (media !== ps) return;          // lo cerramos nosotros
      media = null; enviarMedia({ estado: 'none' });
      if (config.media !== false && ++mediaReintentos <= 3) setTimeout(iniciarMedia, 5000);
    });
  } catch (e) { media = null; }
}
function detenerMedia() {
  const ps = media; media = null;
  try { ps && ps.kill(); } catch {}
  enviarMedia({ estado: 'none' });
}
function ponerMedia(v) {
  config.media = !!v;
  escribirJSON(archivoConfig(), config);
  if (v) { mediaReintentos = 0; iniciarMedia(); } else detenerMedia();
  actualizarTray();
}
const COMANDOS_MEDIA = ['playpause', 'next', 'prev', 'volup', 'voldown', 'mute'];
ipcMain.handle('tema:get', () => config.tema || 'verde');
ipcMain.on('tema:set', (_e, id) => ponerTema(id));
ipcMain.handle('media:get', () => mediaEstado);
ipcMain.on('media:cmd', (_e, c) => {
  if (COMANDOS_MEDIA.includes(c) && media && media.stdin.writable) media.stdin.write(c + '\n');
});

function iniciarHooks() {
  try {
    const { uIOhook, UiohookKey } = require('uiohook-napi');
    hook = uIOhook;
    const etiquetas = {};
    for (const [nombre, codigo] of Object.entries(UiohookKey)) {
      if (typeof codigo !== 'number') continue;
      if (nombre.length === 1) etiquetas[codigo] = nombre.toUpperCase();
      else if (ESPECIALES[nombre]) etiquetas[codigo] = ESPECIALES[nombre];
    }
    const enviar = (c, d) => { if (catWin && !catWin.isDestroyed()) catWin.webContents.send(c, d); };
    const abajo = new Set(); // solo para ignorar el auto-repetir mientras una tecla está apretada
    uIOhook.on('keydown', (ev) => {
      if (abajo.has(ev.keycode)) return;
      abajo.add(ev.keycode);
      let etiqueta = etiquetas[ev.keycode] || null;
      if (etiqueta && config.privado) etiqueta = AZAR[Math.floor(Math.random() * AZAR.length)];
      enviar('key', etiqueta);
    });
    uIOhook.on('keyup', (ev) => abajo.delete(ev.keycode));
    uIOhook.on('mousedown', () => enviar('click'));
    uIOhook.on('wheel', () => enviar('wheel'));
    uIOhook.start();
  } catch (e) {
    console.error('No se pudo iniciar el escucha de teclado/mouse:', e.message);
  }

  cursorTimer = setInterval(() => {
    if (!catWin || catWin.isDestroyed()) return;
    const p = screen.getCursorScreenPoint();
    const b = catWin.getBounds();
    catWin.webContents.send('cursor', { x: p.x - b.x, y: p.y - b.y });
  }, 33);
}

// ---------- IPC ----------
ipcMain.handle('notes:list', () => publicas());
ipcMain.handle('notes:add', (_e, d) => {
  const texto = String(d && d.texto || '').trim().slice(0, 20000);
  const fotos = Array.isArray(d && d.fotos) ? d.fotos.slice(0, MAX_FOTOS) : [];
  if (!texto && !fotos.length) return publicas();
  const clave = normalizarClave(d && d.clave);
  let recordatorio = null;
  if (d && d.recordatorio) { const t = new Date(d.recordatorio); if (!isNaN(t)) recordatorio = t.toISOString(); }

  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const nota = { id, texto, fecha: new Date().toISOString(), leida: false, imgs: [], recordatorio, avisada: false };
  let key = null;
  if (clave) {
    const salt = crypto.randomBytes(16);
    key = claveAKey(clave, salt);
    nota.salt = salt.toString('base64');
    nota.enc = cifrar(Buffer.from(texto, 'utf8'), key).toString('base64');
    nota.texto = null; // el texto en claro no se guarda
  }
  try { fs.mkdirSync(carpetaImgs(), { recursive: true }); } catch {}
  fotos.forEach((du, i) => {
    const img = procesarImagen(du);
    if (!img) return;
    const f = `${id}_${i}.${img.ext}${key ? '.bin' : ''}`;
    try {
      fs.writeFileSync(path.join(carpetaImgs(), f), key ? cifrar(img.buf, key) : img.buf);
      nota.imgs.push({ f, m: img.mime });
    } catch (e) { console.error('No se pudo guardar la foto:', e.message); }
  });
  notas.push(nota);
  guardarNotas();
  return publicas();
});
// Abre una nota para leerla. Si tiene clave, hay que mandarla; si no coincide no se entrega nada.
ipcMain.handle('notes:open', (_e, id, claveIngresada) => {
  const n = notas.find((x) => x.id === id);
  if (!n) return { ok: false, error: 'no-existe' };
  let texto = n.texto || '';
  let key = null;
  if (n.salt) {
    const clave = normalizarClave(claveIngresada);
    if (!clave) return { ok: false, error: 'bloqueada' };
    const est = intentos.get(id) || { n: 0, hasta: 0 };
    if (Date.now() < est.hasta) return { ok: false, error: 'espera', segundos: Math.ceil((est.hasta - Date.now()) / 1000) };
    try {
      key = claveAKey(clave, Buffer.from(n.salt, 'base64'));
      texto = descifrar(Buffer.from(n.enc, 'base64'), key).toString('utf8');
      intentos.delete(id);
    } catch {
      est.n += 1;
      if (est.n >= 5) { est.n = 0; est.hasta = Date.now() + 30000; }
      intentos.set(id, est);
      return { ok: false, error: 'clave' };
    }
  }
  const fotos = [];
  for (const im of n.imgs || []) {
    try {
      let b = fs.readFileSync(path.join(carpetaImgs(), im.f));
      if (key) b = descifrar(b, key);
      fotos.push(`data:${im.m};base64,${b.toString('base64')}`);
    } catch {}
  }
  if (!n.leida) { n.leida = true; guardarNotas(); } // abrirla = leerla
  return { ok: true, nota: { id: n.id, texto, fotos, fecha: n.fecha, recordatorio: n.recordatorio || null } };
});
ipcMain.handle('notes:mark', (_e, id, leida) => {
  const n = notas.find((x) => x.id === id);
  if (n) { n.leida = !!leida; guardarNotas(); }
  return publicas();
});
ipcMain.handle('notes:unalarm', (_e, id) => {
  const n = notas.find((x) => x.id === id);
  if (n) { n.recordatorio = null; n.avisada = true; guardarNotas(); }
  return publicas();
});
ipcMain.handle('notes:delete', (_e, id) => {
  const n = notas.find((x) => x.id === id);
  if (n) for (const im of n.imgs || []) { try { fs.unlinkSync(path.join(carpetaImgs(), im.f)); } catch {} }
  notas = notas.filter((x) => x.id !== id);
  const l = lectores.get(id); if (l && !l.isDestroyed()) l.close();
  guardarNotas();
  return publicas();
});
ipcMain.handle('fotos:pick', async (e) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  const r = await dialog.showOpenDialog(w, {
    title: 'Adjuntar fotos', properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] }]
  });
  if (r.canceled) return [];
  const out = [];
  for (const f of r.filePaths.slice(0, MAX_FOTOS)) {
    try {
      if (fs.statSync(f).size > 25 * 1024 * 1024) continue;
      const ext = path.extname(f).slice(1).toLowerCase().replace('jpg', 'jpeg');
      const img = procesarImagen(`data:image/${ext};base64,` + fs.readFileSync(f).toString('base64'));
      if (img) out.push(`data:${img.mime};base64,` + img.buf.toString('base64'));
    } catch {}
  }
  return out;
});
ipcMain.on('lector:open', (_e, id) => abrirLector(id, false));
ipcMain.on('skin:next', () => {
  const i = SKINS.findIndex(([id]) => id === (config.skin || 'negro'));
  ponerSkin(SKINS[(i + 1) % SKINS.length][0]);
});
ipcMain.on('panel:open', (_e, nueva) => abrirPanel(nueva));
ipcMain.on('cat:interactive', (_e, v) => {
  if (catWin && !catWin.isDestroyed()) catWin.setIgnoreMouseEvents(!v, { forward: true });
});
ipcMain.on('cat:focus', (_e, v) => {
  if (!catWin || catWin.isDestroyed()) return;
  if (v) { if (!catWin.isFocused()) catWin.focus(); } else if (catWin.isFocused()) catWin.blur();
});
ipcMain.handle('cat:pos', () => (catWin ? catWin.getPosition() : [0, 0]));
// Se mueve con setBounds (posición Y tamaño fijos): con setPosition, en pantallas con escala fraccionaria (125 %, 150 %),
// Windows redondea y la ventana va creciendo un poco en cada movimiento mientras se arrastra.
ipcMain.on('cat:move', (_e, x, y) => { if (catWin) catWin.setBounds({ x: Math.round(x), y: Math.round(y), width: WIN_W, height: WIN_H }); });
ipcMain.on('cat:drop', () => {
  if (!catWin) return;
  const [px, py] = catWin.getPosition();
  catWin.setBounds({ x: px, y: py, width: WIN_W, height: WIN_H });
  [config.x, config.y] = [px, py];
  escribirJSON(archivoConfig(), config);
});

// ---------- arranque ----------
app.on('second-instance', () => { traerGato(); abrirPanel(false); });   // abrir la app otra vez también trae al gato de vuelta
app.on('window-all-closed', (e) => e.preventDefault()); // sigue vivo en la bandeja

app.whenReady().then(() => {
  config = leerJSON(archivoConfig(), {});
  if (config.inicioAuto === undefined) { config.inicioAuto = true; escribirJSON(archivoConfig(), config); }
  notas = leerJSON(archivoNotas(), []);
  for (const n of notas) { // notas de versiones anteriores
    if (!Array.isArray(n.imgs)) n.imgs = [];
    if (n.recordatorio === undefined) { n.recordatorio = null; n.avisada = true; }
  }
  aplicarInicioAutomatico();
  crearGato();
  for (const ev of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(ev, () => setTimeout(() => { if (catWin && !catWin.isDestroyed()) traerGato(); }, 1500));
  crearTray();
  iniciarActualizaciones();
  iniciarHooks();
  if (config.media !== false) iniciarMedia();
  setInterval(revisarRecordatorios, 3000);
  setTimeout(revisarRecordatorios, 2500);
  globalShortcut.register('Control+Alt+P', () => ponerPrivado(!config.privado));
  catWin.webContents.once('did-finish-load', () => { catWin.webContents.send('privado', !!config.privado); catWin.webContents.send('skin', config.skin || 'negro'); enviarAjustes(); if (versionNueva) avisarActualizacion({ version: versionNueva }); });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  try { media && media.kill(); } catch {}
  clearInterval(cursorTimer);
  try { hook && hook.stop(); } catch {}
});
