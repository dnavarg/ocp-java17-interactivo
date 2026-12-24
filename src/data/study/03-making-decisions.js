export default {
  topicId: 'ch03-making-decisions',
  title: '03. Making Decisions — Guía Interactiva',
  intro:
    'Aprende desde cero cómo toma decisiones Java 17 y cómo piensa el compilador (`javac`) antes de que tu código se ejecute. Cada lección incluye una analogía simple, un diagrama interactivo del compilador y un sandbox en vivo.',
  lessons: [
    {
      id: 'if-pattern-matching',
      shortTitle: '1. if & Pattern Matching',
      title: 'Decisiones con if/else y Pattern Matching (instanceof)',
      analogyTitle: 'La caja misteriosa con etiqueta',
      analogy:
        'Imagina que tienes una caja cerrada (`Object o`). No sabes si adentro hay un libro (`String`) o un número (`Integer`). Antes en Java tenías que preguntar "¿es un libro?" y luego abrirla manualmente con un cast `(String) o`. En Java 17 le preguntas al guardia `o instanceof String s`: si dice SÍ, Java abre la caja y te entrega la variable `s` lista para usar… pero **solo** en los lugares donde el compilador está 100% seguro de que sí era un libro.',
      summaryMarkdown:
        'Reglas clave que revisa `javac`:\n' +
        '• La condición de un `if` **siempre** debe ser `boolean` (nunca `if (1)` ni `if (x = 5)` salvo que `x` sea `boolean`).\n' +
        '• **Flow Scoping:** la variable de patrón (`s`) solo existe donde `javac` puede probar que `instanceof` fue `true`.\n' +
        '• **Regla del subtipo (Java 17):** el tipo del patrón debe ser un **subtipo estricto** del tipo de la variable. Si `n` ya es `Number`, escribir `n instanceof Number x` **no compila**.',
      tableMarkdown:
        '| Expresión | ¿Compila en Java 17? | ¿Por qué? |\n' +
        '|---|---|---|\n' +
        '| `if (o instanceof String s && s.length() > 3)` | Sí | Con `&&`, la derecha solo corre si `o` es `String` (`s` existe). |\n' +
        '| `if (o instanceof String s \\|\\| s.length() > 3)` | No | Con `\\|\\|`, la derecha corre cuando `o` NO es `String` (`s` no existe). |\n' +
        '| `if (!(o instanceof String s)) return; s.length();` | Sí | Si no era `String` ya salió con `return`, así que debajo `s` vive. |\n' +
        '| `Number n = 5; if (n instanceof Number x)` | No | `Number` no es subtipo estricto de `Number` (error en Java 17). |',
      diagram: {
        title: '¿Cómo decide javac si la variable de patrón existe (Flow Scoping)?',
        subtitle:
          'Cambia de escenario para ver el camino que sigue el compilador en cada expresión.',
        scenarios: [
          {
            id: 'and-valid',
            label: '✅ Con && (Válido)',
            verdict: 'OK',
            verdictLabel: 'javac: COMPILA',
            code: [
              'Object o = "Java17";',
              'if (o instanceof String s && s.length() > 3) {',
              '    System.out.println(s.toUpperCase());',
              '}',
            ],
            nodes: [
              { id: 'n1', kind: 'start', title: '1. Evalúa izquierda', sub: 'o instanceof String s' },
              { id: 'n2', kind: 'check', title: '2. Operador &&', sub: 'Short-circuit si es false', edgeLabel: '¿true?' },
              { id: 'n3', kind: 'ok', title: '3. Crea variable s', sub: 'Garantizado: s es String', edgeLabel: 'Sí' },
              { id: 'n4', kind: 'ok', title: '4. Evalúa derecha', sub: 's.length() > 3 válido', edgeLabel: 'OK' },
            ],
            note:
              'Como `&&` corta la evaluación si la izquierda es `false`, `javac` sabe con 100% de certeza que si llegamos a `s.length()`, `o` SÍ es un `String`.',
          },
          {
            id: 'or-error',
            label: '❌ Con || (Error)',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (cannot find symbol: s)',
            code: [
              'Object o = 42;',
              'if (o instanceof String s || s.length() > 3) {',
              '    System.out.println(s);',
              '}',
            ],
            nodes: [
              { id: 'n1', kind: 'start', title: '1. Evalúa izquierda', sub: 'o instanceof String s' },
              { id: 'n2', kind: 'check', title: '2. Operador ||', sub: 'Derecha corre si izq es false', edgeLabel: 'Si es false' },
              { id: 'n3', kind: 'error', title: '3. ¿Existe s?', sub: 'o NO es String → s no nació', edgeLabel: 'Falla' },
              { id: 'n4', kind: 'error', title: '4. Detiene compilación', sub: 'cannot find symbol: variable s', edgeLabel: 'ERROR' },
            ],
            note:
              'Con `||`, la parte derecha se ejecuta precisamente cuando la izquierda falló (`false`). Como `o` podría ser un `Integer`, `s` no existe y `javac` rechaza el código.',
          },
          {
            id: 'subtype-error',
            label: '❌ Mismo tipo (Error)',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (subtype rule)',
            code: [
              'Number n = 10;',
              'if (n instanceof Number x) {',
              '    System.out.println(x);',
              '}',
            ],
            nodes: [
              { id: 'n1', kind: 'start', title: '1. Tipo declarado', sub: 'n es Number' },
              { id: 'n2', kind: 'check', title: '2. Regla Java 17', sub: '¿Patrón es subtipo estricto?', edgeLabel: 'Revisa' },
              { id: 'n3', kind: 'error', title: '3. Mismo tipo', sub: 'Number NO es subtipo estricto', edgeLabel: 'No' },
              { id: 'n4', kind: 'error', title: '4. Error de compilación', sub: 'expression type is a subtype of pattern', edgeLabel: 'ERROR' },
            ],
            note:
              'En Java 17, `n instanceof Number` (sin variable) compila, pero con variable de patrón (`n instanceof Number x`) exige un subtipo estricto como `Integer`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Pattern Matching y Flow Scoping',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'void inspect(Number n) {',
          '    if (!(n instanceof Integer i)) {',
          '        System.out.println("No es Integer");',
          '        return;',
          '    }',
          '    System.out.println(i + 1);',
          '}',
        ],
        steps: [
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Regla de subtipo estricto en Java 17',
            explanation: '`n` tiene tipo declarado `Number` y el patrón es `Integer`. Como `Integer` es un subtipo estricto de `Number`, `javac` acepta `n instanceof Integer i`.',
            examTrap: 'Si escribieras `n instanceof Number i` en Java 17, `javac` fallaría porque `Number` no es subtipo estricto de `Number`.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Salida temprana garantiza el tipo abajo',
            explanation: 'Si `n` NO es `Integer`, entra al `if` y ejecuta `return;`. Eso le demuestra al compilador que ninguna ejecución puede llegar a la línea 6 sin que `i` exista.',
            examTrap: 'Sin el `return;` (o `throw`), `javac` daría error en la línea 6: `cannot find symbol: variable i`.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Flow Scoping: i vive después del if',
            explanation: 'Gracias al `return;` de la rama negativa, la variable de patrón `i` queda en scope y lista como `Integer` en `i + 1`.',
            examTrap: 'Cuidado con `if (n instanceof Integer i || i > 0)`: con `||` la derecha corre cuando `i` no existe, así que nunca compila.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Veredicto: compila y suma 1 si es Integer',
            explanation: 'Si llamas `inspect(10)`, imprime `11`; si llamas `inspect(10.5)`, imprime `No es Integer`. En el examen, comprueba siempre: 1) subtipo estricto, 2) `&&` vs `||`, 3) `return`/`throw` en ramas negativas.',
            examTrap: 'Si declaras `final Integer i` en el patrón, reasignar `i = 5;` dentro del bloque no compila.',
          },
        ],
      },
      traps: [
        'Un `if (o instanceof String s)` con `else` puede dejar viva `s` solo en una rama, o después del `if` si la rama negativa hace `return` o `throw`.',
        'El patrón `if (n instanceof Integer i)` sí compila cuando `n` es `Number`, pero `if (n instanceof Number x)` NO compila en Java 17.',
      ],
      references: [
        {
          label: 'JLS SE 17 — §15.20.2 Type Comparison Operator instanceof & §6.3.1 Pattern Variables',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-6.html#jls-6.3.1',
          note: 'Reglas oficiales de Flow Scoping y subtipo estricto en Java 17.',
        },
        {
          label: 'OCP Java SE 17 (Selikoff & Boyarsky) — Cap. 3: Making Decisions',
          note: 'Sección "Shortening Code with Pattern Matching".',
        },
      ],
      relatedQuestions: ['ch03-q02', 'ch03-q03'],
      sandboxCode: [
        'Object value = "Certificacion";',
        'if (value instanceof String text && text.length() > 5) {',
        '    System.out.println("Texto largo: " + text.toUpperCase());',
        '}',
        '',
        '// Prueba cambiar && por || o cambiar String por Object para ver el error real de javac 17!',
      ],
    },
    {
      id: 'switch-expressions',
      shortTitle: '2. switch & yield',
      title: 'Switch clásico (:) vs Switch Expression (-> y yield)',
      analogyTitle: 'El tobogán vs la máquina expendedora',
      analogy:
        'El `switch` clásico con dos puntos (`:`) es como un **tobogán**: si entras en el piso 2 y te olvidas de poner un freno (`break;`), sigues resbalando por el piso 3 y el `default` (*fall-through*). En cambio, el `switch` moderno con flecha (`->`) es una **máquina expendedora**: aprietas un botón, te entrega UN valor y se detiene sola. Si un botón necesita varios pasos dentro de llaves `{ ... }`, usa `yield` para soltar el producto final.',
      summaryMarkdown:
        'Antes de aceptar un `switch`, `javac` aplica **4 filtros estrictos**:\n' +
        '• **Tipos permitidos:** `byte`, `short`, `char`, `int` (y sus wrappers), `String`, `enum` y `var` (si infiere uno de los anteriores). **Prohibidos:** `long`, `float`, `double`, `boolean`.\n' +
        '• **Constantes en compilación:** cada `case` debe conocerse al compilar (`final int X = 2;` inicializado en la misma línea). Un parámetro de método, aunque sea `final`, **no** sirve.\n' +
        '• **Sin mezclar estilos:** no puedes combinar `case 1 ->` con `case 2:` en el mismo `switch`.\n' +
        '• **Exhaustividad obligatoria:** si el `switch` devuelve un valor (expresión), debe cubrir todos los valores posibles (`default` o todos los valores de un `enum`) y terminar con `;`.',
      tableMarkdown:
        '| Característica | `switch` clásico (`:`) | `switch` expression (`->`) |\n' +
        '|---|---|---|\n' +
        '| ¿Tiene fall-through? | Sí (necesita `break;`) | No (termina automáticamente) |\n' +
        '| ¿Devuelve un valor? | No (es sentencia) | Sí (requiere `;` al final) |\n' +
        '| ¿Exige `default`? | Opcional | Obligatorio (salvo `enum` completo) |\n' +
        '| Bloque `{ ... }` con valor | No aplica | Obligatorio usar `yield valor;` |',
      diagram: {
        title: 'Los 4 filtros que ejecuta javac sobre cualquier switch',
        subtitle:
          'Selecciona un caso para ver en qué filtro exacto aprueba o rechaza el compilador.',
        scenarios: [
          {
            id: 'switch-ok',
            label: '✅ Switch + yield (Válido)',
            verdict: 'OK',
            verdictLabel: 'javac: PASA LOS 4 FILTROS',
            code: [
              'int day = 2;',
              'String name = switch (day) {',
              '    case 1 -> "Lunes";',
              '    case 2 -> { var t = "Martes"; yield t; }',
              '    default -> "Otro";',
              '};',
            ],
            nodes: [
              { id: 'f1', kind: 'ok', title: 'Filtro 1: Tipo', sub: 'int está permitido' },
              { id: 'f2', kind: 'ok', title: 'Filtro 2: Constantes', sub: '1 y 2 son literales', edgeLabel: 'OK' },
              { id: 'f3', kind: 'ok', title: 'Filtro 3: Estilo', sub: 'Solo flechas ->', edgeLabel: 'OK' },
              { id: 'f4', kind: 'ok', title: 'Filtro 4: Exhaustivo', sub: 'Tiene default + yield', edgeLabel: 'COMPILA' },
            ],
            note:
              'Todos los filtros pasan: tipo válido (`int`), constantes literales, estilo consistente con `->`, bloque con `yield`, `default` incluido y `;` final.',
          },
          {
            id: 'switch-not-exhaustive',
            label: '❌ Falta default (Error)',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR en Filtro 4 (No exhaustivo)',
            code: [
              'int day = 2;',
              'String name = switch (day) {',
              '    case 1 -> "Lunes";',
              '    case 2 -> "Martes";',
              '}; // Falta default!',
            ],
            nodes: [
              { id: 'f1', kind: 'ok', title: 'Filtro 1: Tipo', sub: 'int permitido' },
              { id: 'f2', kind: 'ok', title: 'Filtro 2: Constantes', sub: '1 y 2 válidos', edgeLabel: 'OK' },
              { id: 'f3', kind: 'ok', title: 'Filtro 3: Estilo', sub: 'Solo flechas ->', edgeLabel: 'OK' },
              { id: 'f4', kind: 'error', title: 'Filtro 4: Exhaustivo', sub: '¿Qué devuelve si day=99?', edgeLabel: 'ERROR' },
            ],
            note:
              'Un `int` tiene más de 4 mil millones de valores posibles. Al faltar `default`, `javac` no sabe qué valor asignar a `name` y falla en compilación.',
          },
          {
            id: 'switch-mixed',
            label: '❌ Mezcla -> y : (Error)',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR en Filtro 3 (different case kinds)',
            code: [
              'int n = 1;',
              'int r = switch (n) {',
              '    case 1 -> 10;',
              '    case 2: yield 20;',
              '    default -> 0;',
              '};',
            ],
            nodes: [
              { id: 'f1', kind: 'ok', title: 'Filtro 1: Tipo', sub: 'int permitido' },
              { id: 'f2', kind: 'ok', title: 'Filtro 2: Constantes', sub: '1 y 2 válidos', edgeLabel: 'OK' },
              { id: 'f3', kind: 'error', title: 'Filtro 3: Estilo', sub: 'Mezcló -> con :', edgeLabel: 'ERROR' },
              { id: 'f4', kind: 'check', title: 'Filtro 4: Exhaustivo', sub: 'No se alcanza', edgeLabel: 'Detenido' },
            ],
            note:
              'Un mismo `switch` solo puede usar un estilo: o todos los casos con `->`, o todos con `:`. Mezclarlos siempre falla en compilación.',
          },
          {
            id: 'switch-bad-type',
            label: '❌ Tipo long / no final',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR en Filtro 1 / Filtro 2',
            code: [
              'long id = 1L;          // ❌ long prohibido',
              'int b = 2;             // ❌ b no es final',
              'switch (id) { case b -> {} }',
            ],
            nodes: [
              { id: 'f1', kind: 'error', title: 'Filtro 1: Tipo', sub: 'long / double / boolean prohibidos' },
              { id: 'f2', kind: 'error', title: 'Filtro 2: Constantes', sub: 'b no es constante en compilación', edgeLabel: 'ERROR' },
              { id: 'f3', kind: 'check', title: 'Filtro 3: Estilo', sub: '—', edgeLabel: '—' },
              { id: 'f4', kind: 'check', title: 'Filtro 4: Exhaustivo', sub: '—', edgeLabel: '—' },
            ],
            note:
              'Trampa clásica del examen: `long`, `double`, `float` y `boolean` nunca son válidos en un `switch` de Java 17, y las variables en `case` deben ser `final` con valor conocido al compilar.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Los 4 filtros del switch expression',
        prompt: 'Analiza este ejercicio línea por línea aplicando los 4 filtros de `javac 17`:',
        code: [
          'final int B = 2;',
          'int code = 2;',
          'String label = switch (code) {',
          '    case 1 -> "Uno";',
          '    case B -> {',
          '        var temp = "Dos";',
          '        yield temp;',
          '    }',
          '    default -> "Otro";',
          '};',
          'System.out.println(label);',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Filtro 2: Constante en compilación (final int B = 2)',
            explanation: '`B` es `final` e inicializada en la misma línea con un literal (`2`). Por eso `javac` la trata como constante en tiempo de compilación.',
            examTrap: 'Si `B` fuera parámetro de método (`void m(final int B)`), NO sería constante en compilación y fallaría en `case B`.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Filtro 1: Tipo permitido en switch (int)',
            explanation: '`code` es `int`, uno de los tipos permitidos (`byte`, `short`, `char`, `int`, sus wrappers, `String`, `enum`).',
            examTrap: '`long`, `float`, `double` y `boolean` están prohibidos en `switch` de Java 17.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Filtro 3: Estilo consistente con flecha (->)',
            explanation: 'Todos los casos usan `->` (sin mezclar con `:`), por lo que no hay *fall-through* entre casos.',
            examTrap: 'Mezclar `case 1 ->` y `case 2:` en el mismo `switch` siempre da error de compilación.',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Bloque { ... } devuelve valor con yield',
            explanation: 'En el `case B`, al abrir llaves `{ ... }` es obligatorio devolver el valor de la rama usando `yield temp;`.',
            examTrap: 'Usar `return temp;` dentro de una `switch expression` no compila; siempre debe ser `yield`.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Filtro 4: Exhaustividad con default',
            explanation: 'Como `code` es `int` y la `switch expression` se asigna a `label`, es obligatorio cubrir todos los valores posibles con `default`.',
            examTrap: 'Solo en un `enum` puedes omitir `default` si ya cubriste todas sus constantes.',
          },
          {
            line: 10,
            javacStatus: 'OK',
            title: 'Punto y coma obligatorio al final del switch',
            explanation: 'Al ser una expresión asignada a `String label = switch (...) { ... };`, el `;` después de la llave de cierre es obligatorio.',
            examTrap: 'Olvidar el `;` final es un error clásico en preguntas de código del 1Z0-829.',
          },
          {
            line: 11,
            javacStatus: 'OK',
            title: 'Veredicto: compila e imprime "Dos"',
            explanation: 'En ejecución `code` vale `2`, entra en `case B`, ejecuta `yield "Dos"` e imprime `Dos`.',
            examTrap: 'Recuerda revisar los 4 filtros en orden: Tipo → Constantes → Estilo (`->` vs `:`) → Exhaustividad + `;`.',
          },
        ],
      },
      traps: [
        'En un `switch` sobre un `enum`, si cubres **todas** las constantes del enum, `default` NO es obligatorio.',
        'Un `case` con varios valores separados por coma (`case 1, 2, 3 ->`) es válido desde Java 14, pero no se puede repetir un mismo valor en dos `case`.',
        'Dentro de un bloque `{ ... }` de una `switch expression`, usar `return` no compila; debes usar `yield`.',
      ],
      references: [
        {
          label: 'JLS SE 17 — §14.11 The switch Statement & §15.28 switch Expressions',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.28',
          note: 'Reglas de exhaustividad, `->`, bloques con `yield` y tipos soportados.',
        },
        {
          label: 'OCP Java SE 17 (Selikoff & Boyarsky) — Cap. 3: Making Decisions',
          note: 'Sección "Applying switch Statements" y "The switch Expression".',
        },
      ],
      relatedQuestions: ['ch03-q01', 'ch03-q05', 'ch03-q06', 'ch03-q08', 'ch03-q10', 'ocp17-q21'],
      sandboxCode: [
        'enum Season { SPRING, SUMMER, FALL, WINTER }',
        'Season s = Season.SUMMER;',
        'String msg = switch (s) {',
        '    case SPRING, SUMMER -> {',
        '        var note = "Calor y sol";',
        '        yield note;',
        '    }',
        '    case FALL, WINTER -> "Abrigo";',
        '};',
        'System.out.println(msg);',
      ],
    },
    {
      id: 'loops-and-scope',
      shortTitle: '3. Bucles y Scope',
      title: 'Bucles (while, do-while, for) y Alcance de Variables',
      analogyTitle: 'La habitación con puerta cerrada',
      analogy:
        'Cada par de llaves `{ ... }` es una **habitación con puerta**. Si creas una variable adentro (por ejemplo `int y = 1;` dentro de un `do { ... }` o `int i = 0;` en la cabecera de un `for`), esa variable **nace y muere en esa habitación**. Si intentas llamarla desde afuera —como en el `while (y < 3);` que está fuera de las llaves— el compilador te dice que no existe.',
      summaryMarkdown:
        'Reglas clave de bucles en Java 17:\n' +
        '• **`while (cond)`:** evalúa la condición **antes** de entrar (puede ejecutarse 0 veces).\n' +
        '• **`do { ... } while (cond);`:** entra al menos **1 vez**, lleva `;` al final, y `cond` está **fuera** del scope del bloque `{ ... }`.\n' +
        '• **`for (init; cond; update)`:** `init` corre 1 sola vez al inicio; `cond` antes de cada vuelta; `update` al final de cada vuelta. Puedes declarar múltiples variables del **mismo tipo** (`for (int i = 0, j = 5; ...)`), pero nunca dos tipos distintos (`int i = 0, long j = 5` no compila).\n' +
        '• **Código inalcanzable:** `while (false) { ... }` es **error de compilación** (*unreachable statement*), pero `if (false) { ... }` sí compila (excepción especial del lenguaje para compilación condicional).',
      tableMarkdown:
        '| Construcción | ¿Compila? | Detalle clave |\n' +
        '|---|---|---|\n' +
        '| `do { int y = 1; } while (y < 3);` | No | `y` murió al cerrar `}` antes del `while`. |\n' +
        '| `for (int i = 0; i < 3; i++) {} System.out.print(i);` | No | `i` solo vive dentro del `for`. |\n' +
        '| `for (int a = 0, b = 1; a < 2; a++, b++)` | Sí | Mismo tipo (`int`) y múltiples updates con coma. |\n' +
        '| `while (false) { System.out.println(); }` | No | `javac` detecta cuerpo inalcanzable. |',
      diagram: {
        title: 'Orden de ejecución y reglas de scope en bucles',
        subtitle:
          'Explora cómo recorre el flujo un ciclo `for` y por qué `javac` rechaza errores de scope y código inalcanzable.',
        scenarios: [
          {
            id: 'for-order',
            label: '✅ Orden del for',
            verdict: 'OK',
            verdictLabel: 'Flujo exacto de ejecución',
            code: [
              'for (int i = 0; i < 3; i++) {',
              '    System.out.print(i + " ");',
              '}',
              '// Salida: 0 1 2',
            ],
            nodes: [
              { id: 'l1', kind: 'start', title: '1. Init (1 vez)', sub: 'int i = 0' },
              { id: 'l2', kind: 'check', title: '2. Condición', sub: '¿i < 3?', edgeLabel: 'Evalúa' },
              { id: 'l3', kind: 'ok', title: '3. Cuerpo', sub: 'print(i)', edgeLabel: 'true' },
              { id: 'l4', kind: 'action', title: '4. Update → vuelve a 2', sub: 'i++ y re-evalúa', edgeLabel: 'Repite' },
            ],
            note:
              'Fíjate que `update` (`i++`) ocurre **después** del cuerpo, y al terminar el ciclo (`i == 3`) la variable `i` desaparece de memoria y del scope.',
          },
          {
            id: 'dowhile-scope',
            label: '❌ Scope en do-while',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (cannot find symbol: y)',
            code: [
              'do {',
              '    int y = 1;',
              '    System.out.print(y++);',
              '} while (y <= 3); // ❌ y murió en }',
            ],
            nodes: [
              { id: 'd1', kind: 'start', title: '1. Abre bloque {', sub: 'Nace int y = 1' },
              { id: 'd2', kind: 'action', title: '2. Ejecuta cuerpo', sub: 'Usa y sin problema', edgeLabel: 'Dentro' },
              { id: 'd3', kind: 'check', title: '3. Cierra bloque }', sub: 'Destruye scope de y', edgeLabel: 'Sale' },
              { id: 'd4', kind: 'error', title: '4. while (y <= 3)', sub: 'y ya no existe → ERROR', edgeLabel: 'ERROR' },
            ],
            note:
              'Para que compile, declara `int y = 1;` **antes** del `do { ... }`. Es una de las preguntas más repetidas en el 1Z0-829.',
          },
          {
            id: 'unreachable',
            label: '❌ while(false) inalcanzable',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (unreachable statement)',
            code: [
              'if (false) { System.out.println("ok"); }    // ✅ Compila',
              'while (false) { System.out.println("no"); } // ❌ Error',
            ],
            nodes: [
              { id: 'u1', kind: 'start', title: '1. Constante false', sub: 'Conocida al compilar' },
              { id: 'u2', kind: 'ok', title: '2. En if (false)', sub: 'Excepción de la JLS', edgeLabel: 'if' },
              { id: 'u3', kind: 'error', title: '3. En while (false)', sub: 'Bloque nunca ejecutará', edgeLabel: 'while' },
              { id: 'u4', kind: 'error', title: '4. Error de compilación', sub: 'unreachable statement', edgeLabel: 'ERROR' },
            ],
            note:
              'La especificación de Java prohíbe código inalcanzable en `while (false)` y `for (; false; )`, pero hace una excepción explícita para `if (false)`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Bucles for con múltiples variables y scope',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 y traza cada iteración:',
        code: [
          'int sum = 0;',
          'for (int i = 0, j = 4; i < j; i++, j--) {',
          '    sum += i + j;',
          '}',
          'System.out.println("sum=" + sum);',
        ],
        steps: [
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Múltiples variables del mismo tipo en for',
            explanation: '`int i = 0, j = 4` declara dos variables del **mismo tipo** (`int`), y `i++, j--` actualiza ambas separadas por coma. Ambas solo viven dentro del `for`.',
            examTrap: 'Escribir `for (int i = 0, long j = 4; ...)` NO compila: no puedes declarar dos tipos distintos en el `for`.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Iteración 1: i = 0, j = 4 (0 < 4 es true)',
            explanation: 'Entra al cuerpo: `sum += 0 + 4` → `sum = 4`. Al terminar el cuerpo ejecuta `i++, j--`: ahora `i = 1`, `j = 3`.',
            examTrap: 'El `update` (`i++, j--`) siempre corre **después** del cuerpo, nunca antes de la primera vuelta.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Iteración 2: i = 1, j = 3 (1 < 3 es true)',
            explanation: 'Entra al cuerpo: `sum += 1 + 3` → `sum = 8`. Al terminar el cuerpo ejecuta `i++, j--`: ahora `i = 2`, `j = 2`.',
            examTrap: 'Lleva una tabla mental `(i, j, sum)` en cada vuelta para no equivocarte por 1 iteración.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Condición final: i = 2, j = 2 (2 < 2 es false)',
            explanation: 'La condición `i < j` falla (`2 < 2` es `false`), por lo que el bucle termina y `i` y `j` salen de scope.',
            examTrap: 'Si intentaras imprimir `i` o `j` en la línea 5, `javac` daría error de símbolo no encontrado.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Veredicto: compila e imprime "sum=8"',
            explanation: '`sum` se declaró fuera del `for` (línea 1), así que sigue vivo e imprime `sum=8`.',
            examTrap: 'En `do { int y = 1; } while (y < 3);`, `y` muere al cerrar `}` antes del `while`, así que tampoco compila.',
          },
        ],
      },
      traps: [
        'En un `for-each` (`for (String s : list)`), el lado derecho solo puede ser un **array** o un objeto que implemente `java.lang.Iterable` (por ejemplo `Map` directo NO compila).',
        'Un `for (;;)` sin condición es un bucle infinito válido (equivale a `while (true)`).',
      ],
      references: [
        {
          label: 'JLS SE 17 — §14.12–§14.14 while, do, and for Statements',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-14.html#jls-14.14',
          note: 'Sintaxis, orden de evaluación y alcance de variables en bucles `for`.',
        },
        {
          label: 'JLS SE 17 — §14.22 Unreachable Statements',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-14.html#jls-14.22',
          note: 'Por qué `while (false)` falla pero `if (false)` compila.',
        },
        {
          label: 'OCP Java SE 17 (Selikoff & Boyarsky) — Cap. 3: Making Decisions',
          note: 'Sección "Writing while Loops", "do/while Loops" y "The for Loop".',
        },
      ],
      relatedQuestions: ['ch03-q07', 'ch03-q09', 'ocp17-q20'],
      sandboxCode: [
        'int y = 1;',
        'do {',
        '    System.out.print(y + " ");',
        '    y++;',
        '} while (y <= 3);',
        'System.out.println("-> fin y=" + y);',
        '',
        '// Prueba mover "int y = 1;" adentro del do { } para ver el error exacto de scope!',
      ],
    },
    {
      id: 'labels-break-continue',
      shortTitle: '4. Labels, break y continue',
      title: 'Etiquetas (Labels), break y continue en bucles anidados',
      analogyTitle: 'Las cajas rusas con nombre pegado afuera',
      analogy:
        'Cuando tienes un bucle dentro de otro (`OUTER` contiene a `INNER`), imagina una caja pequeña dentro de una grande. Un `break;` normal solo te saca de la **caja pequeña**. Si le pegas una etiqueta `OUTER:` a la caja grande, `break OUTER;` te saca de **todas** las cajas de golpe, y `continue OUTER;` cierra la caja pequeña y pasa directo a la siguiente vuelta de la caja grande.',
      summaryMarkdown:
        'Reglas que debes dominar para el examen:\n' +
        '• **`break;` (sin etiqueta):** sale únicamente del bucle o `switch` más interno.\n' +
        '• **`break LABEL;`:** sale inmediatamente del bucle (o bloque) etiquetado con `LABEL:`.\n' +
        '• **`continue;` (sin etiqueta):** salta el resto de la iteración actual del bucle más interno y pasa al `update`/condición de ese mismo bucle.\n' +
        '• **`continue LABEL;`:** corta el bucle interno y salta directo a la siguiente iteración del bucle etiquetado con `LABEL:` (solo válido sobre **bucles**, nunca sobre un `if` o `switch`).',
      tableMarkdown:
        '| Instrucción | ¿Dónde se puede usar? | Efecto en bucles anidados |\n' +
        '|---|---|---|\n' +
        '| `break;` | Bucles y `switch` | Sale solo del bucle interno. |\n' +
        '| `break OUTER;` | Bucles, `switch` y bloques etiquetados | Termina el bucle `OUTER` completo. |\n' +
        '| `continue;` | Solo bucles | Salta a la siguiente iteración del bucle interno. |\n' +
        '| `continue OUTER;` | Solo bucles etiquetados | Abandona el interno y avanza el bucle `OUTER`. |',
      diagram: {
        title: '¿A dónde salta la ejecución en bucles anidados?',
        subtitle:
          'Compara el recorrido y la salida exacta de los mismos bucles cambiando solo la instrucción de salto.',
        scenarios: [
          {
            id: 'break-inner',
            label: 'break; (interno)',
            verdict: 'OK',
            verdictLabel: 'Salida: 0-0 1-0 2-0',
            code: [
              'OUTER: for (int i = 0; i < 3; i++) {',
              '    for (int j = 0; j < 3; j++) {',
              '        if (j == 1) break;',
              '        System.out.print(i + "-" + j + " ");',
              '    }',
              '}',
            ],
            nodes: [
              { id: 'b1', kind: 'start', title: 'OUTER (i=0..2)', sub: 'Entra al bucle interno' },
              { id: 'b2', kind: 'action', title: 'INNER (j=0)', sub: 'Imprime i-0', edgeLabel: 'j=0' },
              { id: 'b3', kind: 'check', title: 'j == 1 → break;', sub: 'Corta SOLO INNER', edgeLabel: 'j=1' },
              { id: 'b4', kind: 'ok', title: 'Sigue OUTER (i++)', sub: 'Repite para i=1 e i=2', edgeLabel: 'Continúa' },
            ],
            note:
              'Como `break;` no tiene etiqueta, solo detiene el bucle de `j`. El bucle de `i` sigue normal y por eso imprime `0-0 1-0 2-0`.',
          },
          {
            id: 'break-outer',
            label: 'break OUTER;',
            verdict: 'OK',
            verdictLabel: 'Salida: 0-0',
            code: [
              'OUTER: for (int i = 0; i < 3; i++) {',
              '    for (int j = 0; j < 3; j++) {',
              '        if (j == 1) break OUTER;',
              '        System.out.print(i + "-" + j + " ");',
              '    }',
              '}',
            ],
            nodes: [
              { id: 'o1', kind: 'start', title: 'OUTER (i=0)', sub: 'Entra a INNER' },
              { id: 'o2', kind: 'action', title: 'INNER (j=0)', sub: 'Imprime 0-0', edgeLabel: 'j=0' },
              { id: 'o3', kind: 'check', title: 'j == 1 → break OUTER;', sub: 'Salta fuera de ambos', edgeLabel: 'j=1' },
              { id: 'o4', kind: 'ok', title: 'Fin inmediato', sub: 'No corre i=1 ni i=2', edgeLabel: 'Termina' },
            ],
            note:
              '`break OUTER;` aborta tanto el bucle interno como el externo al instante. Solo se alcanza a imprimir `0-0`.',
          },
          {
            id: 'continue-outer',
            label: 'continue OUTER;',
            verdict: 'OK',
            verdictLabel: 'Salida: 0-0 1-0 2-0 (salta código post-INNER)',
            code: [
              'OUTER: for (int i = 0; i < 3; i++) {',
              '    for (int j = 0; j < 3; j++) {',
              '        if (j == 1) continue OUTER;',
              '        System.out.print(i + "-" + j + " ");',
              '    }',
              '    System.out.print("X "); // Nunca corre!',
              '}',
            ],
            nodes: [
              { id: 'c1', kind: 'start', title: 'OUTER (i=0..2)', sub: 'Entra a INNER' },
              { id: 'c2', kind: 'action', title: 'INNER (j=0)', sub: 'Imprime i-0', edgeLabel: 'j=0' },
              { id: 'c3', kind: 'check', title: 'j == 1 → continue OUTER;', sub: 'Salta directo a i++', edgeLabel: 'j=1' },
              { id: 'c4', kind: 'ok', title: 'Omite print("X ")', sub: 'No ejecuta nada tras INNER', edgeLabel: 'Salta' },
            ],
            note:
              'Diferencia clave frente a `break;`: con `continue OUTER;` se **salta** cualquier código que esté después del bucle interno (`print("X ")`) y se avanza directo a `i++`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Labels, break y continue',
        prompt: 'Analiza este ejercicio línea por línea y traza exactamente qué imprime en cada iteración:',
        code: [
          'OUTER: for (int i = 0; i < 3; i++) {',
          '    for (int j = 0; j < 3; j++) {',
          '        if (j == 1) continue OUTER;',
          '        System.out.print(i + "-" + j + " ");',
          '    }',
          '    System.out.print("X ");',
          '}',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Etiqueta OUTER: sobre bucle for',
            explanation: '`OUTER:` es una etiqueta válida justo antes del bucle externo. Como apunta a un bucle, admite tanto `break OUTER;` como `continue OUTER;`.',
            examTrap: 'Si `OUTER:` etiquetara un `if`, `continue OUTER;` daría error de compilación (solo `break` puede apuntar a un bloque no-bucle).',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Condicional evita unreachable statement',
            explanation: '`continue OUTER;` está dentro de `if (j == 1)`. Como es condicional, la línea 4 sigue siendo alcanzable y `javac` lo aprueba.',
            examTrap: 'Si `continue OUTER;` estuviera sin `if`, la línea 4 sería inalcanzable y daría error de compilación.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Vuelta i = 0: j = 0 imprime "0-0 "',
            explanation: 'Con `i = 0, j = 0`, `j == 1` es `false`, así que imprime `0-0 `. Luego `j` pasa a `1`.',
            examTrap: 'Recuerda que `j` se reinicia a `0` cada vez que el bucle externo `i` vuelve a entrar.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'i = 0, j = 1: continue OUTER salta la línea 6',
            explanation: 'Al cumplirse `j == 1`, `continue OUTER;` aborta el bucle interno de `j`, **salta** `System.out.print("X ");` y pasa directo a `i++` (`i = 1`).',
            examTrap: 'Diferencia vital: un `break;` sin etiqueta habría ejecutado la línea 6 (`"X "`) al salir del bucle interno.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Vueltas i = 1 e i = 2 repiten el patrón',
            explanation: 'Para `i = 1`, imprime `1-0 ` y en `j = 1` salta a `i = 2`. Para `i = 2`, imprime `2-0 ` y en `j = 1` salta a `i = 3` (fin de `OUTER`).',
            examTrap: '`"X "` nunca llega a imprimirse en ninguna de las 3 vueltas.',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Veredicto: compila e imprime "0-0 1-0 2-0 "',
            explanation: 'La salida exacta es `0-0 1-0 2-0 `. En el examen, distingue siempre: `continue LABEL` salta código posterior al bucle interno; `break` normal sí lo ejecuta.',
            examTrap: 'Con `break OUTER;`, la salida habría sido solo `0-0 `.',
          },
        ],
      },
      traps: [
        'Cualquier sentencia justo después de un `break;` o `continue;` incondicional dentro del mismo bloque provoca **error de compilación** (*unreachable statement*).',
        'No puedes usar `continue LABEL;` apuntando a un `if` o a un `switch`; solo `break LABEL;` puede apuntar a bloques que no sean bucles.',
      ],
      references: [
        {
          label: 'JLS SE 17 — §14.7 Labeled Statements, §14.15 break & §14.16 continue',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-14.html#jls-14.7',
          note: 'Semántica de etiquetas y saltos en bucles anidados.',
        },
        {
          label: 'OCP Java SE 17 (Selikoff & Boyarsky) — Cap. 3: Making Decisions',
          note: 'Sección "Controlling Flow with Branching" (Adding Optional Labels, break, continue).',
        },
      ],
      relatedQuestions: ['ch03-q04'],
      sandboxCode: [
        'OUTER: for (int i = 0; i < 3; i++) {',
        '    for (int j = 0; j < 3; j++) {',
        '        if (j == 1) continue OUTER;',
        '        System.out.print(i + "-" + j + " ");',
        '    }',
        '    System.out.print("X ");',
        '}',
        '// Prueba cambiar "continue OUTER;" por "break;" o "break OUTER;" y compara la salida!',
      ],
    },
  ],
};
