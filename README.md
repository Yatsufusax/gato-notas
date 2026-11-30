# Gato Notas

Gato de escritorio para Windows hecho con las piezas de tu propio gato. Teclea con vos, te mira, se deja acariciar,
se duerme si no usás la PC y deja notas para la siguiente persona. Arranca solo con Windows y muestra las notas sin leer.

## Probar
    npm install
    npm start

## Instalador de Windows (.exe)
    npm run dist
El instalador queda en la carpeta `dist/`.

## Qué hace
- Los ojos y la cabeza siguen al cursor (pupilas verticales que se achican y se agrandan según la distancia).
- Cuando movés el mouse, el cuerpo se inclina hacia el mouse y el brazo izquierdo se estira hasta él; el clic y la rueda lo hacen "apretar".
- Al teclear usa las dos patas: cada tecla la pisa la pata del lado que le toca, en el lugar de la tecla (letras a la izquierda → pata izquierda, a la derecha → pata derecha). Si el mouse está en uso, tecleá con la derecha mientras la izquierda sigue en el mouse. Salen teclitas volando con la letra.
- Mantené apretado el clic sobre la cabeza para acariciarlo (ojos cerrados y le salen corazoncitos).
- Sin usar la PC por 1 minuto se duerme (Zs): la cabeza baja y se ladea, los ojos quedan entrecerrados, los bigotes caen y la cola se apoya abajo con la punta enroscada. Al tocar algo se despierta (la transición es suave).
- Tras ~30 segundos sin usar la PC (antes de dormirse) alza la patita del lado del teclado (la derecha), cierra los ojos contento, ladea la cabeza y se lame la patita unas 6 veces; después la apoya de nuevo en su lugar. Cualquier movimiento, tecla o clic lo corta. Vuelve a hacerlo cada vez que quede inactivo otros ~30 s.
- **Aviso discreto**: el gato no muestra el texto de las notas. Sobre su cabeza aparece "Tienes X notas para leer" con **Abrir** (abre el panel) y **Entendido**. Si tocás Entendido, el cartel se va y queda un globito verde con el número de notas pendientes (tipo WhatsApp); al tocarlo abre el panel. Si llega otra nota nueva, vuelve a salir el cartel.
- **Clave por nota** (🔒): solo quien sepa la clave puede abrirla. La nota se guarda cifrada (AES-256) y el panel no muestra su texto. Tras 5 claves malas seguidas espera 30 s. Si la clave se olvida, la nota no se puede recuperar.
- **Fotos** (📎): botón o pegar con Ctrl+V (hasta 6 por nota; se achican a 1600 px). Se guardan en `%APPDATA%\Gato Notas\imagenes\` (cifradas si la nota tiene clave).
- **Lector cómodo**: el botón **Abrir** de cada nota la muestra en una ventana grande con letra cómoda y fotos ampliables. Al abrirla se marca como leída.
- **Alarma** (⏰): se programa una fecha y hora (hora de la PC); a esa hora la nota se abre sola, por encima de todo, con un pitido repetido (botón Silenciar; se calla sola a los 90 s). Una nota con alarma futura no cuenta en el globito hasta que llega la hora. Si la PC estaba apagada, salta al prender.
- **Color del tema**: verde (el de siempre), rosa, rojo o turquesa. Se elige con los puntitos de colores arriba a la derecha del panel de notas, o desde la bandeja (Color del tema). Cambia el panel, el lector y los botones del gato. El skin del gato es aparte.
- **Mini reproductor con buscador**: la lupa (o el botón 🎵 Música que sale al pasar el cursor por el gato) abre un buscador; escribís una canción o artista, Enter, y aparecen los resultados ahí mismo. Al elegir uno suena dentro del gato (una ventana oculta de YouTube Music) y debajo del teclado, del ancho justo entre el mouse y el teclado, queda una barrita estilo Windows: portada (minifoto) a la izquierda; a la derecha título (que se desliza si es largo), artista y los botones anterior, play/pausa, siguiente, volumen y lupa; y una línea de progreso abajo. La portada y el deslizador de volumen son de la música que suena dentro del gato; con otra app (Spotify, YouTube en el navegador…) el botón de volumen silencia/activa el sonido de Windows y no hay portada. Si ya tenés algo sonando en otra app (Spotify, YouTube en Chrome/Edge…), la barrita también lo controla vía Windows (`media.ps1`). En pausa más de 60 s se oculta, y más de 5 min cierra la ventana oculta. Sin cuenta, YouTube puede intercalar anuncios: el gato corta las peticiones a servidores de publicidad y salta/silencia los que igual aparezcan (no es infalible). Si la música se corta sola, el gato intenta reanudarla, y deja un registro de lo que pasó en `%APPDATA%\Gato Notas\musica.log`. La búsqueda usa la web de YouTube Music (no una API oficial): si deja de funcionar, el gato ofrece abrir la búsqueda en el navegador. Se apaga desde la bandeja (Controles de música).
- **Collares**: el botón 🧣 Collar (sale al pasar el cursor por el gato) abre una cuadrícula con 8 diseños dibujados por código —cascabel clásico, plaquita turquesa, corazón, lazo, pañuelo, perlas, cadena dorada y punk—; se aplica al instante, se guarda y también se elige desde la bandeja → Collar del gato. Cada diseño está en `collares.js` (para agregar uno nuevo: sumalo a `LISTA` y a la lista `COLLARES` de `main.js`).
- **Guía de novedades**: la primera vez que se abre una versión nueva aparece una guía paso a paso que pide probar las novedades tocándolas (el buscador de música, los collares). Se vuelve a ver desde la bandeja → «Ver novedades de esta versión». Para la próxima versión se cambia el contenido de `PASOS` en `gato.js` (se muestra una vez por cada versión de `package.json`).
- **Tomar leche**: cuando el gato lleva ~30 s sin que toques nada, a veces (la mitad de las veces) en vez de lamerse la patita guarda el teclado, trae un platito de leche, lo sujeta con las patitas, toma con los ojos cerrados (la leche va bajando) y después devuelve el plato y el teclado. Cualquier movimiento lo corta. Para verlo cuando quieras: bandeja → **🥛 Darle leche al gato**. Se ajusta con `LECHE` en `gato.js` (`prob` = chance de elegir leche en vez de lamerse, `lamidas`, `periodo`).
- **Más travesuras en reposo**: además de lamerse la patita y tomar leche, ahora también **bosteza**, **se estira** (patitas al cielo, temblando) y **se rasca la oreja** (la oreja se sacude con cada rascada). Elige una al azar sin repetir la anterior y, si seguís sin tocar nada, hace otra a los 7–12 s hasta que se duerme. Se ajusta con `TRAV` en `gato.js` (`pesos` = chance de cada una, `entre` = pausa entre travesuras, `dur` = duración). Para verlas cuando quieras: bandeja → **😸 Probar travesuras**.
- **Bigote de leche**: al tomar leche se le va manchando la carita (bigotito blanco y gotitas). Cuando termina se **lame los costados de la boca y se lava con la patita**. Si lo interrumpís, queda manchado hasta la próxima vez que se quede quieto (ahí se lava primero); si nadie lo limpia, se seca solo a los 3 minutos. La lengua ahora baja *dentro* de la leche (antes quedaba detrás del plato).
- **Ronroneo**: mientras lo acariciás (después de ~0,4 s) suena un ronroneo bajito, con vibración suave en la cabeza y los corazones de siempre. Se apaga desde la bandeja (**Sonidos del gato**). Volumen y velocidad en `RONRONEO` de `gato.js` (`vol`, `hz`). Es sonido sintetizado: no usa archivos ni internet.
- **Gorritos según la hora y la fecha** (bandeja → **Gorrito del gato**): de 22 a 6 h gorro de dormir azul con estrellitas · del 18 al 26 de diciembre gorro de Navidad con nieve · el 31/12, el 1/1 y **tu cumpleaños** gorro de fiesta con papelitos. El cumpleaños se elige en la bandeja → **Mi cumpleaños**. También podés forzar uno o apagarlo.
- **Auriculares**: cuando aparecen los controles de música, el gatito se pone unos auriculares blancos (tipo earbuds) en las orejitas, con el cable bajando por el costado de la cabeza y escondiéndose detrás del cuerpo. Mueve la cabecita al ritmo y salen notitas musicales. Al desactivarse la música, desaparecen. Si preferís un casco (vincha entre las orejas), cambiá `AURICULARES` a `'casco'` en `gato.js`.
- **Botón ＋ (probar animaciones)**: pegado a la esquina derecha del teclado. Abre un menú compacto (arriba del gato, sin taparlo) con todas las animaciones: travesuras (leche, lavarse la carita, lamerse, bostezar, estirarse, rascarse), estados (dormir, caricia con ronroneo, auriculares sí/no) y gorritos de prueba. Mientras el menú está abierto, y durante lo que se lanza desde ahí, el gato ignora el mouse (ni la patita lo sigue ni los ojos lo miran), así se ve completo. Se cierra al elegir algo, con Esc o al hacer clic afuera.
- Arrastrá al gato desde el cuerpo para moverlo. Pasá el mouse por encima del gato para ver "＋ Nota", "Notas" y "Skin": se esconden solos a los 10 s (`TOOLS_MS` en `gato.js`).
- Ícono en la bandeja: dejar nota, ver notas, "Iniciar con Windows", modo privado, ocultar gato, salir.

## Diseño del panel de notas y del lector
Los dos usan la hoja de estilo compartida `estilo.css`, que toma todos los colores de `--acento` y `--acento-texto` (los pone `tema.js`): al elegir verde, rosa, rojo o turquesa, el panel y el lector cambian de color con una transición suave.
- **Panel (`notas.html` / `notas.js`)**: tarjeta para escribir que crece sola, con chips animados de **Foto**, **Clave** y **Alarma** que se despliegan. Fotos con miniaturas (botón, Ctrl+V o **arrastrar y soltar**, hasta 6). La clave se puede mostrar/ocultar. La alarma tiene atajos (en 1 hora, hoy 20:00, mañana 9:00, en 1 semana). Debajo del botón se resume cómo la va a ver quien llegue. **Ctrl+Enter** deja la nota.
- **Lista**: filtros (Todas / Sin leer / Con alarma / Con clave) con contadores, tarjetas clicables con estado (punto que late si está sin leer, cuenta regresiva en las alarmas), notas con clave con texto difuminado (nunca se muestra su contenido), y borrado en dos pasos.
- **Lector (`lector.html` / `lector.js`)**: hoja con la nota, candado animado que se sacude si la clave es mala y se abre si es correcta, banner de alarma con campana, fotos ampliables con flechas (← →) y Esc, botones **Copiar** y **A− / A+** (el tamaño de letra se recuerda).

## Actualizaciones automáticas por GitHub
El programa instalado busca versiones nuevas en los *Releases* de tu repositorio de GitHub (al abrir y cada 3 minutos), las baja en segundo plano y las instala solas al cerrarlo. Cuando una versión ya está lista, arriba del gato aparece un cartel **"Hay una nueva actualización"** con los botones **Actualizar** (instala y reinicia) y **Luego**. También desde la bandeja: **Buscar actualizaciones** y, cuando ya bajó una, **Reiniciar para actualizar**.

**Configuración (una sola vez)**
1. Creá un repositorio **público** en GitHub (por ejemplo `gato-notas`) y subí el proyecto.
2. En `package.json`, dentro de `build.publish`, cambiá `Yatsufusax` por tu usuario de GitHub (y `repo` si lo llamaste distinto).
3. Ejecutá `npm install` y subí también el `package-lock.json` que se actualiza.
4. En GitHub: *Settings → Actions → General → Workflow permissions* → **Read and write permissions**.
5. Publicá la primera versión (abajo) y pasale a tu amigo el instalador `Gato Notas Setup x.y.z.exe` de ese Release.

**Cada vez que hagas mejoras**
    npm version patch          # sube la versión (0.4.0 → 0.4.1), la guarda y crea la etiqueta v0.4.1
    git push --follow-tags     # GitHub arma el instalador y lo publica solo (carpeta .github/workflows)
Usá `npm version minor` para cambios grandes. Sin GitHub Actions también se puede publicar a mano: poné un token en la variable `GH_TOKEN` y ejecutá `npm run publicar`.

Para ver cómo queda el cartel: publicando una versión nueva (se ve el cartel a los pocos minutos).

Notas: las actualizaciones solo funcionan en la versión instalada (no con `npm start`). El instalador no está firmado, así que Windows puede mostrar el aviso de SmartScreen la primera instalación ("Más información → Ejecutar de todos modos"); las actualizaciones siguientes se aplican sin preguntar. Las notas y ajustes de tu amigo (`%APPDATA%\Gato Notas`) se conservan al actualizar.

## Contorno y sombras (en `gato.js`)
`ESTILO = { contorno: 5, sombras: 1 }`: `contorno` es el grosor del borde oscuro (0 lo quita) y `sombras` en 0 vuelve al dibujo plano de antes. Con `sombras` activo hay volumen en cuerpo y cabeza (más oscuro abajo y a los costados, luz arriba a la izquierda), sombra de la cabeza sobre el pecho, interior rosado en las orejas, mejillas, brillitos en los ojos y sombra bajo el teclado. Los colores se derivan solos de cada skin (`bd`, `oreja`, `hl`). Se prenden y apagan desde la bandeja (**Contorno del gato** y **Sombras del gato**) y se recuerda la elección.

## Skins nuevas: Gato tricolor e India
- **Gato tricolor**: blanco con parches negro y naranja (orejas, cara y lomo), cola naranja y patitas blancas, con el mismo estilo de cara que las demás skins (sin nariz). Cada ojo tiene el párpado del color de su parche.
- **India**: negrita con el antifaz blanco en la cara, pechito en forma de gota con el borde suave y patitas blancas, ojos amarillos y la naricita negra de la referencia.
Se eligen desde la bandeja (Skin del gato) o con el botón 🎨 Skin. Los parches están en `gato.js` dentro de `SKINS` (`parches.cabeza` / `parches.cuerpo`, trazos SVG) por si querés moverlos; `nariz` activa la nariz (`narizK` = tamaño, `sinBoca` = sin la boquita).

## Piezas del dibujo
Están en `assets/gato/` (cuerpo, cabeza, cola, brazo_izq, brazo_der, ojo_izq, ojo_der) más `teclado.png` y `mouse.png` en `assets/`.
Las piezas del gato anterior quedaron en `assets/viejo/` por si las querés recuperar.
Para cambiar posiciones, tamaños o el largo de los brazos, mirá las constantes del principio de `gato.js`.

## Ajustar la lamida (en `gato.js`)
- `LAMER.tras`: milisegundos de inactividad antes de lamerse (30000 = 30 s, varía ±10 % cada vez). Tiene que ser menor que `SUENO_MS`.
- `LAMER.golpes` y `LAMER.periodo`: cuántas lamidas y cuánto dura cada una. `LAMER.sube` / `LAMER.baja`: cuánto tarda en alzar y apoyar la pata.
- `PATA_LAMER` (dónde queda la patita respecto de la boca) y `BOCA` (de dónde sale la lengua).

## Ajustar la naturalidad (en `gato.js`)
- `POSE`: cuánto se adelanta el pecho (`mouseBx`) y cuánto se agacha (`mouseCr`, `teclaCr`) al usar mouse o teclado.
- `FLEX`: cómo se curva el lomo (`exp` = dónde empieza a doblarse, `baja` = cuánto baja el pecho, `panza` = cuánto se ensancha).
- `POSE.baseCr` (postura encorvada en reposo) y `FLEX.ancho` (qué tan rechoncho es el cuerpo).
- `MOUSE` / `MOUSE_C`: dónde está el mouse (más a la izquierda = más separado del teclado).
- `LUZ`: color (`rgb`) y duración (`ms`) del iluminado de la tecla que se pisa.

## Modo privado
Atajo **Ctrl+Alt+P** (o desde la bandeja): las teclitas muestran letras al azar en vez de las que escribís.
Usalo al escribir contraseñas o al compartir pantalla.

## Privacidad
La letra de cada tecla solo se usa para dibujar la teclita que vuela y se descarta enseguida:
no se guarda en disco, no se registra y no sale de la PC. El programa no usa internet.
Las notas se guardan en `%APPDATA%\Gato Notas\notas.json` (las protegidas con clave, cifradas).

## Travesuras nuevas: pelota y caja
Salen solas cuando el gato está quieto (junto con las otras) o desde el menú ＋ → Travesuras (**🔴 Pelota**, **📦 Caja**) y la bandeja → Probar travesuras. Mover el mouse o tocar el teclado las corta y todo vuelve a su lugar.
- **Pelota**: el teclado se corre hacia la derecha y el mouse hacia la izquierda, llega rodando una pelota roja y el gato la golpea con una patita, después con la otra, de un lado a otro (6 golpes). Después la pelota se va rodando.
- **Caja**: el teclado y el mouse se corren, la caja de cartón (con un corazoncito) sube con un saltito y el gato se hunde adentro: solo se le ve la cabecita, curiosea de un lado a otro y de vez en cuando se esconde y vuelve a asomarse. Al terminar la caja baja y desaparece.
- **Vuelta**: cuando la pelota o la caja se van, el teclado y el mouse vuelven saltando desde abajo (con el mismo saltito que la caja).
- **En vez de dormir**: cuando nadie usa la PC (1 minuto), el gato ya no siempre se duerme: a veces se mete en la caja (hasta 2 minutos y medio, repitiendo asomarse y esconderse) o juega con la pelota (hasta 1 minuto). Si siguen sin usar la PC, después se duerme. Cualquier movimiento del mouse o tecla lo corta.
- Los tiempos y posiciones se ajustan en `gato.js`: `PEL` (pelota), `CAJA` (caja), `LARGA` (cuánto duran en reposo) y `TRAV` (duración y frecuencia). La probabilidad de elegir caja, pelota o dormir está en el `if (r < 0.34)` de la parte de inactividad.
