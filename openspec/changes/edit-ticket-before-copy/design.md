# Design

## Context

Ver `proposal.md` para la motivación y `specs/ticket-editing/spec.md` para el contrato. La inspección encontró React, Vite y TypeScript en la raíz y estos puntos de extensión:

- `src/ticket.ts` define `Ticket` con `category` y `report`; `ticketText` obtiene siempre el título de `titles[category]`.
- `src/App.tsx` conserva el reporte de entrada separado del ticket, llama al clasificador solo desde `generate`, y actualiza `ticket` únicamente dentro del camino exitoso. El resultado actual es texto sin controles.
- La copia usa `navigator.clipboard.writeText`, muestra éxito tras resolver su promesa y conserva un mensaje de error recuperable. Su botón solo comprueba `copying || busy`.
- El CSS ya contiene panel adaptable, etiquetas y estilos de textarea; faltan estilos de input y select. La nota del resultado y el README prometen conservar siempre el reporte original, lo que deberá precisarse para permitir edición.
- La interfaz aún se llama EasyTicket. Se interpreta TicketListo como referencia a esta app existente; no se incluye un cambio de marca.

Se incluye diseño por el cambio de datos compartido entre inicialización, edición y serialización, y por la necesidad de separar sugerencias del modelo de correcciones humanas. No se necesitan nuevas dependencias.

## Goals / Non-Goals

**Goals:**
- Tener una única fuente de verdad para los tres valores que ve y copia el usuario.
- Mantener el reemplazo del ticket como una actualización completa tras el éxito de la clasificación.
- Limitar la mejora a `src/ticket.ts`, `src/App.tsx`, estilos y documentación.

**Non-Goals:**
- Cambiar el modelo, sus etiquetas o su precisión para el reporte ambiguo de aceptación.
- Introducir guardado, historial, almacenamiento persistente, nuevas pantallas o bibliotecas de formularios.
- Resolver el archivado o la sincronización pendiente del cambio MVP en este flujo.

## Decisions

### Guardar el título independientemente de la categoría

Extender `Ticket` a tres propiedades: `title`, `category` y `report`. Mantener `report` como nombre interno de la descripción evita renombrar el flujo existente de clasificación; el control se etiqueta «Descripción». Conservar `Readonly` y actualizar creando nuevos objetos con el estado funcional de React.

Al recibir una categoría del modelo, crear juntos `title: titles[category]`, `category` y el reporte capturado para esa solicitud. Usar el mapa de títulos solo en esta inicialización. El serializador debe leer `ticket.title` en vez de derivarlo de la categoría.

La alternativa de calcular el título al cambiar categoría destruiría una edición del usuario. Mantener por separado un ticket generado y otro borrador duplicaría datos sin necesidad para este slice; basta el estado del ticket actual.

### Controles independientes en el panel de resultado

Reemplazar los textos del resultado por input de título, select de categoría y textarea de descripción con etiquetas asociadas e identificadores distintos del reporte de entrada. Reutilizar las cuatro categorías de `titles`; validar la categoría con `isCategory` si se recibe como cadena del control.

Cada edición cambia solo su propiedad en el ticket actual y limpia `copyStatus`. No vincular los cambios de controles a `generate`, a un efecto que clasifique, ni a la actualización del reporte de entrada. No agregar «Guardar». Los controles funcionan con teclado y respetan el ancho del panel en móvil.

Mantener el reporte de entrada como estado separado. El texto de ayuda del resultado debe explicar que se puede corregir antes de copiar, sin prometer que la descripción editada seguirá siendo idéntica al reporte original.

### Validación y copia del estado vigente

Calcular si título y descripción contienen texto mediante `trim()` solo para validación; no aplicar esa transformación al estado ni al texto serializado. Desactivar copiar cuando no hay ticket válido, hay clasificación/carga en curso o hay una copia pendiente. Repetir la guarda en el manejador para que no pueda copiar contenido inválido mediante una llamada al evento.

Conservar exactamente la estructura existente:

```text
Título: <título actual>
Categoría: <categoría actual>

Reporte:
<descripción actual>
```

