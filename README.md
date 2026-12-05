# EasyTicket

Convierte reportes de soporte en español en tickets editables y listos para copiar. React, Vite y TypeScript, con clasificación local mediante Transformers.js y redacción remota mediante **Groq / `openai/gpt-oss-120b`**. Backend pequeño de Node, sin dependencias adicionales, cuentas de usuarios ni base de datos.

## Configuración y desarrollo

Requiere Node **22.12 o posterior** y npm.

1. `npm install`.
2. Copia `backend/.env.example` a `backend/.env.local` y completa `GROQ_API_KEY` con una clave de [GroqCloud](https://console.groq.com/keys).
3. Ejecuta `npm run dev`. Inicia el backend en `http://127.0.0.1:3001` y Vite en la URL que muestre la terminal.

```dotenv
GROQ_API_KEY=tu_clave_de_groq
GROQ_MODEL=openai/gpt-oss-120b
PORT=3001
```

Reinicia `npm run dev` si cambias la configuración o el backend. React conserva su recarga rápida habitual. `backend/.env` se publica con la clave vacía; los scripts cargan después `backend/.env.local` si existe, que permanece excluido de Git. Guarda la clave real solo en `.env.local`; no la coloques en `src` ni uses el prefijo `VITE_`. La clave no se incluye en el build del navegador.

También puedes iniciar por separado `npm run dev:api` y `npm run dev:web`. Vite redirige `/api` a `127.0.0.1:3001`; si cambias `PORT`, actualiza los destinos `server.proxy` y `preview.proxy` en `vite.config.ts`.

## Producción local

```bash
npm run build
npm start
```

Abre `http://127.0.0.1:3001`. El backend sirve **únicamente `dist/`**, además de `/api/clarify` y `/api/description`. El proyecto ya no puede desplegarse solo como archivos estáticos: necesita un proceso Node o adaptar el endpoint a una función serverless. El servidor escucha en loopback; para alojarlo públicamente, usa un proxy HTTPS y limita el acceso al endpoint según tu despliegue.

`npm run preview` sirve el frontend compilado con proxy al backend; requiere `npm run dev:api` en otra terminal. No abras `index.html` con `file://`. El portapapeles requiere localhost o HTTPS.

## Flujo y modelos

1. Pega un reporte de hasta 6.000 caracteres y pulsa «Generar ticket».
2. Si falta contexto, responde las preguntas opcionales. Después, el worker clasifica localmente en **Impresoras, Red, Software, Computadoras, Accesorios, Cuentas y accesos, Correo electrónico, Seguridad u Otros**.
3. Antes de clasificar, el frontend consulta `POST /api/clarify` para saber si hace falta contexto. El usuario puede responder preguntas sencillas u omitirlas. Al terminar, el worker usa el reporte y las respuestas disponibles para clasificar, y los envía a `POST /api/description`.
4. El backend consulta Groq con su clave privada y solicita una descripción redactada en español claro, con párrafos para problema, contexto e impacto. Usa salida JSON con esquema estricto y valida las secciones antes de formar el texto plano. El problema es obligatorio; contexto e impacto se omiten cuando no están aportados por el reporte. No pide diagnósticos ni soluciones, ni completar información ausente. Conserva nombres y distingue cambios previos de causas comprobadas.
5. Solo cuando terminan ambas operaciones, el nuevo ticket reemplaza los tres campos. Si falla cualquiera, conserva el ticket anterior y sus ediciones.

La UI indica revisión del reporte, carga del clasificador, clasificación y redacción. Hay mensajes específicos para clave ausente/rechazada, cuota, conexión y espera excesiva. La petición a Groq tiene un límite de 30 segundos; el cliente espera como máximo 40 segundos. Se puede reintentar sin recargar la página. Las respuestas rechazadas, vacías, truncadas o con estructura inválida no reemplazan el ticket.

### Clasificador local

- [`iagovar/zeroshot_selectra_medium_onnx`](https://huggingface.co/iagovar/zeroshot_selectra_medium_onnx), revisión `027ca70aeb047dd7a0fd01f276ee240c1f1de9d2`.
- Transformers.js **4.3.2**, WASM en un hilo, cuantización **q8**. Sin requisito de WebGPU.
- Pesos de unos **42 MB**, más tokenizador y runtime. Carga diferida y reutilización del pipeline en la sesión; caché del navegador cuando está disponible.
- Hipótesis «Este texto trata sobre {}.» con descripciones de las nueve categorías. Seguridad contempla tanto incidentes de seguridad informática como correos fraudulentos. No utiliza reglas por palabras clave. El catálogo de `src/ticket.ts` centraliza títulos, iconos, colores y descripciones para clasificar.
- El contexto del clasificador es limitado (512 tokens incluyendo la hipótesis); reportes largos pueden truncarse para clasificar. El reporte original se conserva completo. La categoría es orientativa y se puede corregir.

### Redactor remoto

- [`openai/gpt-oss-120b`, alojado en Groq](https://console.groq.com/docs/model/openai/gpt-oss-120b), configurado con razonamiento bajo y salida estructurada.
- Se elimina el redactor local Qwen3 y su descarga de unos 570 MB. La clasificación local permanece.
- Groq dispone de plan gratuito con cuotas de solicitudes y tokens. Selecciona ese plan en tu cuenta para este proyecto; el código no activa facturación ni cambia planes. Disponibilidad y cuotas dependen de Groq y de tu cuenta: consulta sus [límites actuales](https://console.groq.com/docs/rate-limits).
- Las instrucciones y la validación de estructura no garantizan exactitud factual. Revisa la descripción con «Ver reporte original» y corrígela antes de copiar.

## Privacidad y clave

El reporte y sus respuestas **salen del navegador**: viajan al backend y de allí a Groq para preparar las preguntas y redactar la descripción. El backend no registra cuerpos de peticiones, respuestas del modelo ni claves, y no persiste tickets. Los mensajes de error solo devuelven códigos conocidos, nunca el error original del proveedor. El estado de la interfaz vive en memoria.

Hugging Face y el CDN del runtime reciben solicitudes de descarga del clasificador, sin el reporte. Consulta la [política de datos de Groq](https://console.groq.com/docs/your-data) para conocer la retención del proveedor; que la app no guarde tickets no significa que el reporte se procese solo localmente.

El endpoint valida JSON, longitud y origen en peticiones de navegador. La clave solo se usa en una URL fija de Groq. El backend sirve exclusivamente el directorio de producción, nunca los archivos `.env` ni los archivos fuente. No hay persistencia, inicio de sesión ni analítica.

## Edición y copia

Edita título, categoría y descripción inmediatamente, sin guardar ni volver a ejecutar IA. Cambiar la categoría conserva título y descripción. La copia usa los tres valores actuales, preservando espacios, acentos y saltos de línea; queda desactivada con título o descripción vacíos o con solo espacios. Editar retira la confirmación previa.

El formato existente se conserva (la descripción usa la etiqueta «Reporte:»):

```text
Título: Incidencia de impresora
Categoría: Impresoras

Reporte:
Problema reportado:
La laptop no detecta la impresora.
```

## Verificación inicial de la migración

`npm test` comprueba la integración HTTP del backend con un proveedor simulado: contrato enviado a Groq, validación, reintento, errores de credenciales/cuota/red/timeout, rechazo de salidas incompletas y acceso restringido a archivos. No consume tu cuota ni prueba la calidad del modelo remoto.

`npm run build` comprueba TypeScript y genera el frontend de producción. Las [verificaciones anteriores](docs/verificaciones-locales-anteriores.md) documentan la etapa de inferencia totalmente local; no representan pruebas de Groq.

Verificado el **30 de noviembre de 2026**: las **17 pruebas del backend** y el **build de producción** pasaron. En Chrome se comprobó el aviso real de clave ausente a través de Vite y con `npm start`, sirviendo el build y la API juntos. Con el clasificador real y Groq simulado en el backend se verificaron generación, edición, copia y pegado exactos, campos vacíos, conservación de ediciones ante cuota agotada y reemplazo correcto al reintentar. El viewport de 360 px no mostró desbordamiento horizontal.

La redacción real con Groq está pendiente de añadir tu API key; no se han medido su calidad ni su latencia en esta integración. [Captura de la integración con respuesta simulada](docs/groq-integracion.jpg).

## Mejora de redacción

El formato inicial de listas «Hechos reportados» favorecía repetir el texto. Se sustituyó por un prompt de redacción con ejemplos y un esquema con `problem`, `context` e `impact`. Corrige expresiones coloquiales, ortografía y orden de la información. Contexto e impacto admiten `null` y no se muestran si no hay datos; no se exige rellenar secciones ni aumentar la longitud con información inventada. No se modifica la categoría, el editor ni el formato externo del portapapeles.

Verificado el **30 de noviembre de 2026** con llamadas reales a Groq (a diferencia de las pruebas simuladas iniciales):

| Reporte | Descripción observada |
| --- | --- |
| Una computadora del area de cajas no quiere encender. | **Problema reportado:** Una computadora del área de cajas no enciende. |
| desde ayer Billfast se cierra cuando entro a facturacion y tengo q apuntar las ventas en papel | **Problema reportado:** La aplicación Billfast se cierra al intentar acceder a la sección de facturación. **Contexto:** El incidente comenzó ayer. **Impacto:** El usuario debe registrar las ventas manualmente en papel. |
| la impresora de recepcion hace un ruido raro | **Problema reportado:** La impresora de recepción produce un ruido extraño. |

Un reporte breve puede producir una descripción igualmente breve. La redacción no puede descubrir causas, alcance o impacto no mencionados. Estas tres pruebas no garantizan exactitud para cualquier entrada. Pasaron **22 pruebas del backend** y `npm run build`. Para aplicar este cambio a un proceso que ya esté ejecutándose, reinicia el backend (`npm run dev` o `npm start`, según el modo).

## Preguntas opcionales para completar el contexto

`POST /api/clarify` recibe el reporte original y el historial de preguntas con sus respuestas. Devuelve `{ ready: true, question: null }` si ya hay un problema identificable y contexto útil, o `{ ready: false, question: { id, prompt } }` con una pregunta sencilla. No almacena una conversación en el servidor: el navegador envía el historial de la sesión en cada consulta.

La revisión extrae lo que se sabe del problema, cuándo aparece, qué impide hacer y si afecta a otros equipos. Al identificar un problema y al menos uno de esos datos útiles, cierra las preguntas. La ubicación o mencionar «una computadora» por sí solos no prueban el impacto ni que otros equipos funcionen. La IA puede interpretar mal una entrada: siempre se puede terminar manualmente.

- Una pregunta a la vez, sin pedir conocimientos técnicos, diagnósticos ni reparaciones. Respuestas de hasta 1.000 caracteres.
- «Omitir esta pregunta» registra `answer: null` y continúa. El tema queda excluido del esquema de la próxima respuesta del modelo.
- «Generar con lo que tengo» está disponible desde el inicio y evita nuevas preguntas. Incluye cualquier respuesta que se esté escribiendo, aunque no se haya pulsado «Continuar».
- Máximo de seis temas para evitar entrevistas interminables; alcanzado el límite, no se vuelve a consultar al modelo para preguntar.
- Las respuestas complementan la clasificación y la redacción. Las omisiones no se envían al redactor como hechos. El original y el historial se pueden consultar en el ticket.
- Editar el reporte de entrada reinicia las preguntas y respuestas de ese reporte, conservando el ticket anterior hasta que una nueva generación termine correctamente.
- Ante un error al preguntar, se conserva la respuesta en curso para reintentar u optar por generar directamente. Un fallo no reemplaza el ticket anterior.

Cada revisión y cada redacción consumen una solicitud de Groq, por lo que varias preguntas usan más cuota que una generación directa. No hay nuevas dependencias, claves ni servicios. Reinicia el backend después de actualizar.

### Verificación de preguntas opcionales

Comprobado el **30 de noviembre de 2026** con el build de producción en Chrome y Groq real. El reporte «Una computadora del area de cajas no quiere encender» abrió una pregunta en lenguaje cotidiano. Al aportar desde cuándo ocurre, que no se pueden registrar ventas en la caja 3 y que las otras dos cajas funcionan, el flujo terminó automáticamente y generó problema, contexto e impacto con esos datos. La copia coincidió exactamente con los campos visibles.

También se comprobaron omitir una pregunta, generar sin preguntas desde el inicio, terminar con una respuesta aún en edición y generar directamente con un reporte completo. Editar el reporte de entrada limpió el historial activo y conservó el ticket anterior hasta la nueva generación correcta.

Se detuvo deliberadamente solo el backend de pruebas: la interfaz conservó tanto la respuesta que se estaba escribiendo como el ticket anterior editado. Al restaurarlo, «Continuar» completó la generación sin volver a escribir la respuesta. El diseño de las preguntas a 360 px no tuvo desbordamiento horizontal.

Pasaron **36 pruebas de backend** y `npm run build`. Las pruebas automáticas simulan Groq; las comprobaciones de redacción y flujo descritas arriba usaron llamadas reales. La calidad de las preguntas y la interpretación del contexto siguen dependiendo del modelo, y se puede omitir el proceso en cualquier momento.

[Preguntas de contexto](docs/preguntas-contexto.jpg) · [Ticket enriquecido con respuesta real](docs/ticket-con-contexto.jpg).

## Categorías ampliadas

| Categoría | Título sugerido |
| --- | --- |
| Impresoras | Incidencia de impresora |
| Red | Incidencia de red |
| Software | Incidencia de software |
| Computadoras | Incidencia de computadora |
| Accesorios | Incidencia de accesorio |
| Cuentas y accesos | Incidencia de acceso |
| Correo electrónico | Incidencia de correo electrónico |
| Seguridad | Incidencia de seguridad |
| Otros | Incidencia de soporte |

Los problemas de encendido tienen su categoría Computadoras; teclados, ratones y otros periféricos pasan a Accesorios. El caso inicial del teclado, que antes correspondía a Otros, ahora se espera en Accesorios. «Otros» sigue disponible para solicitudes generales. La categoría se puede corregir manualmente sin sobrescribir el título ni la descripción editados.

La clasificación continúa en el navegador con el mismo modelo y revisión. Añadir categorías aumenta el número de comparaciones y puede cambiar las sugerencias en reportes ambiguos. Las pruebas de ejemplos no garantizan precisión universal; revisa la categoría antes de copiar.

### Verificación de las nuevas categorías

Comprobado el **30 de noviembre de 2026** en Chrome con el clasificador real, la revisión y las descripciones definitivas del catálogo. Los **12 ejemplos** siguientes coincidieron con la categoría esperada:

| Reporte | Categoría observada |
| --- | --- |
| La laptop no encuentra la impresora | Impresoras |
| Ninguna computadora de la oficina tiene internet | Red |
| Billfast se cierra al abrir la pantalla de facturación | Software |
| El teclado de la caja dejó de funcionar | Accesorios |
| La computadora de la caja no enciende | Computadoras |
| Olvidé mi contraseña y no puedo iniciar sesión en mi cuenta | Cuentas y accesos |
| No puedo enviar ni recibir correos electrónicos | Correo electrónico |
| El antivirus detectó un virus en la computadora | Seguridad |
| Necesito orientación para solicitar ayuda al departamento de soporte | Otros |
| El equipo se apaga solo al encenderlo | Computadoras |
| El ratón no responde al moverlo | Accesorios |
| Recibí un correo falso que me pide la contraseña | Seguridad |

En el build de producción se generó un ticket real con categoría **Computadoras** y título inicial «Incidencia de computadora». Las cinco categorías nuevas pudieron seleccionarse conservando el título y la descripción editados. Se verificó igualdad exacta del texto copiado. La vista de 360 px no tuvo desbordamiento horizontal. `npm run build` pasó. Estas pruebas de ejemplos no garantizan exactitud para cualquier reporte.

[Captura de las nueve categorías](docs/categorias-ampliadas.jpg).
