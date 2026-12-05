# Proposal

## Why

Los reportes informales pueden resultar difíciles de entender para soporte o para personas sin conocimientos técnicos. La app debe redactar una descripción breve y estructurada en español, usando solo lo que la persona reportó.

## What Changes

- Incorporar un modelo generativo local que transforme el reporte en una descripción como lista breve de hechos reportados, sin completar datos que no se proporcionaron.
- Mantener SELECTRA para categoría y los títulos sugeridos existentes; conservar la edición manual y la copia del ticket corregido.
- Cargar y reutilizar el redactor en el navegador, mostrar descarga/redacción y permitir reintentos sin perder el ticket anterior.
- Mantener el reporte original consultable y advertir brevemente que se revise la redacción antes de copiarla.
- Comprobar con reportes reales que la redacción es comprensible y no agrega causas, soluciones ni efectos no reportados.

## Capabilities

### New Capabilities

- `ticket-description-drafting`: redacción local, clara y estructurada de descripciones a partir de reportes originales, con carga diferida, estados y recuperación de errores.

### Modified Capabilities

No hay especificaciones principales sincronizadas. La petición actual amplía el comportamiento del MVP: la descripción inicial pasa de ser una copia literal del reporte a una redacción generada; el original se conserva separado y los tres campos siguen siendo editables.

## Impact

Se amplían worker, protocolo, cliente y pantalla; se añade un módulo de redacción y documentación. Se reutilizan React, Vite, TypeScript y Transformers.js, sin backend ni claves. La descarga adicional es mayor que la del clasificador y su tamaño y latencia se medirán en navegador. No se retoman los archivados pendientes.
