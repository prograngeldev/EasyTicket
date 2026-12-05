# Tasks

## 1. Estado y controles del ticket

- [x] 1.1 Extender `Ticket` en `src/ticket.ts` con un título explícito y actualizar la inicialización exitosa en `src/App.tsx` para establecer juntos título sugerido, categoría y reporte capturado; verificar que `npm run build` pasa y que los datos iniciales siguen correspondiendo a la clasificación.
- [x] 1.2 Convertir el panel actual en controles etiquetados de título, categoría y descripción, con actualizaciones independientes del estado y estilos de input/select/textarea; verificar en navegador que editar «Laptop de caja no detecta la impresora» y luego cambiar la categoría conserva título y descripción sin guardar ni emitir nuevas clasificaciones al worker.
- [x] 1.3 Actualizar la ayuda del panel y la explicación de uso en README para distinguir sugerencias iniciales de contenido corregido; comprobar que ya no prometen que toda descripción copiada será el reporte original y registrar la verificación de controles con teclado y anchos de 360 y 1280 px.

## 2. Copia del contenido corregido

- [x] 2.1 Adaptar `ticketText` y el manejador de copia para usar los tres valores actuales y validar título/descripción con espacios en blanco tanto en el botón como en el manejador; comprobar copia y pegado exactos con acentos, espacios y saltos, bloqueo al vaciar cada campo o introducir solo espacios y rehabilitación tras restaurar texto válido; registrar el resultado y el formato conservado en README.
- [x] 2.2 Limpiar mensajes de copia al editar o reemplazar un ticket y evitar confirmaciones tardías de una revisión anterior; verificar que desaparece «Ticket copiado» tras cualquier edición y que un rechazo o retraso controlado del portapapeles no confirma una versión obsoleta ni pierde los campos; documentar la simulación usada.

## 3. Regeneración y recuperación

- [x] 3.1 Conservar el ticket editable hasta el éxito de una nueva generación y reemplazar sus tres valores juntos; comprobar con otro reporte real el reemplazo y, mediante falla controlada de clasificación, la conservación de todas las ediciones, la recuperación de la copia y el reintento; documentar en README qué se probó con inferencia real y qué se simuló.

## 4. Aceptación integrada en producción

- [x] 4.1 Ejecutar `npm run build` y `npm run preview` y completar los cinco pasos de aceptación sobre el build estático: generar «Desde que cambiamos el Wi-Fi, la laptop de caja no encuentra la impresora», editar el título solicitado, elegir una categoría distinta de la sugerida conservando título, editar descripción y copiar/pegar, comprobar bloqueo con campos vacíos y generar otro ticket con campos nuevos; contrastar el resultado con los criterios, capturar evidencia y entregar el resumen de cambios y verificaciones reales.
