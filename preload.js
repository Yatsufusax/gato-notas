const { contextBridge, ipcRenderer } = require('electron');

const CANALES = ['cursor', 'key', 'click', 'wheel', 'notes:changed', 'panel:focus', 'privado', 'skin', 'lector:alarma', 'tema:changed', 'media:estado', 'leche', 'trav', 'ajustes', 'update:estado', 'guia'];

contextBridge.exposeInMainWorld('api', {
  notas: () => ipcRenderer.invoke('notes:list'),
  // datos = { texto, clave?, fotos?: [dataURL], recordatorio?: fecha ISO }
  agregar: (datos) => ipcRenderer.invoke('notes:add', datos),
  abrirNota: (id, clave) => ipcRenderer.invoke('notes:open', id, clave),
  marcar: (id, leida) => ipcRenderer.invoke('notes:mark', id, leida),
  quitarAlarma: (id) => ipcRenderer.invoke('notes:unalarm', id),
  borrar: (id) => ipcRenderer.invoke('notes:delete', id),
  elegirFotos: () => ipcRenderer.invoke('fotos:pick'),
  abrirLector: (id) => ipcRenderer.send('lector:open', id),
  tema: () => ipcRenderer.invoke('tema:get'),
  ponerTema: (id) => ipcRenderer.send('tema:set', id),
  media: () => ipcRenderer.invoke('media:get'),
  mediaCmd: (c) => ipcRenderer.send('media:cmd', c),
  buscarMusica: (q) => ipcRenderer.invoke('musica:buscar', q),        // → { ok, items: [{ id, titulo, artista, dur }] }
  reproducirMusica: (id) => ipcRenderer.send('musica:play', id),
  volumenMusica: (v) => ipcRenderer.send('musica:vol', v),
  ponerCollar: (id) => ipcRenderer.send('collar:set', id),             // id de collares.js
  guiaVista: () => ipcRenderer.send('guia:vista'),                      // la guía de novedades ya se vio en esta versión                // 0..1, para la música que suena dentro del gato
  buscarNavegador: (q) => ipcRenderer.send('media:buscar', q),         // plan B: abre YouTube Music en el navegador
  abrirPanel: (nueva) => ipcRenderer.send('panel:open', !!nueva),
  interactivo: (v) => ipcRenderer.send('cat:interactive', !!v),
  enfocar: (v) => ipcRenderer.send('cat:focus', !!v),   // true: la ventana del gato toma el foco del teclado (campo de tareas) · false: lo suelta
  posicion: () => ipcRenderer.invoke('cat:pos'),
  mover: (x, y) => ipcRenderer.send('cat:move', x, y),
  soltar: () => ipcRenderer.send('cat:drop'),
  actualizar: () => ipcRenderer.send('update:install'),   // instala la versión ya descargada y reinicia
  siguienteSkin: () => ipcRenderer.send('skin:next'),
  on: (canal, fn) => {
    if (CANALES.includes(canal)) ipcRenderer.on(canal, (_e, d) => fn(d));
  }
});
