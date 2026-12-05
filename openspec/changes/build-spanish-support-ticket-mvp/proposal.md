# Proposal

## Why

Convertir reportes de soporte escritos en español en tickets consistentes y fáciles de copiar, mediante una app de aprendizaje que pueda implementarse en un día. La clasificación local permite explorar IA en el navegador sin configurar servicios, cuentas ni claves.

## What Changes

- Crear una app de una pantalla con React, Vite y TypeScript, adaptable a móvil y escritorio.
- Permitir pegar un reporte y generar un ticket con una de cuatro categorías: Impresoras, Red, Software u Otros.
- Clasificar exclusivamente con Transformers.js y un modelo multilingüe pequeño compatible con navegador, descargado de Hugging Face al primer uso y reutilizado durante la sesión.
- Asignar títulos fijos según la categoría y conservar íntegro el reporte original; la IA no redacta ni resume.
- Mostrar estados de carga del modelo y clasificación, bloquear envíos vacíos o simultáneos y permitir reintentos ante errores.
- Copiar el ticket como texto plano y confirmar únicamente cuando la copia termine correctamente.
- Documentar ejecución, modelo y validación manual de los cuatro reportes solicitados, portapapeles y build de producción.
- Mantener fuera del alcance backend, base de datos, autenticación, claves de API, historial persistente, entrenamiento y generación de texto.

## Capabilities

### New Capabilities

- `support-ticket-generation`: generación y copia de tickets desde reportes en español, incluyendo clasificación local, carga diferida, estados de interfaz y recuperación de errores.

### Modified Capabilities

Ninguna. La inspección del repositorio y `openspec list --specs` confirman que todavía no hay código de aplicación ni capacidades existentes.

## Impact

- Inicializar el frontend y sus scripts de desarrollo, comprobación de tipos, build y previsualización en la raíz del repositorio.
- Incorporar React, Vite, TypeScript y `@huggingface/transformers`, con un worker para mantener la interfaz disponible durante la inferencia.
- Descargar pesos ONNX y recursos de ejecución en el navegador; no enviar reportes a servicios externos ni incorporar un servidor de inferencia.
- Agregar documentación de instalación, límites prácticos y resultados reales de verificación. La exactitud del modelo se comprobará durante la implementación, no se presupone en esta propuesta.
