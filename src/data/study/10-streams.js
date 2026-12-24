export default {
  topicId: 'ch10-streams',
  title: '10. Streams — Guía Interactiva',
  intro:
    'Aprende a leer pipelines de Streams como `javac` y la JVM: evaluación perezosa (*lazy*), regla de un solo uso, operaciones terminales (`allMatch`, `reduce`, `Optional`) y `Collectors.groupingBy`.',
  lessons: [
    {
      id: 'lazy-single-use-iterate',
      shortTitle: '1. Lazy, Un Solo Uso e iterate',
      title: 'Pipelines Lazy, Consumo Único y Stream.iterate()',
      analogyTitle: 'La cinta transportadora apagada',
      analogy:
        'Un `Stream` con operaciones intermedias (`filter`, `map`, `peek`, `dropWhile`) es una **cinta transportadora apagada**: hasta que no presionas el botón de encendido (una **operación terminal** como `forEach`, `count` o `collect`), no se mueve ni un solo elemento. Además, la cinta es de **un solo uso**: si intentas pasar dos operaciones terminales sobre la misma variable `Stream`, lanza `IllegalStateException`.',
      summaryMarkdown:
        'Reglas clave de pipelines:\n' +
        '• **Intermedias (lazy):** `filter`, `map`, `flatMap`, `peek`, `sorted`, `limit`, `takeWhile`, `dropWhile` devuelven otro `Stream` y **no ejecutan nada** sin operación terminal.\n' +
        '• **Consumo único:** reutilizar un `Stream` ya operado o cerrado lanza `IllegalStateException: stream has already been operated upon or closed`.\n' +
        '• **`Stream.iterate` (2 vs 3 argumentos):**\n' +
        '  - `Stream.iterate(1, n -> n + 1)` es **infinito** (requiere `limit(...)` o `takeWhile(...)` para terminar).\n' +
        '  - `Stream.iterate(1, n -> n < 10, n -> n + 2)` (Java 9+) incluye predicado `hasNext` y termina solo.',
      tableMarkdown:
        '| Operación | ¿Es intermedia (lazy) o terminal? | Detalle |\n' +
        '|---|---|---|\n' +
        '| `filter`, `map`, `peek`, `dropWhile` | Intermedia | No hace nada sin terminal. |\n' +
        '| `forEach`, `collect`, `count`, `reduce` | Terminal | Dispara el pipeline y cierra el Stream. |\n' +
        '| Llamar 2 terminales en el mismo `Stream` | Error runtime | `IllegalStateException`. |',
      diagram: {
        title: '¿Por qué un Stream sin operación terminal no imprime nada?',
        subtitle: 'Compara un pipeline dormido con uno activado y un Stream reutilizado.',
        scenarios: [
          {
            id: 'lazy-stream',
            label: '⚠️ Sin terminal (no corre)',
            verdict: 'OK',
            verdictLabel: 'Compila, pero imprime 0 líneas',
            code: [
              'List.of("a", "b").stream()',
              '    .peek(System.out::println)',
              '    .filter(s -> s.length() > 0); // Sin operación terminal!',
            ],
            nodes: [
              { id: 'lz1', kind: 'start', title: '1. .stream()', sub: 'Crea pipeline' },
              { id: 'lz2', kind: 'action', title: '2. .peek() / .filter()', sub: 'Solo registra pasos', edgeLabel: 'Lazy' },
              { id: 'lz3', kind: 'check', title: '3. ¿Hay terminal?', sub: 'No hay forEach/collect', edgeLabel: 'No' },
              { id: 'lz4', kind: 'ok', title: '4. No hace nada', sub: 'Salida vacía', edgeLabel: 'Termina' },
            ],
            note: 'En el examen te ponen un `peek(System.out::print)` o `dropWhile(...)` sin operación terminal: compila limpio, pero la salida es vacía.',
          },
          {
            id: 'reused-stream',
            label: '❌ Reutilizar Stream cerrado',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: IllegalStateException',
            code: [
              'var s = Stream.of(1, 2, 3);',
              'System.out.println(s.count());     // Cierra s',
              'System.out.println(s.findFirst()); // IllegalStateException!',
            ],
            nodes: [
              { id: 'rs1', kind: 'start', title: '1. var s = Stream.of(...)', sub: 'Stream abierto' },
              { id: 'rs2', kind: 'ok', title: '2. s.count()', sub: 'Terminal -> cierra s', edgeLabel: 'Consume' },
              { id: 'rs3', kind: 'error', title: '3. s.findFirst()', sub: 's ya está cerrado', edgeLabel: 'Reusa' },
              { id: 'rs4', kind: 'error', title: '4. IllegalStateException', sub: 'stream already operated upon', edgeLabel: 'RUNTIME' },
            ],
            note: 'Si necesitas dos pasadas, crea un nuevo `.stream()` desde la colección original.',
          },
          {
            id: 'iterate-three-args',
            label: '✅ iterate(seed, hasNext, next)',
            verdict: 'OK',
            verdictLabel: 'Termina solo cuando hasNext es false',
            code: [
              'Stream.iterate(1, n -> n < 6, n -> n + 2)',
              '    .forEach(System.out::print); // Imprime 135',
            ],
            nodes: [
              { id: 'it1', kind: 'start', title: '1. seed = 1', sub: '1 < 6 es true' },
              { id: 'it2', kind: 'action', title: '2. next: 3, luego 5', sub: '3 < 6 y 5 < 6 son true', edgeLabel: 'Avanza' },
              { id: 'it3', kind: 'check', title: '3. next: 7 (< 6? false)', sub: 'Predicado corta el flujo', edgeLabel: 'Para' },
              { id: 'it4', kind: 'ok', title: '4. Imprime 135', sub: 'Pipeline finito sin limit()', edgeLabel: 'OK' },
            ],
            note: 'Con 3 argumentos, `Stream.iterate` funciona como un bucle `for (int n = 1; n < 6; n += 2)`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Pipeline lazy y consumo único',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'var s = Stream.iterate(1, n -> n < 6, n -> n + 2);',
          'var filtered = s.peek(n -> System.out.print(n + " "))',
          '                .filter(n -> n > 1);',
          'System.out.println(filtered.count());',
          'System.out.println(s.findFirst());',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Compilación: Stream.iterate de 3 argumentos',
            explanation: '`javac` infiere `Stream<Integer>` para `s`. Los 3 argumentos (`Integer` seed, `Predicate<Integer>`, `UnaryOperator<Integer>`) son válidos desde Java 9.',
            examTrap: 'Si el 2.º argumento fuera `n -> n + 2` (2 argumentos), el stream sería infinito.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Compilación y Lazy: peek + filter',
            explanation: 'Tanto `peek` como `filter` son operaciones intermedias. `javac` valida sus lambdas, pero en runtime todavía **no se imprime nada** ni se evalúa ningún número.',
            examTrap: 'Si el programa terminara aquí sin línea 4, la salida sería completamente vacía.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Runtime: count() activa y cierra el pipeline',
            explanation: '`count()` es terminal (`long`). Se generan `1, 3, 5`; `peek` imprime `1 3 5 `; `filter` deja pasar `3` y `5`, y `count()` devuelve `2`. Al terminar, el stream queda cerrado.',
            examTrap: 'En Java 9+, `count()` puede omitir `peek` si el tamaño es conocido sin filtrar, pero con `filter` debe evaluar cada elemento y `peek` sí se ejecuta.',
          },
          {
            line: 5,
            javacStatus: 'RUNTIME',
            title: 'Runtime: IllegalStateException al reutilizar s',
            explanation: '`javac` **sí compila** esta línea porque `s` sigue en ámbito con tipo `Stream<Integer>`. Pero en runtime, `s` ya fue operado en la línea 2/4 y la JVM lanza `IllegalStateException`.',
            examTrap: 'El compilador NO rastrea si un `Stream` ya fue consumido: el fallo ocurre en ejecución, nunca en compilación.',
          },
          {
            line: 5,
            javacStatus: 'RUNTIME',
            title: 'Veredicto final del ejercicio',
            explanation: 'Compila limpio con `javac 17`. En runtime imprime `1 3 5 2` y luego lanza `IllegalStateException`. Regla de examen: dos operaciones sobre la misma referencia `Stream` = compila, pero falla en runtime.',
            examTrap: 'No confundas un error de `javac` con `IllegalStateException`: la reutilización de streams siempre compila.',
          },
        ],
      },
      traps: [
        '`Stream.iterate(1, n -> n + 1).filter(n -> n < 0).limit(1)` ¡se cuelga infinito! Porque ningún número cumple el filtro y `limit(1)` nunca llega a 1.',
        '`Stream.generate(() -> "a").limit(3)` también necesita `limit(...)`; sin límite, cualquier operación terminal como `count()` o `forEach()` no termina nunca.',
        'Llamar a `s.filter(...)` y luego otra vez a `s.map(...)` sobre la misma variable `s` lanza `IllegalStateException` incluso antes de llegar a la segunda terminal.',
      ],
      relatedQuestions: ['ch10-q01', 'ch10-q02', 'ch10-q03', 'ocp17-q33'],
      sandboxCode: [
        'Stream.iterate(1, n -> n <= 5, n -> n + 2)',
        '    .peek(n -> System.out.print("[" + n + "] "))',
        '    .forEach(n -> System.out.print(n * 10 + " "));',
      ],
      references: [
        {
          label: 'Oracle JDK 17 Javadoc — java.util.stream.Stream',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/stream/Stream.html',
          note: 'Especificación oficial de operaciones intermedias, terminales, iterate() y regla de un solo uso.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 10: Streams',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/stream/package-summary.html',
          note: 'Sección "Creating Stream Sources" y "Using Common Intermediate Operations".',
        },
      ],
    },
    {
      id: 'terminal-match-reduce-optional',
      shortTitle: '2. Match, Reduce y Optional',
      title: 'allMatch / anyMatch / noneMatch, reduce() y Optional',
      analogyTitle: 'El inspector rápido y el acumulador',
      analogy:
        '`allMatch`, `anyMatch` y `noneMatch` devuelven un simple **`boolean`** (`true`/`false`), y cortan apenas saben la respuesta. `findFirst()` devuelve una **caja `Optional<T>`** porque la lista podría estar vacía (imprime `Optional[NewYear]` si usas `println(opt)` directo sin `.get()`). Y `reduce(identidad, fn)` exige que la identidad sea neutra (`0` para sumar, `1` para multiplicar) si quieres el mismo resultado en paralelo.',
      summaryMarkdown:
        'Reglas clave de operaciones terminales:\n' +
        '• **`allMatch` / `anyMatch` / `noneMatch`:** retornan `boolean` (¡no `0`/`1`!). Ojo: en un stream vacío, `allMatch` y `noneMatch` devuelven **`true`** (verdad vacua), mientras que `anyMatch` devuelve **`false`**.\n' +
        '• **`Optional`:** imprimir `Optional` directamente muestra `Optional[valor]` o `Optional.empty`. Llamar `.get()` en vacío lanza `NoSuchElementException`; prefiere `.orElse(...)` o `.orElseThrow()`.\n' +
        '• **`reduce` en paralelo:** `list.parallelStream().reduce(0, Integer::sum)` suma 0 a cada sub-hilo sin afectar la suma, pero `reduce(5, Integer::sum)` sumaría 5 **a cada partición** en paralelo (resultado distinto al secuencial).',
      tableMarkdown:
        '| Operación | Retorno | Ojo en el examen |\n' +
        '|---|---|---|\n' +
        '| `allMatch(...)` / `noneMatch(...)` | `boolean` | Devuelven `true` en Stream vacío |\n' +
        '| `anyMatch(...)` | `boolean` | Devuelve `false` en Stream vacío |\n' +
        '| `findFirst()` / `findAny()` | `Optional<T>` | Imprime `Optional[...]` si no llamas `.get()` |\n' +
        '| `reduce(id, op)` | `T` | En paralelo, `id` debe ser elemento neutro (`0` en suma) |',
      diagram: {
        title: '¿Por qué reduce(5, Integer::sum) falla en parallelStream()?',
        subtitle: 'Observa la identidad neutra vs no neutra y el comportamiento en Streams vacíos.',
        scenarios: [
          {
            id: 'reduce-identity-ok',
            label: '✅ Identidad neutra (0)',
            verdict: 'OK',
            verdictLabel: 'Secuencial = Paralelo',
            code: [
              'var nums = List.of(1, 2, 3, 4);',
              'int s1 = nums.stream().reduce(0, Integer::sum);          // 10',
              'int s2 = nums.parallelStream().reduce(0, Integer::sum);  // 10',
            ],
            nodes: [
              { id: 'ri1', kind: 'start', title: '1. Divide [1,2] y [3,4]', sub: '2 hilos paralelos' },
              { id: 'ri2', kind: 'action', title: '2. Hilo A: 0+1+2', sub: '= 3', edgeLabel: 'id=0' },
              { id: 'ri3', kind: 'action', title: '3. Hilo B: 0+3+4', sub: '= 7', edgeLabel: 'id=0' },
              { id: 'ri4', kind: 'ok', title: '4. Combina 3 + 7', sub: '= 10 (igual a secuencial)', edgeLabel: 'Exacto' },
            ],
            note: 'Con identidad `0`, sumarlo en cada partición no altera el total.',
          },
          {
            id: 'reduce-identity-bad',
            label: '⚠️ Identidad 5 en paralelo',
            verdict: 'OK',
            verdictLabel: '¡Cuidado! Suma 5 en CADA partición',
            code: [
              'var nums = List.of(1, 2, 3, 4);',
              'int seq = nums.stream().reduce(5, Integer::sum);         // 15',
              'int par = nums.parallelStream().reduce(5, Integer::sum); // >15 (5 por hilo!)',
            ],
            nodes: [
              { id: 'rb1', kind: 'start', title: '1. Identidad = 5', sub: 'NO es neutra en suma' },
              { id: 'rb2', kind: 'check', title: '2. Hilo A: 5+1+2=8', sub: 'Suma 5 extra', edgeLabel: '+5' },
              { id: 'rb3', kind: 'check', title: '3. Hilo B: 5+3+4=12', sub: 'Suma otros 5 extra', edgeLabel: '+5' },
              { id: 'rb4', kind: 'error', title: '4. Combina 8 + 12 = 20', sub: 'Diferente de 15', edgeLabel: 'Distinto' },
            ],
            note: 'Para sumar un offset fijo al final de un stream paralelo, usa `.reduce(0, Integer::sum) + 5;`.',
          },
          {
            id: 'empty-match',
            label: '⚠️ Stream vacío: allMatch/anyMatch',
            verdict: 'OK',
            verdictLabel: 'allMatch -> true | anyMatch -> false',
            code: [
              'var empty = List.<String>of();',
              'boolean a = empty.stream().allMatch(s -> s.isEmpty());  // true!',
              'boolean b = empty.stream().anyMatch(s -> s.isEmpty());  // false',
            ],
            nodes: [
              { id: 'em1', kind: 'start', title: '1. Stream vacío []', sub: '0 elementos' },
              { id: 'em2', kind: 'ok', title: '2. allMatch(...)', sub: 'No hay contraejemplo -> true', edgeLabel: 'true' },
              { id: 'em3', kind: 'ok', title: '3. noneMatch(...)', sub: 'Ninguno falla -> true', edgeLabel: 'true' },
              { id: 'em4', kind: 'check', title: '4. anyMatch(...)', sub: 'Ninguno cumple -> false', edgeLabel: 'false' },
            ],
            note: 'El predicado ni siquiera se invoca cuando el stream está vacío; `allMatch` y `noneMatch` devuelven `true`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Match, Optional y reduce paralelo',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'List<String> empty = List.of();',
          'boolean all = empty.stream().allMatch(s -> s.length() > 5);',
          'boolean any = empty.stream().anyMatch(s -> s.length() > 5);',
          'String first = empty.stream().findFirst().orElse("N/A");',
          'int sum = List.of(1, 2).parallelStream().reduce(10, Integer::sum);',
          'System.out.println(all + " " + any + " " + first + " " + sum);',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Compilación: Lista inmutable vacía',
            explanation: '`List.of()` infiere `List<String>` por el tipo de la variable `empty`.',
            examTrap: 'Con `var empty = List.of();`, el tipo sería `List<Object>` y `s.length()` en línea 2 no compilaría.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Runtime: allMatch en stream vacío',
            explanation: '`allMatch` devuelve `boolean` (`true`). No hay ningún elemento que contradiga el predicado, así que retorna `true` sin ejecutar la lambda.',
            examTrap: 'Muchos candidatos piensan que `allMatch` sobre una lista vacía da `false`: siempre es `true`.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Runtime: anyMatch en stream vacío',
            explanation: '`anyMatch` devuelve `false` porque no existe al menos un elemento que cumpla la condición.',
            examTrap: 'Recuerda el par: `allMatch`/`noneMatch` = `true` en vacío; `anyMatch` = `false`.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Compilación y Runtime: findFirst().orElse(...)',
            explanation: '`findFirst()` devuelve `Optional<String>` (`Optional.empty`). `.orElse("N/A")` desenvuelve el `String` `"N/A"` de forma segura.',
            examTrap: 'Si hubieras llamado `.get()` en lugar de `.orElse("N/A")`, lanzaría `NoSuchElementException`.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Runtime: reduce paralelo con identidad no neutra',
            explanation: 'Compila porque `reduce(Integer, BinaryOperator<Integer>)` devuelve `Integer` (unboxing a `int`). En paralelo, cada sub-tarea arranca con `10`: `10+1=11` y `10+2=12`, combinando `11+12 = 23` (distinto del secuencial `13`).',
            examTrap: 'En `parallelStream()`, si la identidad no es neutra, el resultado depende de cuántas particiones cree el ForkJoinPool.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Veredicto final del ejercicio',
            explanation: 'Compila sin errores con `javac 17`. Imprime `true false N/A <valor>=23` (en 2 particiones). Clave de examen: verifica tipos de retorno (`boolean`, `Optional<T>`, `T`) y si la identidad de `reduce` es neutra.',
            examTrap: 'Si `reduce(BinaryOperator)` se llama sin identidad, devuelve `Optional<T>`, no `T`.',
          },
        ],
      },
      traps: [
        '`Optional.of(null)` lanza `NullPointerException` de inmediato; usa `Optional.ofNullable(x)` si `x` puede ser `null`.',
        '`reduce(BinaryOperator)` (1 argumento, sin identidad) devuelve `Optional<T>`, mientras que `reduce(identidad, BinaryOperator)` (2 argumentos) devuelve `T`.',
        'En un Stream vacío, `allMatch` y `noneMatch` devuelven `true`, mientras que `anyMatch` devuelve `false`.',
      ],
      relatedQuestions: ['ocp17-q08', 'ocp17-q22', 'ocp17-q38'],
      sandboxCode: [
        'var days = List.of("NewYear", "Valentines", "Spring", "Labour");',
        'System.out.println(days.stream().allMatch(s -> s.equals("Labour")));',
        'System.out.println(days.stream().anyMatch(s -> s.equals("Labour")));',
        'System.out.println(days.stream().noneMatch(s -> s.equals("Halloween")));',
        'System.out.println(days.stream().findFirst());',
      ],
      references: [
        {
          label: 'Oracle JDK 17 Javadoc — java.util.Optional',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Optional.html',
          note: 'Métodos of(), ofNullable(), orElse(), orElseGet(), orElseThrow() y get().',
        },
        {
          label: 'Oracle JDK 17 Javadoc — Stream.reduce & Match',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/stream/Stream.html#reduce(T,java.util.function.BinaryOperator)',
          note: 'Requisitos de asociatividad e identidad para reducciones paralelas.',
        },
      ],
    },
    {
      id: 'collectors-and-sorting',
      shortTitle: '3. Collectors y Ordenamiento',
      title: 'Collectors (groupingBy, counting, summarizingDouble) y Sort',
      analogyTitle: 'Clasificar cartas por tamaño en casilleros',
      analogy:
        '`Collectors.groupingBy(clasificador, reductor)` funciona como un **cartero**: primero mete cada objeto en el casillero según su clave (`Function.identity()`, longitud, categoría…) y luego aplica un segundo colector dentro de cada casillero (como `Collectors.counting()` para contar cuántas cartas cayeron en cada uno).',
      summaryMarkdown:
        'Patrones clave de `Collectors` y ordenamiento:\n' +
        '• **`groupingBy(Function.identity(), Collectors.counting())`:** agrupa por el propio elemento y devuelve `Map<T, Long>` con la frecuencia de cada elemento.\n' +
        '• **`summarizingDouble(Product::getPrice)`:** devuelve `DoubleSummaryStatistics` con `getSum()`, `getAverage()`, `getCount()`, `getMax()`, `getMin()`.\n' +
        '• **`List.sort(...)` vs `Stream.sorted(...)`:** `List.of(...)` es inmutable (`.sort()` lanza `UnsupportedOperationException`), y `stream().sorted()` **compila** incluso si la clase no implementa `Comparable`, pero lanza `ClassCastException` en runtime si no pasas un `Comparator`.',
      tableMarkdown:
        '| Colector / Método | Tipo de retorno |\n' +
        '|---|---|\n' +
        '| `Collectors.groupingBy(f)` | `Map<K, List<T>>` |\n' +
        '| `Collectors.groupingBy(f, Collectors.counting())` | `Map<K, Long>` |\n' +
        '| `Collectors.partitioningBy(pred)` | `Map<Boolean, List<T>>` |\n' +
        '| `Collectors.joining(", ")` | `String` |',
      diagram: {
        title: '¿Cómo agrupa y cuenta Collectors.groupingBy(..., counting())?',
        subtitle: 'Sigue el paso de una lista de strings por `groupingBy` y los fallos comunes al ordenar.',
        scenarios: [
          {
            id: 'grouping-counting',
            label: '✅ groupingBy + counting()',
            verdict: 'OK',
            verdictLabel: 'Map<String, Long>: {car=2, truck=2}',
            code: [
              'var vehicles = List.of("car", "car", "truck", "truck");',
              'var counts = vehicles.stream().collect(',
              '    Collectors.groupingBy(Function.identity(), Collectors.counting()));',
            ],
            nodes: [
              { id: 'gc1', kind: 'start', title: '1. Stream de 4 ítems', sub: 'car, car, truck, truck' },
              { id: 'gc2', kind: 'action', title: '2. Clasifica por clave', sub: 'Function.identity()', edgeLabel: 'Agrupa' },
              { id: 'gc3', kind: 'action', title: '3. Downstream collector', sub: 'Collectors.counting()', edgeLabel: 'Cuenta' },
              { id: 'gc4', kind: 'ok', title: '4. Map resultante', sub: '{car=2, truck=2}', edgeLabel: 'Map' },
            ],
            note: 'El primer argumento elige la clave del `Map` y el segundo (`counting()`) reduce los elementos de cada grupo a un `Long`.',
          },
          {
            id: 'list-sort-trap',
            label: '⚠️ Stream.sorted() sin Comparable',
            verdict: 'ERROR',
            verdictLabel: 'Compila, pero Runtime: ClassCastException',
            code: [
              'record Book(String title) {}',
              '// List.of(new Book("B"), new Book("A")).stream().sorted().toList(); // ClassCastException',
              'List.of(new Book("B"), new Book("A")).stream()',
              '    .sorted(Comparator.comparing(Book::title)).toList(); // OK',
            ],
            nodes: [
              { id: 'bs1', kind: 'start', title: '1. .sorted() sin args', sub: 'Compila (sin bound)' },
              { id: 'bs2', kind: 'error', title: '2. Book sin Comparable', sub: 'Falla al comparar en runtime', edgeLabel: 'ClassCast' },
              { id: 'bs3', kind: 'ok', title: '3. Con Comparator', sub: 'Comparator.comparing(...)', edgeLabel: 'Solución' },
              { id: 'bs4', kind: 'ok', title: '4. Ordenado limpio', sub: '[Book[A], Book[B]]', edgeLabel: 'OK' },
            ],
            note: 'Además, `List.sort(cmp)` ordena la lista mutable *in-place*, mientras que `stream().sorted(cmp)` no modifica la colección original.',
          },
          {
            id: 'immutable-sort-trap',
            label: '❌ List.of(...).sort(...)',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: UnsupportedOperationException',
            code: [
              'var list = List.of("B", "A");',
              'list.sort(Comparator.naturalOrder()); // UnsupportedOperationException!',
            ],
            nodes: [
              { id: 'is1', kind: 'start', title: '1. List.of("B", "A")', sub: 'Lista inmutable' },
              { id: 'is2', kind: 'ok', title: '2. javac compila sort()', sub: 'Tipo List<String> es válido', edgeLabel: 'Compila' },
              { id: 'is3', kind: 'check', title: '3. Intenta mutar in-place', sub: 'List.of prohíbe cambios', edgeLabel: 'Muta' },
              { id: 'is4', kind: 'error', title: '4. UnsupportedOperation', sub: 'Excepción en runtime', edgeLabel: 'RUNTIME' },
            ],
            note: 'Usa `new ArrayList<>(List.of(...))` si necesitas `.sort()`, o `list.stream().sorted().toList()` para obtener una nueva lista ordenada.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — groupingBy, sorted() y List.of',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'record Item(String name, double price) {}',
          'var items = List.of(new Item("Pen", 1.5), new Item("Pen", 2.0));',
          'var counts = items.stream().collect(',
          '    Collectors.groupingBy(Item::name, Collectors.counting()));',
          'System.out.println(counts);',
          'var sorted = items.stream().sorted().toList();',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Compilación: record Item sin Comparable',
            explanation: 'Java 17 define el `record Item(String name, double price)`. Nota importante: `Item` NO implementa `Comparable<Item>`.',
            examTrap: 'Los `record` no implementan `Comparable` automáticamente.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Compilación y Runtime: groupingBy + counting()',
            explanation: '`Item::name` actúa como `Function<Item, String>` y `Collectors.counting()` como colector *downstream*, produciendo `Map<String, Long>` con `{Pen=2}`.',
            examTrap: '`counting()` siempre devuelve `Long`, nunca `Integer`.',
          },
          {
            line: 6,
            javacStatus: 'RUNTIME',
            title: '¡Trampa! sorted() compila, pero lanza ClassCastException',
            explanation: '`Stream<T>.sorted()` NO tiene restricción `<T extends Comparable>` en su firma, así que `javac 17` **compila esta línea sin errores**. Al ejecutarse, intenta hacer cast de `Item` a `Comparable` y lanza `ClassCastException`.',
            examTrap: 'En `Collections.sort(list)` sí exige `Comparable` en compilación, pero `Stream.sorted()` compila y falla en runtime.',
          },
          {
            line: 6,
            javacStatus: 'RUNTIME',
            title: 'Veredicto final del ejercicio',
            explanation: 'Compila limpio con `javac 17`. Imprime `{Pen=2}` y luego lanza `ClassCastException`. Para corregirlo, pasa `Comparator.comparing(Item::price)` a `.sorted(...)`.',
            examTrap: 'Memoriza: `Stream.sorted()` sin argumentos sobre un tipo no `Comparable` = error en **runtime**, no de compilación.',
          },
        ],
      },
      traps: [
        '¡Ojo! No existe `stream().sort()` — el método en `Stream` se llama `sorted()`, mientras que en `List` se llama `sort(Comparator)`.',
        '`Stream.sorted()` sin argumentos **compila** aunque la clase no implemente `Comparable`, pero lanza `ClassCastException` en runtime.',
        '`Collectors.toMap(k, v)` sin función de fusión lanza `IllegalStateException: Duplicate key` si dos elementos generan la misma clave.',
      ],
      relatedQuestions: ['ocp17-q14', 'ocp17-q47', 'ocp17-q48'],
      sandboxCode: [
        'var items = List.of("car", "bicycle", "car", "truck", "car", "truck", "motorcycle");',
        'var map = items.stream().collect(',
        '    Collectors.groupingBy(Function.identity(), Collectors.counting())',
        ');',
        'System.out.println(map);',
      ],
      references: [
        {
          label: 'Oracle JDK 17 Javadoc — java.util.stream.Collectors',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/stream/Collectors.html',
          note: 'groupingBy(), partitioningBy(), counting(), summarizingDouble() y toMap().',
        },
        {
          label: 'Oracle JDK 17 Javadoc — Stream.sorted()',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/stream/Stream.html#sorted()',
          note: 'Documenta explícitamente que lanza ClassCastException si el elemento no es Comparable.',
        },
      ],
    },
  ],
};
