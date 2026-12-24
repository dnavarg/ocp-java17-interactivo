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
      analogyTitle: 'La ventanilla única vs el correo certificado',
      analogy:
        '`execute(Runnable)` es echar una carta en el buzón sin pedir recibo (solo acepta `Runnable` que devuelve `void`). `submit(Callable)` es enviar un paquete certificado que te entrega un ticket (`Future<T>`) para recoger el resultado después. Y `invokeAll` espera a que **todos** los paquetes terminen y te da la lista completa de `Future`, mientras `invokeAny` te devuelve solo el resultado del **primero** que termine con éxito.',
      summaryMarkdown:
        'Reglas clave de Threads y `ExecutorService` en Java 17:\n' +
        '• **Estados de `Thread`:** iniciar un hilo ya iniciado (`t.start()` dos veces) lanza **`IllegalThreadStateException`** (no `IllegalStateException`). Llamar `t.run()` directamente ejecuta el código en el hilo actual sin crear un hilo nuevo.\n' +
        '• **`volatile`:** garantiza **visibilidad** entre hilos (lecturas/escrituras directas a memoria principal), pero **no garantiza atomicidad** (`count++` sigue sin ser atómico; usa `AtomicInteger`).\n' +
        '• **`execute` vs `submit`:** `execute` solo acepta `Runnable` (si pasas `() -> 42` con valor de retorno, **no compila**). `submit` acepta tanto `Runnable` (`Future<?>`, `.get()` retorna `null`) como `Callable<V>` (`Future<V>`).\n' +
        '• **`invokeAll` vs `invokeAny`:** `invokeAll(tasks)` retorna `List<Future<T>>`; `invokeAny(tasks)` retorna directamente `T` (el primero exitoso). Ambos lanzan checked `InterruptedException`.\n' +
        '• **Cierre en Java 17:** `ExecutorService` **NO** implementa `AutoCloseable` en Java 17 (eso llegó en Java 19); usa `try { ... } finally { pool.shutdown(); }`.',
      tableMarkdown:
        '| Método de `ExecutorService` | Acepta | Retorno |\n' +
        '|---|---|---|\n' +
        '| `execute(Runnable)` | Solo `Runnable` (`void`) | `void` |\n' +
        '| `submit(Runnable)` | `Runnable` | `Future<?>` (`get()` -> `null`) |\n' +
        '| `submit(Callable<T>)` | `Callable<T>` | `Future<T>` |\n' +
        '| `invokeAll(Collection<Callable<T>>)` | Colección de `Callable` | `List<Future<T>>` |\n' +
        '| `invokeAny(Collection<Callable<T>>)` | Colección de `Callable` | `T` (el primero exitoso) |',
      diagram: {
        title: '¿Por qué falla execute(() -> 42) o try-with-resources en Java 17?',
        subtitle: 'Compara firmas en compilación, invokeAll/invokeAny y ciclo de vida de Thread.',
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
              { id: 'ia4', kind: 'action', title: '4. finally: shutdown()', sub: 'Cierra pool en Java 17', edgeLabel: 'Limpia' },
            ],
            note: 'En Java 17 `ExecutorService` no es `AutoCloseable`, así que `try (var pool = ...)` no compila; cierra siempre con `finally { pool.shutdown(); }`.',
          },
          {
            id: 'thread-double-start',
            label: '⚠️ t.start() dos veces',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: IllegalThreadStateException',
            code: [
              'Thread t = new Thread(() -> System.out.print("Go"));',
              't.start(); // ✅ Pasa de NEW a RUNNABLE',
              't.start(); // ⚠️ IllegalThreadStateException!',
            ],
            nodes: [
              { id: 'ts1', kind: 'start', title: '1. new Thread(...)', sub: 'Estado inicial = NEW' },
              { id: 'ts2', kind: 'ok', title: '2. Primer t.start()', sub: 'Pasa a RUNNABLE', edgeLabel: 'Inicia' },
              { id: 'ts3', kind: 'check', title: '3. Segundo t.start()', sub: '¿Estado == NEW?', edgeLabel: 'Revisa' },
              { id: 'ts4', kind: 'error', title: '4. Lanza excepción', sub: 'IllegalThreadStateException', edgeLabel: 'RUNTIME' },
            ],
            note: 'Un `Thread` solo puede iniciarse una vez en toda su vida; incluso si ya terminó (`TERMINATED`), volver a llamar `start()` falla.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — ExecutorService y Future',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'ExecutorService pool = Executors.newSingleThreadExecutor();',
          'try {',
          '    pool.execute(() -> System.out.print("A "));',
          '    Future<Integer> f = pool.submit(() -> 21 * 2);',
          '    System.out.println(f.get());',
          '} finally {',
          '    pool.shutdown();',
          '}',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 1: Creación del pool (Java 17)',
            explanation: '`Executors.newSingleThreadExecutor()` retorna `ExecutorService` con 1 hilo trabajador no-daemon. No se usa en `try (...)` porque en Java 17 `ExecutorService` no implementa `AutoCloseable`.',
            examTrap: 'Si el examen pone `try (var pool = Executors.newSingleThreadExecutor())`, falla al compilar en Java 17 (`AutoCloseable` se añadió en Java 19).',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Paso 2: execute(Runnable) con lambda void',
            explanation: '`System.out.print("A ")` retorna `void`, así que la lambda encaja con `Runnable.run()`. `execute(...)` retorna `void`.',
            examTrap: 'Si la lambda devolviera un valor (ej. `() -> 42`), `execute(...)` fallaría al compilar porque `Runnable.run()` es `void`.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Paso 3: submit(Callable<Integer>)',
            explanation: 'La expresión `21 * 2` retorna `int`, que hace autoboxing a `Integer`. `javac` selecciona la sobrecarga `submit(Callable<T>)` y devuelve `Future<Integer>`.',
          },
          {
            line: 5,
            javacStatus: 'RUNTIME',
            title: 'Paso 4: f.get() bloquea y requiere checked exceptions',
            explanation: 'En tiempo de ejecución, `f.get()` espera a que termine la tarea y devuelve `42` (imprimiendo `"A 42"`). Nota: `f.get()` declara `InterruptedException` y `ExecutionException` (checked), por lo que el método contenedor debe declararlas o capturarlas.',
            examTrap: 'Olvidar `throws Exception` o `try-catch` alrededor de `future.get()` o `invokeAll()` es un error clásico de compilación en el 1Z0-829.',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Veredicto: Compila y termina limpiamente',
            explanation: 'El bloque `finally` llama `pool.shutdown()`, permitiendo que la JVM termine tras completar las tareas encoladas. Regla de oro: en `ExecutorService`, verifica si la lambda retorna valor (`Callable` -> `submit`) o `void` (`Runnable` -> `execute`), y si se manejan las checked exceptions de `get()`/`invokeAll()`.',
          },
        ],
      },
      traps: [
        '`Executors.newSingleThreadExecutor()` crea un hilo no-daemon: si no llamas a `shutdown()`, la JVM nunca termina.',
        'En Java 17 `ExecutorService` NO implementa `AutoCloseable`: `try (var es = Executors.newFixedThreadPool(2))` **no compila** en el examen 1Z0-829.',
        '`volatile` asegura visibilidad entre hilos, pero `volatile int x = 0; x++;` sigue perdiendo incrementos porque `++` son 3 operaciones (leer, sumar, escribir).',
        'Llamar `t.run()` en lugar de `t.start()` NO lanza un hilo nuevo: ejecuta `run()` de forma síncrona en el hilo actual.',
      ],
      relatedQuestions: ['ch13-q01', 'ocp17-q01', 'ocp17-q02', 'ocp17-q30'],
      references: [
        {
          label: 'JDK 17 Javadoc — ExecutorService',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/ExecutorService.html',
          note: 'Firmas oficiales de execute, submit, invokeAll, invokeAny y shutdown en Java 17.',
        },
        {
          label: 'JDK 17 Javadoc — Thread',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/Thread.html',
          note: 'Ciclo de vida de Thread y IllegalThreadStateException al reiniciar un hilo.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 13',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0-829-p-9781119864585',
          note: 'Secciones "Introducing Threads" y "Creating Threads with the Concurrency API".',
        },
      ],
      sandboxCode: [
        'ExecutorService pool = Executors.newSingleThreadExecutor();',
        'try {',
        '    pool.execute(() -> System.out.print("A "));',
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
      analogyTitle: 'La llave del baño, la meta grupal y la fotocopia segura',
      analogy:
        '`ReentrantLock` es la **llave del baño**: `lock()` espera hasta conseguir la llave, `tryLock()` pregunta si está libre y sigue de largo si está ocupada, y si intentas devolver la llave (`unlock()`) sin tenerla, el encargado te lanza `IllegalMonitorStateException`. `CyclicBarrier(4)` es una **carrera que no arranca hasta que lleguen 4 corredores** (si solo hay 2 hilos, esperan para siempre: deadlock). Y `CopyOnWriteArrayList` le da a cada iterador una **fotocopia congelada** de la lista.',
      summaryMarkdown:
        'Reglas clave de sincronización y colecciones concurrentes:\n' +
        '• **`ReentrantLock`:** `lock()` bloquea indefinidamente; `tryLock()` retorna `boolean` inmediato (sin bloquear); `lock.unlock()` sin poseer el lock lanza **`IllegalMonitorStateException`**.\n' +
        '• **Reentrancia:** si un hilo llama `lock.lock()` 2 veces seguidas, su *hold count* sube a 2 y debe llamar `lock.unlock()` **2 veces** para liberar el lock.\n' +
        '• **`CyclicBarrier(N)`:** bloquea cada hilo en `barrier.await()` hasta que lleguen `N` hilos. Si el pool tiene menos de `N` hilos esperando a la vez, se produce **deadlock** (`await()` lanza `InterruptedException` y `BrokenBarrierException`).\n' +
        '• **`CopyOnWriteArrayList`:** al iterar con `for (var x : list)`, el iterador recorre un **snapshot** de los elementos que existían al crear el iterador; los `add()` durante el bucle no causan `ConcurrentModificationException` ni aparecen en esa iteración.',
      tableMarkdown:
        '| Mecanismo | Comportamiento clave |\n' +
        '|---|---|\n' +
        '| `lock.tryLock()` | Retorna `true`/`false` al instante sin bloquear |\n' +
        '| `lock.unlock()` sin tener el lock | Lanza `IllegalMonitorStateException` |\n' +
        '| `CyclicBarrier(4)` con pool de 2 hilos | Deadlock (esperan 2 hilos que nunca llegan) |\n' +
        '| `CopyOnWriteArrayList` durante `for-each` | Itera snapshot original; no lanza CME |',
      diagram: {
        title: '¿Cómo funciona el snapshot de CopyOnWriteArrayList, unlock() y CyclicBarrier?',
        subtitle: 'Compara concurrencia segura frente a los dos errores clásicos en runtime.',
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
              { id: 'cw2', kind: 'action', title: '2. n=1 -> add(3)', sub: 'Array interno pasa a [1, 2, 3]', edgeLabel: 'Copia' },
              { id: 'cw3', kind: 'action', title: '3. n=2 -> add(3)', sub: 'Array interno pasa a [1, 2, 3, 3]', edgeLabel: 'Copia' },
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
          {
            id: 'barrier-deadlock',
            label: '⚠️ CyclicBarrier(4) con 2 hilos',
            verdict: 'ERROR',
            verdictLabel: 'Deadlock: hilos bloqueados indefinidamente',
            code: [
              'var pool = Executors.newFixedThreadPool(2);',
              'var barrier = new CyclicBarrier(4);',
              'for (int i = 0; i < 4; i++) pool.submit(() -> barrier.await());',
            ],
            nodes: [
              { id: 'cb1', kind: 'start', title: '1. Pool de 2 hilos', sub: 'Solo 2 tareas corren a la vez' },
              { id: 'cb2', kind: 'action', title: '2. Llegan 2 a await()', sub: 'Faltan 2 más para llegar a 4', edgeLabel: 'Espera' },
              { id: 'cb3', kind: 'check', title: '3. ¿Pueden entrar otros 2?', sub: 'No hay hilos libres en el pool', edgeLabel: 'Bloqueo' },
              { id: 'cb4', kind: 'error', title: '4. Deadlock / Hang', sub: 'Programa nunca termina', edgeLabel: 'RUNTIME' },
            ],
            note: 'Para usar `CyclicBarrier(N)` con un pool fijo, el pool debe tener al menos `N` hilos disponibles.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — ReentrantLock y CopyOnWriteArrayList',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'Lock lock = new ReentrantLock();',
          'var list = new CopyOnWriteArrayList<>(List.of(10, 20));',
          'if (lock.tryLock()) {',
          '    try {',
          '        for (Integer n : list) {',
          '            System.out.print(n + " ");',
          '            list.add(30);',
          '        }',
          '    } finally { lock.unlock(); }',
          '}',
          'System.out.println("| size=" + list.size());',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 1: Declaración de ReentrantLock',
            explanation: '`Lock` (de `java.util.concurrent.locks`) es la interfaz y `ReentrantLock` su implementación. Compila sin problemas.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Paso 2: tryLock() dentro del if',
            explanation: '`tryLock()` retorna `boolean` inmediatamente sin bloquear. Solo si retorna `true` entramos al `try { ... } finally { lock.unlock(); }`.',
            examTrap: 'Si llamaras `lock.unlock()` en un `finally` fuera del `if (lock.tryLock())` cuando `tryLock()` devolvió `false`, lanzaría `IllegalMonitorStateException`.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Paso 3: Iterador snapshot en CopyOnWriteArrayList',
            explanation: 'El `for-each` crea un iterador sobre el array snapshot `[10, 20]`.',
          },
          {
            line: 7,
            javacStatus: 'RUNTIME',
            title: 'Paso 4: list.add(30) durante el bucle',
            explanation: 'En cada una de las 2 iteraciones (`10` y `20`), `list.add(30)` crea una nueva copia del array interno sin afectar al iterador actual y sin lanzar `ConcurrentModificationException`. Imprime `"10 20 "`.',
            examTrap: 'Con un `ArrayList` normal, `list.add(30)` dentro del `for-each` lanzaría `ConcurrentModificationException`.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Paso 5: Liberación segura del lock',
            explanation: '`finally` garantiza que `lock.unlock()` se ejecuta exactamente una vez porque este hilo posee el lock (`hold count` pasa de 1 a 0).',
          },
          {
            line: 11,
            javacStatus: 'OK',
            title: 'Veredicto: Imprime "10 20 | size=4"',
            explanation: 'Compila y ejecuta sin excepciones. El iterador recorrió los 2 elementos del snapshot original y los 2 `add(30)` dejaron la lista con tamaño 4.',
          },
        ],
      },
      traps: [
        'Si llamas `lock.lock()` **dos veces** seguidas en el mismo hilo, debes llamar `lock.unlock()` **dos veces** para liberarlo.',
        'Nunca llames `lock.unlock()` si `lock.tryLock()` devolvió `false`: lanzará `IllegalMonitorStateException`.',
        'A diferencia de `CopyOnWriteArrayList`, iterar una lista envuelta con `Collections.synchronizedList(...)` **sí** requiere un bloque `synchronized(list)` manual para evitar `ConcurrentModificationException`.',
      ],
      relatedQuestions: ['ch13-q03', 'ch13-q04', 'ch13-q05', 'ocp17-q29'],
      references: [
        {
          label: 'JDK 17 Javadoc — ReentrantLock',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html',
          note: 'Comportamiento de lock, tryLock, unlock y reentrancia.',
        },
        {
          label: 'JDK 17 Javadoc — CyclicBarrier & CopyOnWriteArrayList',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/CyclicBarrier.html',
          note: 'Barrera cíclica y BrokenBarrierException.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 13',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0-829-p-9781119864585',
          note: 'Secciones "Writing Thread-Safe Code" y "Using Concurrent Collections".',
        },
      ],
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
        'Un `parallelStream()` reparte el trabajo entre varios cocineros (hilos del `ForkJoinPool.commonPool()`). Si les pides imprimir lo que pican con `forEach`, el orden es **impredecible** (quien acabe primero grita primero). Si usas `forEachOrdered`, espera al orden original. Y si combinas resultados con `reduce`, la operación **debe ser asociativa** (`(a + b) + c == a + (b + c)`); la resta `-` NO es asociativa y da resultados erróneos.',
      summaryMarkdown:
        'Reglas clave de `parallelStream()`:\n' +
        '• **Orden no determinista:** `forEach` y `findAny()` en un stream paralelo no garantizan el orden de llegada; `forEachOrdered` y `findFirst()` sí respetan el orden del origen.\n' +
        '• **`reduce` en paralelo requiere asociatividad e identidad real:** `(a - b) - c != a - (b - c)`, así que `reduce(0, (a, b) -> a - b)` produce un resultado impredecible en paralelo. También la identidad debe cumplir `op(identity, x) == x`.\n' +
        '• **`.parallel()` vs `.sequential()`:** en un mismo pipeline, la **última** llamada antes de la operación terminal gana para todo el pipeline.\n' +
        '• **Reducción concurrente:** `groupingByConcurrent` y `toConcurrentMap` permiten recolectar en paralelo sin orden garantizado.',
      tableMarkdown:
        '| Operación en `parallelStream()` | ¿Orden determinista? |\n' +
        '|---|---|\n' +
        '| `forEach(...)` / `findAny()` | **No** (impredecible) |\n' +
        '| `forEachOrdered(...)` / `findFirst()` | Sí (respeta orden origen) |\n' +
        '| `reduce(0, (a, b) -> a - b)` | **No** (resta no es asociativa) |\n' +
        '| `.parallel().sequential()` | Sí (última llamada gana -> secuencial) |',
      diagram: {
        title: '¿Por qué reduce con resta (-) falla y cómo compiten parallel/sequential?',
        subtitle: 'Compara agrupación paralela no asociativa, forEachOrdered y último modificador.',
        scenarios: [
          {
            id: 'par-nonassoc',
            label: '⚠️ Resta no asociativa en paralelo',
            verdict: 'ERROR',
            verdictLabel: 'Secuencial (-10) != Paralelo (impredecible)',
            code: [
              'var nums = List.of(1, 2, 3, 4);',
              '// Secuencial: (((0-1)-2)-3)-4 = -10',
              '// Paralelo:   (1-2)-(3-4) = 0 -> resultado impredecible!',
            ],
            nodes: [
              { id: 'pn1', kind: 'start', title: '1. Divide [1,2] y [3,4]', sub: 'ForkJoinPool.commonPool()' },
              { id: 'pn2', kind: 'action', title: '2. Hilo A: 1 - 2 = -1', sub: 'Sub-resultado -1', edgeLabel: 'Parte 1' },
              { id: 'pn3', kind: 'action', title: '3. Hilo B: 3 - 4 = -1', sub: 'Sub-resultado -1', edgeLabel: 'Parte 2' },
              { id: 'pn4', kind: 'error', title: '4. Combina (-1) - (-1) = 0', sub: 'Diferente de -10', edgeLabel: 'No asociativo' },
            ],
            note: 'El acumulador y el combinador de `reduce` en paralelo deben ser **asociativos**, **no interferentes** y **sin estado** (*stateless*).',
          },
          {
            id: 'par-vs-seq',
            label: '✅ .parallel().sequential()',
            verdict: 'OK',
            verdictLabel: 'Todo el pipeline corre secuencial (ABCDE)',
            code: [
              'List.of("A", "B", "C", "D", "E").parallelStream()',
              '    .sequential()',
              '    .forEach(System.out::print); // Siempre imprime ABCDE',
            ],
            nodes: [
              { id: 'ps1', kind: 'start', title: '1. parallelStream()', sub: 'Marca stream paralelo' },
              { id: 'ps2', kind: 'action', title: '2. .sequential()', sub: 'Sobrescribe modo a secuencial', edgeLabel: 'Último gana' },
              { id: 'ps3', kind: 'ok', title: '3. forEach(...)', sub: 'Ejecuta en un solo hilo', edgeLabel: 'Ordenado' },
              { id: 'ps4', kind: 'ok', title: '4. Salida: ABCDE', sub: 'Determinista 100%', edgeLabel: 'OK' },
            ],
            note: 'El modo paralelo o secuencial aplica a todo el pipeline completo según la última llamada antes de la operación terminal.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Parallel Streams y Orden',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'var data = List.of("A", "B", "C", "D");',
          'String first = data.parallelStream()',
          '    .map(s -> s.toLowerCase())',
          '    .findFirst()',
          '    .orElse("");',
          'System.out.println(first);',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 1: Origen ordenado List.of(...)',
            explanation: '`List.of(...)` crea una lista inmutable con orden de encuentro definido (`A, B, C, D`).',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Paso 2: parallelStream() + map()',
            explanation: 'Los elementos se procesan en paralelo en `ForkJoinPool.commonPool()`, aplicando `toLowerCase()` de forma *stateless*.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Paso 3: findFirst() vs findAny()',
            explanation: '`findFirst()` **sí** garantiza devolver el primer elemento según el orden de encuentro (`"a"`), incluso en un stream paralelo.',
            examTrap: 'Si se usara `findAny()`, en paralelo podría devolver `"b"`, `"c"` o `"d"` según qué hilo termine antes.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Veredicto: Compila y siempre imprime "a"',
            explanation: '`findFirst()` y `forEachOrdered()` preservan el orden original incluso en `parallelStream()`; `findAny()` y `forEach()` no.',
          },
        ],
      },
      traps: [
        'Nunca modifiques un `ArrayList` o `HashMap` normal dentro de un `forEach` en `parallelStream()`: provoca condiciones de carrera o datos perdidos.',
        'En `reduce(identity, op)` paralelo, usar una identidad incorrecta (como `reduce("X", String::concat)`) concatena `"X"` en cada sub-tarea paralela!',
        '`findAny()` en un stream secuencial suele devolver el primero, pero en `parallelStream()` puede devolver cualquiera.',
      ],
      relatedQuestions: ['ch13-q02', 'ocp17-q13'],
      references: [
        {
          label: 'JDK 17 Javadoc — java.util.stream.Stream',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/stream/Stream.html',
          note: 'Reglas de asociatividad, statelessness y orden en parallel streams.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 13',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0-829-p-9781119864585',
          note: 'Sección "Working with Parallel Streams".',
        },
      ],
      sandboxCode: [
        'var letters = List.of("A", "B", "C", "D", "E");',
        'System.out.print("forEachOrdered: ");',
        'letters.parallelStream().forEachOrdered(System.out::print);',
        'System.out.println();',
      ],
    },
  ],
};
