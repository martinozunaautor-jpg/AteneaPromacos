# Relevo Cuentos — 30/12/2026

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


Para evolución previa de poesía, consultar [relevo principal](https://github.com/martinozunaautor-jpg/AteneaPromacos/blob/main/docs/ciudad-seva/README.md).
