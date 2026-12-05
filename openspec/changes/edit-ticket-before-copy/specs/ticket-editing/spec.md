# Spec Delta

## Purpose

Permitir corregir los campos de un ticket generado antes de compartirlo, aplicando las ediciones localmente y copiando exactamente el contenido vigente.

## ADDED Requirements

### Requirement: Inicialización del ticket editable

La app SHALL mostrar, en el panel de ticket de la pantalla actual, un campo de título, un selector de categoría y un área de descripción editables. Una generación exitosa SHALL inicializarlos con el título fijo asociado a la categoría sugerida, dicha categoría y el reporte original íntegro.

#### Scenario: Generación con el reporte de aceptación
- **WHEN** el usuario genera correctamente un ticket con «Desde que cambiamos el Wi-Fi, la laptop de caja no encuentra la impresora»
- **THEN** los tres controles muestran título sugerido, categoría sugerida y exactamente ese reporte como descripción
- **AND** la categoría sugerida es una de Impresoras, Red, Software u Otros sin exigir una predicción concreta para este reporte ambiguo

### Requirement: Edición local e independiente de campos

La app SHALL aplicar las correcciones de título, categoría y descripción inmediatamente en el ticket actual, sin guardar ni ejecutar inferencia. El selector SHALL ofrecer exactamente Impresoras, Red, Software y Otros. Cambiar un campo SHALL conservar los valores actuales de los otros dos.

#### Scenario: Cambiar categoría después de corregir el título
- **WHEN** el usuario cambia el título a «Laptop de caja no detecta la impresora» y luego selecciona una categoría distinta de la sugerida
- **THEN** conserva exactamente el título editado y la descripción vigente
- **AND** la categoría se actualiza de inmediato sin volver a clasificar

#### Scenario: Corregir la descripción
- **WHEN** el usuario edita la descripción de un ticket existente
- **THEN** título y categoría permanecen intactos y la nueva descripción queda disponible para copiar sin una acción de guardado
- **AND** no se envían las ediciones a ningún servidor

### Requirement: Copia de los valores vigentes

«Copiar ticket» SHALL copiar el título, la categoría y la descripción vigentes al pulsarlo. SHALL conservar el formato de texto plano existente, con `Título:`, `Categoría:`, una línea vacía y `Reporte:` en su propia línea antes de la descripción. SHALL preservar el texto introducido sin recortarlo ni reescribirlo.

#### Scenario: Copiar y pegar el ticket corregido
- **WHEN** el usuario edita los tres campos válidos, pulsa «Copiar ticket» y pega en un campo de texto
- **THEN** los tres valores pegados coinciden exactamente con los mostrados al copiar
- **AND** la salida usa «Reporte:» como etiqueta de la descripción y conserva espacios, acentos y saltos de línea

### Requirement: Validación de los campos para copiar

La app SHALL desactivar «Copiar ticket» si título o descripción están vacíos o contienen únicamente espacios en blanco. Restaurar contenido válido en ambos campos SHALL permitir copiar de nuevo cuando no haya una operación que bloquee la copia. La validación SHALL conservar el texto escrito.

#### Scenario: Título inválido
- **WHEN** el usuario borra el título o lo sustituye por espacios
- **THEN** «Copiar ticket» está desactivado sin modificar la categoría ni la descripción

#### Scenario: Descripción inválida
- **WHEN** el usuario borra la descripción o la sustituye por espacios y saltos de línea
- **THEN** «Copiar ticket» está desactivado sin modificar el título ni la categoría

#### Scenario: Restaurar los campos
- **WHEN** título y descripción vuelven a contener caracteres distintos de espacios en blanco y no hay una operación activa que bloquee la copia
- **THEN** «Copiar ticket» vuelve a estar habilitado y los textos mantienen sus espacios originales

### Requirement: Reemplazo solo después de generación exitosa

Una nueva generación exitosa SHALL sustituir juntos título, categoría y descripción con las sugerencias y el reporte de esa generación. Iniciar una generación o recibir un error SHALL conservar el ticket anterior y sus ediciones. Editar el reporte de entrada SHALL dejar intacto el ticket hasta una generación exitosa.

#### Scenario: Otro reporte generado correctamente
- **WHEN** después de corregir el ticket el usuario genera correctamente otro con «Ninguna computadora de la oficina tiene internet»
- **THEN** los campos se reemplazan por «Incidencia de red», «Red» y el nuevo reporte original
- **AND** no se arrastran el título, la categoría ni la descripción editados del ticket anterior

#### Scenario: Generación fallida después de editar
- **WHEN** el usuario intenta generar otro ticket y falla la carga del modelo o la clasificación
- **THEN** la app muestra el error y conserva todos los valores editados del ticket anterior
- **AND** permite reintentar y copiar ese ticket cuando sus campos son válidos y termina la operación

#### Scenario: Edición del reporte de entrada
- **WHEN** el usuario modifica únicamente el reporte de entrada sin completar una nueva generación
- **THEN** los tres campos del ticket anterior conservan sus valores actuales

### Requirement: Confirmación de copia correspondiente al contenido

La app SHALL confirmar «Ticket copiado» solo tras una escritura correcta en el portapapeles y mostrar un mensaje recuperable si falla. Al editar el ticket o reemplazarlo con otro SHALL retirar cualquier confirmación o error de copia anterior.

#### Scenario: Editar después de copiar
- **WHEN** el usuario modifica un campo tras ver «Ticket copiado»
- **THEN** desaparece esa confirmación y puede volver a copiar la nueva versión cuando los campos son válidos

#### Scenario: Copia rechazada
- **WHEN** el navegador rechaza copiar un ticket corregido
- **THEN** la app muestra un error sin confirmar éxito ni perder las ediciones y permite reintentar
