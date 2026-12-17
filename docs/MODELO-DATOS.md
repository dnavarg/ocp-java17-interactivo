# Modelo de Datos — Java 17 OCP Lab

Toda la aplicación funciona sin base de datos externa: las preguntas viven en **15 archivos JSON** bajo `src/data/`, las guías estudiables en **15 módulos JS** bajo `src/data/study/` (ambos con carga diferida por capítulo) y el progreso del usuario se persiste en `localStorage`.

---

## 1. Diagrama Entidad-Relación

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#E8EAF6', 'primaryTextColor': '#1A237E', 'primaryBorderColor': '#6366F1', 'lineColor': '#94A3B8', 'edgeLabelBackground': '#F1F5F9', 'tertiaryTextColor': '#0F172A', 'attributeBackgroundColorOdd': '#F8FAFC', 'attributeBackgroundColorEven': '#FFFFFF', 'fontSize': '14px'}}}%%
erDiagram
    TOPIC ||--|{ THEME : "contiene"
    THEME ||--|{ QUESTION : "agrupa"
    QUESTION ||--|{ COMPILER_STEP : "explica"
    TOPIC ||--|| STUDY_GUIDE : "tiene guia"
    STUDY_GUIDE ||--|{ STUDY_LESSON : "contiene"
    STUDY_LESSON }o--o{ QUESTION : "enlaza via relatedQuestions"
    QUESTION ||--o| LOCAL_STORAGE_PROGRESS : "guarda resultado"

    TOPIC {
        string topicId PK
        string title
        string description
    }
    THEME {
        string themeId PK
        string title
    }
    QUESTION {
        string id PK
        string source
        string difficulty
        boolean multiSelect
        string questionEn
    }
    COMPILER_STEP {
        int line
        string javacStatus
        string title
        string explanation
    }
    STUDY_GUIDE {
        string topicId PK
        string title
    }
    STUDY_LESSON {
        string id PK
        string shortTitle
        string title
    }
    LOCAL_STORAGE_PROGRESS {
        string questionId PK
        boolean isCorrect
        number updatedAt
    }
```

---

## 2. Capítulos y Preguntas (`src/data/*.json` y `src/data/index.js`)

- **`src/data/index.js`:** expone `TOPICS_META` (metadatos livianos de los 15 capítulos y sus IDs), `ALL_QUESTION_IDS` (`Set` con los 165 IDs) y `loadTopicData(topicId)` con caché en memoria (`topicCache`).
- **Archivos `01-building-blocks.json` .. `15-jdbc.json`:** cada archivo sigue esta estructura:

```json
{
  "topicId": "ch03-making-decisions",
  "title": "03. Making Decisions",
  "description": "if/else, pattern matching instanceof, switch expressions, yield y bucles",
  "themes": [
    {
      "themeId": "ch03-making-decisions-examtopics",
      "title": "ExamTopics 1Z0-829 (2)",
      "questions": [
        {
          "id": "ocp17-q20",
          "title": "ExamTopics #20",
          "difficulty": "medium",
          "multiSelect": false,
          "source": "ExamTopics 1Z0-829",
          "questionEn": "Given:\n\nWhat is the result?",
          "code": [
            "public class Test {",
            "    public static void main(String[] args) {",
            "        final int x = 2;",
            "        int y = x;",
            "        while (y<3) {",
            "            switch (y) {",
            "                case 0+x:",
            "                y++;",
            "                case 1:",
            "                y++;",
            "            }",
            "        }",
            "        System.out.println(y);",
            "    }",
            "}"
          ],
          "options": [
            { "key": "A", "text": "4" },
            { "key": "B", "text": "2" },
            { "key": "C", "text": "6" },
            { "key": "D", "text": "Compilation fails." }
          ],
          "correctAnswers": ["A"],
          "playground": {
            "code": ["..."],
            "expectedOutput": "Ejecuta en el sandbox para comprobar el resultado real con javac 17.",
            "hint": "Pregunta #20 de ExamTopics 1Z0-829. Presiona Submit Answer para ver la explicación paso a paso."
          },
          "compilerSteps": [
            {
              "line": 7,
              "title": "Evaluación de case 0+x y fall-through",
              "javacStatus": "OK",
              "explanation": "x es final int = 2 (constante en compilación)...",
              "examTrap": "Sin break después de case 0+x, el flujo cae al case 1."
            }
          ]
        }
      ]
    }
  ]
}
```

---

## 3. Contenido Estudiable (`src/data/study/*.js` y `src/data/study/index.js`)

- **`src/data/study/index.js`:** expone `STUDY_AVAILABLE` y `loadStudyGuide(topicId)` con carga diferida por capítulo.
- Cada módulo (`01-building-blocks.js` .. `15-jdbc.js`) exporta `{ topicId, title, intro, lessons }`, donde cada lección incluye:
  - `id`, `shortTitle`, `title`
  - `analogyTitle`, `analogy`
  - `summaryMarkdown`, `tableMarkdown`
  - `diagram: { title, subtitle, scenarios: [{ id, label, verdict, verdictLabel, code, nodes, note }] }`
  - `traps`: lista de trampas típicas del examen
  - `relatedQuestions`: arreglo de IDs (`ocp17-q*` o `ch*-q*`) validados contra `ALL_QUESTION_IDS`
  - `sandboxCode`: fragmento Java 17 listo para compilar en vivo

---

## 4. Persistencia Local (`src/utils/storage.js`)

- **`ocp-java17-progress-v1`:** objeto JSON indexado por `questionId`:
  `{ "ocp17-q20": { "selected": ["A"], "isCorrect": true, "updatedAt": 1797475521265 } }`
- **`ocp-color-scheme`:** preferencia de tema (`"light"` o `"dark"`), sincronizada con `<meta name="color-scheme">`.
