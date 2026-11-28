// Color de tema compartido por el gato, el panel de notas y el lector. El verde es el de siempre.
(() => {
  const TEMAS = {
    verde:    { a: '#cdfb5a', t: '#111111' },
    rosa:     { a: '#ff8ec7', t: '#2b0b1b' },
    rojo:     { a: '#ee3b3b', t: '#ffffff' },
    turquesa: { a: '#2ee6d6', t: '#06312e' }
  };
  function aplicar(id) {
    if (!TEMAS[id]) id = 'verde';
    const r = document.documentElement.style;
    r.setProperty('--acento', TEMAS[id].a);
    r.setProperty('--acento-texto', TEMAS[id].t);
    document.querySelectorAll('.dot').forEach((d) => d.classList.toggle('on', d.dataset.tema === id));
  }
  api.tema().then((id) => {
    aplicar(id);
    setTimeout(() => document.documentElement.classList.add('tema-listo'), 80);   // desde acá los cambios de color se animan
  });
  api.on('tema:changed', aplicar);
})();
