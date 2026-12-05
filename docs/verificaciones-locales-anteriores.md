# Verificaciones anteriores a la migración a Groq

Estas pruebas corresponden al 28 de noviembre de 2026, cuando toda la inferencia era local. Describen versiones anteriores, no la arquitectura vigente.

## Verificación del MVP inicial

Verificado el **28 de noviembre de 2026** en **Chrome sobre macOS**, sirviendo el build estático con `npm run preview`.

### Clasificación real en navegador

| Reporte | Resultado observado | Título |
| --- | --- | --- |
| La laptop no encuentra la impresora | Impresoras | Incidencia de impresora |
| Ninguna computadora de la oficina tiene internet | Red | Incidencia de red |
| Billfast se cierra al abrir la pantalla de facturación | Software | Incidencia de software |
| El teclado de la caja dejó de funcionar | Otros | Incidencia de soporte |

En un diagnóstico local separado con el mismo modelo, revisión, cuantización y etiquetas finales también se comprobaron «La impresora no imprime los documentos» → Impresoras, «No hay conexión a internet en la oficina» → Red, «La aplicación de facturación se cierra sola» → Software y «El ratón del equipo dejó de responder» → Otros. Son inferencias reales en un worker del navegador, no respuestas simuladas.

La selección inicial de MiniLM pasó los cuatro ejemplos tras ajustar etiquetas, pero falló tres de estas cuatro paráfrasis; por eso se eligió SELECTRA. Aun así, añadir contexto puede cambiar el resultado: el reporte de impresora con una segunda línea «ÁREA: caja 2» se clasificó como Otros. Este MVP no garantiza exactitud universal.

### Copia y conservación del texto

Se pulsó «Copiar ticket», se leyó el portapapeles y se pegó el texto en el campo de la app. Se comprobó igualdad exacta del texto plano, incluyendo espacios iniciales y finales, acentos y saltos de línea. Editar el campo después no cambió el ticket existente.

### Interfaz y errores

Se comprobó el botón desactivado con entrada vacía o solo espacios, bloqueo durante carga/clasificación y generación con teclado con foco visible. Se revisó la disposición a 360 px y a 1280 px mediante un iframe local con ese ancho de viewport; el documento tuvo el mismo ancho sin desbordamiento horizontal. Es una comprobación de diseño adaptable, no una prueba en un teléfono físico ni con lector de pantalla.

Con un arnés local temporal sobre los archivos compilados se inyectaron, por separado, una falla de descarga, una excepción durante clasificación y una falla al crear el worker: aparecieron mensajes claros y el reintento funcionó sin recargar la app. También se simuló un portapapeles denegado y se verificó que no se mostrara confirmación de éxito. Estas simulaciones comprueban manejo de errores; no se contabilizan como pruebas de precisión del modelo.

### Producción

`npm run build` pasó con comprobación estricta de TypeScript y Vite; `npm run dev` y `npm run preview` arrancaron correctamente. El build contiene HTML, CSS, JavaScript, el worker y recursos WASM; puede servirse como archivos estáticos. No se publicó un alojamiento externo. La instalación final de dependencias reportó cero vulnerabilidades en `npm audit`.

### Carga diferida y red

En el arnés de producción, la apertura y la entrada de espacios no crearon un worker ni descargaron pesos. El primer envío (también con doble clic) creó un solo worker y una sola solicitud de clasificación. Un segundo reporte pasó directamente a clasificación, sin volver a cargar el pipeline ni solicitar archivos del modelo. Las solicitudes observadas fueron GET de configuración, tokenizador, pesos y runtime; ninguna incluyó el reporte en URL o cuerpo. Transformers.js realiza además consultas de metadatos de `main`; los pesos y la configuración de inferencia se cargan desde la revisión fijada.

Captura del resultado: [vista de escritorio](docs/easyticket-desktop.jpg).

## Verificación de edición antes de copiar

Comprobado el **28 de noviembre de 2026**, en **Chrome sobre macOS**, sobre el build estático servido con `npm run preview`.

### Editor y copia real

Con «Desde que cambiamos el Wi-Fi, la laptop de caja no encuentra la impresora», la inferencia real sugirió **Otros**, con «Incidencia de soporte» y el reporte íntegro como descripción inicial. Se cambió el título a «Laptop de caja no detecta la impresora» y la categoría a **Impresoras**: el título editado y la descripción se conservaron. Después se corrigió la descripción, se copió y se pegó el texto en el campo de entrada. Se comprobó igualdad exacta de los tres valores, incluidos acentos, espacios iniciales/finales y saltos de línea; el formato conservó «Reporte:».