Capturar el ticket al pulsar copiar y esperar `writeText` antes de confirmar. Invalidar los mensajes al editar o reemplazar el ticket. Para evitar que una promesa tardía restaure la confirmación de un contenido ya cambiado, identificar la revisión capturada con un contador local/ref y mostrar su resultado solo si sigue vigente. Mantener el mensaje recuperable de portapapeles actual.

### Reemplazo atómico y conservación ante fallo

Conservar la posición actual de `setTicket` dentro del camino exitoso de `generate`. No vaciar el ticket al iniciar, no restaurar sugerencias ante un error y no reconstruirlo desde la categoría durante render. Así un fallo preserva incluso una versión con título o descripción temporalmente vacíos.

El ticket anterior puede seguir visible y editable durante otro intento; la copia mantiene su bloqueo existente mientras `busy` sea verdadero. Una respuesta correcta reemplaza los tres valores juntos con el nuevo ticket y limpia las confirmaciones. Un fallo deja las últimas ediciones intactas y, tras terminar, vuelve a habilitar la copia si el ticket es válido.

### Coherencia con las especificaciones previas

No hay especificaciones principales en el inventario actual. Por eso se introduce la capacidad nueva y acotada `ticket-editing`, en lugar de crear un delta MODIFIED contra un archivo inexistente. El delta del MVP pendiente sigue siendo evidencia del comportamiento anterior.

La petición actual establece expresamente que los valores finales son editables: el título fijo y el reporte íntegro son ahora valores iniciales, y la copia posterior usa las correcciones. Esta precedencia, registrada también en la propuesta, deberá respetarse al reconciliar posteriormente la documentación principal de ambas capacidades. No modificar el cambio histórico ni ejecutar esa sincronización como tarea de implementación del slice.

### Validación proporcionada al cambio

La prueba principal será el flujo real en navegador sobre la misma pantalla: generar el reporte Wi-Fi/impresora, anotar la categoría sugerida, editar el título solicitado, elegir otra categoría y comprobar que conserva título y descripción. Editar descripción, copiar y pegar para comparar los tres valores exactos; probar también espacios y saltos de línea.

Comprobar por separado título vacío, título con espacios, descripción vacía y descripción con espacios/saltos, y recuperación al volver a introducir texto. Generar otro ticket y comprobar el reemplazo completo. Con un fallo controlado de clasificación, comprobar que se conservan las ediciones y se puede reintentar o copiar después; distinguir esa simulación de la inferencia real de aceptación.

Verificar que editar no emite nuevas solicitudes al worker, y revisar las vistas de 360 y 1280 px con los controles nuevos. Ejecutar `npm run build` y servir con `npm run preview`; registrar resultados reales del slice en el README, sin reutilizar la evidencia antigua como prueba de la nueva edición. No incorporar una infraestructura nueva de tests para este cambio acotado.

## Risks / Trade-offs

- [Cambiar categoría podría sobrescribir el título corregido] → Almacenar título explícito y actualizar solo la propiedad editada.
- [La copia podría usar sugerencias anteriores o confirmar una versión obsoleta] → Serializar el ticket capturado y condicionar la confirmación a que la revisión siga vigente.
- [Una generación fallida podría borrar ediciones] → Reemplazar el estado completo únicamente tras éxito y validar con una falla controlada.
- [El reporte Wi-Fi/impresora admite varias interpretaciones] → Registrar la sugerencia real y escoger manualmente otra categoría; no exigir una clase ni cambiar el modelo para pasar esta prueba de edición.
- [Textos de ayuda o README podrían seguir prometiendo contenido inmutable] → Actualizar esa explicación junto con los controles y dejar claro el papel de las sugerencias iniciales.

## Migration Plan

Los tickets solo viven en memoria y no hay datos persistentes que migrar. Actualizar tipo, inicialización y serializador juntos, adaptar controles y estilos, verificar el flujo y producir el build estático. Un rollback consiste en revertir esos archivos; no requiere migraciones de almacenamiento.
