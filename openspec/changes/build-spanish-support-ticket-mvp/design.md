# Design

## Context

La raíz `/Users/angel/Projects/EasyTicket` contiene únicamente OpenSpec; no hay frontend, dependencias, pruebas ni especificaciones principales que preservar. Se usará el esquema `spec-driven` configurado. La motivación está en `proposal.md`; el contrato observable está en `specs/support-ticket-generation/spec.md`.

Se necesita un diseño explícito por la nueva dependencia de inferencia, el coste de descarga inicial y la coordinación asíncrona entre interfaz y modelo. El objetivo temporal es una jornada, por lo que se evita infraestructura adicional.

## Goals / Non-Goals

**Goals:**
- Separar clasificación, presentación y formato de ticket para facilitar el aprendizaje y mantener la asignación de títulos determinista.
- Mantener la interfaz disponible durante carga e inferencia, con un único modelo y una única solicitud activa.
- Obtener evidencia real del modelo en navegador antes de considerar completado el MVP.

**Non-Goals:**
- Introducir un modelo generativo, reglas de palabras clave que sustituyan al modelo o excepciones para memorizar los ejemplos de aceptación.
- Garantizar funcionamiento offline tras recargar, exactitud universal, persistencia de reportes o soporte de navegadores antiguos.
- Incorporar librerías de componentes, enrutamiento, gestión global de estado o una plataforma de pruebas extensa.

## Decisions

### Frontend estático y estructura mínima

Crear React + Vite + TypeScript en la raíz con CSS propio y scripts `dev`, `build` y `preview`; el build debe incluir comprobación de tipos. Fijar dependencias mediante lockfile y documentar la versión de Node compatible con la versión de Vite instalada.

Estructura propuesta:
- `src/App.tsx`: formulario, estados y resultado.
- `src/classifier.worker.ts`: carga diferida del pipeline e inferencia.
- `src/classifier.ts`: comunicación tipada con el worker y normalización del resultado.
- `src/ticket.ts`: categorías, títulos y serialización de texto plano.
- `src/styles.css`: diseño adaptable, estados y foco visible.
- `README.md`: ejecución, modelo, limitaciones y evidencia de aceptación.

Una sola pantalla no necesita router. CSS propio evita dedicar tiempo a una dependencia visual adicional.

### Modelo multilingüe de clasificación zero-shot

Modelo elegido tras la verificación: `iagovar/zeroshot_selectra_medium_onnx`, exportación ONNX de `Recognai/zeroshot_selectra_medium`, mediante `@huggingface/transformers` **4.3.2** y `pipeline('zero-shot-classification', ...)`. SELECTRA medium tiene aproximadamente 41 millones de parámetros y está ajustado con la parte española de XNLI. El exportador documenta compatibilidad con Transformers.js.

El candidato inicial MiniLM multilingüe pudo pasar los cuatro ejemplos al ajustar etiquetas, pero falló tres de cuatro paráfrasis sencillas. Se usó la alternativa ya prevista en este diseño: SELECTRA acertó los cuatro ejemplos y cuatro paráfrasis con la configuración final. Esto apoya la elección para este MVP, sin garantizar exactitud general.

Usar ONNX Runtime con WASM para no depender de WebGPU, un hilo y cuantización `q8`. Se verificó la existencia de `onnx/model_quantized.onnx`, con **41.702.104 bytes**. Revisión fijada: `027ca70aeb047dd7a0fd01f276ee240c1f1de9d2`. También se descargan tokenizador y runtime WASM. No se asume descarga instantánea.

Usar `multi_label: false` y cuatro descripciones semánticas en español, una por categoría, con la plantilla inicial «Este texto trata sobre {}.»:

| Descripción candidata | Categoría pública | Título fijo |
| --- | --- | --- |
| problemas de impresoras | Impresoras | Incidencia de impresora |
| problemas de conexión a internet | Red | Incidencia de red |
| fallos de aplicaciones informáticas | Software | Incidencia de software |
| problemas de hardware y periféricos | Otros | Incidencia de soporte |

Elegir la descripción con mayor puntuación y mapearla a su categoría pública. Validar que la salida tenga una etiqueta reconocida y puntuaciones finitas; una salida inválida es un error de clasificación. Las descripciones y la plantilla son configuración del clasificador, no reglas sobre el texto de entrada. Ajustarlas según resultados reales de los cuatro reportes y algunas paráfrasis. Si siguen fallando, revisar otro modelo multilingüe pequeño compatible con ONNX y repetir la aceptación; nunca dar por aprobados los ejemplos mediante sustituciones manuales.

