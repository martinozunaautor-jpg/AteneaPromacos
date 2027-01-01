# PyV · Principios y Valores

Integración sobre la versión de Cloudflare 496d9a61-78ee-4abb-8dbe-6a66745e1e91. Versión preparada 3514d193-da8e-43d3-b5ba-61cdcaa87cac. El Worker mantiene ASSETS y MANUALES. No reemplazar el Worker por el build estático de main.

El módulo pyv.mjs envuelve el fetch vigente con extend(base, data). Los datos y referencias de Drive quedan dentro del Worker, fuera de GitHub. El módulo pyv-data.mjs contiene un export por defecto de {rows,refs}. Los ids numéricos son persistentes. Al ampliar el catálogo asignar nuevas claves sin renumerar las anteriores.

Se procesaron 358 documentos de Biblioteca Peronista y tres PDF de la carpeta general y Varios. Se omitieron las láminas, fotos, música y archivos de sistema. Hay 350 fichas antes del cruce con las demás fuentes. La clasificación usa títulos y carpetas. Las coincidencias por título y autor conservan las claves de la biblioteca. Las ediciones adicionales se ofrecen en el selector de la ficha. Los lectores acceden sin credenciales del administrador.

Para la prueba de regresión colocar junto a test.mjs los módulos originales worker.mjs y paideia.mjs de la versión base, data.json con el contenido del export de pyv-data.mjs y los dos JSON descomprimidos de las constantes encoded y extraMeta64 del Worker original. Ejecutar node test.mjs. La prueba usa respuestas simuladas para los archivos de Drive.
