export default {
  topicId: 'ch02-operators',
  title: '02. Operators — Guía Interactiva',
  intro:
    'Aprende cómo Java evalúa operadores paso a paso: precedencia, pre/post incremento, promoción numérica automática, cortocircuito y las trampas clásicas de casting.',
  lessons: [
    {
      id: 'precedence-increment-bitwise',
      shortTitle: '1. Precedencia, ++/-- y Bitwise',
      title: 'Precedencia, Pre/Post-incremento y Operadores a Nivel de Bits',
      analogyTitle: 'La caja registradora y el turno',
      analogy:
        '`++x` (pre-incremento) es como **sumar 1 antes de leer el ticket**: primero cambia el número y luego lo entrega. `x++` (post-incremento) es **entregar el ticket actual y sumar 1 después**. Si en una misma línea haces `x++ + ++x`, recuerda leer estrictamente de izquierda a derecha aplicando cada cambio al instante.',
      summaryMarkdown:
        'Reglas clave de evaluación:\n' +
        '• **Precedencia (de mayor a menor):** postfijos (`x++`, `x--`) → unarios (`++x`, `--x`, `!`, `~`, `(cast)`) → multiplicativos (`*`, `/`, `%`) → aditivos (`+`, `-`) → relacionales (`<`, `>`) → igualdad (`==`, `!=`) → `&`, `^`, `|` → `&&`, `||` → ternario (`?:`) → asignación (`=`, `+=`).\n' +
        '• **Complemento bitwise (`~n`):** invierte bits; fórmula rápida en complemento a dos: `~n == -(n + 1)` (ej. `~5 == -6`).\n' +
        '• **XOR (`^`):** devuelve `true` si los dos booleanos son **distintos** (`true ^ false == true`, `true ^ true == false`).',
      tableMarkdown:
        '| Expresión (con `x = 3`) | Resultado | Valor final de `x` |\n' +
        '|---|---|---|\n' +
        '| `int y = ++x * 2;` | `y = 8` | `4` |\n' +
        '| `int y = x++ * 2;` | `y = 6` | `4` |\n' +
        '| `~3` | `-4` | `-(3 + 1)` |\n' +
        '| `true ^ true` | `false` | Iguales → `false` |',
      diagram: {
        title: 'Evaluación izquierda a derecha en expresiones con ++',
        subtitle: 'Observa cómo cambia `x` paso a paso antes y después de usarse.',
        scenarios: [
          {
            id: 'inc-mix',
            label: 'x++ + ++x (con x = 2)',
            verdict: 'OK',
            verdictLabel: 'Resultado: 6 (x termina en 4)',
            code: [
              'int x = 2;',
              'int res = x++ + ++x;',
              'System.out.println(res + " x=" + x); // 6 x=4',
            ],
            nodes: [
              { id: 'i1', kind: 'start', title: '1. x = 2', sub: 'Estado inicial' },
              { id: 'i2', kind: 'action', title: '2. Evalúa x++', sub: 'Entrega 2, x pasa a 3', edgeLabel: '2' },
              { id: 'i3', kind: 'action', title: '3. Evalúa ++x', sub: 'x pasa a 4, entrega 4', edgeLabel: '+ 4' },
              { id: 'i4', kind: 'ok', title: '4. Suma final', sub: '2 + 4 = 6 (x=4)', edgeLabel: 'res=6' },
            ],
            note: 'Aunque el post-incremento tenga mayor precedencia, Java evalúa los operandos de izquierda a derecha: primero `x++` (vale 2, `x` sube a 3) y luego `++x` (`x` sube a 4, vale 4).',
          },
          {
            id: 'precedence',
            label: 'Multiplicación y módulo',
            verdict: 'OK',
            verdictLabel: '2 + 3 * 4 % 5 = 4',
            code: [
              'int r = 2 + 3 * 4 % 5;',
              'System.out.println(r); // 2 + (12 % 5) = 2 + 2 = 4',
            ],
            nodes: [
              { id: 'p1', kind: 'start', title: '1. 2 + 3 * 4 % 5', sub: '* y % > +' },
              { id: 'p2', kind: 'action', title: '2. 3 * 4', sub: '= 12 (izq a der)', edgeLabel: 'Primero' },
              { id: 'p3', kind: 'action', title: '3. 12 % 5', sub: '= 2 (residuo)', edgeLabel: 'Luego' },
              { id: 'p4', kind: 'ok', title: '4. 2 + 2', sub: 'Resultado = 4', edgeLabel: 'Final' },
            ],
            note: '`*`, `/` y `%` tienen exactamente la misma precedencia y se agrupan de izquierda a derecha antes que `+` y `-`.',
          },
        ],
      },
      traps: [
        'Nunca apliques `++` a un literal o constante (`++5` no compila); solo aplica a variables.',
        'Recuerda: `~n` siempre es `-n - 1`. Muy útil para resolver preguntas rápidas sin convertir a binario.',
      ],
      relatedQuestions: ['ch02-q01', 'ch02-q07', 'ocp17-q26'],
      sandboxCode: [
        'int x = 2;',
        'int res = x++ + ++x;',
        'int prec = 2 + 3 * 4 % 5;',
        'System.out.println("res=" + res + ", x=" + x + ", prec=" + prec + ", ~5=" + (~5));',
      ],
    },
    {
      id: 'promotion-casting-compound',
      shortTitle: '2. Promoción, Casting y +=',
      title: 'Promoción Numérica, Overflow y Asignación Compuesta (+=)',
      analogyTitle: 'Vasos pequeños en una jarra mediana',
      analogy:
        'En Java, `byte`, `short` y `char` son vasos pequeños. Cada vez que los metes en una operación matemática (`+`, `*`, `/`), Java los vacía automáticamente en una **jarra `int`** antes de calcular. Por eso `short z = x * y;` no cabe de vuelta en el vaso `short` a menos que uses un embudo explícito `(short)`… o uses `+=`, que trae el embudo escondido.',
      summaryMarkdown:
        'Las 4 reglas de promoción numérica que `javac` aplica:\n' +
        '1. Si dos operandos tienen tipos distintos, el menor sube al tipo del mayor (`int` → `long` → `float` → `double`).\n' +
        '2. `byte`, `short` y `char` **siempre** se promueven a `int` en operaciones binarias (¡aunque ambos sean `short`!).\n' +
        '3. Un **cast explícito** `(byte) 130` compila y hace *wrap-around* (overflow circular: `130 - 256 = -126`).\n' +
        '4. **Asignación compuesta (`x += y`):** incluye un **cast implícito** al tipo de `x`, así que `short s = 5; s += 2.5;` compila sin error.',
      tableMarkdown:
        '| Código | ¿Compila? | Resultado / Motivo |\n' +
        '|---|---|---|\n' +
        '| `short a=2, b=3; short c = a * b;` | No | `a * b` se promueve a `int`; no cabe en `short`. |\n' +
        '| `short a=2; a *= 3.5;` | Sí | `*=` aplica `(short)` implícito → `a = 7`. |\n' +
        '| `byte b = (byte) 130;` | Sí | Overflow circular: `-126`. |\n' +
        '| `long l = 5; int i = 2; var r = l + i;` | Sí | `r` se infiere como `long`. |',
      diagram: {
        title: '¿Por qué short * short falla al asignarse a short?',
        subtitle: 'Compara la asignación normal contra el cast implícito de `+=`.',
        scenarios: [
          {
            id: 'promo-fail',
            label: '❌ short z = x * y',
            verdict: 'ERROR',
            verdictLabel: 'javac: possible lossy conversion from int to short',
            code: [
              'short x = 10, y = 3;',
              'short z = x * y; // ❌ x * y es int',
            ],
            nodes: [
              { id: 'n1', kind: 'start', title: '1. x (short) * y (short)', sub: 'Operador binario *' },
              { id: 'n2', kind: 'check', title: '2. Promoción automática', sub: 'Ambos suben a int', edgeLabel: 'Promueve' },
              { id: 'n3', kind: 'error', title: '3. Asigna int → short', sub: 'int (32b) > short (16b)', edgeLabel: 'No cabe' },
              { id: 'n4', kind: 'error', title: '4. Error de compilación', sub: 'lossy conversion', edgeLabel: 'ERROR' },
            ],
            note: 'Aunque el resultado `30` cabe en un `short`, `javac` solo mira el **tipo** (`int`), no el valor en tiempo de ejecución.',
          },
          {
            id: 'compound-ok',
            label: '✅ short x = 10; x *= 3;',
            verdict: 'OK',
            verdictLabel: 'javac: COMPILA (cast implícito)',
            code: [
              'short x = 10;',
              'x *= 3; // Equivale a x = (short)(x * 3);',
              'System.out.println(x); // 30',
            ],
            nodes: [
              { id: 'c1', kind: 'start', title: '1. x *= 3', sub: 'Asignación compuesta' },
              { id: 'c2', kind: 'action', title: '2. Promueve y calcula', sub: '10 * 3 = 30 (int)', edgeLabel: 'Calcula' },
              { id: 'c3', kind: 'ok', title: '3. Cast implícito', sub: '(short) 30', edgeLabel: 'Castea' },
              { id: 'c4', kind: 'ok', title: '4. Guarda en x', sub: 'x = 30', edgeLabel: 'COMPILA' },
            ],
            note: 'Todos los operadores compuestos (`+=`, `-=`, `*=`, `/=`) realizan el cast al tipo de la variable izquierda automáticamente.',
          },
        ],
      },
      traps: [
        'Cuidado con `byte b = 127; b += 1;`: compila y da `-128` por overflow.',
        'Un operador unario como `-x` sobre `short` o `byte` también promueve el resultado a `int`.',
      ],
      relatedQuestions: ['ch02-q02', 'ch02-q03', 'ch02-q08'],
      sandboxCode: [
        'short s = 10;',
        's += 2.9; // cast implícito a short',
        'byte overflow = (byte) 130;',
        'System.out.println("s=" + s + ", overflow=" + overflow);',
      ],
    },
    {
      id: 'short-circuit-equality-ternary',
      shortTitle: '3. Cortocircuito, == y Ternario',
      title: 'Cortocircuito (&& / ||), Comparación (==) y Operador Ternario',
      analogyTitle: 'El puente levadizo y la bifurcación',
      analogy:
        '`&&` (AND en cortocircuito) es como un puente con dos guardias: si el primer guardia te dice **"NO pasas"** (`false`), ni siquiera caminas hasta el segundo guardia. Por eso `s != null && s.length() > 0` es seguro. Con `&` (un solo símbolo), te obligan a ir hasta el segundo guardia aunque el primero ya haya dicho no… y ¡pum! `NullPointerException`.',
      summaryMarkdown:
        'Reglas críticas para el examen:\n' +
        '• **Cortocircuito (`&&`, `||`) vs Lógicos (`&`, `|`):** `&&`/`||` pueden saltarse la evaluación de la derecha; `&`/`|` siempre evalúan **ambos lados**.\n' +
        '• **Igualdad (`==`):** no puedes comparar tipos incompatibles (`true == 1` o `"a" == 5` no compilan). En `if (b = true)`, si `b` es `boolean`, ¡compila y asigna `true`!\n' +
        '• **Ternario (`cond ? a : b`):** solo evalúa **una** de las dos ramas (`a` o `b`), nunca ambas, por lo que efectos secundarios (`++`) en la rama no elegida no ocurren.',
      tableMarkdown:
        '| Expresión | ¿Evalúa lado derecho? | Detalle |\n' +
        '|---|---|---|\n' +
        '| `false && (++x > 0)` | No | `x` no se incrementa. |\n' +
        '| `false & (++x > 0)` | Sí | `x` SÍ se incrementa. |\n' +
        '| `true == 1` | Error compilación | `boolean` no es comparable con `int`. |\n' +
        '| `cond ? ++a : ++b` | Solo una rama | Solo cambia `a` o `b`, nunca ambos. |',
      diagram: {
        title: '¿Cuándo se detiene la evaluación en && y en ternario?',
        subtitle: 'Compara el flujo de `&&` vs `&` ante posibles efectos secundarios o nulls.',
        scenarios: [
          {
            id: 'short-and',
            label: '✅ && evita NPE',
            verdict: 'OK',
            verdictLabel: 'Seguro: derecha no se ejecuta',
            code: [
              'String s = null;',
              'if (s != null && s.length() > 0) {',
              '    System.out.println(s);',
              '}',
            ],
            nodes: [
              { id: 's1', kind: 'start', title: '1. s != null', sub: 'Resultado: false' },
              { id: 's2', kind: 'check', title: '2. Operador &&', sub: '¿Puede ser true el total?', edgeLabel: 'No' },
              { id: 's3', kind: 'ok', title: '3. Cortocircuito', sub: 'Salta s.length()', edgeLabel: 'Salta' },
              { id: 's4', kind: 'ok', title: '4. Continúa seguro', sub: 'Sin NullPointerException', edgeLabel: 'OK' },
            ],
            note: 'Como `false && cualquierCosa` siempre es `false`, Java ni siquiera evalúa `s.length()`.',
          },
          {
            id: 'non-short-and',
            label: '❌ Con & (evalúa todo)',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: NullPointerException',
            code: [
              'String s = null;',
              'if (s != null & s.length() > 0) { // ❌ lanza NPE!',
              '    System.out.println(s);',
              '}',
            ],
            nodes: [
              { id: 'ns1', kind: 'start', title: '1. s != null', sub: 'Resultado: false' },
              { id: 'ns2', kind: 'check', title: '2. Operador &', sub: 'Exige evaluar ambos lados', edgeLabel: 'Sigue' },
              { id: 'ns3', kind: 'error', title: '3. s.length()', sub: 's es null', edgeLabel: 'Llama' },
              { id: 'ns4', kind: 'error', title: '4. Lanza NPE', sub: 'NullPointerException', edgeLabel: 'RUNTIME' },
            ],
            note: 'El operador `&` (sin duplicar) compila con booleanos, pero **no** hace cortocircuito y evalúa la derecha.',
          },
        ],
      },
      traps: [
        '¡Ojo con `if (flag = true)`! Con un solo `=`, es una **asignación** que devuelve `true` y entra al `if`.',
        'En un ternario `cond ? 1 : "a"`, ambos tipos pueden ser distintos si se pasan a `System.out.println(...)`, pero fallará si lo asignas a `int x = ...`.',
      ],
      relatedQuestions: ['ch02-q04', 'ch02-q05', 'ch02-q06', 'ch02-q09'],
      sandboxCode: [
        'int a = 1, b = 1;',
        'int res = (a > 0) ? ++a : ++b;',
        'boolean bFlag = false;',
        'if (bFlag = true) {',
        '    System.out.println("res=" + res + ", a=" + a + ", b=" + b + ", bFlag=" + bFlag);',
        '}',
      ],
    },
  ],
};
