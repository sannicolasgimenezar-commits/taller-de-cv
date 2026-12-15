# Taller de CV

[![Probar y publicar](https://github.com/sannicolasgimenezar-commits/taller-de-cv/actions/workflows/pruebas.yml/badge.svg)](https://github.com/sannicolasgimenezar-commits/taller-de-cv/actions/workflows/pruebas.yml)

**Demo:** https://sannicolasgimenezar-commits.github.io/taller-de-cv/

Editor de currículum que corre entero en el navegador: se escribe a la izquierda, se ve la hoja A4 a la derecha, y se imprime o se guarda como PDF con texto real (seleccionable y legible por un sistema ATS). Los datos no salen del dispositivo: no hay servidor, cuentas ni analítica.

Proyecto de práctica con un perfil de ejemplo ficticio. Está pensado para mostrar decisiones de frontend que importan en producción: modelo de datos versionado, entradas no confiables, accesibilidad medida y una salida de impresión cuidada.

## Qué hace

- **Tres plantillas** (Clásica, Moderna, Compacta) y color de acento. El color se oscurece automáticamente si no llega a contraste 4.5:1 sobre papel blanco (WCAG AA).
- **Revisión para ATS** con puntaje y recomendaciones concretas: correo válido, resumen con extensión adecuada, puestos con fechas y logros, porcentaje de logros con números, y páginas reales según la plantilla elegida.
- **Orden y visibilidad de secciones**, con botones (no solo arrastrar), así que funciona con teclado.
- **Guardado automático** en `localStorage`, tolerante a navegación privada, cuota llena y datos corruptos.
- **Importar y exportar JSON.** Un archivo de la versión anterior del formato se migra al abrirlo.
- **Español e inglés** en la interfaz y en los títulos de la hoja.
- **Impresión A4** con `@page`: se oculta todo salvo la hoja y las guías de corte entre páginas solo se ven en pantalla.

## Decisiones de diseño

| Decisión | Por qué |
|---|---|
| La lógica vive en `src/logica/` sin React ni DOM | Se prueba en milisegundos con Vitest y se puede reutilizar |
| Todo lo que entra (archivo importado, almacenamiento) pasa por `normalizar` | Descarta campos desconocidos, acota largos y cantidades, reemplaza ids inválidos y no confía en los tipos. Hay una prueba con un `__proto__` envenenado |
| Formato con `version` y una función por salto (`1 → 2`) | Los archivos exportados hace meses siguen abriendo. Agregar la v3 es agregar una función |
| La hoja usa solo HTML semántico (`h1`, `h2`, `ul`, `dl`), sin imágenes ni tablas ni columnas | Es lo que mejor leen los ATS y los lectores de pantalla. El PDF resultante tiene texto extraíble |
| Las páginas se miden en la vista previa y se pasan a la revisión | Contar palabras no predice cuándo se pasa de una hoja: la prueba E2E lo mostró y se cambió el criterio |
| Sin librería de estado ni de formularios | El estado es un único objeto inmutable y las operaciones son funciones puras (`src/logica/edicion.js`) |
| Sin generador de PDF en JavaScript | El navegador ya imprime bien; evita dependencias y mantiene el texto como texto |

## Cómo se prueba

```bash
npm install
npm test          # 53 pruebas unitarias (Vitest)
npm run build
npx playwright install chromium
npm run e2e       # 11 recorridos en Chromium real
```

Las pruebas de navegador cubren: edición en vivo y cambio de plantilla, reordenamiento, revisión ATS, persistencia al recargar, datos corruptos, exportar e importar (incluida la migración de un archivo v1 y tres tipos de archivo inválido), idioma, teclado, **accesibilidad con axe (WCAG 2.2 AA)** en cada panel, impresión a PDF, un CV de varias páginas y un teléfono de 360 px sin desborde horizontal. Cualquier error en la consola hace fallar la prueba.

## Desarrollo

```bash
npm run dev       # servidor local con recarga
```

React 19, Vite, Vitest, Playwright y `@axe-core/playwright`. Las tipografías (Source Sans 3 y Source Serif 4) se incluyen con la aplicación: no se piden a servicios externos.

## Límites conocidos

- La vista previa en pantallas muy chicas se escala para entrar y el texto de la hoja queda pequeño; el PDF no se ve afectado.
- El cálculo de páginas usa las mismas medidas que `@page`, pero cada navegador reparte los cortes con pequeñas diferencias.
- La revisión ATS es una guía de buenas prácticas, no emula a ningún sistema en particular.
- Una sola foto o columnas laterales quedaron fuera a propósito, porque suelen empeorar la lectura automática.
