# Atenea Promacos · Relevo de Ciudad Seva

¡Hola, colega! Este directorio reúne el inventario, las fuentes y el estado vigente para retomar Atenea.

## Corrección de portadas — 30/12/2026
- Martín pidió reproducir la referencia visual: siete botones superiores y filas horizontales de portadas con título y autor, no filas vacías. Se publicaron 42 portadas de muestra (seis por categoría), basadas en los títulos de la referencia y metadatos ya relevados. Se identifican como textos en preparación y abren una ficha de estado, no el lector. Las colecciones de aforismos se identifican por autor. No son obras publicadas.
- Al recibir datos reales por el endpoint de catálogo, sus categorías sustituyen automáticamente las portadas de muestra. No copiar ni mezclar cuerpos de textos, no restaurar la importación de manuales. El lector dedicado y la integración Drive continúan pendientes. Última versión verificada tras corregir tamaños de las tarjetas: `61d803d2-7fb0-43e9-bd66-fe24202f9ee7`. En PC se validaron las 42 tarjetas, el filtro y la ficha, y que las seis portadas entren sin superposición. La diosa, animaciones y lector anterior no fueron alterados.
 
## Actualización visual — 30/12/2026
- Martín autorizó **sólo el primer paso**: pestaña Literatura, siete categorías y diseño de tarjetas. Publicado y verificado en el sitio activo. Versión de Cloudflare generada: `323314ae-4f78-4410-9489-d5abe96e15f3` (11:34 UTC). El HTML preexistente se conservó byte a byte salvo dos inserciones puntuales en navegación/render y el módulo de Literatura al final. No se modificó la diosa, animación, lector actual, catálogo, rutas de backend ni Drive.
- Fuentes independientes: [CSS](ui/literatura.css) y [JS](ui/literatura.js). El Worker las incluye dentro de `olympusHTML`; no sustituirlo por dist. La pestaña filtra las siete secciones y permite usar el buscador habitual para la colección literaria. Se verificó navegación y filtro Poemas en el sitio público, así como sintaxis de los scripts; el diseño móvil está definido por media queries, aún sin prueba en dispositivo real.
- El catálogo visual espera una respuesta JSON same-origin de `GET /api/literatura/catalogo`, array o `{"items":[{"id":"identificador-estable","title":"Título","author":"Autor","category":"Cuentos","status":"published"}]}`. Categorías exactas: Cuentos, Poemas, Minicuentos, Aforismos, Teatro, Otros textos, Arte de narrar. No incluir fichas de sólo metadatos, ni Luis López Nieves. No publicar IDs de archivos privados ni enlaces de Drive en el cliente. El endpoint aún no existe y las categorías muestran «Textos en preparación». Un colaborador distinto está subiendo los textos. Acordar con él el contrato antes de implementar las rutas; no duplicar su trabajo.
- **Pendiente segundo paso:** lector de Literatura exclusivo para textos en Drive (no el lector PDF actual), con `window.AteneaLiteratura.setReader(fn)` como conexión frontend; luego enlace real al catálogo y cuerpos guardados. Aún no se implementó ni se publicó el nuevo lector. El lector de libros y enlaces existente debe quedar intacto.

## Estado actualizado — 30/12/2026, 01:09 (Argentina)

**Pausa solicitada por Martín. No iniciar nuevas importaciones ni desplegar el lector de Ciudad Seva hasta retomar.** La ejecución ya iniciada seguía activa al comprobarla: el conector GitHub no ofrece cancelación y la sesión web estaba sin iniciar. No afirmar que se canceló. Si hay que detenerla, usar Cancel workflow desde GitHub con una sesión autenticada; si termina por sí sola, conservar inventario y revisar artefacto antes de continuar.