Fuentes consultadas:
- [Modelo ONNX y uso con Transformers.js](https://huggingface.co/iagovar/zeroshot_selectra_medium_onnx).
- [Modelo original, arquitectura y evaluación en español](https://huggingface.co/Recognai/zeroshot_selectra_medium).
- [API zero-shot, etiquetas e hipótesis](https://huggingface.co/docs/transformers.js/api/pipelines).
- [Ejecución en navegador, WASM y cuantización](https://huggingface.co/docs/transformers.js/index).

### Worker y ciclo de vida del pipeline

Crear el worker de módulo mediante el mecanismo soportado por Vite al solicitar la primera generación. Importar Transformers.js dentro del worker y guardar allí una promesa compartida de inicialización. La apertura inicial de la app no carga pesos. Los mensajes incluyen identificador de solicitud y tipos para carga, clasificación, resultado y error, evitando que un resultado atrasado se asocie a otra entrada.

Estados de interfaz: `idle`, `loading-model`, `classifying`, `success` y `error`. Capturar el reporte original al enviar. Desactivar generación durante los dos estados activos y cuando `input.trim()` esté vacío; el uso de `trim` es solo para validación, no modifica el texto guardado. Puede desactivarse también el campo durante la solicitud para simplificar el flujo.

Notificar «Cargando modelo…» durante descarga e inicialización; mostrar porcentaje solo si el callback proporciona datos fiables. Después emitir «Clasificando reporte…». Ceder al navegador la actualización visual antes de comenzar el trabajo pesado. Reutilizar la promesa resuelta en solicitudes posteriores. Si la carga rechaza, borrar la promesa para que el siguiente intento no reutilice un rechazo. Capturar también errores de creación o ejecución del worker, liberar el estado activo y recrearlo si quedó inutilizable.

Los reportes solo viajan entre la página y su worker. No añadir analítica, almacenamiento local ni peticiones que incorporen entrada del usuario. La caché administrada por Transformers.js puede conservar recursos del modelo; no representa una base de datos de reportes ni una garantía de disponibilidad offline.

### Formato determinista y copia

Guardar un ticket inmutable con categoría y reporte capturado; obtener el título de un mapa fijo. La vista debe conservar espacios y saltos de línea (`white-space: pre-wrap`) y permitir partir palabras largas. Editar el formulario no modifica un ticket ya generado. Al iniciar otro intento, borrar las confirmaciones anteriores; una falla no debe presentar un ticket nuevo.

Serialización exacta:

```text
Título: <título fijo>
Categoría: <categoría>

Reporte:
<reporte original>
```

Llamar `navigator.clipboard.writeText` desde el gesto del botón y esperar su promesa antes de confirmar «Ticket copiado». Ante rechazo o API ausente, mostrar un mensaje claro, permitir reintentar y mantener el texto seleccionable. Ejecutar en localhost o HTTPS para disponer de un contexto seguro. No se requiere un fallback basado en APIs obsoletas.

### Presentación y verificación proporcionadas al MVP

Diseño en español con formulario y resultado en columna en móvil y espacio suficiente en escritorio; etiquetas explícitas, foco visible, mensajes `aria-live` y errores anunciados. Un diseño sobrio con CSS propio basta para la jornada.

Realizar pruebas manuales del modelo real en navegador y del build servido con `npm run preview`. La evidencia debe registrar navegador, categorías observadas, primera carga frente a reutilización, recuperación de red, copia real y vista de 360 px. Verificar en red que los reportes no se transmiten. Simular fallas de descarga y clasificación desde las herramientas de desarrollo o un arnés temporal; cualquier simulación debe identificarse y no contar como evidencia de precisión. Comprobar errores del portapapeles sin afirmar éxito ficticio. No construir una infraestructura de tests que replique el código.

## Risks / Trade-offs

- [«Otros» es una clase abierta y las etiquetas cortas pueden ser ambiguas] → Descripciones semánticas y prueba temprana con teclado, Billfast, impresora y falta de internet; ajustar configuración y repetir con paráfrasis.
- [La descarga y la memoria pueden ser elevadas en móvil] → Modelo de 41 millones de parámetros, cuantización comprobada, worker, estado visible y documentación del tamaño observado; no prometer latencia fija.
- [Hugging Face o recursos WASM pueden fallar por conectividad o compatibilidad] → Errores diferenciados, promesa reiniciable, revisión fijada y validación del build estático con descarga real.
- [El modelo tiene una ventana finita y puede truncar reportes largos] → Documentar el límite de contexto del modelo elegido; preservar siempre el reporte completo en el ticket.
- [El portapapeles depende del contexto seguro y permisos] → Esperar la confirmación de la API, mostrar error recuperable y permitir selección manual.
- [Cuatro ejemplos no garantizan exactitud general] → Publicar lo realmente observado y tratar las categorías como clasificación orientativa de un MVP de aprendizaje.

## Migration Plan

No hay aplicación ni datos anteriores que migrar. Instalar dependencias, comprobar tipos y build, servir `dist/` con la previsualización y verificar el flujo completo. El resultado es un directorio estático publicable; este cambio no exige desplegarlo. Un rollback consiste en revertir los archivos del frontend y su lockfile, sin migraciones de datos.
