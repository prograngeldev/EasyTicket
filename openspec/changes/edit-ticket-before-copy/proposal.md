# Proposal

## Why

La categoría sugerida por el modelo puede necesitar una corrección humana antes de compartir el ticket. El usuario debe poder ajustar título, categoría y descripción en la pantalla actual y copiar exactamente su versión corregida.

## What Changes

- Presentar cada ticket generado mediante un campo de título, un selector con Impresoras, Red, Software y Otros, y un área de descripción editable inicializada con el reporte original.
- Aplicar las ediciones inmediatamente en memoria, sin guardar ni ejecutar de nuevo el modelo; cambiar categoría no recalcula título ni descripción.
- Copiar los tres valores actuales conservando el formato existente: `Título:`, `Categoría:`, línea vacía y `Reporte:` seguido de la descripción.
- Desactivar la copia si título o descripción están vacíos o contienen solo espacios y limpiar confirmaciones anteriores cuando cambie el ticket.
- Reemplazar los tres campos únicamente después de una nueva generación exitosa; conservar el ticket y todas sus ediciones si falla.
- Verificar los cinco pasos de aceptación, la recuperación de errores, la presentación adaptable y el build estático durante la implementación.

## Capabilities

### New Capabilities

- `ticket-editing`: corrección inmediata de los tres campos del ticket, copia del contenido vigente, validación de campos y conservación o reemplazo de ediciones según el resultado de una nueva generación.

### Modified Capabilities

Ninguna especificación principal: `openspec list --specs` devuelve un inventario vacío. El MVP ya implementado conserva su delta `support-ticket-generation` dentro de un cambio completado pero todavía sin sincronizar ni archivar.

## Impact

- `src/ticket.ts`: incorporar un título propio al ticket y serializar sus valores actuales; el mapa existente queda como origen de la sugerencia inicial.
- `src/App.tsx`: convertir el resultado en controles editables, manejar ediciones independientes, validar copia y conservar la actualización del ticket solo tras clasificación correcta.
- `src/styles.css` y `README.md`: adaptar controles al panel actual y corregir textos que prometen conservar siempre el reporte original después de editarlo.
- Reutilizar clasificación, modelo, worker y portapapeles existentes. No agregar dependencias, backend, persistencia ni pantallas; tampoco cambiar la marca visual como parte de este slice.
- La nueva petición reemplaza la inmutabilidad del resultado final del MVP por sugerencias iniciales editables. El delta anterior exige título fijo y reporte original en toda copia: esa regla sigue describiendo la inicialización, pero deja de describir una copia posterior a una edición. Registrar esta precedencia evita tratar ambos contratos como invariantes simultáneas al sincronizar sus especificaciones; este cambio no autoriza terminar el archivado pendiente.
