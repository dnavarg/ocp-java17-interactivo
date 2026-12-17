# Arquitectura y Diagramas de Flujo — Java 17 OCP Lab

Este documento describe la arquitectura de la aplicación en **React + Vite** (desplegable en **GitHub Pages**) y el flujo exacto de estudio diseñado para entrenar preguntas de compilación paso a paso.

---

## 1. Arquitectura de Navegación y Componentes

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#E8EAF6', 'primaryTextColor': '#1A237E', 'primaryBorderColor': '#6366F1', 'lineColor': '#7C8DA4', 'edgeLabelBackground': '#F1F5F9', 'tertiaryColor': '#F1F5F9', 'tertiaryTextColor': '#0F172A', 'clusterBkg': '#F8FAFC', 'clusterBorder': '#94A3B8', 'titleColor': '#0F172A', 'fontSize': '14px'}}}%%
flowchart TD
    classDef entrypoint fill:#ECEFF1,stroke:#455A64,stroke-width:1.5px,color:#263238,font-weight:bold
    classDef orchestrator fill:#E3F2FD,stroke:#1565C0,stroke-width:2px,color:#0D47A1,font-weight:bold
    classDef module fill:#E8EAF6,stroke:#3949AB,stroke-width:1.5px,color:#1A237E
    classDef storage fill:#F3E5F5,stroke:#6A1B9A,stroke-width:1.5px,color:#4A148C
    classDef terminal fill:#E8F5E9,stroke:#2E7D32,stroke-width:1.5px,color:#1B5E20,font-weight:bold

    HOME["Menu Principal por Topicos"]:::entrypoint
    TOPIC["Vista de Topico y Temas"]:::orchestrator
    QSET["Lista de Preguntas del Tema"]:::module
    SOLVER["Pantalla de Pregunta"]:::orchestrator
    DATA[("JSONs por Topico en src/data")]:::storage
    PROGRESS[("localStorage Progreso")]:::storage
    GHPAGES(["Build Static en GitHub Pages"]):::terminal

    HOME -->|"selecciona topico"| TOPIC
    TOPIC -->|"selecciona tema"| QSET
    QSET -->|"elige pregunta"| SOLVER
    DATA -->|"carga preguntas"| QSET
    SOLVER -->|"guarda resultado"| PROGRESS
    HOME -.->|"lee avance"| PROGRESS
    SOLVER -.->|"publicado via Vite"| GHPAGES

    linkStyle default stroke:#7C8DA4,stroke-width:2px
    linkStyle 5 stroke:#6366F1,stroke-width:2px,stroke-dasharray:4 2
    linkStyle 6 stroke:#6366F1,stroke-width:2px,stroke-dasharray:4 2
```

---

## 2. Flujo Interactivo dentro de una Pregunta

Representa la secuencia exacta desde que el usuario abre una pregunta hasta que usa el compilador paso a paso después de hacer **Submit**:

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#E8EAF6', 'primaryTextColor': '#1A237E', 'primaryBorderColor': '#6366F1', 'lineColor': '#7C8DA4', 'edgeLabelBackground': '#F1F5F9', 'tertiaryColor': '#F1F5F9', 'tertiaryTextColor': '#0F172A', 'fontSize': '14px'}}}%%
sequenceDiagram
    participant U as Usuario
    participant Q as Panel Pregunta EN
    participant A as Panel Respuestas
    participant P as Playground Codigo
    participant C as Compilador Paso a Paso

    U->>Q: Lee enunciado en ingles
    opt Quiere probar la idea antes
        U->>P: Edita o ejecuta codigo de ejemplo
        P-->>U: Muestra salida o pista rapida
    end
    U->>A: Selecciona opcion(es) y pulsa Submit
    A->>A: Evalua respuesta correcta vs elegida
    A-->>U: Muestra resultado (Correcto / Incorrecto)
    A->>C: Desbloquea explicacion paso a paso
    loop Navegacion linea por linea
        U->>C: Pulsa Siguiente / Anterior
        C-->>U: Resalta linea + estado javac + regla
    end
```

---

## 3. Ciclo de Estados de la Pantalla de Pregunta

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#E8EAF6', 'primaryTextColor': '#1A237E', 'primaryBorderColor': '#6366F1', 'lineColor': '#7C8DA4', 'edgeLabelBackground': '#F1F5F9', 'tertiaryColor': '#F1F5F9', 'tertiaryTextColor': '#0F172A', 'fontSize': '14px'}}}%%
stateDiagram-v2
    [*] --> SinResponder: Abre pregunta
    SinResponder --> OpcionMarcada: Elige A, B, C o D
    OpcionMarcada --> SinResponder: Cambia o limpia
    OpcionMarcada --> Evaluada: Pulsa Submit
    Evaluada --> ExplicandoPasoAPaso: Inicia Compilador Interactivo
    ExplicandoPasoAPaso --> ExplicandoPasoAPaso: Siguiente / Anterior paso
    ExplicandoPasoAPaso --> [*]: Siguiente pregunta o volver al tema
```

---

## 4. Despliegue en GitHub Pages (React + Vite)

- **Build:** `npm run build` genera `dist/` con HTML/CSS/JS estáticos.
- **Configuración Vite:** `base: '/ocp-java17-interactivo/'` en `vite.config.js`.
- **Navegación:** Manejo por estado de React (sin rutas complejas de servidor) para evitar errores 404 al recargar en GitHub Pages.
- **Automatización:** Workflow de GitHub Actions que ejecuta `npm ci`, `npm run build` y publica `dist/` en cada `git push` a `main`.
