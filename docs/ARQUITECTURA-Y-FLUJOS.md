# Arquitectura y Diagramas de Flujo — Java 17 OCP Lab

Este documento describe la arquitectura real de **Java 17 OCP Lab (1Z0-829)** en **React + Vite** (desplegada en **GitHub Pages**) y los flujos de estudio, bloqueo anti-spoilers y compilación Java 17.

> Todos los diagramas utilizan una paleta **Dual-Mode** (`theme: 'base'`) para mantenerse legibles tanto sobre fondo oscuro como sobre fondo claro.

---

## 1. Arquitectura de Componentes, Datos y Motores

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#E8EAF6', 'primaryTextColor': '#1A237E', 'primaryBorderColor': '#6366F1', 'lineColor': '#94A3B8', 'edgeLabelBackground': '#F1F5F9', 'tertiaryColor': '#F1F5F9', 'tertiaryTextColor': '#0F172A', 'clusterBkg': '#F8FAFC', 'clusterBorder': '#94A3B8', 'titleColor': '#0F172A', 'textColor': '#0F172A', 'fontSize': '14px'}}}%%
flowchart TD
    classDef entrypoint fill:#ECEFF1,stroke:#455A64,stroke-width:1.5px,color:#263238,font-weight:bold
    classDef orchestrator fill:#E3F2FD,stroke:#1565C0,stroke-width:2px,color:#0D47A1,font-weight:bold
    classDef module fill:#E8EAF6,stroke:#3949AB,stroke-width:1.5px,color:#1A237E
    classDef core fill:#EDE7F6,stroke:#5E35B1,stroke-width:1px,color:#311B92
    classDef storage fill:#F3E5F5,stroke:#6A1B9A,stroke-width:1.5px,color:#4A148C
    classDef external fill:#FFF3E0,stroke:#E65100,stroke-width:1.5px,color:#BF360C,stroke-dasharray:4 2

    APP["App.jsx + Header.jsx"]:::entrypoint
    MENU["TopicMenu.jsx (15 Capitulos)"]:::orchestrator
    QSETUP["QuickQuizSetup.jsx (10-25)"]:::module
    QQUIZ["QuickQuizView.jsx"]:::orchestrator
    FREE["FreePlayground.jsx"]:::module
    TVIEW["TopicView.jsx"]:::orchestrator
    STUDY["StudyModule.jsx + CompilerFlowDiagram"]:::module
    QWORK["QuestionWorkspace.jsx + CompilerStepper"]:::module
    RICH["RichText.jsx + javaHighlight.jsx"]:::core
    QDATA[("src/data/index.js + 15 JSONs")]:::storage
    SDATA[("src/data/study/index.js + 15 JS")]:::storage
    STORE[("storage.js (localStorage)")]:::storage
    JCOMP["javaCompiler.js"]:::core
    CLOUD["Godbolt / Wandbox API"]:::external
    LOCAL["server/java-runner.mjs"]:::external

    APP -->|"menu principal"| MENU
    APP -->|"modo libre"| FREE
    MENU -->|"test rapido"| QSETUP
    QSETUP -->|"inicia sesion"| QQUIZ
    QQUIZ -->|"renderiza pregunta"| QWORK
    MENU -->|"loadTopicData()"| TVIEW
    TVIEW -->|"tab Contenido estudiable"| STUDY
    TVIEW -->|"tab Banco de preguntas"| QWORK
    STUDY -.->|"abre pregunta relacionada"| QWORK
    QWORK -->|"renderiza explicaciones"| RICH
    QDATA -->|"carga diferida (165)"| TVIEW
    QDATA -->|"carga diferida"| QQUIZ
    SDATA -->|"carga diferida (46)"| STUDY
    QWORK -->|"saveQuestionResult()"| STORE
    APP -.->|"loadProgress() y tema"| STORE
    QWORK -->|"compileAndRunJava()"| JCOMP
    STUDY -->|"compileAndRunJava()"| JCOMP
    FREE -->|"compileAndRunJava()"| JCOMP
    JCOMP -.->|"modo nube"| CLOUD
    JCOMP -.->|"modo local"| LOCAL

    linkStyle default stroke:#94A3B8,stroke-width:2px
    linkStyle 8 stroke:#6366F1,stroke-width:2px,stroke-dasharray:4 2
    linkStyle 14 stroke:#6366F1,stroke-width:2px,stroke-dasharray:4 2
    linkStyle 18 stroke:#F59E0B,stroke-width:2px,stroke-dasharray:4 2
    linkStyle 19 stroke:#F59E0B,stroke-width:2px,stroke-dasharray:4 2
