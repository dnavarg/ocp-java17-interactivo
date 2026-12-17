# Modelo de Datos (JSON) — Java 17 OCP Lab

Para que agregar nuevas preguntas sea rápido y limpio, cada tópico vive en un archivo JSON dentro de `src/data/` (por ejemplo `02-poo-records-sealed.json`).

---

## Estructura de un Tópico -> Temas -> Preguntas

```json
{
  "topicId": "poo-records-sealed",
  "title": "POO, Records & Sealed Classes",
  "description": "Overriding, final, records, sealed y permits",
  "themes": [
    {
      "themeId": "records",
      "title": "Records",
      "questions": [
        {
          "id": "rec-03",
          "difficulty": "medium",
          "questionEn": "What is the result of compiling and executing the following code?",
          "code": [
            "public record Packet(int id, String... tags) {",
            "    public Packet {",
            "        if (id < 0) throw new IllegalArgumentException();",
            "        tags = new String[]{\"default\"};",
            "    }",
            "}"
          ],
          "options": [
            { "key": "A", "text": "Compilation fails at line 1" },
            { "key": "B", "text": "Compilation fails at line 2" },
            { "key": "C", "text": "Compilation fails at line 4" },
            { "key": "D", "text": "Compiles without errors" }
          ],
          "correctAnswers": ["D"],
          "playground": {
            "code": [
              "var p = new Packet(1, \"a\");",
              "System.out.println(Arrays.toString(p.tags()));"
            ],
            "expectedOutput": "[default]"
          },
          "compilerSteps": [
            {
              "line": 1,
              "title": "Declaracion del record",
              "javacStatus": "OK",
              "explanation": "Un record si acepta varargs como ultimo componente. Java genera campos private final int id y private final String[] tags."
            },
            {
              "line": 2,
              "title": "Compact constructor",
              "javacStatus": "OK",
              "explanation": "El compact constructor no lleva parentesis. Recibe implicitamente los parametros id y tags."
            },
            {
              "line": 4,
              "title": "Reasignacion del parametro tags",
              "javacStatus": "OK",
              "explanation": "En este punto tags es el parametro local, no el campo final this.tags. Por eso reasignarlo es valido; al terminar el bloque Java asigna this.tags = tags.",
              "examTrap": "Oracle suele poner reasignaciones en compact constructors para hacerte creer que violan final."
            }
          ]
        }
      ]
    }
  ]
}
```

---

## Ventajas de este formato

1. **Multi-respuesta lista:** `correctAnswers` es un array (`["D"]` o `["A", "C"]`), igual que las preguntas *"Choose two"* del examen 1Z0-829.
2. **Compilador interactivo desacoplado:** `compilerSteps` guarda cada paso con su número de línea, estado de `javac` (`OK` o `ERROR`), explicación en español simple y la `examTrap` asociada.
3. **Cero backend obligatorio:** Todo corre instantáneo en el navegador y se publica directo en **GitHub Pages**.
