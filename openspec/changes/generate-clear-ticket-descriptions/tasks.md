# Tasks

## 1. Redactor local

- [x] 1.1 Seleccionar una exportación generativa que funcione en navegador con el runtime instalado, fijar revisión/cuantización e implementar carga reutilizable, prompt conservador y validación; verificar redacciones reales del reporte Wi-Fi/impresora y Billfast y documentar tamaño y latencia.

## 2. Integración en la pantalla

- [x] 2.1 Ampliar worker, protocolo y cliente para devolver categoría y descripción, mostrando carga y redacción y conservando errores recuperables; verificar que el build pasa y que un fallo del redactor conserva el ticket anterior y permite reintentar.
- [x] 2.2 Inicializar el campo editable con la redacción, conservar el original por separado y mostrarlo consultable junto con una invitación breve a revisar; comprobar edición, copia exacta y original intacto en navegador, y actualizar la explicación del README.

## 3. Aceptación integrada

- [x] 3.1 Probar el build estático con varios reportes en español, revisar claridad, estructura y fidelidad, comprobar reutilización, carga y copia; verificar vista móvil, ejecutar `npm run build`, documentar evidencia y límites reales y cerrar el seguimiento OpenSpec.
