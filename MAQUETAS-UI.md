# Maquetas de Interfaz (Wireframes) — Java 17 OCP Lab

Diseño pensado para ser **lo más limpio posible**, sin distracciones visuales, con jerarquía clara y foco total en entender por qué el código compila o falla.

---

## Pantalla 1: Menú Principal por Tópicos

```text
+-----------------------------------------------------------------------+
|  Java 17 OCP Lab (1Z0-829)                        Progreso: [===---]  |
+-----------------------------------------------------------------------+
|                                                                       |
|  Selecciona un Topico para estudiar:                                  |
|                                                                       |
|  +-----------------------------+   +-----------------------------+    |
|  | 1. Fundamentos & Switch     |   | 2. POO, Records & Sealed    |    |
|  | var, Text Blocks, Strings   |   | Overriding, final, permits  |    |
|  | [12 preguntas]   60% listo  |   | [15 preguntas]   40% listo  |    |
|  +-----------------------------+   +-----------------------------+    |
|                                                                       |
|  +-----------------------------+   +-----------------------------+    |
|  | 3. Generics & Streams       |   | 4. Excepciones & Resources  |    |
|  | Lambdas, Optional, Collect  |   | Try-with-resources, catch   |    |
|  | [18 preguntas]   25% listo  |   | [10 preguntas]   80% listo  |    |
|  +-----------------------------+   +-----------------------------+    |
|                                                                       |
|  +-----------------------------+   +-----------------------------+    |
|  | 5. Concurrencia             |   | 6. NIO.2, JDBC & Modulos    |    |
|  | Executor, Future, Locks     |   | Path, Files, module-info    |    |
|  | [10 preguntas]    0% listo  |   | [10 preguntas]   10% listo  |    |
|  +-----------------------------+   +-----------------------------+    |
|                                                                       |
+-----------------------------------------------------------------------+
```

---

## Pantalla 2: Vista de Tópico -> Temas -> Set de Preguntas

Al entrar a un tópico (ej. `2. POO, Records & Sealed`), a la izquierda o arriba aparecen los **Temas** y al seleccionar un tema se despliega el **set de preguntas disponibles**:

```text
+-----------------------------------------------------------------------+
|  <- Volver a Topicos  |  Topico 2: POO, Records & Sealed Classes      |
+-----------------------------------------------------------------------+
|  TEMAS DEL TOPICO              |  PREGUNTAS DISPONIBLES               |
|  ----------------------------- |  ----------------------------------- |
|  > [Records]            (4/5)  |  #1  Compact constructor & final [OK]|
|    Sealed Classes       (1/4)  |  #2  Record implementing interface[X]|
|    Overloading/Override (2/6)  |  #3  Varargs inside a record    [ ]  |
|                                |  #4  Static vs instance fields  [ ]  |
|                                |  #5  Canonical constructor trap [ ]  |
+-----------------------------------------------------------------------+
```

---

## Pantalla 3: Pregunta (Antes de pulsar `Submit`)

Distribución exacta:
- **Arriba:** Pregunta en **inglés** (como en el examen real) con su snippet de código principal.
- **Abajo izquierda:** Posibles respuestas + botón **Submit**.
- **Abajo derecha:** Área para **probar el código de ejemplo**.
- **Más abajo:** **Compilador Interactivo** (esperando que envíes tu respuesta para explicar paso a paso).

```text
+-----------------------------------------------------------------------+
|  <- Volver al Tema  |  Records > #3 Varargs inside a record           |
+-----------------------------------------------------------------------+
|  QUESTION (EN):                                                       |
|  What is the result of compiling and executing the following code?    |
|                                                                       |
|  1  public record Packet(int id, String... tags) {                    |
|  2      public Packet {                                               |
|  3          if (id < 0) throw new IllegalArgumentException();         |
|  4          tags = new String[]{"default"};                           |
|  5      }                                                             |
|  6  }                                                                 |
+-----------------------------------+-----------------------------------+
|  ANSWERS:                         |  TRY EXAMPLE CODE:                |
|  ( ) A. Compilation fails line 1  |  > Sandbox / Ejemplo interactivo  |
|  ( ) B. Compilation fails line 2  |  1  var p = new Packet(1, "a");   |
|  ( ) C. Compilation fails line 4  |  2  System.out.println(p.tags()); |
|  ( ) D. Compiles and prints       |  [ Probar ejemplo ]               |
|         default                   |  Output: (listo para probar)      |
|                                   |                                   |
|  [       Submit Answer       ]    |                                   |
+-----------------------------------+-----------------------------------+
|  INTERACTIVE COMPILER (Paso a Paso):                                  |
|  Responde y presiona "Submit" para activar la explicacion paso a paso |
|  del compilador sobre cada linea.                                     |
+-----------------------------------------------------------------------+
```

---

## Pantalla 4: Pregunta (Después de pulsar `Submit`)

Una vez presionado **Submit**, se muestra si acertaste, cuál era la respuesta correcta y se desbloquea el **Compilador Interactivo Paso a Paso**:

```text
+-----------------------------------------------------------------------+
|  RESULTADO:  [x] Correcto! La respuesta es D.                         |
+-----------------------------------+-----------------------------------+
|  ANSWERS:                         |  TRY EXAMPLE CODE:                |
|  ( ) A. Compilation fails line 1  |  1  var p = new Packet(1, "a");   |
|  ( ) B. Compilation fails line 2  |  2  System.out.println(p.tags()); |
|  ( ) C. Compilation fails line 4  |  [ Probar ejemplo ]               |
|  (*) D. Compiles and prints ...   |  Output: [Ljava.lang.String;@...  |
+-----------------------------------+-----------------------------------+
|  INTERACTIVE COMPILER — PASO 2 de 4       [ < Anterior ] [ Siguiente >]|
|  -------------------------------------------------------------------  |
|    1  public record Packet(int id, String... tags) {                  |
|    2      public Packet {                                             |
|    3          if (id < 0) throw new IllegalArgumentException();       |
| -> 4          tags = new String[]{"default"};   <-- LINEA ACTUAL      |
|    5      }                                                           |
|    6  }                                                               |
|  -------------------------------------------------------------------  |
|  Que ve el compilador aqui:                                           |
|  En un compact constructor, los parametros NO son final todavia.      |
|  Puedes reasignar `tags` antes de que Java asigne `this.tags = tags` |
|  al final del bloque. Por eso COMPILA sin error en linea 4.           |
|                                                                       |
|  Estado: javac = OK | Trampa tipica: confundir parametro con campo.   |
+-----------------------------------------------------------------------+
```
