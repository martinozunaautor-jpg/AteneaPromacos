# Relevo Cuentos — 30/12/2026

Trabajar sólo con el Google Drive de martinozuna.autor. No usar el Drive de profesor Ozuna ni aumentar el almacenamiento R2. No hay cambios al Worker de producción ni a main por esta tarea.

- Índice alfabético: 8.220 entradas observadas; 8 de Luis López Nieves excluidas, 8.212 fichas únicas por URL, 476 autores/variantes. Ya se verificó y subió indice-cuentos.json (1.675.817 bytes) a AteneaPromacos - Biblioteca/Ciudad Seva/Cuentos. Las fichas metadata_only NO son textos disponibles.
- Primer texto completo almacenado: Horacio Quiroga, A la deriva (1917), 6.364 bytes. Catalogado como stored_not_published.
- El flujo .github/workflows/importar-cuentos.yml de esta rama preparó el índice, y el trabajo clasicos (691 candidatos de autores de obras originales en español fallecidos antes de 1931) sigue en ejecución. Respeta robots, limita solicitudes y se detiene ante un rechazo. Ejecutar/consultar https://github.com/martinozunaautor-jpg/AteneaPromacos/actions/runs/52674252271 . Descargar el artefacto atenea-cuentos-clasicos antes de su vencimiento si se completa. No contar candidatos como importados.
- Validar manifiesto, SHA-256, offsets UTF-8 y los paquetes TXT antes de subirlos al Drive indicado. No duplicar el cuerpo almacenado. El artefacto no es almacenamiento definitivo.
- Para conectar Atenea, usar sólo fichas con cuerpo verificado, y el acceso server-side a los paquetes en Drive con lectura por intervalo de bytes (verificar respuesta Range y hash del texto); no hacer consultas a Ciudad Seva en el lector. Verificar que el usuario haya aprobado el alcance de publicación y acceso de Drive. No exponer otros archivos.
- Verificar el Worker activo nuevamente antes de tocarlo: se observó versión 73aa85eb-aed4-45fa-ad8b-8f1a09d96b89 (03:50 UTC). Conserva ASSETS y MANUALES. El repositorio dist no sustituye a producción.
- Mantener buscador, fichas, efecto de hoja, lectura en voz alta y avance almacenado. Diseño aprobado: literatura con siete categorías; en PC una o dos páginas, en móvil una.
