# PyV · Principios y Valores

Integración sobre la versión de Cloudflare 496d9a61-78ee-4abb-8dbe-6a66745e1e91. Primera publicación 3514d193-da8e-43d3-b5ba-61cdcaa87cac. Versión verificada fc421067-3206-4fd0-8886-7ef5f63c3d44. El Worker mantiene ASSETS y MANUALES. No reemplazar el Worker por el build estático de main.

El módulo pyv.mjs envuelve el fetch vigente con extend(base, data). Los datos y referencias de Drive quedan dentro del Worker, fuera de GitHub. El módulo pyv-data.mjs contiene un export por defecto de {rows,refs}. Los ids numéricos son persistentes. Al ampliar el catálogo asignar nuevas claves sin renumerar las anteriores.

Se procesaron 358 documentos de Biblioteca Peronista y tres PDF de la carpeta general y Varios. Se omitieron las láminas, fotos, música y archivos de sistema. Hay 350 fichas antes del cruce con las demás fuentes. La clasificación usa títulos y carpetas. Las coincidencias por título y autor conservan las claves de la biblioteca. Las ediciones adicionales se ofrecen en el selector de la ficha. Los lectores acceden sin credenciales del administrador.

Para la prueba de regresión colocar junto a test.mjs los módulos originales worker.mjs y paideia.mjs de la versión base, data.json con el contenido del export de pyv-data.mjs y los dos JSON descomprimidos de las constantes encoded y extraMeta64 del Worker original. Ejecutar node test.mjs. La prueba usa respuestas simuladas para los archivos de Drive.

## Verificación del 1 de enero de 2027

350 fichas y 359 ediciones seleccionables. Dos copias repetidas quedaron fuera del selector. Las 361 rutas de origen respondieron con PDF. Se verificó el tamaño en archivos con tamaño conocido y se renderizaron la primera y la última página de cada archivo. La ruta 128 admite rangos para leer las 338 páginas sin superar el límite de 180 MB de la descarga en memoria. Se comprobó en producción el salto de la primera a la última página y la apertura de la edición adicional de Antígona Vélez. No se probaron todas las páginas intermedias.