Se probaron título vacío, título con espacios, descripción vacía y descripción con espacios/saltos: copiar estuvo desactivado en los cuatro casos y volvió a habilitarse al restaurar contenido. Editar retiró la confirmación de copia previa.

### Pantalla y clasificación

Los controles funcionaron con teclado (título → categoría → descripción) y foco visible. El editor se comprobó a 360 y 1280 px mediante un iframe local del build; el documento conservó esos anchos sin desbordamiento horizontal. No es una prueba en teléfono físico ni con lector de pantalla.

El arnés temporal observó el worker real: editar los tres campos no añadió ningún estado ni solicitud de clasificación. Al generar otro ticket con «Ninguna computadora de la oficina tiene internet», los tres campos se reemplazaron por «Incidencia de red», **Red** y el nuevo reporte, sin arrastrar ediciones.

Captura del editor: [ticket corregido y copiado](docs/ticket-editado.jpg).

### Conservación y recuperación ante errores

En el arnés temporal del build se generó primero un ticket real, se corrigieron sus tres campos y se inyectó una excepción al comenzar la segunda clasificación. La app mostró el error y mantuvo título, categoría y descripción editados. Se copió ese ticket y se verificó igualdad exacta del portapapeles; al reintentar, el resultado real de Red reemplazó los tres campos. La excepción fue simulada; los tickets anterior y posterior usaron el modelo real en el navegador.

### Confirmaciones de portapapeles

En otro modo del arnés se mantuvo pendiente la promesa del portapapeles, se editó el título y se completó después la copia simulada: no reapareció una confirmación del contenido anterior y el botón volvió a habilitarse. En una prueba separada se rechazó la copia: se mostró el error, los tres campos corregidos permanecieron intactos y editar retiró ese error. Solo estas fallas y demoras fueron simuladas; la copia y el pegado del flujo de aceptación se hicieron con el portapapeles real.

### Build de esta mejora

`npm run build` pasó con TypeScript estricto y Vite. Se completaron los cinco pasos de aceptación con los archivos de producción servidos por `npm run preview`, usando el modelo real para ambas generaciones y el portapapeles real para copiar y pegar. No se agregaron dependencias ni servicios de backend.

## Verificación de redacción automática

Probado el **28 de noviembre de 2026** en **Chrome sobre macOS**, con el build estático servido por `npm run preview` y modelos reales en el navegador.

Con el prompt final se observaron estas redacciones bajo «Hechos reportados»:

| Reporte | Redacción observada |
| --- | --- |
| Desde que cambiamos el Wi-Fi, la laptop de caja no encuentra la impresora | La laptop de caja no encuentra la impresora después de cambiar el Wi-Fi. |
| Billfast se cierra al abrir la pantalla de facturación | Billfast se cierra al abrir la pantalla de facturación. |
| el teclado de caja no va y por eso no puedo registrar ventas | El teclado de caja no funciona, por lo cual no puedo registrar ventas. |

En esos casos se conservaron los hechos y nombres aportados sin añadir diagnósticos ni soluciones. Un reporte ya claro puede conservar casi la misma redacción; no se fuerza una reformulación innecesaria. El modelo puede agrupar varios hechos en una viñeta y no garantiza conservar todos los matices de cualquier reporte: el original y la revisión manual siguen siendo necesarios.

En una prueba explícita se confirmó el backend **WebGPU**. En el arnés del build con recursos ya en caché, cargar el redactor tardó aproximadamente **2,1 segundos** y redactar el caso informal del teclado tardó **0,7 segundos**. No son tiempos de descarga inicial ni garantías para otros equipos; CPU puede ser mucho más lento, especialmente con reportes largos.

Se comprobaron la edición de los tres campos, copia y pegado exactos de la descripción corregida (con espacios y saltos), y el reporte original intacto al desplegarlo. El diseño a 360 px conservó el mismo ancho de documento sin desbordamiento horizontal.

El arnés local inyectó una excepción al comenzar la segunda redacción, después de editar un ticket real: los campos se conservaron y pudo copiarse el ticket anterior. La falla fue simulada; la primera redacción y el reintento usan el modelo real. Las solicitudes observadas descargaron recursos y no transmitieron el reporte en URL ni cuerpo.

`npm run build` pasó con comprobación estricta de TypeScript y Vite. [Captura de una descripción generada con el original visible](docs/descripcion-generada.jpg).

En el reintento real con «Ninguna computadora de la oficina tiene internet», el resultado fue «Hechos reportados: - Ninguna computadora de la oficina tiene internet.». El worker pasó directamente de clasificación a redacción sin volver a cargar el redactor; editar después el título no emitió nuevas solicitudes a ninguno de los modelos.
