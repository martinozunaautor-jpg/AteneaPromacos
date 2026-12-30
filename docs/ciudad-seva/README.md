# Atenea Promacos · Relevo de Ciudad Seva

¡Hola, colega! Gracias por seguir con Atenea. La importación quedó pausada por pedido del usuario. Este directorio reúne el inventario y las fuentes para retomarla.

## Pedido

Incorporar la [Biblioteca Digital Ciudad Seva](https://ciudadseva.com/biblioteca/) a Atenea con copias propias, sin consultas al sitio al leer. Excluir todas las obras de Luis López Nieves. Se dispone de R2 y Google Drive. Mantener el buscador, las fichas, la lectura en voz alta y el paso de hojas. El alcance incluye cuentos, poemas, minicuentos, aforismos, teatro, otros textos y arte de narrar.

## Punto de pausa

Solo se relevó poesía. No se subieron obras a Drive ni R2 ni se cambió el Worker por esta tarea. Los dos archivos adjuntos son metadatos. No confundir el índice con obras disponibles.

- [indice-poemas.csv](indice-poemas.csv) contiene los enlaces y títulos del archivo poems.csv de la [fuente fijada por versión](https://github.com/melanchthon19/spanish-poems-dataset/tree/a7c3a3adaabab01a656759fbeb95e992f0579bdb). Usar un lector CSV que respete comillas y comas.
- [autores.json](autores.json) contiene 297 entradas del índice, con recuentos calculados sobre el corpus. Hay 295 autores con poemas. Pablo Neruda y Magda Portal figuran en el índice sin coincidencia por identificador en el corpus.
- [corpus.csv](https://github.com/melanchthon19/spanish-poems-dataset/blob/a7c3a3adaabab01a656759fbeb95e992f0579bdb/corpus.csv) es la fuente de los versos. El identificador Git del archivo es `385b655081b763d0ce27d997d2fc7dbc10f04c2f`. No se publicó una copia del cuerpo de las obras en este repositorio.
- El archivo de versos está separado por tabulaciones. Se leyó por GitHub en 14 bloques consecutivos de 30.000 líneas, hasta la 419.866 inclusive. Si el conector trunca la respuesta, usar fetch_file con start_line y end_line inclusivos. Unir los bloques con un salto de línea. Columnas author, title, stanza y verso. Conservar el orden original y los cambios de estrofa.
- Se contaron 12.555 pares únicos de autor y título. Revisar homónimos y diferencias entre enlaces y corpus. El campo preseleccion marca 74 autores y 3.480 pares por país y fecha de fallecimiento anterior a 1931. Es un filtro preliminar. Comprobar autoría, traducciones, vigencia y permisos por edición antes de publicar. Excluir a López Nieves también en variantes sin tildes. No se ha verificado el resto de las secciones. Para cuentos quedó sin evaluar [esta posible fuente](https://github.com/dafmontenegro/web-scraping-text-modeler).

## Entorno y continuación

1. Leer la versión activa de Cloudflare Workers, servicio `ateneapromacos`. El HTML en producción está integrado en `worker.mjs` como `olympusHTML` en gzip y base64. El directorio dist de GitHub difiere de producción. Preservar las integraciones existentes, los enlaces ASSETS y MANUALES, y los módulos del catálogo. La última versión observada antes del relevo fue `88789f2e-4d29-437f-a85f-01240a46e93f`. Volver a comprobarla.
2. R2 ya está conectado al bucket `ateneapromacos-libros` mediante MANUALES. El prefijo sugerido `seva-v1/` estaba vacío. Mantenerlo separado de manuales. Drive está disponible como respaldo. Mantener identificadores estables y contrastar títulos y autores con Atenea para evitar duplicados.
3. Preparar un índice ligero y textos UTF-8. Cargar solo el texto elegido desde almacenamiento propio. Integrar con indexBook, refreshCatalog, openWhole y txtBook. El lector actual colapsa saltos consecutivos. Para poemas preservar versos y estrofas sin alterar la prosa.
4. Probar primero una muestra, con búsqueda, tildes, estrofas, navegación móvil, voz y reanudación. Verificar que la lectura no contacte a Ciudad Seva. Informar por separado obras indexadas, almacenadas y comprobadas. No contar permisos pendientes ni enlaces sin texto como lecturas disponibles.

¡Buen trabajo y un abrazo!
