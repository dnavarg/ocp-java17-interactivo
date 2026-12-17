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
        '• **Intermedias (lazy):** `filter`, `map`, `flatMap`, `peek`, `sorted`, `limit`, `dropWhile` devuelven otro `Stream` y **no ejecutan nada** sin terminal.\n' +
        '• **Consumo único:** reutilizar un `Stream` ya cerrado por una operación terminal lanza `IllegalStateException: stream has already been operated upon or closed`.\n' +
        '• **`Stream.iterate` (2 vs 3 argumentos):**\n' +
        '  - `Stream.iterate(1, n -> n + 1)` es **infinito** (requiere `limit(...)`).\n' +
        '  - `Stream.iterate(1, n -> n < 10, n -> n + 2)` (Java 9+) tiene predicado de parada y termina solo.',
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
              '    .filter(s -> s.length() > 0); // ❌ Sin operación terminal!',
            ],
            nodes: [
              { id: 'lz1', kind: 'start', title: '1. .stream()', sub: 'Crea pipeline' },
              { id: 'lz2', kind: 'action', title: '2. .peek(...) / .filter(...)', sub: 'Solo registra pasos', edgeLabel: 'Lazy' },
              { id: 'lz3', kind: 'check', title: '3. ¿Hay terminal?', sub: 'No hay forEach/collect', edgeLabel: 'No' },
              { id: 'lz4', kind: 'ok', title: '4. No hace nada', sub: 'Salida vacía', edgeLabel: 'Termina' },
            ],
            note: 'En el examen te ponen un `peek(System.out::print)` o `dropWhile(...)` sin operación terminal: la salida es vacía.',
          },
          {
            id: 'reused-stream',
            label: '❌ Reutilizar Stream cerrado',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: IllegalStateException',
            code: [
              'var s = Stream.of(1, 2, 3);',
              'System.out.println(s.count());   // Cierra s',
              'System.out.println(s.findFirst()); // ❌ IllegalStateException!',
            ],
            nodes: [
              { id: 'rs1', kind: 'start', title: '1. var s = Stream.of(...)', sub: 'Stream abierto' },
              { id: 'rs2', kind: 'ok', title: '2. s.count()', sub: 'Terminal → cierra s', edgeLabel: 'Consume' },
              { id: 'rs3', kind: 'error', title: '3. s.findFirst()', sub: 's ya está cerrado', edgeLabel: 'Reusa' },
              { id: 'rs4', kind: 'error', title: '4. IllegalStateException', sub: 'stream already operated upon', edgeLabel: 'RUNTIME' },
            ],
            note: 'Si necesitas dos pasadas, crea un nuevo `.stream()` desde la colección original.',
          },
        ],
      },
      traps: [
        '`Stream.iterate(1, n -> n + 1).filter(n -> n < 0).limit(1)` ¡se cuelga infinito! Porque ningún número cumple el filtro y `limit(1)` nunca llega a 1.',
      ],
      relatedQuestions: ['ch10-q01', 'ch10-q02', 'ch10-q03', 'ocp17-q33'],
      sandboxCode: [
        'Stream.iterate(1, n -> n <= 5, n -> n + 2)',
        '    .peek(n -> System.out.print("[" + n + "] "))',
        '    .forEach(n -> System.out.print(n * 10 + " "));',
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
        '• **`allMatch` / `anyMatch` / `noneMatch`:** retornan `boolean` (¡no `0`/`1`!). Ojo: en un stream vacío, `allMatch` y `noneMatch` devuelven `true`, mientras que `anyMatch` devuelve `false`.\n' +
        '• **`Optional`:** imprimir `Optional` directamente muestra `Optional[valor]` o `Optional.empty`. Llamar `.get()` en vacío lanza `NoSuchElementException`; prefiere `.orElse(...)` o `.orElseThrow()`.\n' +
        '• **`reduce` en paralelo:** `list.parallelStream().reduce(0, Integer::sum)` suma 0 a cada sub-hilo sin afectar la suma, pero `reduce(5, Integer::sum)` sumaría 5 **a cada hilo** en paralelo (resultado distinto al secuencial + 5).',
      tableMarkdown:
        '| Operación | Retorno | Ojo en el examen |\n' +
        '|---|---|---|\n' +
        '| `allMatch(...)` / `anyMatch(...)` | `boolean` | Cortocircuita en cuanto se decide |\n' +
        '| `findFirst()` / `findAny()` | `Optional<T>` | Imprime `Optional[...]` si no llamas `.get()` |\n' +
        '| `reduce(id, op)` | `T` | En paralelo, `id` debe ser elemento neutro (`0` en suma) |',
      diagram: {
        title: '¿Por qué reduce(5, Integer::sum) falla en parallelStream()?',
        subtitle: 'Observa qué ocurre cuando la identidad no es neutra (`0`) al dividir en varios hilos.',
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
        ],
      },
      traps: [
        '¡Atención al `Optional`: `Optional.of(null)` lanza `NullPointerException` de inmediato; usa `Optional.ofNullable(x)` si puede ser `null`.',
      ],
      relatedQuestions: ['ocp17-q08', 'ocp17-q22', 'ocp17-q38'],
      sandboxCode: [
        'var days = List.of("NewYear", "Valentines", "Spring", "Labour");',
        'System.out.println(days.stream().allMatch(s -> s.equals("Labour")));',
        'System.out.println(days.stream().anyMatch(s -> s.equals("Labour")));',
        'System.out.println(days.stream().noneMatch(s -> s.equals("Halloween")));',
        'System.out.println(days.stream().findFirst());',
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
        '• **`List.sort(...)` vs `Stream.sorted(...)`:** `List.of(...)` es inmutable (`.sort()` lanza `UnsupportedOperationException`), y `books.stream().sorted()` no ordena la lista original ni compila si la clase no implementa `Comparable` sin pasar `Comparator`.',
      tableMarkdown:
        '| Colector / Método | Tipo de retorno |\n' +
        '|---|---|\n' +
        '| `Collectors.groupingBy(f)` | `Map<K, List<T>>` |\n' +
        '| `Collectors.groupingBy(f, Collectors.counting())` | `Map<K, Long>` |\n' +
        '| `Collectors.partitioningBy(pred)` | `Map<Boolean, List<T>>` |\n' +
        '| `Collectors.joining(", ")` | `String` |',
      diagram: {
        title: '¿Cómo agrupa y cuenta Collectors.groupingBy(..., counting())?',
        subtitle: 'Sigue el paso de una lista de strings por `groupingBy`.',
        scenarios: [
          {
            id: 'grouping-counting',
            label: '✅ groupingBy + counting()',
            verdict: 'OK',
            verdictLabel: 'Map<String, Long>: {car=3, truck=2, ...}',
            code: [
              'var vehicles = List.of("car", "car", "truck", "car", "truck");',
              'var counts = vehicles.stream().collect(',
              '    Collectors.groupingBy(Function.identity(), Collectors.counting()));',
            ],
            nodes: [
              { id: 'gc1', kind: 'start', title: '1. Stream de 5 ítems', sub: 'car, car, truck...' },
              { id: 'gc2', kind: 'action', title: '2. Clasifica por clave', sub: 'Function.identity()', edgeLabel: 'Agrupa' },
              { id: 'gc3', kind: 'action', title: '3. Downstream collector', sub: 'Collectors.counting()', edgeLabel: 'Cuenta' },
              { id: 'gc4', kind: 'ok', title: '4. Map resultante', sub: '{car=3, truck=2}', edgeLabel: 'Map' },
            ],
            note: 'El primer argumento elige la clave del `Map` y el segundo (`counting()`) reduce los elementos de cada grupo a un `Long`.',
          },
          {
            id: 'list-sort-trap',
            label: '⚠️ Stream.sorted() sin Comparable',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: ClassCastException (si no es Comparable)',
            code: [
              'record Book(String title) {}',
              '// List.of(new Book("B"), new Book("A")).stream().sorted().toList(); // ❌ ClassCastException',
              'List.of(new Book("B"), new Book("A")).stream()',
              '    .sorted(Comparator.comparing(Book::title)).toList(); // ✅ OK',
            ],
            nodes: [
              { id: 'bs1', kind: 'start', title: '1. .sorted() sin args', sub: 'Exige Comparable' },
              { id: 'bs2', kind: 'error', title: '2. Book sin Comparable', sub: 'Falla al comparar en runtime', edgeLabel: 'Error' },
              { id: 'bs3', kind: 'ok', title: '3. Con Comparator', sub: 'Comparator.comparing(...)', edgeLabel: 'Solución' },
              { id: 'bs4', kind: 'ok', title: '4. Ordenado limpio', sub: '[Book[A], Book[B]]', edgeLabel: 'OK' },
            ],
            note: 'Además, `List.sort(cmp)` ordena la lista mutable *in-place*, mientras que `stream().sorted(cmp)` no modifica la colección original.',
          },
        ],
      },
      traps: [
        '¡Ojo! No existe `stream().sort()` — el método en `Stream` se llama `sorted()`, mientras que en `List` se llama `sort(Comparator)`.',
      ],
      relatedQuestions: ['ocp17-q14', 'ocp17-q47', 'ocp17-q48'],
      sandboxCode: [
        'var items = List.of("car", "bicycle", "car", "truck", "car", "truck", "motorcycle");',
        'var map = items.stream().collect(',
        '    Collectors.groupingBy(Function.identity(), Collectors.counting())',
        ');',
        'System.out.println(map);',
      ],
    },
  ],
};
