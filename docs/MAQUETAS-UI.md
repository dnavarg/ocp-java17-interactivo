# Maquetas de Interfaz (Wireframes) — Java 17 OCP Lab

Diseño pensado para ser **limpio, sin distracciones** y con soporte para **tema claro y oscuro**, manteniendo la regla anti-memorización (opciones aleatorias sin letras y sandbox bloqueado hasta responder o pedir pista).

---

## Pantalla 1: Menú Principal (15 Capítulos)

```text
+-----------------------------------------------------------------------------+
|  Java 17 OCP Lab (1Z0-829)   [Nube | Local] [Compilador Libre] [Tema] [Reset]|
|                                                        Progreso: 42 / 165   |
+-----------------------------------------------------------------------------+
|  [ ⚡ Test Rápido (10 a 25 preguntas) ]        [ Configurar Test Rápido -> ]|
+-----------------------------------------------------------------------------+
|  Selecciona un Capitulo para estudiar o practicar:                          |
|                                                                             |
|  +------------------------------+   +------------------------------+        |
|  | 01. Building Blocks          |   | 02. Operators                |        |
|  | Scope, var, GC, primitives   |   | Precedence, promotion, cast  |        |
|  | [14 preguntas]     Guia 100% |   | [10 preguntas]     Guia 100% |        |
|  +------------------------------+   +------------------------------+        |
|  ... hasta 15. JDBC (10 preguntas por capitulo minimo, 165 en total) ...    |
+-----------------------------------------------------------------------------+
```

---

## Pantalla 2: Vista de Capítulo (`Contenido estudiable` + `Banco de preguntas`)

Al entrar en un capítulo puedes alternar entre dos pestañas:
- **`Contenido estudiable`:** lecciones paso a paso, analogía simple, reglas y tablas, diagrama interactivo del compilador (`CompilerFlowDiagram`), trampas de Oracle, chips clicables a preguntas del banco y sandbox ejecutable por lección.
- **`Banco de preguntas`:** selector de temas (incluyendo `ExamTopics 1Z0-829`) y listado de preguntas con su estado (`[OK]`, `[X]`, `[ ]`).

```text
+-----------------------------------------------------------------------------+
|  <- Volver a Capitulos | 03. Making Decisions                               |
|  [ Contenido estudiable ]   [ Banco de preguntas (12) ]                     |
+-----------------------------------------------------------------------------+
|  TEMAS DEL CAPITULO             |  PREGUNTAS DISPONIBLES                    |
|  ------------------------------ |  ---------------------------------------- |
|  > if / Pattern Matching  (5/5) |  #1  Pattern matching && vs ||       [OK] |
|    switch & yield         (3/5) |  #2  Switch expression sin default   [X]  |
|    ExamTopics 1Z0-829     (1/2) |  #3  ExamTopics #20 [ExamTopics 1Z0-829]  |
+-----------------------------------------------------------------------------+
```

---

## Pantalla 3: Pregunta (Antes de pulsar `Submit Answer`)

Distribución diseñada para evitar pistas involuntarias:
- **Arriba:** Enunciado en **inglés** + código original sin modificar + badge de fuente (`ExamTopics 1Z0-829` u `OCP 17 Lab`).
- **Abajo izquierda:** Opciones en **orden aleatorio y sin letras (`A./B./C./D.`)** + botón `Submit Answer`.
- **Abajo derecha:** **Live Java 17 Sandbox bloqueado** (con opción manual de `Desbloquear sandbox (pista)`).
- **Más abajo:** **Interactive Compiler — Paso a Paso** bloqueado hasta enviar la respuesta.

