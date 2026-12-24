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
            label: '✅ x++ + ++x (con x = 2)',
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
            label: '✅ Multiplicación y módulo',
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
          {
            id: 'unary-bad-type',
            label: '❌ !5 o ++5 (Tipo inválido)',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (bad operand / unexpected type)',
            code: [
              'int a = !5;     // ❌ ! solo aplica a boolean',
              'int b = ++5;    // ❌ ++ requiere variable, no literal',
              'boolean c = -true; // ❌ - solo aplica a números',
            ],
            nodes: [
              { id: 'u1', kind: 'start', title: '1. Operador unario', sub: 'Revisa tipo del operando' },
              { id: 'u2', kind: 'error', title: '2. !5 y -true', sub: '0/1 NO son boolean en Java', edgeLabel: 'Tipo' },
              { id: 'u3', kind: 'error', title: '3. ++5', sub: 'Requiere variable asignable', edgeLabel: 'Literal' },
              { id: 'u4', kind: 'error', title: '4. Error de javac', sub: 'No compila ninguna línea', edgeLabel: 'ERROR' },
            ],
            note: 'En Java `1` y `0` nunca equivalen a `true`/`false`, y `++`/`--` solo pueden aplicarse a variables.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Precedencia, ++/-- y Bitwise',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 y calcula cada valor:',
        code: [
          'int x = 3;',
          'int y = x++ + --x * 2;',
          'int z = ~x;',
          'boolean flag = (y > 8) ^ (z == -4);',
          'System.out.println(y + " " + z + " " + flag);',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Tipos válidos para unarios y aritmética',
            explanation: '`x` es una variable `int` (no literal), por lo que `x++`, `--x` y `~x` son válidos en compilación.',
            examTrap: 'Si `x` fuera `final` o un literal (`3++`), `javac` rechazaría el incremento.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Evalúa x++ y --x de izquierda a derecha',
            explanation: 'Java evalúa los operandos de izquierda a derecha: `x++` entrega `3` y sube `x` a `4`; luego `--x` baja `x` a `3` y entrega `3`.',
            examTrap: 'No evalúes `--x` primero solo porque `*` tenga mayor precedencia que `+`: los operandos se resuelven de izquierda a derecha antes de multiplicar.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Aplica precedencia: * antes que +',
            explanation: 'Con los valores ya obtenidos (`3` y `3`), `*` tiene mayor precedencia que `+`: `3 * 2 = 6`, y luego `3 + 6 = 9`. Así `y = 9` y `x = 3`.',
            examTrap: 'Confundir el orden y hacer `(3 + 3) * 2 = 12` es la trampa clásica.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Complemento bitwise ~x',
            explanation: 'Como `x` quedó en `3`, `~3` invierte todos los bits: `-(3 + 1) = -4`. Así `z = -4`.',
            examTrap: '`~` solo funciona en tipos enteros (`byte`, `short`, `char`, `int`, `long`), nunca en `boolean` ni `double`.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Veredicto: compila e imprime "9 -4 false"',
            explanation: '`(9 > 8)` es `true` y `(z == -4)` es `true`. El operador XOR (`^`) da `true ^ true = false`. Imprime `9 -4 false`.',
            examTrap: 'XOR (`^`) solo es `true` cuando los dos booleanos son **distintos**.',
          },
        ],
      },
      traps: [
        'Nunca apliques `++` a un literal o constante (`++5` no compila); solo aplica a variables.',
        'Recuerda: `~n` siempre es `-n - 1`. Muy útil para resolver preguntas rápidas sin convertir a binario.',
      ],
      references: [
        {
          label: 'JLS SE 17 — §15.14–§15.15 Postfix & Unary Operators',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.14',
          note: 'Especificación de `++`, `--`, `~` y `!`.',
        },
        {
          label: 'JLS SE 17 — §15.22 Bitwise and Logical Operators',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.22',
          note: 'Comportamiento de `&`, `^` (XOR) y `|` en enteros y booleanos.',
        },
        {
          label: 'OCP Java SE 17 (Selikoff & Boyarsky) — Cap. 2: Operators',
          note: 'Tabla 2.1 "Order of operator precedence" y sección "Applying Unary Operators".',
        },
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
          {
            id: 'cast-overflow',
            label: '⚠️ (byte) 130 (Overflow)',
            verdict: 'OK',
            verdictLabel: 'Compila, pero hace wrap-around a -126',
            code: [
              'byte b = (byte) 130;',
              'System.out.println(b); // -126 (130 - 256)',
            ],
            nodes: [
              { id: 'ov1', kind: 'start', title: '1. Literal 130 (int)', sub: 'Rango byte: -128..127' },
              { id: 'ov2', kind: 'action', title: '2. Cast explícito (byte)', sub: 'Trunca a 8 bits bajos', edgeLabel: 'Castea' },
              { id: 'ov3', kind: 'check', title: '3. Complemento a dos', sub: '130 - 256 = -126', edgeLabel: 'Overflow' },
              { id: 'ov4', kind: 'ok', title: '4. Imprime -126', sub: 'Sin error en runtime', edgeLabel: 'OK' },
            ],
            note: 'Un cast explícito calla al compilador (`javac`), pero en runtime los bits sobrantes se descartan y el número da la vuelta (*wrap-around*).',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Promoción numérica y +=',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'short a = 5, b = 4;',
          'int c = a * b;',
          'a += 2.8;',
          'byte d = (byte) 130;',
          'long l = 10L;',
          'var res = l + c;',
          'System.out.println(a + " " + d + " " + res);',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Literales int caben en short por constante',
            explanation: '`5` y `4` son constantes `int` en tiempo de compilación dentro del rango de `short` (`-32768..32767`), así que `javac` los acepta sin cast.',
            examTrap: 'Si asignaras `short a = 40000;`, `javac` fallaría por desbordamiento del rango.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'a * b se promueve automáticamente a int',
            explanation: 'Cualquier operación binaria entre `byte`, `short` o `char` promueve ambos operandos a `int`. Asignar el resultado a `int c` (20) compila sin problema.',
            examTrap: 'Si la línea fuera `short c = a * b;`, `javac` lanzaría *possible lossy conversion from int to short*.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Cast implícito en asignación compuesta (+=)',
            explanation: '`a += 2.8` equivale a `a = (short) (a + 2.8)`. Suma `5 + 2.8 = 7.8` (`double`) y el cast implícito `(short)` trunca los decimales a `7`.',
            examTrap: 'Escribir `a = a + 2.8;` sin `+=` NO compila porque `double` no cabe en `short`.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Overflow circular en cast explícito (byte)',
            explanation: 'Un `byte` llega hasta `127`. Al castear `130` a `byte`, da la vuelta: `130 - 256 = -126`.',
            examTrap: 'En Java el overflow de enteros nunca lanza excepción; simplemente envuelve el valor.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Promoción entre long e int con var',
            explanation: 'En `l + c`, `c` (`int`) se promueve al tipo mayor `l` (`long`), así que `var res` se infiere como `long` con valor `10 + 20 = 30`.',
            examTrap: 'Si mezclaras `long` y `float`, el resultado sería `float` (el punto flotante siempre gana a los enteros).',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Veredicto: compila e imprime "7 -126 30"',
            explanation: 'Imprime `7 -126 30`. En el examen, vigila siempre: ¿hay `short`/`byte` en operación binaria sin cast? ¿Hay `+=` que esconde el cast?',
            examTrap: 'Incluso `byte x = 1; byte y = -x;` no compila porque el unario `-` también promueve a `int`.',
          },
        ],
      },
      traps: [
        'Cuidado con `byte b = 127; b += 1;`: compila y da `-128` por overflow.',
        'Un operador unario como `-x` sobre `short` o `byte` también promueve el resultado a `int`.',
      ],
      references: [
        {
          label: 'JLS SE 17 — §5.6 Numeric Promotions',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-5.html#jls-5.6',
          note: 'Reglas de promoción unaria y binaria (`byte`/`short`/`char` → `int`).',
        },
        {
          label: 'JLS SE 17 — §15.26.2 Compound Assignment Operators',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.26.2',
          note: 'Cast implícito automático en `+=`, `-=`, `*=`, `/=`.',
        },
        {
          label: 'OCP Java SE 17 (Selikoff & Boyarsky) — Cap. 2: Operators',
          note: 'Secciones "Numeric Promotion" y "Casting Values".',
        },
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
          {
            id: 'incomparable-eq',
            label: '❌ true == 1 (Incompilable)',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (incomparable types: boolean and int)',
            code: [
              'boolean ok = true;',
              'if (ok == 1) { // ❌ boolean vs int',
              '    System.out.println("no");',
              '}',
            ],
            nodes: [
              { id: 'eq1', kind: 'start', title: '1. ok == 1', sub: 'Comparación con ==' },
              { id: 'eq2', kind: 'check', title: '2. Tipos distintos', sub: 'boolean vs int', edgeLabel: 'Revisa' },
              { id: 'eq3', kind: 'error', title: '3. Sin promoción común', sub: 'boolean no es numérico', edgeLabel: 'Falla' },
              { id: 'eq4', kind: 'error', title: '4. Error de javac', sub: 'incomparable types', edgeLabel: 'ERROR' },
            ],
            note: 'Puedes comparar `5 == 5.0` (promoción numérica), pero nunca `boolean` con números ni objetos sin relación de herencia.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Cortocircuito, == y Ternario',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 y rastrea qué ramas sí se ejecutan:',
        code: [
          'int a = 2, b = 5;',
          'boolean ok = (a > 3) && (++b > 5);',
          'int r = (a < 3) ? a++ : --b;',
          'if (ok = true) {',
          '    System.out.println(a + " " + b + " " + r);',
          '}',
        ],
        steps: [
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Cortocircuito con && salta ++b',
            explanation: '`a > 3` (`2 > 3`) es `false`. Como el operador es `&&`, Java corta la evaluación y **no ejecuta** `++b > 5`. Así `ok = false` y `b` sigue en `5`.',
            examTrap: 'Si hubiera sido `&` en lugar de `&&`, `b` habría subido a `6`.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Ternario evalúa solo la rama elegida',
            explanation: '`a < 3` (`2 < 3`) es `true`, así que solo se ejecuta `a++` (entrega `2` y sube `a` a `3`). La rama `--b` no se toca (`b` sigue en `5`). `r = 2`.',
            examTrap: 'Nunca evalúes ambas ramas de un ternario; la rama no elegida no produce efectos secundarios.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Trampa clásica: if (ok = true)',
            explanation: 'Con un solo `=`, no es comparación sino **asignación**. Como `ok` es `boolean`, `ok = true` compila, asigna `true` a `ok` y devuelve `true`, entrando al `if`.',
            examTrap: 'Si `a` fuera `int`, `if (a = 3)` daría error de compilación porque `if` exige `boolean`.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Veredicto: compila e imprime "3 5 2"',
            explanation: 'Imprime `3 5 2`. En el examen, busca siempre: `&&`/`||` vs `&`/`|`, efectos `++` en ramas no elegidas de ternarios, y `=` escondido dentro de un `if`.',
            examTrap: 'Un ternario con tipos distintos (`cond ? 1 : "x"`) compila dentro de `println(...)`, pero falla si lo asignas a `int`.',
          },
        ],
      },
      traps: [
        '¡Ojo con `if (flag = true)`! Con un solo `=`, es una **asignación** que devuelve `true` y entra al `if`.',
        'En un ternario `cond ? 1 : "a"`, ambos tipos pueden ser distintos si se pasan a `System.out.println(...)`, pero fallará si lo asignas a `int x = ...`.',
      ],
      references: [
        {
          label: 'JLS SE 17 — §15.23 Conditional-And Operator &&',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.23',
          note: 'Evaluación en cortocircuito de `&&` y `||`.',
        },
        {
          label: 'JLS SE 17 — §15.25 Conditional Operator ? :',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.25',
          note: 'Reglas de evaluación de una sola rama y tipo resultante del ternario.',
        },
        {
          label: 'OCP Java SE 17 (Selikoff & Boyarsky) — Cap. 2: Operators',
          note: 'Secciones "Comparing Values" y "Making Decisions with the Ternary Operator".',
        },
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
