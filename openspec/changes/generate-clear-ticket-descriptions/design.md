# Design

## Context

La pantalla actual conserva un ticket editable y actualiza sus tres campos únicamente al éxito de `Classifier.classify`. El worker usa SELECTRA para categoría y el cliente devuelve solo esa categoría. El nuevo pedido añade redacción de la descripción: el contrato anterior de descripción inicialmente literal queda sustituido, conservando el original por separado.

## Goals / Non-Goals

**Goals:** redactar en español sencillo dentro del navegador, mantener revisión manual y copia, y conservar el resultado anterior ante errores.

**Non-Goals:** cambiar la categoría con el modelo generativo, diagnosticar incidentes, recomendar soluciones, introducir backend o publicar el sitio.

## Decisions

- Usar `onnx-community/Qwen3-0.6B-ONNX`, revisión `79346d370dfae34801d26993fda9ae2372900fd0`, con Transformers.js existente y q4f16. Se usa WebGPU cuando hay adaptador con shader-f16 y se conserva WASM como alternativa si falta soporte o falla la inicialización acelerada. Sus pesos pesan **569.789.750 bytes**. La exportación OPT q4 de 403 MB no pudo inicializarse por falta del operador GatherBlockQuantized en CPU; la exportación elegida sí arrancó. La prueba inicial midió 45 segundos de carga y 33 segundos para el primer borrador en Chrome. La calidad se afina y se revisa con los casos de aceptación antes de completar las tareas.
- Mantener SELECTRA para categoría y títulos fijos. Crear un módulo de redacción reutilizable en el mismo worker; conservar una promesa de carga que se limpia si rechaza. Una nueva solicitud clasifica y redacta en secuencia y solo devuelve el ticket al completar ambas tareas.
- Desactivar el modo de razonamiento de Qwen3 mediante la plantilla de chat y limitar tokens de salida. Instruir al redactor a usar exclusivamente el reporte, tratado como datos, como lista breve de hechos, conservando cambios e impacto cuando estén expresamente reportados; no inferir causas ni completar hechos ausentes. Normalizar viñetas y verificar ausencia de contenido vacío o razonamiento antes de aceptar el resultado. El prompt reduce invenciones pero no garantiza fidelidad universal, por lo que se conserva revisión humana explícita.
- La descripción final usa viñetas bajo «Hechos reportados». El prototipo con tres apartados fijos resultó frágil con el modelo pequeño y producía campos ausentes engañosos; la lista centra la redacción en los hechos del reporte sin exigir datos nuevos.
- Extender el protocolo y cliente para transportar descripción y fases de carga/redacción. La pantalla deriva `busy` de todas las fases activas; conserva el estado editable hasta éxito, copia vigente y protección de confirmaciones obsoletas.
- Añadir al ticket el reporte original como metadato, separado del campo `report` editable ya usado por el serializador. Mostrarlo con un desplegable en el panel para comparación; nunca sobrescribirlo al editar ni incluirlo adicionalmente en la copia.
- Reutilizar pruebas locales y arnés temporal para comprobar inferencia real, edición/copia, reutilización y fallas de redacción. Medir en Chrome el tiempo real y documentar descarga, dispositivo de ejecución y límites. Ejecutar build y verificar los archivos compilados.

Fuentes: [modelo base y modo sin razonamiento](https://huggingface.co/Qwen/Qwen3-0.6B), [exportación ONNX](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX). La API pública del repositorio confirma revisión y tamaños; aún debe comprobarse la inferencia real.

## Risks / Trade-offs

- [Mayor descarga y memoria] → q4, carga diferida y reutilización; informar del coste y medir latencia.
- [Invenciones o atribuciones causales incorrectas] → instrucciones conservadoras, casos de aceptación revisados, original visible y texto editable; no afirmar que el prompt garantice exactitud.
- [Salida incompleta o mal estructurada] → longitud acotada y validación; error recuperable que conserva el ticket anterior.
- [Regresión de las correcciones humanas] → aplicar el nuevo ticket solo tras completar clasificación y redacción, conservando la edición y serialización existentes.
