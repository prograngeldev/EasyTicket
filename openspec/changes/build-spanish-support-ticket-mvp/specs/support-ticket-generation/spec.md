# Spec Delta

## Purpose

Convertir reportes de soporte técnico en español en tickets de formato estable, mediante clasificación local en el navegador y copia a texto plano.

## ADDED Requirements

### Requirement: Pantalla de generación accesible y adaptable

La app SHALL ofrecer una sola pantalla en español con un campo de reporte etiquetado, el botón «Generar ticket» y un área de resultado legible en móvil y escritorio.

#### Scenario: Uso en diferentes tamaños de pantalla
- **WHEN** el usuario abre la app en una pantalla de 360 px o de 1280 px de ancho
- **THEN** el campo, los controles y el resultado son utilizables sin desplazamiento horizontal
- **AND** los controles funcionan con teclado y los estados y errores se anuncian mediante tecnologías de asistencia

### Requirement: Validación de entrada y exclusión de solicitudes simultáneas

La app SHALL desactivar «Generar ticket» cuando el reporte no contenga caracteres distintos de espacios o haya una generación en curso.

#### Scenario: Campo vacío o con espacios
- **WHEN** el campo está vacío o contiene únicamente espacios y saltos de línea
- **THEN** «Generar ticket» está desactivado y no se inicia una descarga ni una clasificación

#### Scenario: Solicitud en curso
- **WHEN** se está cargando el modelo o clasificando un reporte
- **THEN** no se puede iniciar otra generación
- **AND** el resultado corresponde al reporte capturado al iniciar la solicitud

### Requirement: Inferencia privada en navegador

La app SHALL ejecutar toda la clasificación en el navegador, sin enviar el reporte a servicios externos ni requerir backend, claves de API, base de datos o inicio de sesión. Solo SHALL usar la IA para elegir una categoría.

#### Scenario: Clasificación sin servicio remoto
- **WHEN** el usuario genera un ticket con conexión disponible para descargar los recursos necesarios
- **THEN** el cálculo se ejecuta localmente y ninguna solicitud de red incluye el reporte
- **AND** el usuario no debe proporcionar credenciales

### Requirement: Carga diferida y reutilización del modelo

La app SHALL cargar el modelo al generar el primer ticket y reutilizar la instancia inicializada para los tickets siguientes durante la misma sesión.

#### Scenario: Primer uso
- **WHEN** el usuario abre la app y todavía no ha generado ningún ticket
- **THEN** no se descargan pesos del modelo
- **AND** al solicitar el primer ticket se muestra «Cargando modelo…» hasta que está disponible y después «Clasificando reporte…»

#### Scenario: Generación posterior
- **WHEN** el usuario genera otro ticket después de una inicialización correcta
- **THEN** la app reutiliza el modelo y muestra el estado de clasificación sin reinicializarlo

### Requirement: Clasificación en cuatro categorías

La app SHALL elegir mediante el modelo exactamente una categoría de Impresoras, Red, Software u Otros. Los cuatro reportes de aceptación SHALL producir las categorías indicadas.

#### Scenario: Reporte de impresora
- **WHEN** el usuario genera un ticket con «La laptop no encuentra la impresora»
- **THEN** la categoría es «Impresoras»

#### Scenario: Reporte de red
- **WHEN** el usuario genera un ticket con «Ninguna computadora de la oficina tiene internet»
- **THEN** la categoría es «Red»

#### Scenario: Reporte de software
- **WHEN** el usuario genera un ticket con «Billfast se cierra al abrir la pantalla de facturación»
- **THEN** la categoría es «Software»

#### Scenario: Reporte de otro dispositivo
- **WHEN** el usuario genera un ticket con «El teclado de la caja dejó de funcionar»
- **THEN** la categoría es «Otros»

### Requirement: Ticket con título fijo y reporte íntegro

La app SHALL mostrar título, categoría y reporte original. Los títulos SHALL ser «Incidencia de impresora» para Impresoras, «Incidencia de red» para Red, «Incidencia de software» para Software e «Incidencia de soporte» para Otros. El reporte SHALL conservar espacios, acentos y saltos de línea sin reescritura.

#### Scenario: Construcción del resultado
- **WHEN** la clasificación termina correctamente
- **THEN** se muestra el título fijo correspondiente, la categoría elegida y exactamente el reporte enviado
- **AND** no se generan resúmenes, diagnósticos ni soluciones

#### Scenario: Edición posterior del campo
- **WHEN** el usuario modifica el campo después de generar un ticket
- **THEN** el ticket existente y su copia conservan el reporte que lo originó hasta una nueva generación correcta

### Requirement: Copia de texto plano con confirmación fiable

La app SHALL permitir copiar un ticket generado como texto plano con los campos «Título:», «Categoría:» y «Reporte:». SHALL confirmar «Ticket copiado» solo después de una copia correcta y mostrar un error recuperable si el portapapeles falla.

#### Scenario: Copia correcta
- **WHEN** el usuario pulsa «Copiar ticket» con un ticket disponible y el navegador permite escribir al portapapeles
- **THEN** se copia el título, la categoría y el reporte íntegro como texto plano
- **AND** se confirma «Ticket copiado»

#### Scenario: Portapapeles denegado
- **WHEN** el navegador rechaza la copia
- **THEN** la app indica que no pudo copiarse el ticket y permite reintentar o seleccionar el texto visible
- **AND** no muestra una confirmación de éxito

### Requirement: Recuperación de errores de modelo y clasificación

La app SHALL mostrar mensajes claros y distintos para errores de carga y de clasificación, conservar la entrada y permitir reintentar sin recargar la página. Una generación fallida SHALL dejar de bloquear el botón cuando el campo no esté vacío.

#### Scenario: Falla de descarga
- **WHEN** la descarga del modelo falla
- **THEN** la app informa que no pudo cargarlo y permite volver a intentar la carga
- **AND** conserva el reporte escrito

#### Scenario: Falla de inferencia
- **WHEN** falla la clasificación después de cargar el modelo
- **THEN** la app informa que no pudo clasificar el reporte y permite una nueva generación
- **AND** no presenta un ticket nuevo como si la clasificación hubiera sido correcta

### Requirement: Ejecución de producción y verificación documentada

El proyecto SHALL proporcionar instrucciones de instalación, desarrollo, build y previsualización estática. La entrega SHALL identificar el modelo y distinguir las verificaciones realizadas en navegador de las pendientes.

#### Scenario: Build y previsualización
- **WHEN** se instalan las dependencias y se ejecutan los comandos documentados de build y previsualización
- **THEN** se obtiene una app estática que permite generar y copiar tickets sin backend de aplicación
- **AND** la documentación registra los resultados reales de los cuatro reportes, copia, carga, reintento y vista móvil
