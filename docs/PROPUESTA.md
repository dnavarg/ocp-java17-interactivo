# Java 17 OCP Lab (1Z0-829) — Documentación del Proyecto

> **Objetivo:** Pasar del **66%** a aprobar con holgura (**+75%**) con una web limpia, interactiva y desplegada en **GitHub Pages** usando **React + Vite**, enfocada en comprender por qué Java 17 compila o falla paso a paso.
>
> **Sitio en vivo:** https://dnavarg.github.io/ocp-java17-interactivo/

---

## Documentos del Proyecto

La documentación técnica está organizada en cuatro archivos dentro de `docs/`:

1. **[ARQUITECTURA-Y-FLUJOS.md](./ARQUITECTURA-Y-FLUJOS.md)**
   Diagramas Mermaid (compatibles con tema claro y oscuro) de arquitectura de componentes, flujo de resolución dentro de `QuestionWorkspace.jsx`, ciclo de estados de pregunta/sandbox y pipeline del compilador Java 17, más la guía de despliegue en GitHub Pages.
2. **[MAQUETAS-UI.md](./MAQUETAS-UI.md)**
   Maquetas visuales de las pantallas actuales: menú de 15 capítulos, vista de capítulo con **Contenido estudiable** y **Banco de preguntas**, pregunta antes/después de `Submit Answer` (con opciones aleatorias sin letras y sandbox bloqueado hasta responder o desbloquear pista) y **Free Playground**.
3. **[MODELO-DATOS.md](./MODELO-DATOS.md)**
   Diagrama ER y esquemas reales para los **15 JSONs** de capítulos (`165` preguntas), las **46 lecciones** de contenido estudiable en `src/data/study/`, la carga diferida (`src/data/index.js`) y la persistencia en `localStorage`.

---

## Capacidades Implementadas

- **15 capítulos completos del examen 1Z0-829:** desde `01. Building Blocks` hasta `15. JDBC`, con al menos **10 preguntas por capítulo** (`165` preguntas en total: `50` preguntas oficiales de `ExamTopics 1Z0-829` y `115` de `OCP 17 Lab`).
- **Test Rápido (Quick Quiz):** modo configurable desde el menú principal (`QuickQuizSetup.jsx` + `QuickQuizView.jsx`) para practicar con **10 a 25 preguntas** aleatorias de todo el banco o de capítulos específicos, eligiendo si repetir o no las ya aprobadas, con barra de navegación numerada y resumen final por capítulo.
- **Contenido estudiable por capítulo (`46` lecciones):** analogías simples, reglas clave, tablas comparativas, diagramas interactivos de cómo decide `javac` (`CompilerFlowDiagram.jsx`), trampas típicas de Oracle, enlaces directos a las preguntas relacionadas del banco y sandbox ejecutable por lección.
- **Entrenamiento anti-memorización:**
  - Mezcla aleatoria de opciones (Fisher-Yates) al abrir o reintentar una pregunta.
  - Opciones sin prefijos de letra (`A.`, `B.`, `C.`, `D.`) para evitar memorizar por posición o letra.
  - **Live Java 17 Sandbox bloqueado** hasta hacer `Submit Answer`, con botón opcional **`Desbloquear sandbox (pista)`** si el estudiante decide usarlo antes.
- **Compilador Java 17 real (Nube y Local) + Free Playground:**
  - **Modo Nube:** Godbolt (`--release 17`) como motor principal con fallback automático a Wandbox y caché en memoria (`50` entradas).
  - **Modo Local:** servidor Node (`server/java-runner.mjs` en `127.0.0.1:3001`) usando `java --source 17` / `javac` del JDK local.
- **Explicaciones enriquecidas:** renderizador Markdown puro en React (`RichText.jsx`) con bloques de código resaltados, listas, tablas y alertas de trampa de examen.
