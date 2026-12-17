export default {
  topicId: 'ch13-concurrency',
  title: '13. Concurrency — Guía Interactiva',
  intro:
    'Comprende la concurrencia en Java 17: ciclo de vida de `Thread`, `volatile`, `ExecutorService` (`execute`/`submit`/`invokeAll`/`invokeAny`), `ReentrantLock`, `CyclicBarrier`, `CopyOnWriteArrayList` y `parallelStream()`.',
  lessons: [
    {
      id: 'threads-volatile-executors',
      shortTitle: '1. Threads, volatile y Executors',
      title: 'Estados de Thread, volatile y ExecutorService (execute, submit, invokeAll/Any)',
      analogyTitle: 'La ventanilla única vs la fila de tareas',
      analogy:
        '`execute(Runnable)` es echar una carta en el buzón sin pedir recibo (solo acepta `Runnable` que devuelve `void`). `submit(Callable)` es enviar un paquete certificado que te entrega un ticket (`Future<T>`) para recoger el resultado después. Y `invokeAll` espera a que **todos** los paquetes terminen y te da la lista completa de `Future`, mientras `invokeAny` te devuelve solo el resultado del **primero** que termine.',
      summaryMarkdown:
        'Reglas clave de Threads y `ExecutorService`:\n' +
        '• **Estados de `Thread`:** iniciar un hilo ya iniciado (`t.start()` dos veces) lanza **`IllegalThreadStateException`** (no `IllegalStateException`). Un hilo en `WAITING` sale con `notify()`/`notifyAll()`.\n' +
        '• **`volatile`:** garantiza **visibilidad** entre hilos (no cachear en CPU), pero **no garantiza atomicidad** ni orden de ejecución (`x++` sigue sin ser atómico).\n' +
        '• **`execute` vs `submit`:** `execute` solo acepta `Runnable` (si pasas `() -> 42` con valor de retorno, **no compila**). `submit` acepta tanto `Runnable` como `Callable<V>` y retorna `Future`.\n' +
        '• **`invokeAll` vs `invokeAny`:** `invokeAll(tasks)` retorna `List<Future<T>>`; `invokeAny(tasks)` retorna directamente `T` (un solo resultado).',
      tableMarkdown:
        '| Método de `ExecutorService` | Acepta | Retorno |\n' +
        '|---|---|---|\n' +
        '| `execute(Runnable)` | Solo `Runnable` (`void`) | `void` |\n' +
        '| `submit(Callable<T>)` | `Runnable` o `Callable<T>` | `Future<T>` |\n' +
        '| `invokeAll(Collection<Callable<T>>)` | Colección de `Callable` | `List<Future<T>>` |\n' +
        '| `invokeAny(Collection<Callable<T>>)` | Colección de `Callable` | `T` (el primero exitoso) |',
      diagram: {
        title: '¿Por qué pool.execute(() -> 42) falla y cómo difieren invokeAll vs invokeAny?',
        subtitle: 'Compara firmas en compilación y resultados devueltos.',
        scenarios: [
          {
            id: 'exec-vs-submit',
            label: '❌ execute(() -> 42) vs ✅ submit',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (Runnable.run() es void)',
            code: [
              'ExecutorService pool = Executors.newSingleThreadExecutor();',
              'pool.execute(() -> 42); // ❌ Lambda devuelve int, Runnable exige void',
              'Future<Integer> f = pool.submit(() -> 42); // ✅ Callable<Integer>',
            ],
            nodes: [
              { id: 'ex1', kind: 'start', title: '1. pool.execute(() -> 42)', sub: 'Firma exige Runnable' },
              { id: 'ex2', kind: 'check', title: '2. Runnable.run()', sub: 'Tipo de retorno = void', edgeLabel: 'Compara' },
              { id: 'ex3', kind: 'error', title: '3. () -> 42 retorna int', sub: 'No compatible con void', edgeLabel: 'Choca' },
              { id: 'ex4', kind: 'ok', title: '4. Usa pool.submit()', sub: 'Elige Callable<Integer>', edgeLabel: 'Solución' },
            ],
            note: 'En cambio `pool.execute(() -> { int x = 42; });` sí compila porque es un bloque `void` sin `return`.',
          },
          {
            id: 'invoke-all-any',
            label: '✅ invokeAll vs invokeAny',
            verdict: 'OK',
            verdictLabel: 'invokeAll -> List<Future<T>> | invokeAny -> T',
            code: [
              'List<Callable<String>> workers = List.of(() -> "A", () -> "B");',
              'List<Future<String>> all = pool.invokeAll(workers); // Espera a todos',
              'String first = pool.invokeAny(workers);             // Solo el más rápido',
            ],
            nodes: [
              { id: 'ia1', kind: 'start', title: '1. Colección workers', sub: 'List<Callable<String>>' },
              { id: 'ia2', kind: 'ok', title: '2. invokeAll(workers)', sub: 'Devuelve List<Future<String>>', edgeLabel: 'Todos' },
              { id: 'ia3', kind: 'ok', title: '3. invokeAny(workers)', sub: 'Devuelve String directo', edgeLabel: 'Primero' },
              { id: 'ia4', kind: 'ok', title: '4. pool.shutdown()', sub: 'Cierra el pool al terminar', edgeLabel: 'Limpia' },
            ],
            note: '¡No olvides siempre llamar `pool.shutdown()` (o usar `try` en Java 19+) para que la JVM no se quede colgada esperando tareas.',
          },
        ],
      },
      traps: [
        '`Executors.newSingleThreadExecutor()` crea un hilo no-daemon: si no llamas a `shutdown()`, el programa no termina.',
      ],
      relatedQuestions: ['ch13-q01', 'ocp17-q01', 'ocp17-q02', 'ocp17-q30'],
      sandboxCode: [
        'ExecutorService pool = Executors.newSingleThreadExecutor();',
        'try {',
        '    Future<Integer> f = pool.submit(() -> 21 * 2);',
        '    System.out.println("Future result: " + f.get());',
        '} finally {',
        '    pool.shutdown();',
        '}',
      ],
    },
    {
      id: 'locks-barriers-concurrent-collections',
      shortTitle: '2. Locks, CyclicBarrier y CopyOnWrite',
      title: 'ReentrantLock, CyclicBarrier y CopyOnWriteArrayList',
      analogyTitle: 'La llave del baño, la puerta de salida grupal y la fotocopia segura',
      analogy:
        '`ReentrantLock` es la **llave del baño**: `lock()` espera hasta conseguir la llave, `tryLock()` pregunta si está libre y sigue de largo si está ocupada, y si intentas devolver la llave (`unlock()`) sin tenerla, el encargado te lanza `IllegalMonitorStateException`. `CyclicBarrier(4)` es una **carrera que no arranca hasta que lleguen 4 corredores** (si solo hay 2 hilos, esperan para siempre: deadlock). Y `CopyOnWriteArrayList` le da a cada iterador una **fotocopia congelada** de la lista.',
      summaryMarkdown:
        'Reglas clave de sincronización y colecciones concurrentes:\n' +
        '• **`ReentrantLock`:** `lock()` bloquea indefinidamente; `tryLock()` retorna `boolean` inmediato (sin bloquear); `lock.unlock()` sin poseer el lock lanza **`IllegalMonitorStateException`**.\n' +
        '• **`CyclicBarrier(N)`:** bloquea cada hilo en `barrier.await()` hasta que lleguen `N` hilos. Si el pool tiene menos de `N` hilos esperando a la vez, se produce **deadlock**.\n' +
        '• **`CopyOnWriteArrayList`:** al iterar con `for (var x : list)`, el iterador recorre un **snapshot** de los elementos que existían al crear el iterador; los `add()` durante el bucle no causan `ConcurrentModificationException` ni aparecen en esa iteración.',
      tableMarkdown:
        '| Mecanismo | Comportamiento clave |\n' +
        '|---|---|\n' +
        '| `lock.tryLock()` | Retorna `true`/`false` al instante sin bloquear |\n' +
        '| `lock.unlock()` sin tener el lock | Lanza `IllegalMonitorStateException` |\n' +
        '| `CyclicBarrier(4)` con pool de 2 hilos | Deadlock (esperan 2 hilos que nunca llegan) |\n' +
        '| `CopyOnWriteArrayList` durante `for-each` | Itera snapshot original; no lanza CME |',
      diagram: {
        title: '¿Cómo funciona el snapshot de CopyOnWriteArrayList y unlock()?',
        subtitle: 'Observa qué imprime iterar y añadir a la vez en `CopyOnWriteArrayList`.',
        scenarios: [
          {
            id: 'cow-list',
            label: '✅ CopyOnWriteArrayList en for-each',
            verdict: 'OK',
            verdictLabel: 'Itera [1, 2], pero la lista queda [1, 2, 3, 3]',
            code: [
              'var list = new CopyOnWriteArrayList<>(List.of(1, 2));',
              'for (Integer n : list) {',
              '    System.out.print(n + " ");',
              '    list.add(3); // Copia nuevo array interno; el iterador ve [1, 2]',
              '}',
            ],
            nodes: [
              { id: 'cw1', kind: 'start', title: '1. Inicia for-each', sub: 'Iterador toma snapshot [1, 2]' },
              { id: 'cw2', kind: 'action', title: '2. n=1 → add(3)', sub: 'Array interno pasa a [1, 2, 3]', edgeLabel: 'Copia' },
              { id: 'cw3', kind: 'action', title: '3. n=2 → add(3)', sub: 'Array interno pasa a [1, 2, 3, 3]', edgeLabel: 'Copia' },
              { id: 'cw4', kind: 'ok', title: '4. Termina sin CME', sub: 'Imprimió "1 2 ", size final = 4', edgeLabel: 'OK' },
            ],
            note: 'El iterador nunca lanza `ConcurrentModificationException` porque apunta al array anterior inmutable.',
          },
          {
            id: 'unlock-err',
            label: '❌ unlock() sin tener el Lock',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: IllegalMonitorStateException',
            code: [
              'Lock lock = new ReentrantLock();',
              'lock.unlock(); // ❌ Este hilo no adquirió el lock!',
            ],
            nodes: [
              { id: 'ul1', kind: 'start', title: '1. new ReentrantLock()', sub: 'Hilo actual no es dueño' },
              { id: 'ul2', kind: 'check', title: '2. lock.unlock()', sub: '¿isHeldByCurrentThread()?', edgeLabel: 'Revisa' },
              { id: 'ul3', kind: 'error', title: '3. Falla validación', sub: 'Hold count == 0', edgeLabel: 'No' },
              { id: 'ul4', kind: 'error', title: '4. Excepción Runtime', sub: 'IllegalMonitorStateException', edgeLabel: 'RUNTIME' },
            ],
            note: 'Por eso siempre se usa el patrón: `if (lock.tryLock()) { try { ... } finally { lock.unlock(); } }`.',
          },
        ],
      },
      traps: [
        '¡Regla de `ReentrantLock`! Si llamas `lock.lock()` **dos veces** seguidas en el mismo hilo, debes llamar `lock.unlock()` **dos veces** para liberarlo.',
      ],
      relatedQuestions: ['ch13-q03', 'ch13-q04', 'ch13-q05', 'ocp17-q29'],
      sandboxCode: [
        'var list = new CopyOnWriteArrayList<>(List.of(1, 2));',
        'for (Integer n : list) {',
        '    System.out.print(n + " ");',
        '    list.add(9);',
        '}',
        'System.out.println("| final=" + list);',
      ],
    },
    {
      id: 'parallel-streams',
      shortTitle: '3. Parallel Streams',
      title: 'Parallel Streams: Orden No Determinista y Operaciones Asociativas',
      analogyTitle: 'Muchos cocineros picando verduras al mismo tiempo',
      analogy:
        'Un `parallelStream()` reparte el trabajo entre varios cocineros (hilos). Si les pides imprimir lo que pican con `forEach`, el orden es **impredecible** (quien acabe primero grita primero). Si usas `forEachOrdered`, espera al orden original. Y si combinas resultados con `reduce`, la operación **debe ser asociativa** (`(a + b) + c == a + (b + c)`); la resta `-` NO es asociativa y da resultados erróneos.',
      summaryMarkdown:
        'Reglas clave de `parallelStream()`:\n' +
        '• **Orden no determinista:** `forEach` y `findAny()` en un stream paralelo no garantizan el orden de llegada; `forEachOrdered` y `findFirst()` sí respetan el orden del origen.\n' +
        '• **`reduce` en paralelo requiere asociatividad:** `(a - b) - c != a - (b - c)`, así que `reduce(0, (a, b) -> a - b)` produce un resultado impredecible en paralelo.\n' +
        '• **Transformación secuencial/paralelo:** en un mismo pipeline, la última llamada entre `.parallel()` y `.sequential()` gana para todo el pipeline.',
      tableMarkdown:
        '| Operación en `parallelStream()` | ¿Orden determinista? |\n' +
        '|---|---|\n' +
        '| `forEach(...)` / `findAny()` | **No** (impredecible) |\n' +
        '| `forEachOrdered(...)` / `findFirst()` | Sí (respeta orden origen) |\n' +
        '| `reduce(0, (a, b) -> a - b)` | **No** (resta no es asociativa) |',
      diagram: {
        title: '¿Por qué reduce con resta (-) falla en parallelStream()?',
        subtitle: 'Compara cómo se agrupan los paréntesis en secuencial vs paralelo.',
        scenarios: [
          {
            id: 'par-nonassoc',
            label: '⚠️ Resta no asociativa en paralelo',
            verdict: 'OK',
            verdictLabel: 'Secuencial != Paralelo',
            code: [
              'var nums = List.of(1, 2, 3, 4);',
              '// Secuencial: (((0-1)-2)-3)-4 = -10',
              '// Paralelo:   (0-1)-(0-2) ... -> resultado impredecible!',
            ],
            nodes: [
              { id: 'pn1', kind: 'start', title: '1. Divide [1,2] y [3,4]', sub: 'ForkJoinPool' },
              { id: 'pn2', kind: 'action', title: '2. Hilo A: 1 - 2 = -1', sub: 'Sub-resultado -1', edgeLabel: 'Parte 1' },
              { id: 'pn3', kind: 'action', title: '3. Hilo B: 3 - 4 = -1', sub: 'Sub-resultado -1', edgeLabel: 'Parte 2' },
              { id: 'pn4', kind: 'error', title: '4. Combina (-1) - (-1) = 0', sub: 'Diferente de -10', edgeLabel: 'No asociativo' },
            ],
            note: 'El acumulador y el combinador de `reduce` en paralelo deben ser **asociativos** y **sin estado** (*stateless*).',
          },
        ],
      },
      traps: [
        '¡Cuidado con `Collectors.toList()` vs `toConcurrentMap`! Aunque `parallelStream()` corra en varios hilos, nunca modifiques un `ArrayList` normal dentro de un `forEach` paralelo.',
      ],
      relatedQuestions: ['ch13-q02', 'ocp17-q13'],
      sandboxCode: [
        'var letters = List.of("A", "B", "C", "D", "E");',
        'System.out.print("forEachOrdered: ");',
        'letters.parallelStream().forEachOrdered(System.out::print);',
        'System.out.println();',
      ],
    },
  ],
};