### Cuentos: avances comprobados
- Sección alfabética completa: 8.220 entradas observadas, 8 excluidas de Luis López Nieves; **8.212 fichas únicas**, 476 autores/variantes. Los metadatos no son cuerpos completos.
- Almacenamiento exclusivo elegido: Google Drive **martinozuna.autor@gmail.com**, carpeta [AteneaPromacos - Biblioteca/Ciudad Seva/Cuentos](https://drive.google.com/drive/folders/1P1t_zfH5C0pPS_GSAalTkxbIk6UNANnA). No tocar profesorozunamartin ni usar R2 para estos textos. Sin duplicar cuerpos.
- Archivos guardados: `indice-autores.csv` (419 entradas; ID 1ICLECt_4P_n7l-ek-TRgkKz4Vf5KPHqi), `indice-cuentos.json` (8.212 fichas, 1.675.817 bytes; ID 1hy12bXK3iqJrHyDKPZa4NkmHEyH5yp4r), `catalogo-cuentos.json` (inicial; ID 1d_J_ZMJHtqpTsJcqZ2vTliAyJfg4a0GE), `horacio-quiroga-a-la-deriva.txt` (6.364 bytes; ID 1nq4i3fHSqsInZkoqs1WJM4Qws71GcaVa). Un texto completo verificado guardado; ninguno de Ciudad Seva publicado aún.
- Rama `importacion-literatura-cuentos`, workflow `.github/workflows/importar-cuentos.yml`, commit fd935850f801a51fd36590a49b8aeb7c0c049436. [Ejecución 52674252271](https://github.com/martinozunaautor-jpg/AteneaPromacos/actions/runs/52674252271): inventario exitoso; trabajo `clasicos` (163012734014) seguía en curso; 691 candidatos, no 691 textos importados. Artefacto esperado `atenea-cuentos-clasicos`, retención de un día. Al retomar, comprobar estado y descargar si existe, verificar manifiesto, SHA-256, offsets UTF-8, coincidencia de IDs y guardar paquetes en Drive sin duplicados. Excluir siempre a Luis López Nieves.
- Pendiente: validar/importar textos restantes; registrar estados diferenciados (solo metadatos, texto almacenado, publicado); integrar lector con acceso server-side a Drive, sin consultar Ciudad Seva al leer; completar las otras seis categorías. Diseño aprobado: Literatura con siete secciones, ficha con imagen, lector de una/dos páginas en PC y una en móvil, voz, paso de hojas, avance. Conservar identidad, catálogo, buscador y funciones existentes.

### Manuales escolares: eliminación realizada, independiente de Ciudad Seva
- Por orden del usuario, se eliminaron los 74 PDF del prefijo `manuales/` en el bucket R2 `ateneapromacos-libros`: 1.652.351.726 bytes (1,65 GB), no los 7 GB estimados previamente. Verificación posterior: 0 objetos, 0 bytes. No se borró el bucket ni los originales de Drive.
- Se modificó **solo** el Worker activo para quitar la carga y el carrusel de manuales, desactivar `/api/manuales/` (410), impedir la recarga automática a R2 y devolver índice escolar vacío desde la ruta del Worker. Se preservó ASSETS y la restante configuración. Eliminar la sección fue decisión explícita de Martín; no restaurarla. No se desplegó Ciudad Seva.
- Publicación verificada en Cloudflare: versión `9c3ecbbd-bd7c-47a4-8415-3ac7edbca631`, 100 %, 04:06:40 UTC. Versión anterior `bcb15213-e59c-4337-88f1-dd274d68bd25`. Se verificaron ausencia de autoimportación y de carga/carrusel escolar en HTML y presencia de ASSETS. No se hizo prueba visual completa del sitio. Otros colaboradores pueden desplegar cambios después: releer siempre producción actual, nunca restaurar una versión antigua ni publicar dist encima del Worker vigente. Cualquier cambio concurrente debe preservar esta retirada.



## Pedido

Incorporar la [Biblioteca Digital Ciudad Seva](https://ciudadseva.com/biblioteca/) a Atenea con copias propias, sin consultas al sitio al leer. Excluir todas las obras de Luis López Nieves. Se dispone de R2 y Google Drive. Mantener el buscador, las fichas, la lectura en voz alta y el paso de hojas. El alcance incluye cuentos, poemas, minicuentos, aforismos, teatro, otros textos y arte de narrar.

## Punto de pausa anterior — poesía (histórico)

En el relevo anterior solo se había relevado poesía. En ese momento no se habían subido obras a Drive ni R2 ni cambiado el Worker por esta tarea. Los dos archivos adjuntos son metadatos. No confundir el índice con obras disponibles.

- [indice-poemas.csv](indice-poemas.csv) contiene los enlaces y títulos del archivo poems.csv de la [fuente fijada por versión](https://github.com/melanchthon19/spanish-poems-dataset/tree/a7c3a3adaabab01a656759fbeb95e992f0579bdb). Usar un lector CSV que respete comillas y comas.
- [autores.json](autores.json) contiene 297 entradas del índice, con recuentos calculados sobre el corpus. Hay 295 autores con poemas. Pablo Neruda y Magda Portal figuran en el índice sin coincidencia por identificador en el corpus.
- [corpus.csv](https://github.com/melanchthon19/spanish-poems-dataset/blob/a7c3a3adaabab01a656759fbeb95e992f0579bdb/corpus.csv) es la fuente de los versos. El identificador Git del archivo es `385b655081b763d0ce27d997d2fc7dbc10f04c2f`. No se publicó una copia del cuerpo de las obras en este repositorio.
- El archivo de versos está separado por tabulaciones. Se leyó por GitHub en 14 bloques consecutivos de 30.000 líneas, hasta la 419.866 inclusive. Si el conector trunca la respuesta, usar fetch_file con start_line y end_line inclusivos. Unir los bloques con un salto de línea. Columnas author, title, stanza y verso. Conservar el orden original y los cambios de estrofa.
- Se contaron 12.555 pares únicos de autor y título. Revisar homónimos y diferencias entre enlaces y corpus. El campo preseleccion marca 74 autores y 3.480 pares por país y fecha de fallecimiento anterior a 1931. Es un filtro preliminar. Comprobar autoría, traducciones, vigencia y permisos por edición antes de publicar. Excluir a López Nieves también en variantes sin tildes. No se ha verificado el resto de las secciones. Para cuentos quedó sin evaluar [esta posible fuente](https://github.com/dafmontenegro/web-scraping-text-modeler).

## Entorno y continuación — notas históricas, aplicar primero el estado actualizado

1. Leer la versión activa de Cloudflare Workers, servicio `ateneapromacos`. El HTML en producción está integrado en `worker.mjs` como `olympusHTML` en gzip y base64. El directorio dist de GitHub difiere de producción. Preservar las integraciones existentes, ASSETS y los módulos del catálogo. No restaurar la importación de manuales. La última versión observada antes del relevo fue `88789f2e-4d29-437f-a85f-01240a46e93f`. Volver a comprobarla.
2. R2 permanece vacío tras la retirada de manuales. No usar R2 para Ciudad Seva; el almacenamiento primario elegido es Drive de martinozuna.autor. Mantener identificadores estables y contrastar títulos y autores con Atenea para evitar duplicados.
3. Preparar un índice ligero y textos UTF-8. Cargar solo el texto elegido desde almacenamiento propio. Integrar con indexBook, refreshCatalog, openWhole y txtBook. El lector actual colapsa saltos consecutivos. Para poemas preservar versos y estrofas sin alterar la prosa.
4. Probar primero una muestra, con búsqueda, tildes, estrofas, navegación móvil, voz y reanudación. Verificar que la lectura no contacte a Ciudad Seva. Informar por separado obras indexadas, almacenadas y comprobadas. No contar permisos pendientes ni enlaces sin texto como lecturas disponibles.

¡Buen trabajo y un abrazo!
