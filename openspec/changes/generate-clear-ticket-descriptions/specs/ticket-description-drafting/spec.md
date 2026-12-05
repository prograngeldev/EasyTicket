# Spec Delta

## Purpose

Redactar descripciones de soporte comprensibles en español a partir de reportes informales, manteniendo la inferencia local y la posibilidad de revisión humana.

## ADDED Requirements

### Requirement: Descripción clara basada en el reporte

La app SHALL generar una descripción breve en español como una lista breve de hechos reportados. Las instrucciones al modelo SHALL limitar la redacción a los hechos aportados, sin inventar causas, diagnósticos, soluciones ni urgencia; los datos ausentes SHALL dejarse sin completar.

#### Scenario: Reporte con contexto temporal
- **WHEN** se genera un ticket para «Desde que cambiamos el Wi-Fi, la laptop de caja no encuentra la impresora»
- **THEN** la descripción explica el problema de detección y el cambio previo de Wi-Fi con lenguaje comprensible
- **AND** no afirma que el cambio sea la causa ni añade reparaciones, alcance o impacto no reportados

#### Scenario: Reporte sin contexto adicional
- **WHEN** se genera un ticket para «Billfast se cierra al abrir la pantalla de facturación»
- **THEN** la descripción conserva el nombre Billfast y cuándo se cierra
- **AND** no completa contexto ni impacto ausentes

### Requirement: Redacción privada con carga diferida

La redacción SHALL ejecutarse en el navegador, sin enviar reportes a un servidor. El modelo generativo SHALL cargarse al primer uso y reutilizarse. La interfaz SHALL distinguir carga del redactor y redacción, bloquear envíos simultáneos e informar del mayor coste de la descarga inicial.

#### Scenario: Primera redacción y reutilización
- **WHEN** se generan dos tickets sucesivos en la misma sesión
- **THEN** el primero carga el redactor y ambos muestran el estado de redacción
- **AND** el segundo reutiliza la instancia y las solicitudes externas solo obtienen recursos, sin contener el reporte

### Requirement: Revisión y copia de la descripción generada

Una generación exitosa SHALL inicializar la descripción editable con la redacción obtenida, manteniendo título y categoría sugeridos existentes. El original SHALL seguir consultable por separado y la app SHALL invitar a revisar la redacción. La edición y la copia SHALL conservar su comportamiento actual.

#### Scenario: Corrección humana de una redacción
- **WHEN** el usuario corrige la descripción generada y copia el ticket
- **THEN** se copia la corrección exacta en el formato de texto plano existente
- **AND** editar no vuelve a ejecutar ninguno de los modelos y el original permanece intacto

### Requirement: Recuperación de fallos de redacción

Si falla la carga, la generación o la validación del resultado, la app SHALL mostrar un error claro y permitir reintentar. SHALL conservar el reporte original y el ticket anterior con sus ediciones hasta que termine correctamente una nueva generación; no presentará una copia literal como si fuera texto generado.

#### Scenario: Error después de corregir un ticket
- **WHEN** falla la redacción de otro ticket después de que el usuario editó el anterior
- **THEN** los tres campos anteriores conservan sus valores y vuelven a poder copiarse al terminar el intento
- **AND** se puede reintentar sin recargar la página