```

---

## 2. Flujo Interactivo dentro de una Pregunta

Representa la secuencia exacta dentro de `QuestionWorkspace.jsx`, incluyendo la mezcla aleatoria de opciones sin letras, el bloqueo preventivo del **Live Java 17 Sandbox** y el desbloqueo del **Interactive Compiler — Paso a Paso** tras responder:

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#E8EAF6', 'primaryTextColor': '#1A237E', 'primaryBorderColor': '#6366F1', 'actorBkg': '#E8EAF6', 'actorBorder': '#6366F1', 'actorTextColor': '#1A237E', 'actorLineColor': '#94A3B8', 'signalColor': '#94A3B8', 'signalTextColor': '#3B82F6', 'labelBoxBkgColor': '#E2E8F0', 'labelBoxBorderColor': '#64748B', 'labelTextColor': '#0F172A', 'loopTextColor': '#3B82F6', 'activationBkgColor': '#DBEAFE', 'activationBorderColor': '#3B82F6', 'noteBkgColor': '#FEF3C7', 'noteTextColor': '#78350F', 'noteBorderColor': '#F59E0B', 'fontSize': '14px'}}}%%
sequenceDiagram
    participant U as Usuario
    participant QW as QuestionWorkspace
    participant SB as Live Sandbox
    participant JC as javaCompiler.js
    participant CS as CompilerStepper
    participant ST as storage.js

    U->>+QW: Abre pregunta
    QW-->>U: Mezcla opciones sin letras (SB y CS bloqueados)
    opt Pide pista antes de responder
        U->>+SB: Pulsa Desbloquear sandbox (pista)
        U->>SB: Pulsa Compilar y ejecutar
        SB->>+JC: compileAndRunJava(code, mode)
        JC-->>-SB: Salida javac / stdout / error
        SB-->>-U: Muestra resultado en modo pista
    end
    U->>QW: Elige opcion(es) y pulsa Submit Answer
    QW->>ST: saveQuestionResult(id, selected, correct)
    QW-->>U: Banner Correcto / Incorrecto + badges
    QW->>SB: Desbloquea Live Sandbox
    QW->>+CS: Desbloquea explicacion paso a paso
    loop Navegacion linea por linea
        U->>CS: Pulsa Siguiente / Anterior
        CS-->>U: Resalta linea + estado javac + RichText
    end
    deactivate CS
    deactivate QW
```

---

## 3. Ciclo de Estados de `QuestionWorkspace.jsx`

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#E8EAF6', 'primaryTextColor': '#1A237E', 'primaryBorderColor': '#6366F1', 'lineColor': '#94A3B8', 'edgeLabelBackground': '#F1F5F9', 'labelBackgroundColor': '#F1F5F9', 'tertiaryColor': '#F1F5F9', 'tertiaryTextColor': '#0F172A', 'textColor': '#0F172A', 'transitionColor': '#94A3B8', 'transitionLabelColor': '#0F172A', 'stateBkg': '#E8EAF6', 'stateLabelColor': '#1A237E', 'specialStateColor': '#94A3B8', 'compositeBackground': '#F8FAFC', 'compositeTitleBackground': '#E2E8F0', 'altBackground': '#F8FAFC', 'fontSize': '14px'}}}%%
stateDiagram-v2
    [*] --> SinResponder: Abre pregunta (opciones mezcladas)
    SinResponder --> ModoPista: Pulsa Desbloquear sandbox (pista)
    ModoPista --> OpcionMarcada: Selecciona respuesta(s)
    SinResponder --> OpcionMarcada: Selecciona respuesta(s)
    OpcionMarcada --> SinResponder: Desmarca seleccion
    OpcionMarcada --> Evaluada: Pulsa Submit Answer
    Evaluada --> ExplicandoPasoAPaso: Activa Sandbox y CompilerStepper
    ExplicandoPasoAPaso --> ExplicandoPasoAPaso: Siguiente / Anterior paso
    Evaluada --> SinResponder: Intentar de nuevo (remezcla y rebloquea)
    ExplicandoPasoAPaso --> [*]: Siguiente pregunta o volver al tema
