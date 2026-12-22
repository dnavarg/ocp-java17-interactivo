# Java 17 OCP Lab (1Z0-829)

Aplicación interactiva en **React + Vite** para preparar la certificación **Oracle Certified Professional: Java SE 17 Developer (1Z0-829)**, desplegada en **GitHub Pages**:

- **Sitio en vivo:** https://dnavarg.github.io/ocp-java17-interactivo/

## Características principales

- **15 capítulos completos (`165` preguntas):** `50` preguntas oficiales de `ExamTopics 1Z0-829` + `115` de `OCP 17 Lab` (mínimo 10 por capítulo).
- **Contenido estudiable (`46` lecciones):** analogías simples, reglas clave, tablas comparativas, diagramas interactivos de `javac` (`CompilerFlowDiagram`), trampas de examen y sandbox ejecutable por lección.
- **Test Rápido (10 a 25 preguntas):** arma quizzes aleatorios desde todo el banco o desde capítulos específicos, con opción para omitir o repetir preguntas ya aprobadas y resumen por capítulo.
- **Entrenamiento anti-memorización:** opciones mezcladas aleatoriamente sin letras (`A./B./C./D.`) y **Live Java 17 Sandbox** bloqueado hasta enviar respuesta (con desbloqueo manual opcional como pista).
- **Compilador Java 17 real:** modo **Nube** (Godbolt `--release 17` + fallback Wandbox) y modo **Local** (`server/java-runner.mjs`), además de **Compilador Libre** (`FreePlayground`).

## Desarrollo local

Requisitos: **Node.js 20+** y **JDK 17** (opcional para el runner local y pruebas con `javac`).

```bash
# Instalar dependencias
npm install

# Iniciar frontend en modo desarrollo
npm run dev

# (Opcional) Levantar runner local de Java 17 en http://127.0.0.1:3001
npm run runner

# Ejecutar validaciones y pruebas automatizadas
npm test

# Generar build de producción en dist/
npm run build
```

## Documentación técnica

- [docs/PROPUESTA.md](./docs/PROPUESTA.md) — Resumen funcional y objetivos del proyecto
- [docs/ARQUITECTURA-Y-FLUJOS.md](./docs/ARQUITECTURA-Y-FLUJOS.md) — Diagramas de arquitectura, flujos y despliegue
- [docs/MAQUETAS-UI.md](./docs/MAQUETAS-UI.md) — Maquetas de todas las pantallas
- [docs/MODELO-DATOS.md](./docs/MODELO-DATOS.md) — Esquemas JSON, guías estudiables y `localStorage`
