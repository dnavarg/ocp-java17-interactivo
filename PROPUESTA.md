# Java 17 OCP Lab (1Z0-829) — Propuesta de Proyecto

> **Objetivo:** Pasar del **66%** a aprobar con holgura (**+75%**) con una web limpia, interactiva y desplegable en **GitHub Pages** usando **React + Vite**, enfocada en detectar errores de compilación paso a paso.

---

## Documentos de la Propuesta

La propuesta está separada en tres archivos para mantener todo ordenado:

1. **[ARQUITECTURA-Y-FLUJOS.md](./ARQUITECTURA-Y-FLUJOS.md)**
   Diagramas Mermaid de navegación (`Tópico -> Tema -> Preguntas`), flujo interactivo de resolución y ciclo de estados de la pantalla de ejercicio, más la configuración para **GitHub Pages**.
2. **[MAQUETAS-UI.md](./MAQUETAS-UI.md)**
   Maquetas visuales de las 4 pantallas: menú limpio por tópicos, selector de temas y preguntas, vista de pregunta (arriba en inglés, abajo izquierda respuestas, abajo derecha código de ejemplo, más abajo compilador paso a paso) y vista post-`Submit`.
3. **[MODELO-DATOS.md](./MODELO-DATOS.md)**
   Estructura JSON para almacenar tópicos, temas, preguntas en inglés, código de ejemplo y pasos del compilador interactivo.

---

## Resumen del Flujo Elegido

1. **Menú limpio por Tópicos:** 6 bloques principales del examen 1Z0-829.
2. **Tópico -> Temas -> Set de Preguntas:** Seleccionas el tema y ves el listado de preguntas con su estado (`pendiente`, `correcta`, `incorrecta`).
3. **Pantalla de Pregunta:**
   - **Arriba:** Enunciado en **inglés** + código de la pregunta.
   - **Abajo izquierda:** Posibles respuestas + botón **Submit**.
   - **Abajo derecha:** Código de ejemplo para probar/inspeccionar.
   - **Más abajo:** **Compilador Interactivo** que al presionar **Submit** muestra la respuesta correcta y explica línea por línea por qué compila o falla.
