export default {
  topicId: 'ch09-collections-generics',
  title: '09. Collections & Generics — Guía Interactiva',
  intro:
    'Domina las diferencias entre `List.of` y `Arrays.asList`, `remove(int)` vs `remove(Object)`, `Deque`, `Map.merge`, ordenamiento (`Comparable`/`Comparator`/`binarySearch`) y wildcards PECS (`? extends` / `? super`).',
  lessons: [
    {
      id: 'lists-deque-map-merge',
      shortTitle: '1. List, Deque y Map.merge',
      title: 'List.of vs Arrays.asList, remove(), Deque y Map.merge()',
      analogyTitle: 'La vitrina de vidrio vs el estante de tamaño fijo',
      analogy:
        '`List.of(...)` es una **vitrina sellada**: no puedes cambiar nada (`set`), ni añadir (`add`), ni meter `null`. `Arrays.asList(...)` es un **estante de tamaño fijo**: no puedes añadir ni quitar espacios, pero sí cambiar el objeto de un estante (`set`) o poner `null`. Y `list.remove(1)` sobre `List<Integer>` tiene trampa: Java prefiere el índice `1` (`remove(int)`) antes que buscar el número `1` (`remove(Object)`).',
      summaryMarkdown:
        'Reglas esenciales de Colecciones:\n' +
        '• **`List.of()` / `List.copyOf()` vs `Arrays.asList()`:** `List.of` y `List.copyOf` prohíben `null` (`NullPointerException`), `add`, `remove` y `set` (`UnsupportedOperationException`). `Arrays.asList` permite `set()` y `null`, pero prohíbe `add`/`remove`.\n' +
        '• **`List<Integer>.remove(1)` vs `remove(Integer.valueOf(1))`:** `remove(1)` llama a `remove(int index)`; `remove(Integer.valueOf(1))` borra el elemento `1`.\n' +
        '• **`Deque`:** como **Stack (LIFO)** usa `push`/`pop`/`peek` (trabajan por el frente). Como **Queue (FIFO)** usa `offer`/`poll`/`peek` (`pop`/`remove` lanzan `NoSuchElementException` si está vacía; `poll`/`peek` devuelven `null`).\n' +
        '• **`Map.merge(k, val, remappingFn)`:** si la clave no existe (o su valor es `null`), inserta `val` directamente **sin** llamar a `remappingFn`. Si existe y `remappingFn` retorna `null`, **elimina** la clave del mapa.',
      tableMarkdown:
        '| Método / Factory | ¿Permite `null`? | ¿Permite `set()`? | ¿Permite `add/remove`? |\n' +
        '|---|---|---|---|\n' +
        '| `List.of(...)` / `List.copyOf(...)` | No | No | No |\n' +
        '| `Arrays.asList(...)` | Sí | Sí | No |\n' +
        '| `new ArrayList<>(...)` | Sí | Sí | Sí |',
      diagram: {
        title: 'Map.merge(), List.remove() y List.of() en acción',
        subtitle: 'Sigue los tres casos especiales de colecciones que más caen en el 1Z0-829.',
        scenarios: [
          {
            id: 'map-merge',
            label: '✅ Map.merge() con null y borrado',
            verdict: 'OK',
            verdictLabel: 'Si lambda retorna null, elimina la clave',
            code: [
              'var map = new HashMap<String, Integer>();',
              'map.put("A", 10);',
              'map.merge("B", 5, Integer::sum);          // No existía → B=5',
              'map.merge("A", 1, (v1, v2) -> null);      // Retorna null → borra A!',
            ],
            nodes: [
              { id: 'mm1', kind: 'start', title: '1. merge("B", 5, fn)', sub: '"B" ausente en map' },
              { id: 'mm2', kind: 'ok', title: '2. Inserta directo', sub: 'B=5 (no llama a fn)', edgeLabel: 'Ausente' },
              { id: 'mm3', kind: 'check', title: '3. merge("A", 1, fn)', sub: '"A"=10 existe → llama fn', edgeLabel: 'Presente' },
              { id: 'mm4', kind: 'ok', title: '4. fn retorna null', sub: 'Elimina "A" del mapa', edgeLabel: 'Borra' },
            ],
            note: 'Si `val` pasado a `merge(k, null, fn)` es `null`, lanza `NullPointerException`.',
          },
          {
            id: 'list-remove',
            label: '⚠️ List<Integer>.remove(1)',
            verdict: 'OK',
            verdictLabel: 'Borra índice 1 (no el valor 1)',
            code: [
              'var nums = new ArrayList<>(List.of(10, 20, 1));',
              'nums.remove(1);                   // Borra índice 1 (20) -> [10, 1]',
              'nums.remove(Integer.valueOf(1));  // Borra valor 1 -> [10]',
            ],
            nodes: [
              { id: 'lr1', kind: 'start', title: '1. nums.remove(1)', sub: 'Argumento es int literal' },
              { id: 'lr2', kind: 'check', title: '2. Overload exacto', sub: 'remove(int) gana a boxing', edgeLabel: 'Exacto' },
              { id: 'lr3', kind: 'action', title: '3. Borra índice 1', sub: 'Elimina 20 → [10, 1]', edgeLabel: 'Índice' },
              { id: 'lr4', kind: 'ok', title: '4. Integer.valueOf(1)', sub: 'Llama remove(Object) → [10]', edgeLabel: 'Objeto' },
            ],
            note: 'Por la regla de sobrecarga, `int` exacto siempre gana a `Object` (autoboxing).',
          },
          {
            id: 'list-of-null',
            label: '❌ List.of() con null o set()',
            verdict: 'RUNTIME',
            verdictLabel: 'Compila, pero lanza NullPointerException / UnsupportedOperationException',
            code: [
              'List<String> a = List.of("x", null); // ⚠️ NullPointerException',
              'List<String> b = List.of("x", "y");',
              'b.set(0, "z");                       // ⚠️ UnsupportedOperationException',
            ],
            nodes: [
              { id: 'lo1', kind: 'start', title: '1. List.of("x", null)', sub: 'Compila sin errores' },
              { id: 'lo2', kind: 'error', title: '2. Rechaza null', sub: 'NullPointerException', edgeLabel: 'Runtime' },
              { id: 'lo3', kind: 'action', title: '3. b.set(0, "z")', sub: 'Lista inmutable', edgeLabel: 'Muta' },
              { id: 'lo4', kind: 'error', title: '4. UnsupportedOperation', sub: 'Ni add, ni remove, ni set', edgeLabel: 'RUNTIME' },
            ],
            note: '`Set.of(...)` y `Map.of(...)` siguen la misma regla: prohíben `null` y lanzan `IllegalArgumentException` si pasas claves o elementos duplicados.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Deque, remove() y Map.merge()',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 y traza el estado en memoria:',
        code: [
          'Deque<String> dq = new ArrayDeque<>();',
          'dq.push("A");',
          'dq.offer("B");',
          'dq.push("C");',
          'String first = dq.poll();',
          'var map = new HashMap<String, Integer>();',
          'map.put("k", 10);',
          'map.merge("k", 5, (a, b) -> a + b);',
          'map.merge("k", 1, (a, b) -> null);',
          'System.out.println(first + ":" + dq.peek() + ":" + map);',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Crea ArrayDeque vacío',
            explanation: '`ArrayDeque` implementa `Deque` y `Queue`. No permite elementos `null` (lanza `NullPointerException`).',
            examTrap: 'Aunque `LinkedList` también implementa `Deque` y sí permite `null`, usar `null` en `ArrayDeque` falla en runtime.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'dq.push("A") y dq.offer("B")',
            explanation: '`push("A")` inserta al frente: `[A]`. Luego `offer("B")` inserta al final: `[A, B]`.',
            examTrap: 'Mezclar métodos de Stack (`push`) y Queue (`offer`) es una trampa clásica: `push` va al frente, `offer` va al final.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'dq.push("C") y dq.poll()',
            explanation: '`push("C")` inserta al frente: `[C, A, B]`. Luego `poll()` extrae del frente: `first = "C"` y `dq` queda `[A, B]`.',
            examTrap: 'Si la cola estuviera vacía, `poll()` devolvería `null`, mientras que `pop()` o `remove()` lanzarían `NoSuchElementException`.',
          },
          {
            line: 8,
            javacStatus: 'OK',
            title: 'Primer map.merge("k", 5, sum)',
            explanation: '`"k"` ya existe con valor `10`, así que llama a `(10, 5) -> 15`. El mapa ahora tiene `{k=15}`.',
            examTrap: 'Si `"k"` no hubiera existido, habría guardado `5` sin ejecutar la lambda.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Segundo map.merge retorna null',
            explanation: '`"k"` existe (`15`), llama a `(15, 1) -> null`. Cuando la función de remapeo devuelve `null`, `merge` **elimina** la clave `"k"` del mapa (`{}`).',
            examTrap: 'No guarda `{k=null}`; borra la entrada completa del `Map`.',
          },
          {
            line: 10,
            javacStatus: 'OK',
            title: 'Veredicto: COMPILA e imprime C:A:{}',
            explanation: '`first` es `"C"`, `dq.peek()` ve el frente actual `"A"` sin sacarlo, y `map` está vacío `{}`. Salida: `C:A:{}`.',
            examTrap: 'Revisa siempre si `peek()` o `poll()` se llamó al final para saber qué queda en el `Deque`.',
          },
        ],
      },
      traps: [
        '¡Ojo con `Deque`! `push()` añade al **principio** (como `addFirst()`), mientras que `offer()` añade al **final** (como `addLast()`).',
        '`Set.of("a", "a")` y `Map.of("k", 1, "k", 2)` compilan pero lanzan `IllegalArgumentException` en runtime por elementos/claves duplicados.',
        '`Arrays.asList(arr)` está respaldado por el array original: un `set(i, v)` modifica el array y viceversa.',
      ],
      relatedQuestions: ['ch09-q02', 'ch09-q03', 'ch09-q05', 'ch09-q06'],
      references: [
        {
          label: 'JDK 17 Javadoc — List.of / List.copyOf',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/List.html#unmodifiable',
          note: 'Especificación de listas inmutables y rechazo de null.',
        },
        {
          label: 'JDK 17 Javadoc — Map.merge(K, V, BiFunction)',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Map.html#merge(K,V,java.util.function.BiFunction)',
          note: 'Comportamiento exacto cuando la clave falta o la función retorna null.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 9',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0+829-p-9781119864585',
          note: 'Secciones "Using the List Interface", "Using the Queue and Deque Interfaces" y "Using the Map Interface".',
        },
      ],
      sandboxCode: [
        'var map = new HashMap<String, Integer>();',
        'map.put("A", 10);',
        'map.merge("B", 5, Integer::sum);',
        'map.merge("A", 1, (x, y) -> null);',
        'var nums = new ArrayList<>(List.of(10, 20, 1));',
        'nums.remove(1);',
        'System.out.println("map=" + map + " | nums=" + nums);',
      ],
    },
    {
      id: 'sorting-treeset-binarysearch',
      shortTitle: '2. Ordenamiento, TreeSet y binarySearch',
      title: 'Comparable, Comparator, TreeSet y Collections.binarySearch',
      analogyTitle: 'El portero que pide orden para dejarte entrar',
      analogy:
        '`TreeSet` y `TreeMap` mantienen todo ordenado automáticamente. Si metes un objeto que **no sabe compararse** (no implementa `Comparable`) y no le das un árbitro (`Comparator`) al crear el `TreeSet`, compila feliz… pero al intentar meter el primer elemento lanza `ClassCastException`. Igual pasa con `Collections.binarySearch`: si la lista no está ordenada con el mismo criterio, da resultados locos.',
      summaryMarkdown:
        'Reglas clave de ordenamiento:\n' +
        '• **`Comparable<T>` vs `Comparator<T>`:** `Comparable` (en `java.lang`) define `int compareTo(T o)`; `Comparator` (en `java.util`) define `int compare(T o1, T o2)`.\n' +
        '• **`TreeSet` / `TreeMap`:** no permiten `null` en orden natural (`NullPointerException`), y exigen `Comparable` o un `Comparator` en el constructor.\n' +
        '• **`Comparator.comparing(...).thenComparing(...)`:** construye comparadores encadenados limpios (ej. primero por longitud, luego alfabético).\n' +
        '• **`Collections.binarySearch(list, key)`:** la lista **debe** estar ordenada ascendentemente (o pasar el mismo `Comparator` usado para ordenar). Si no existe la clave, retorna `-(insertionPoint) - 1`. Si no está ordenada, el resultado es indefinido.',
      tableMarkdown:
        '| Escenario | ¿Compila? | Resultado en Runtime |\n' +
        '|---|---|---|\n' +
        '| `new TreeSet<Rabbit>().add(new Rabbit())` (sin `Comparable`) | Sí | `ClassCastException` |\n' +
        '| `new TreeSet<String>().add(null)` | Sí | `NullPointerException` |\n' +
        '| `Collections.binarySearch(unsortedList, key)` | Sí | Resultado indefinido |\n' +
        '| `Collections.binarySearch(sortedList, missingKey)` | Sí | `-(insertionPoint) - 1` |',
      diagram: {
        title: 'TreeSet, Comparator encadenado y binarySearch',
        subtitle: 'Observa por qué falla `TreeSet` en runtime y cómo calcula índices `binarySearch`.',
        scenarios: [
          {
            id: 'treeset-fail',
            label: '❌ TreeSet sin Comparable',
            verdict: 'RUNTIME',
            verdictLabel: 'Compila, pero lanza ClassCastException en runtime',
            code: [
              'record Rabbit(int id) {} // No implementa Comparable',
              'var set = new TreeSet<Rabbit>();',
              'set.add(new Rabbit(1)); // ⚠️ ClassCastException en runtime!',
            ],
            nodes: [
              { id: 'ts1', kind: 'start', title: '1. new TreeSet<>()', sub: 'Compila (Rabbit válido)' },
              { id: 'ts2', kind: 'action', title: '2. set.add(Rabbit)', sub: 'Intenta comparar en árbol', edgeLabel: 'Runtime' },
              { id: 'ts3', kind: 'error', title: '3. Castea a Comparable', sub: 'Rabbit no es Comparable', edgeLabel: 'Falla' },
              { id: 'ts4', kind: 'error', title: '4. ClassCastException', sub: 'Excepción al insertar', edgeLabel: 'RUNTIME' },
            ],
            note: 'Para solucionarlo: o `Rabbit implements Comparable<Rabbit>`, o `new TreeSet<>(Comparator.comparingInt(Rabbit::id))`.',
          },
          {
            id: 'comparator-chain',
            label: '✅ Comparator + binarySearch',
            verdict: 'OK',
            verdictLabel: 'Ordenado y encontrado por índice',
            code: [
              'var words = new ArrayList<>(List.of("pear", "fig", "apple"));',
              'words.sort(Comparator.comparingInt(String::length).thenComparing(Comparator.naturalOrder()));',
              '// [fig, pear, apple]',
            ],
            nodes: [
              { id: 'cc1', kind: 'start', title: '1. Lista desordenada', sub: '["pear", "fig", "apple"]' },
              { id: 'cc2', kind: 'action', title: '2. Por longitud', sub: 'fig(3), pear(4), apple(5)', edgeLabel: '1er criterio' },
              { id: 'cc3', kind: 'action', title: '3. Desempate alfabético', sub: 'thenComparing(...)', edgeLabel: '2do criterio' },
              { id: 'cc4', kind: 'ok', title: '4. Lista ordenada', sub: '[fig, pear, apple]', edgeLabel: 'OK' },
            ],
            note: 'Si ordenaste con un `Comparator` personalizado, pasa ese **mismo** `Comparator` como tercer argumento a `Collections.binarySearch`.',
          },
          {
            id: 'binary-search-missing',
            label: '⚠️ binarySearch cuando NO existe',
            verdict: 'OK',
            verdictLabel: 'Retorna -(insertionPoint) - 1',
            code: [
              'var list = List.of(10, 20, 30);',
              'int idx = Collections.binarySearch(list, 15); // iría en índice 1 → -(1)-1 = -2',
            ],
            nodes: [
              { id: 'bs1', kind: 'start', title: '1. Busca 15 en [10,20,30]', sub: 'Lista ordenada' },
              { id: 'bs2', kind: 'check', title: '2. No está presente', sub: 'Iría entre 10 y 20 (idx 1)', edgeLabel: 'Calcula' },
              { id: 'bs3', kind: 'action', title: '3. Aplica -(pos) - 1', sub: '-(1) - 1 = -2', edgeLabel: 'Fórmula' },
              { id: 'bs4', kind: 'ok', title: '4. Retorna -2', sub: 'Negativo indica ausente', edgeLabel: 'OK' },
            ],
            note: 'Nunca supongas que `binarySearch` devuelve `-1` cuando no encuentra un elemento; devuelve `-1` solo si debería insertarse en el índice `0`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — TreeSet y binarySearch',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 y traza su ejecución:',
        code: [
          'record Item(int id, String name) {}',
          'var items = new ArrayList<>(List.of(new Item(2, "B"), new Item(1, "A")));',
          'var cmp = Comparator.comparingInt(Item::id);',
          'items.sort(cmp);',
          'var set = new TreeSet<Item>();',
          'set.add(new Item(3, "C"));',
          'System.out.println(Collections.binarySearch(items, new Item(2, "X"), cmp));',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Record Item sin Comparable',
            explanation: '`Item` no implementa `Comparable<Item>`, lo cual es válido mientras no se intente ordenar por orden natural.',
            examTrap: 'Los records no implementan `Comparable` automáticamente.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Comparator por Item::id y ordenamiento',
            explanation: '`items.sort(cmp)` ordena la lista ascendentemente por `id`: `[Item(1,"A"), Item(2,"B")]`.',
            examTrap: 'Nota que `Comparator.comparingInt` evita autoboxing de `int` a `Integer`.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'new TreeSet<Item>() compila sin errores',
            explanation: '`javac` permite crear `new TreeSet<Item>()` aunque `Item` no sea `Comparable`, porque el constructor sin argumentos no exige `Comparable` en tiempo de compilación.',
            examTrap: 'Muchos candidatos marcan "Error de compilación" en esta línea, pero `TreeSet` compila y falla recién en runtime.',
          },
          {
            line: 6,
            javacStatus: 'RUNTIME',
            title: 'Veredicto: COMPILA, pero lanza ClassCastException en línea 6',
            explanation: 'Al llamar `set.add(new Item(3, "C"))`, `TreeSet` intenta comparar el elemento casteándolo a `Comparable`, lanzando `ClassCastException` y abortando antes de la línea 7.',
            examTrap: 'Si la línea 5 fuera `new TreeSet<>(cmp)`, entonces la línea 6 funcionaría y la línea 7 imprimiría `1` (porque `cmp` solo compara `id == 2`).',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Nota sobre binarySearch con cmp',
            explanation: 'Si se corrigiera `TreeSet`, `binarySearch` buscaría `id=2` usando `cmp` y encontraría `Item(2, "B")` en el índice `1` aunque `name` sea `"X"`.',
            examTrap: '`binarySearch` usa el `Comparator` proporcionado, no `equals()`.',
          },
        ],
      },
      traps: [
        'En `Comparable`, `compareTo` devuelve `< 0` si `this < other`, `0` si iguales, `> 0` si `this > other`.',
        'No confundas `Comparator.comparing(Duck::name).reversed()` (invierte todo el comparador) con `thenComparing(...)`.',
        '`TreeSet` y `TreeMap` no permiten `null` en orden natural: lanzan `NullPointerException` incluso si el conjunto está vacío.',
      ],
      relatedQuestions: ['ch09-q04', 'ch09-q09', 'ocp17-q24'],
      references: [
        {
          label: 'JDK 17 Javadoc — Comparator<T>',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Comparator.html',
          note: 'Métodos comparing, comparingInt, thenComparing y reversed.',
        },
        {
          label: 'JDK 17 Javadoc — Collections.binarySearch',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Collections.html#binarySearch(java.util.List,T,java.util.Comparator)',
          note: 'Precondición de ordenamiento y fórmula -(insertionPoint) - 1.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 9',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0+829-p-9781119864585',
          note: 'Sección "Sorting Data" (Comparable, Comparator y binarySearch).',
        },
      ],
      sandboxCode: [
        'var words = new ArrayList<>(List.of("pear", "fig", "kiwi", "apple"));',
        'var cmp = Comparator.comparingInt(String::length).thenComparing(Comparator.naturalOrder());',
        'words.sort(cmp);',
        'System.out.println("Sorted: " + words);',
        'System.out.println("binarySearch(kiwi)=" + Collections.binarySearch(words, "kiwi", cmp));',
      ],
    },
    {
      id: 'generics-wildcards-pecs',
      shortTitle: '3. Genéricos y Wildcards (PECS)',
      title: 'Invarianza de Genéricos, Métodos Genéricos y Wildcards (? extends / ? super)',
      analogyTitle: 'La caja de manzanas vs la regla PECS',
      analogy:
        'Aunque una `String` es un `Object`, una **caja de `String`** (`List<String>`) **NO** es una **caja de `Object`** (`List<Object>`), porque en una caja de `Object` podrías meter un `Integer` y romper la caja de `String`. Por eso los genéricos son invariantes. Para flexibilizarlos usa **PECS**: **P**roducer **`extends`** (solo lees) y **C**onsumer **`super`** (puedes añadir).',
      summaryMarkdown:
        'Las 4 reglas clave de Genéricos:\n' +
        '• **Invarianza:** `List<Object> objs = new ArrayList<String>();` **no compila**. (Los arrays `Object[] a = new String[1];` sí compilan, pero fallan en runtime con `ArrayStoreException`).\n' +
        '• **Upper bound (`List<? extends Number>`):** puedes **leer** como `Number`, pero **no puedes añadir** nada (salvo `null`), porque la lista real podría ser `List<Double>`.\n' +
        '• **Lower bound (`List<? super Integer>`):** puedes **añadir** `Integer` (o subtipos si hubiera), pero al leer solo obtienes `Object`.\n' +
        '• **Métodos genéricos y Type Erasure:** el parámetro `<T>` va **antes** del tipo de retorno: `public <T> T id(T item)`. Por *type erasure*, no puedes hacer `new T()` ni `x instanceof List<String>`.',
      tableMarkdown:
        '| Tipo | ¿Puedes leer tipo específico? | ¿Puedes hacer `.add(...)`? |\n' +
        '|---|---|---|\n' +
        '| `List<Number>` | Sí (`Number`) | Sí (`Number`, `Integer`, `Double`) |\n' +
        '| `List<? extends Number>` | Sí (`Number`) | **No** (solo `null`) |\n' +
        '| `List<? super Integer>` | Solo `Object` | Sí (`Integer`) |\n' +
        '| `List<?>` | Solo `Object` | **No** (solo `null`) |',
      diagram: {
        title: 'Invarianza y Regla PECS: ? extends vs ? super',
        subtitle: 'Observa qué verifica `javac` en tiempo de compilación.',
        scenarios: [
          {
            id: 'pecs-extends',
            label: '❌ add() en ? extends Number',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (inconvertible types)',
            code: [
              'List<? extends Number> nums = new ArrayList<Double>();',
              'Number n = nums.get(0); // ✅ Leer como Number es seguro',
              'nums.add(10);           // ❌ ¿Y si nums es List<Double>?',
            ],
            nodes: [
              { id: 'pe1', kind: 'start', title: '1. ? extends Number', sub: 'Puede ser List<Double>' },
              { id: 'pe2', kind: 'ok', title: '2. nums.get(0)', sub: 'Cualquier hijo es Number', edgeLabel: 'Leer OK' },
              { id: 'pe3', kind: 'error', title: '3. nums.add(10)', sub: '10 (Integer) en List<Double>?', edgeLabel: 'Peligro' },
              { id: 'pe4', kind: 'error', title: '4. Bloqueado por javac', sub: 'Inmutable por seguridad', edgeLabel: 'ERROR' },
            ],
            note: 'Recuerda: `List<? extends ...>` es *inmutable* estructuralmente para `add()`, pero seguro para leer como el límite superior.',
          },
          {
            id: 'pecs-super',
            label: '✅ add() en ? super Integer',
            verdict: 'OK',
            verdictLabel: 'javac: COMPILA (acepta Integer)',
            code: [
              'List<? super Integer> dest = new ArrayList<Number>();',
              'dest.add(10);           // ✅ Integer cabe en Integer, Number y Object',
              'Object o = dest.get(0); // ✅ Lectura segura como Object',
            ],
            nodes: [
              { id: 'ps1', kind: 'start', title: '1. ? super Integer', sub: 'Integer, Number o Object' },
              { id: 'ps2', kind: 'ok', title: '2. dest.add(10)', sub: 'Integer siempre es compatible', edgeLabel: 'Add OK' },
              { id: 'ps3', kind: 'check', title: '3. dest.get(0)', sub: 'Podría ser Object', edgeLabel: 'Lee' },
              { id: 'ps4', kind: 'ok', title: '4. Retorna Object', sub: '100% seguro', edgeLabel: 'COMPILA' },
            ],
            note: 'Con `? super Integer` sabes que la lista acepta cualquier `Integer`, aunque al leer solo puedes garantizar `Object`.',
          },
          {
            id: 'generics-invariance',
            label: '❌ Invarianza List<Object> = List<String>',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (incompatible types)',
            code: [
              'List<Object> objs = new ArrayList<String>(); // ❌ No compila',
              'List<?> any = new ArrayList<String>();       // ✅ Sí compila',
            ],
            nodes: [
              { id: 'gi1', kind: 'start', title: '1. List<Object> objs', sub: 'Recibe ArrayList<String>' },
              { id: 'gi2', kind: 'check', title: '2. Revisa tipo genérico', sub: 'Object != String', edgeLabel: 'Invariante' },
              { id: 'gi3', kind: 'error', title: '3. Rechaza asignación', sub: 'Podría romper tipos', edgeLabel: 'Choca' },
              { id: 'gi4', kind: 'ok', title: '4. Usa List<?>', sub: 'Acepta cualquier List<T>', edgeLabel: 'Solución' },
            ],
            note: 'La invarianza protege las colecciones en compilación; usa `List<?>` o `List<? extends Object>` si solo necesitas leer.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Wildcards PECS y Métodos Genéricos',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'public class Box {',
          '    static <T> T first(List<? extends T> list) { return list.get(0); }',
          '    static void put(List<? super Number> dest) {',
          '        dest.add(10);',
          '        dest.add(2.5);',
          '    }',
          '    public static void main(String[] args) {',
          '        List<Object> objs = new ArrayList<>();',
          '        put(objs);',
          '        Number n = first(List.of(10, 20));',
          '        List<? extends Number> ro = List.of(1, 2);',
          '        ro.add(3);',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Método genérico con <T> antes del retorno',
            explanation: '`<T>` precede al tipo de retorno `T`. Lee de `List<? extends T>`, lo cual es válido porque cualquier elemento de esa lista es al menos de tipo `T`.',
            examTrap: 'Escribir `static T <T> first(...)` es error de compilación: `<T>` siempre va antes del tipo de retorno.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'add(10) y add(2.5) en ? super Number',
            explanation: '`dest` acepta `List<Number>` o `List<Object>`. Tanto `Integer` (`10`) como `Double` (`2.5`) son subtipos de `Number`, así que ambos `add` compilan.',
            examTrap: 'Si `dest` fuera `List<? super Integer>`, `dest.add(2.5)` fallaría porque `Double` no es un `Integer`.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'put(objs) y first(List.of(10, 20))',
            explanation: '`Object` es supertipo de `Number`, así que `put(objs)` compila. En la línea 10, `javac` infiere `T = Integer` (asignable a `Number n`).',
            examTrap: 'Si declararas `List<Integer> ints = new ArrayList<>(); put(ints);`, fallaría porque `Integer` no es `super` de `Number`.',
          },
          {
            line: 12,
            javacStatus: 'ERROR',
            title: 'Veredicto: ERROR de compilación en ro.add(3)',
            explanation: '`ro` es `List<? extends Number>`. `javac` prohíbe llamar a `add(3)` sobre un wildcard `? extends` porque no puede garantizar el tipo exacto en runtime (podría ser `List<Double>`).',
            examTrap: 'Aunque `List.of(1, 2)` es inmutable en runtime, el error aquí ocurre en **compilación** por culpa del tipo `List<? extends Number>`.',
          },
        ],
      },
      traps: [
        '¡Ojo con la posición de `<T>`! `public <T> void m(T t)` compila; `public void <T> m(T t)` no compila.',
        'Cuando una clase declara `<T>` y un método dentro también declara `<T>`, el `<T>` del método **oculta** (*shadows*) al de la clase.',
        'No puedes sobrescribir un método cambiando solo el parámetro genérico (`void m(List<String> l)` vs `void m(List<Integer> l)`): tienen la misma firma tras *type erasure* y no compilan juntos.',
      ],
      relatedQuestions: ['ch09-q01', 'ch09-q07', 'ch09-q08'],
      references: [
        {
          label: 'JLS SE 17 §4.5.1 — Type Arguments of Parameterized Types (Wildcards)',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-4.html#jls-4.5.1',
          note: 'Reglas formales de wildcards ?, ? extends y ? super.',
        },
        {
          label: 'Oracle Java Tutorials — Generics & Wildcards',
          url: 'https://docs.oracle.com/javase/tutorial/java/generics/wildcards.html',
          note: 'Guía oficial de upper bounded, lower bounded y unbounded wildcards.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 9',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0+829-p-9781119864585',
          note: 'Sección "Working with Generics".',
        },
      ],
      sandboxCode: [
        'class Demo {',
        '    static <T> T identity(T item) { return item; }',
        '    static void addInts(List<? super Integer> dest) { dest.add(42); }',
        '    public static void main(String[] args) {',
        '        List<Number> nums = new ArrayList<>();',
        '        addInts(nums);',
        '        System.out.println(identity("OCP") + " -> " + nums);',
        '    }',
        '}',
      ],
    },
  ],
};
