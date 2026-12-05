# Tasks

## 1. Base del frontend

- [x] 1.1 Inicializar React, Vite y TypeScript en la raíz sin sobrescribir OpenSpec; agregar scripts `dev`, `build` con comprobación de tipos y `preview`, dependencias y lockfile; verificar instalación y build inicial correctos.
- [x] 1.2 Documentar en README la versión compatible de Node y los comandos `npm install`, `npm run dev`, `npm run build` y `npm run preview`; verificar que los comandos coinciden con los scripts creados y arrancan la app.

## 2. Clasificador local y carga diferida

- [x] 2.1 Verificar los archivos ONNX cuantizados del modelo `iagovar/zeroshot_selectra_medium_onnx` (seleccionado tras comparar MiniLM y SELECTRA según el diseño), fijar una revisión compatible e integrar `@huggingface/transformers` con WASM en un worker; comprobar en navegador una clasificación real y documentar modelo, revisión, cuantización y tamaño observado de descarga.
- [x] 2.2 Implementar inicialización diferida mediante promesa compartida, mensajes tipados de estado y limpieza de inicialización rechazada; verificar que abrir la página no descarga pesos, el primer envío carga el modelo y el segundo reutiliza la instancia.
- [x] 2.3 Configurar las cuatro descripciones candidatas, plantilla en español, clasificación exclusiva y validación de salida; comprobar temprano los cuatro reportes de aceptación y registrar las categorías observadas, ajustando la configuración y repitiendo si es necesario sin introducir reglas que reemplacen al modelo.
- [x] 2.4 Manejar fallos de carga, clasificación y worker con mensajes diferenciados y reintento; provocar fallas controladas, comprobar que un nuevo intento funciona sin recargar y documentar cómo se verificaron.

## 3. Formulario y ticket

- [x] 3.1 Implementar la pantalla en español con textarea etiquetado y «Generar ticket», estados de carga y clasificación y bloqueo de entradas vacías o envíos simultáneos; verificar campo vacío, espacios, doble clic y retorno a estado utilizable tras error.
- [x] 3.2 Implementar mapa fijo de títulos y ticket con copia inmutable del reporte enviado; verificar las cuatro correspondencias de títulos y que acentos, espacios y saltos de línea se conservan aunque se edite después el formulario.
- [x] 3.3 Aplicar CSS adaptable, resultado con texto multilínea, foco visible y anuncios accesibles de estado y error; verificar teclado y anchos de 360 px y 1280 px sin desbordamiento horizontal.

## 4. Copia del ticket

- [x] 4.1 Añadir serialización de título, categoría y reporte según el formato del diseño y botón «Copiar ticket»; pegar el resultado en otro campo y comprobar igualdad del texto y confirmación solo tras escritura correcta.
- [x] 4.2 Manejar rechazo o ausencia del portapapeles con mensaje y reintento y conservar texto seleccionable; comprobar una falla controlada sin confirmación de éxito y documentar uso de localhost o HTTPS.

## 5. Aceptación integrada y entrega

- [x] 5.1 Ejecutar `npm run build` y `npm run preview` y repetir en el build de producción el flujo con «La laptop no encuentra la impresora» → Impresoras, «Ninguna computadora de la oficina tiene internet» → Red, «Billfast se cierra al abrir la pantalla de facturación» → Software y «El teclado de la caja dejó de funcionar» → Otros; registrar resultados reales y resolver cualquier discrepancia antes de marcar completado.
- [x] 5.2 Verificar en la app de producción carga inicial, reutilización, errores recuperables, copia real, conservación del reporte y presentación móvil; revisar las solicitudes de red para comprobar que ninguna transmite el reporte y registrar navegador y evidencia.
- [x] 5.3 Actualizar la sección de verificación del README y entregar modelo final elegido, comandos de ejecución y resultados comprobados; comprobar que cualquier limitación o comprobación pendiente está identificada explícitamente y que no se presenta una simulación como inferencia real.
