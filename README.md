# AteneaPromacos

Biblioteca digital en una página. Al seleccionar una portada, el lector abre la obra y permite descargar el archivo recibido, cambiar de página, ajustar el zoom, usar una o dos páginas, escuchar el texto si lo hay y guardar el avance en el navegador.

## Despliegue

Para Cloudflare Pages usá la raíz del repositorio con salida en `dist` y Pages Functions habilitadas. Para ejecutar como Worker con los recursos incluidos, usá `node build.mjs` y la entrada generada `dist/server/index.js`. Un servidor de archivos estáticos solo permite ver las portadas. El lector necesita la ruta de servidor `/api/libro/:id`.

## Datos

Cada fila de `dist/libros.json` contiene título, autor, origen, portada, género y, cuando están disponibles, enlace PDF, fuente y ediciones alternativas. Las fichas históricas sin origen quedan fuera del lector. Las descargas dependen de los proveedores. Los enlaces por verificar se resuelven al abrir el libro. La aplicación valida la firma PDF antes de mostrarlo. Los archivos personales se leen localmente.

## Pruebas

Ejecutá `node tests.mjs` para las pruebas sin conexión. La opción `--online` comprueba archivos externos. PDF.js incluye la licencia Apache 2.0 en `dist/LICENSE-PDFJS.txt`.
