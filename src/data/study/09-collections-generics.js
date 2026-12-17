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
        '• **`List.of()` vs `Arrays.asList()`:** `List.of` prohíbe `null` (`NullPointerException`), `add`, `remove` y `set` (`UnsupportedOperationException`). `Arrays.asList` permite `set()` y `null`, pero prohíbe `add`/`remove`.\n' +
        '• **`List<Integer>.remove(1)` vs `remove(Integer.valueOf(1))`:** `remove(1)` llama a `remove(int index)`; `remove(Integer.valueOf(1))` borra el elemento `1`.\n' +
        '• **`Deque`:** como **Stack (LIFO)** usa `push`/`pop`/`peek` (trabajan por el frente/cabeza). Como **Queue (FIFO)** usa `offer`/`poll`/`peek`.\n' +
        '• **`Map.merge(k, val, remappingFn)`:** si la clave no existe (o su valor es `null`), inserta `val` directamente **sin** llamar a `remappingFn`. Si existe y `remappingFn` retorna `null`, **elimina** la clave del mapa.',
      tableMarkdown:
        '| Método / Factory | ¿Permite `null`? | ¿Permite `set()`? | ¿Permite `add/remove`? |\n' +
        '|---|---|---|---|\n' +
        '| `List.of(...)` | No | No | No |\n' +
        '| `Arrays.asList(...)` | Sí | Sí | No |\n' +
        '| `new ArrayList<>(...)` | Sí | Sí | Sí |',
      diagram: {
        title: '¿Qué hace Map.merge() y cómo actúa List.remove()?',
        subtitle: 'Sigue los dos casos especiales que más caen en el examen.',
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
              { id: 'lr2', kind: 'check', title: '2. Overload exacto', sub: 'remove(int) gana a autoboxing', edgeLabel: 'Exacto' },
              { id: 'lr3', kind: 'action', title: '3. Borra índice 1', sub: 'Elimina 20 → [10, 1]', edgeLabel: 'Índice' },
              { id: 'lr4', kind: 'ok', title: '4. Integer.valueOf(1)', sub: 'Llama remove(Object) → [10]', edgeLabel: 'Objeto' },
            ],
            note: 'Por la regla de sobrecarga, `int` exacto siempre gana a `Object` (autoboxing).',
          },
        ],
      },
      traps: [
        '¡Ojo con `Deque`! `push()` añade al **principio**, igual que `addFirst()`, mientras que `offer()` añade al **final**.',
      ],
      relatedQuestions: ['ch09-q02', 'ch09-q03', 'ch09-q05', 'ch09-q06'],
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
        '• **`TreeSet` / `TreeMap`:** no permiten `null` en orden natural (`NullPointerException`), y exigen `Comparable` o un `Comparator` en el constructor.\n' +
        '• **`Comparator.comparing(...).thenComparing(...)`:** construye comparadores encadenados limpios (ej. primero por longitud, luego alfabético).\n' +
        '• **`Collections.binarySearch(list, key)`:** la lista **debe** estar ordenada ascendentemente (o pasar el mismo `Comparator` usado para ordenar). Si no lo está, el resultado es indefinido (negativo o incorrecto).',
      tableMarkdown:
        '| Escenario | ¿Compila? | Resultado en Runtime |\n' +
        '|---|---|---|\n' +
        '| `new TreeSet<Rabbit>().add(new Rabbit())` (sin `Comparable`) | Sí | `ClassCastException` |\n' +
        '| `new TreeSet<String>().add(null)` | Sí | `NullPointerException` |\n' +
        '| `Collections.binarySearch(unsortedList, key)` | Sí | Resultado indefinido |',
      diagram: {
        title: '¿Por qué TreeSet sin Comparable compila pero falla en Runtime?',
        subtitle: 'Observa qué ocurre cuando agregas el elemento y cómo encadena `Comparator`.',
        scenarios: [
          {
            id: 'treeset-fail',
            label: '❌ TreeSet sin Comparable',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: ClassCastException',
            code: [
              'record Rabbit(int id) {} // No implementa Comparable',
              'var set = new TreeSet<Rabbit>();',
              'set.add(new Rabbit(1)); // ❌ ClassCastException en runtime!',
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
        ],
      },
      traps: [
        'En `Comparable`, `compareTo` devuelve `< 0` si `this < other`, `0` si iguales, `> 0` si `this > other`.',
      ],
      relatedQuestions: ['ch09-q04', 'ch09-q09', 'ocp17-q24'],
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
        'Las 3 reglas clave de Genéricos:\n' +
        '• **Invarianza:** `List<Object> objs = new ArrayList<String>();` **no compila**. (Los arrays `Object[] a = new String[1];` sí compilan, pero fallan en runtime con `ArrayStoreException`).\n' +
        '• **Upper bound (`List<? extends Number>`):** puedes **leer** como `Number`, pero **no puedes añadir** nada (salvo `null`), porque la lista real podría ser `List<Double>`.\n' +
        '• **Lower bound (`List<? super Integer>`):** puedes **añadir** `Integer` (o subtipos si hubiera), pero al leer solo obtienes `Object`.\n' +
        '• **Métodos genéricos:** el parámetro `<T>` va **antes** del tipo de retorno: `public <T> T id(T item)` (no `public T <T> id(...)`).',
      tableMarkdown:
        '| Tipo | ¿Puedes leer tipo específico? | ¿Puedes hacer `.add(...)`? |\n' +
        '|---|---|---|\n' +
        '| `List<Number>` | Sí (`Number`) | Sí (`Number`, `Integer`, `Double`) |\n' +
        '| `List<? extends Number>` | Sí (`Number`) | **No** (solo `null`) |\n' +
        '| `List<? super Integer>` | Solo `Object` | Sí (`Integer`) |\n' +
        '| `List<?>` | Solo `Object` | **No** (solo `null`) |',
      diagram: {
        title: 'Regla PECS: ¿Por qué ? extends bloquea add() y ? super lo permite?',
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
        ],
      },
      traps: [
        '¡Ojo con la posición de `<T>`! `public <T> void m(T t)` compila; `public void <T> m(T t)` no compila.',
      ],
      relatedQuestions: ['ch09-q01', 'ch09-q07', 'ch09-q08'],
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