```

---

## 4. Pipeline de Compilación Java 17 (`javaCompiler.js`)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#E8EAF6', 'primaryTextColor': '#1A237E', 'primaryBorderColor': '#6366F1', 'lineColor': '#94A3B8', 'edgeLabelBackground': '#F1F5F9', 'tertiaryColor': '#F1F5F9', 'tertiaryTextColor': '#0F172A', 'clusterBkg': '#F8FAFC', 'clusterBorder': '#94A3B8', 'titleColor': '#0F172A', 'textColor': '#0F172A', 'fontSize': '14px'}}}%%
flowchart LR
    classDef entrypoint fill:#ECEFF1,stroke:#455A64,stroke-width:1.5px,color:#263238,font-weight:bold
    classDef orchestrator fill:#E3F2FD,stroke:#1565C0,stroke-width:2px,color:#0D47A1,font-weight:bold
    classDef core fill:#EDE7F6,stroke:#5E35B1,stroke-width:1px,color:#311B92
    classDef external fill:#FFF3E0,stroke:#E65100,stroke-width:1.5px,color:#BF360C,stroke-dasharray:4 2
    classDef terminal fill:#E8F5E9,stroke:#2E7D32,stroke-width:1.5px,color:#1B5E20,font-weight:bold

    RAW["Codigo Java libre"]:::entrypoint -->|"imports y class prog"| PREP["prepareJavaSource()"]:::core
    PREP --> CACHE{"Cache LRU (50)"}:::orchestrator
    CACHE -->|"hit (0 ms)"| OUT(["Salida en UI"]):::terminal
    CACHE -->|"miss"| MODE{"compilerMode"}:::orchestrator
    MODE -->|"local"| LOCAL["server/java-runner.mjs"]:::external
    MODE -->|"cloud"| GODBOLT["Godbolt (--release 17)"]:::external
    GODBOLT -.->|"si falla"| WANDBOX["Wandbox API (fallback)"]:::external
    LOCAL -->|"remapCompilerLines()"| OUT
    GODBOLT -->|"remapCompilerLines()"| OUT
    WANDBOX -->|"remapCompilerLines()"| OUT

    linkStyle default stroke:#94A3B8,stroke-width:2px
    linkStyle 6 stroke:#F59E0B,stroke-width:2px,stroke-dasharray:4 2
```

---

## 5. Desarrollo Local y Despliegue en GitHub Pages

- **Comandos locales:**
  - `npm run dev` — inicia Vite en modo desarrollo.
  - `npm run runner` — levanta `server/java-runner.mjs` (`http://127.0.0.1:3001/compile`) usando el JDK 17 local (`java -Xmx128m --source 17` + fallback `javac`/`java`).
  - `npm test` — ejecuta `scripts/validate.mjs` (integridad de los 15 JSONs, enlaces `relatedQuestions`, tests unitarios de `javaCompiler.js`, `javaTokenizer.js` y `richTextParser.js`, y compilación `javac --release 17`).
  - `npm run build` — genera `dist/` con chunks separados por capítulo (`src/data/*.json` y `src/data/study/*.js`).
- **Configuración Vite:** `base: '/ocp-java17-interactivo/'` en `vite.config.js`.
- **Automatización:** Workflow `Deploy to GitHub Pages` (GitHub Actions) que ejecuta `npm ci`, `npm test`, `npm run build` y publica `dist/` automáticamente en cada `git push` a `main`.