```text
+-----------------------------------------------------------------------------+
|  <- Volver al Tema | ExamTopics 1Z0-829 · #1 de 2 — ExamTopics #20          |
+-----------------------------------------------------------------------------+
|  QUESTION (EN)                            [ExamTopics 1Z0-829]  03. Making  |
|  Given: What is the result?                                                 |
|                                                                             |
|  1  public class Test {                                                     |
|  2      public static void main(String[] args) {                            |
|  3          final int x = 2;                                                |
|  4          int y = x;                                                      |
|  ...                                                                        |
+-------------------------------------+---------------------------------------+
|  ANSWERS (orden aleatorio):         |  LIVE JAVA 17 SANDBOX     [Bloqueado] |
|  ( ) 2                              |  El sandbox esta bloqueado para no    |
|  ( ) 4                              |  adelantar la respuesta ni la salida  |
|  ( ) Compilation fails.             |  del compilador. Responde y presiona  |
|  ( ) 3                              |  Submit Answer, o desbloquealo si     |
|                                     |  necesitas probar el codigo.          |
|  [        Submit Answer        ]    |  [ Desbloquear sandbox (pista) ]      |
+-------------------------------------+---------------------------------------+
|  INTERACTIVE COMPILER — PASO A PASO                  [Bloqueado hasta Submit|
|  Selecciona tu respuesta y presiona Submit Answer para activar la           |
|  explicacion linea por linea del compilador.                                |
+-----------------------------------------------------------------------------+
```

---

## Pantalla 4: Pregunta (Después de pulsar `Submit Answer`)

Al enviar la respuesta se desbloquean tanto el **Live Java 17 Sandbox** como el **Interactive Compiler — Paso a Paso**, y las opciones muestran los badges `✓ Correcta` / `✗ Tu elección`:

```text
+-----------------------------------------------------------------------------+
|  ANSWERS:                           |  LIVE JAVA 17 SANDBOX                 |
|  ( ) 2                              |  [Copiar pregunta]       [Restaurar]  |
|  (*) 4                [✓ Correcta]  |  1  public class Test { ...           |
|  ( ) Compilation fails.             |  [▶ Compilar y ejecutar]  [Ver pista] |
|  ---------------------------------  |  ✓ Compilo y ejecuto (1320 ms) Godbolt|
|  ✓ ¡Correcto!                       |  4                                    |
|  [<- Anterior] [Intentar de nuevo]  |                                       |
|               [Siguiente pregunta ->]                                       |
+-------------------------------------+---------------------------------------+
|  INTERACTIVE COMPILER — PASO 1 de 2            [<- Anterior] [Siguiente ->] |
|  -------------------------------------------------------------------------- |
| -> 3  final int x = 2;                            <-- Paso 1                |
|    4  int y = x;                                                            |
|  -------------------------------------------------------------------------- |
|  [javac: OK]  Constante en tiempo de compilacion                            |
|  Explicacion formateada con RichText (listas, bloques de codigo, tablas).   |
|  Trampa tipica de Oracle: ...                                               |
+-----------------------------------------------------------------------------+
```

> Al pulsar **`Intentar de nuevo`**, las opciones se vuelven a mezclar en un orden distinto y el sandbox vuelve a bloquearse.

---

## Pantalla 5: `Free Playground`

Espacio libre accesible desde la barra superior (`⚡ Compilador Libre`) para experimentar con plantillas Java 17 (`Switch & var`, `Records`, `Sealed Classes`, `Streams & Collectors`, `Try-with-resources`) usando el motor seleccionado (**Nube** o **Local**).

---

## Pantalla 6: `Test Rápido` (`QuickQuizSetup` + `QuickQuizView`)

1. **Configurador (`QuickQuizSetup.jsx`):** permite elegir entre **10 y 25 preguntas** (atajos `10`, `15`, `20`, `25` o slider), decidir si incluir preguntas ya aprobadas o solo pendientes/falladas, y escoger entre todos los capítulos (15) o un subconjunto específico.
2. **Sesión y Resumen (`QuickQuizView.jsx`):** barra superior con numeración clicable (`1..N`), reutilización de `QuestionWorkspace` sin revelar respuestas previas, y resumen final con porcentaje, referencia OCP (`>= 68%`), desglose por capítulo y filtro de falladas/pendientes.
