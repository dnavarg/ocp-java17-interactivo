export default {
  topicId: 'ch08-lambdas-functional',
  title: '08. Lambdas & Functional Interfaces — Guía Interactiva',
  intro:
    'Aprende cómo `javac` infiere tipos en lambdas, qué cuenta y qué no cuenta en una `@FunctionalInterface`, cómo encadenar funciones (`compose` vs `andThen`) y cuándo usar cada tipo de *Method Reference*.',
  lessons: [
    {
      id: 'lambda-syntax-functional-interface',
      shortTitle: '1. Sintaxis y @FunctionalInterface',
      title: 'Sintaxis de Lambdas, Scope y @FunctionalInterface',
      analogyTitle: 'La receta sin nombre con un solo plato',
      analogy:
        'Una lambda es una **receta rápida sin nombre** (`s -> s.isEmpty()`). Para que Java sepa qué tipo de receta es, necesita un contrato con **un solo método abstracto** (SAM: *Single Abstract Method*). Por eso no puedes escribir `var f = s -> s.length();` porque `var` no tiene contrato al cual mirar. Y si en la interfaz escribes `toString()` o `equals(Object)` de `Object`, ¡no cuentan como métodos extra!',
      summaryMarkdown:
        'Reglas que `javac` revisa en lambdas e interfaces funcionales:\n' +
        '• **Regla del bloque `{}`:** si usas llaves `{ ... }` y el método devuelve un valor (como `Predicate.test`), el `return` y el `;` son **obligatorios** (`s -> { return s.isEmpty(); }`). Sin llaves, el `return` está prohibido.\n' +
        '• **Parámetros:** si declaras tipo en un parámetro, debes declararlo en **todos** (`(int a, var b) -> ...` no compila). No puedes reutilizar el nombre de una variable local ya existente.\n' +
        '• **`@FunctionalInterface`:** exige exactamente 1 método abstracto. Los métodos `default`, `static`, `private` y los métodos públicos de `java.lang.Object` (`equals`, `hashCode`, `toString`) **no** rompen la regla SAM.\n' +
        '• **`var` con lambdas:** `var fn = (String s) -> s.length();` **no compila** porque una lambda necesita un *target type*.',
      tableMarkdown:
        '| Expresión | ¿Compila? | Motivo |\n' +
        '|---|---|---|\n' +
        '| `Predicate<String> p = s -> s.isEmpty();` | Sí | Expresión única sin `{}` ni `return`. |\n' +
        '| `Predicate<String> p = s -> { s.isEmpty(); };` | No | Con `{}` falta `return` explícito. |\n' +
        '| `var fn = (String s) -> s.length();` | No | `var` no provee interfaz funcional destino. |\n' +
        '| `@FunctionalInterface interface I { void go(); String toString(); }` | Sí | `toString()` es método de `Object`. |',
      diagram: {
        title: '¿Cómo valida javac una lambda y su @FunctionalInterface?',
        subtitle: 'Compara una lambda válida con los errores más frecuentes de sintaxis y target typing.',
        scenarios: [
          {
            id: 'lambda-ok',
            label: '✅ Lambda + Object method',
            verdict: 'OK',
            verdictLabel: 'javac: COMPILA',
            code: [
              '@FunctionalInterface',
              'interface Checker { boolean ok(String s); boolean equals(Object o); }',
              'Checker c = s -> { return !s.isBlank(); };',
            ],
            nodes: [
              { id: 'l1', kind: 'start', title: '1. Lee @FunctionalInterface', sub: 'Cuenta métodos abstractos' },
              { id: 'l2', kind: 'ok', title: '2. Descarta equals()', sub: 'Pertenece a Object → SAM = 1', edgeLabel: 'SAM=1' },
              { id: 'l3', kind: 'ok', title: '3. Target type Checker', sub: 'ok(String) -> boolean', edgeLabel: 'Infiere' },
              { id: 'l4', kind: 'ok', title: '4. Cuerpo con return', sub: '{ return !s.isBlank(); }', edgeLabel: 'COMPILA' },
            ],
            note: 'El único método abstracto real es `ok(String)`, así que `Checker` es funcional y el cuerpo con `{}` incluye `return`.',
          },
          {
            id: 'lambda-var-err',
            label: '❌ var fn = ... o falta return',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (cannot infer type / missing return)',
            code: [
              'var fn = (String s) -> s.length();       // ❌ Sin target type',
              'Predicate<String> p = s -> { s.isEmpty(); }; // ❌ Falta return',
            ],
            nodes: [
              { id: 'lv1', kind: 'start', title: '1. Evalúa var fn', sub: 'Derecha es lambda' },
              { id: 'lv2', kind: 'error', title: '2. Busca interfaz destino', sub: 'var no tiene tipo previo', edgeLabel: 'Falta' },
              { id: 'lv3', kind: 'error', title: '3. En p: hay { } sin return', sub: 'Predicate exige boolean', edgeLabel: 'Falta' },
              { id: 'lv4', kind: 'error', title: '4. Error de compilación', sub: 'Rechazado por javac', edgeLabel: 'ERROR' },
            ],
            note: 'Para usar `var` en los parámetros de una lambda (ej. `(var s) -> s.length()`), la variable izquierda igual debe ser `Function<String, Integer>`.',
          },
        ],
      },
      traps: [
        'Si dentro de un método ya existe `int a = 5;`, escribir `Consumer<Integer> c = a -> {};` falla porque `a` ya está definida en el scope.',
      ],
      relatedQuestions: ['ch08-q01', 'ch08-q02', 'ch08-q03', 'ch08-q08'],
      sandboxCode: [
        '@FunctionalInterface',
        'interface Validator { boolean test(String s); String toString(); }',
        'class Demo {',
        '    public static void main(String[] args) {',
        '        Validator v = (var s) -> !s.isBlank();',
        '        System.out.println(v.test("OCP 17"));',
        '    }',
        '}',
      ],
    },
    {
      id: 'builtin-functional-composition',
      shortTitle: '2. Interfaces Integradas y Composición',
      title: 'Predicate, Function, UnaryOperator, Primitivos y compose vs andThen',
      analogyTitle: 'La línea de ensamblaje de dos máquinas',
      analogy:
        '`andThen` significa **"haz A, y luego B"** (izquierda → derecha). `compose` significa **"primero prepara con B, y luego pásalo a A"** (derecha → izquierda). Si `a` suma 2 (`+2`) y `b` multiplica por 3 (`*3`), con entrada `4`: `a.andThen(b)` hace `(4 + 2) * 3 = 18`, pero `a.compose(b)` hace `(4 * 3) + 2 = 14`.',
      summaryMarkdown:
        'Tabla imprescindible de `java.util.function` para el 1Z0-829:\n' +
        '• **`Supplier<T>`:** `T get()` (0 args → T).\n' +
        '• **`Consumer<T>` / `BiConsumer<T,U>`:** `void accept(...)`.\n' +
        '• **`Predicate<T>` / `BiPredicate<T,U>`:** `boolean test(...)` (encadena con `.and()`, `.or()`, `.negate()`).\n' +
        '• **`Function<T,R>` / `UnaryOperator<T>` / `BinaryOperator<T>`:** `apply(...)` (encadena con `.andThen()` y `.compose()`).\n' +
        '• **Primitivas:** `BooleanSupplier.getAsBoolean()`, `DoubleToIntFunction.applyAsInt(double)` (ojo: `ToIntFunction` vs `IntFunction`).',
      tableMarkdown:
        '| Interfaz | Método abstracto | Ejemplo |\n' +
        '|---|---|---|\n' +
        '| `Predicate<T>` | `boolean test(T)` | `s -> s.isEmpty()` |\n' +
        '| `Function<T, R>` | `R apply(T)` | `s -> s.length()` |\n' +
        '| `UnaryOperator<T>` | `T apply(T)` | `x -> x + 2` |\n' +
        '| `BooleanSupplier` | `boolean getAsBoolean()` | `() -> true` |\n' +
        '| `DoubleToIntFunction` | `int applyAsInt(double)` | `d -> (int) d` |',
      diagram: {
        title: 'Flujo de Function.compose() vs Function.andThen()',
        subtitle: 'Observa el orden opuesto en que se ejecutan las dos funciones.',
        scenarios: [
          {
            id: 'fn-compose',
            label: 'addTwo.compose(timesThree) con 4',
            verdict: 'OK',
            verdictLabel: 'Salida: 14 (primero *3, luego +2)',
            code: [
              'UnaryOperator<Integer> addTwo = x -> x + 2;',
              'UnaryOperator<Integer> timesThree = x -> x * 3;',
              'System.out.println(addTwo.compose(timesThree).apply(4)); // 14',
            ],
            nodes: [
              { id: 'fc1', kind: 'start', title: '1. Entrada = 4', sub: 'addTwo.compose(timesThree)' },
              { id: 'fc2', kind: 'action', title: '2. Primero timesThree', sub: '4 * 3 = 12', edgeLabel: 'Derecha' },
              { id: 'fc3', kind: 'action', title: '3. Luego addTwo', sub: '12 + 2 = 14', edgeLabel: 'Izquierda' },
              { id: 'fc4', kind: 'ok', title: '4. Resultado: 14', sub: 'Aplica de dentro hacia afuera', edgeLabel: 'Salida' },
            ],
            note: 'Recuerda: `f.compose(g)` equivale matemáticamente a `f(g(x))` — primero `g`, luego `f`.',
          },
          {
            id: 'fn-andthen',
            label: 'addTwo.andThen(timesThree) con 4',
            verdict: 'OK',
            verdictLabel: 'Salida: 18 (primero +2, luego *3)',
            code: [
              'UnaryOperator<Integer> addTwo = x -> x + 2;',
              'UnaryOperator<Integer> timesThree = x -> x * 3;',
              'System.out.println(addTwo.andThen(timesThree).apply(4)); // 18',
            ],
            nodes: [
              { id: 'fa1', kind: 'start', title: '1. Entrada = 4', sub: 'addTwo.andThen(timesThree)' },
              { id: 'fa2', kind: 'action', title: '2. Primero addTwo', sub: '4 + 2 = 6', edgeLabel: 'Izquierda' },
              { id: 'fa3', kind: 'action', title: '3. Luego timesThree', sub: '6 * 3 = 18', edgeLabel: 'Derecha' },
              { id: 'fa4', kind: 'ok', title: '4. Resultado: 18', sub: 'Orden de lectura natural', edgeLabel: 'Salida' },
            ],
            note: '`andThen` se lee tal cual en español: primero `addTwo`, y después `timesThree`.',
          },
        ],
      },
      traps: [
        '¡No existe `Consumer.compose()`, ni `Predicate.compose()`! Solo `Function` y `UnaryOperator` tienen `compose()`.',
      ],
      relatedQuestions: ['ch08-q04', 'ch08-q06', 'ch08-q07', 'ch08-q09'],
      sandboxCode: [
        'UnaryOperator<Integer> addTwo = x -> x + 2;',
        'UnaryOperator<Integer> timesThree = x -> x * 3;',
        'System.out.println("compose(4)=" + addTwo.compose(timesThree).apply(4));',
        'System.out.println("andThen(4)=" + addTwo.andThen(timesThree).apply(4));',
        'Predicate<String> nonEmpty = Predicate.not(String::isEmpty);',
        'System.out.println("nonEmpty=" + nonEmpty.test("java"));',
      ],
    },
    {
      id: 'method-references',
      shortTitle: '3. Method References (::)',
      title: 'Los 4 Tipos de Method References (::)',
      analogyTitle: '¿Quién pone el objeto sobre el que se llama el método?',
      analogy:
        'En `fixed::startsWith` (`fixed = "java"`), el objeto ya viene fijo en la mano, así que la función solo espera **1 argumento** (`prefix`). Pero en `String::startsWith` (sin objeto fijo), la función espera **2 argumentos**: el primero será el `String` receptor y el segundo el `prefix` (`(s, prefix) -> s.startsWith(prefix)`). ¡Por eso `String::startsWith` encaja con `BiPredicate<String, String>`!',
      summaryMarkdown:
        'Las 4 formas de `::` que evalúa el examen:\n' +
        '1. **Método estático:** `Integer::parseInt` → `s -> Integer.parseInt(s)`.\n' +
        '2. **Instancia particular (objeto ya creado):** `str::startsWith` → `p -> str.startsWith(p)` (1 parámetro).\n' +
        '3. **Instancia de parámetro arbitrario:** `String::isEmpty` (1 parámetro: `s -> s.isEmpty()`) o `String::startsWith` (2 parámetros: `(s, p) -> s.startsWith(p)`).\n' +
        '4. **Constructor:** `ArrayList::new` → `() -> new ArrayList<>()`.',
      tableMarkdown:
        '| Method Reference | Lambda equivalente | Aridad |\n' +
        '|---|---|---|\n' +
        '| `String::isEmpty` | `s -> s.isEmpty()` | 1 (`Predicate<String>`) |\n' +
        '| `String::startsWith` | `(s, p) -> s.startsWith(p)` | 2 (`BiPredicate<String, String>`) |\n' +
        '| `fixed::startsWith` | `p -> fixed.startsWith(p)` | 1 (`Predicate<String>`) |\n' +
        '| `String::new` | `() -> new String()` | 0 (`Supplier<String>`) |',
      diagram: {
        title: '¿Cómo deduce javac los parámetros de ::?',
        subtitle: 'Compara `fixed::startsWith` (1 parámetro) vs `String::startsWith` (2 parámetros).',
        scenarios: [
          {
            id: 'mr-bipredicate',
            label: '✅ String::startsWith en BiPredicate',
            verdict: 'OK',
            verdictLabel: 'javac: COMPILA (2 argumentos)',
            code: [
              'BiPredicate<String, String> bp = String::startsWith;',
              'System.out.println(bp.test("Java17", "Java")); // true',
            ],
            nodes: [
              { id: 'm1', kind: 'start', title: '1. BiPredicate<S, S>', sub: 'Espera (s1, s2)' },
              { id: 'm2', kind: 'check', title: '2. String::startsWith', sub: 'Método de instancia con 1 arg', edgeLabel: 'Mapea' },
              { id: 'm3', kind: 'ok', title: '3. s1 es receptor', sub: 's1.startsWith(s2)', edgeLabel: 'Encaja' },
              { id: 'm4', kind: 'ok', title: '4. Retorna boolean', sub: 'true', edgeLabel: 'COMPILA' },
            ],
            note: 'Al usar el nombre de la clase (`String::startsWith`), el primer parámetro del `BiPredicate` actúa como `this` de `startsWith`.',
          },
          {
            id: 'mr-arity-err',
            label: '❌ fixed::startsWith en BiPredicate',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (incompatible parameter count)',
            code: [
              'String fixed = "java";',
              'BiPredicate<String, String> bad = fixed::startsWith; // ❌ solo acepta 1 arg',
            ],
            nodes: [
              { id: 'me1', kind: 'start', title: '1. BiPredicate<S, S>', sub: 'Exige 2 argumentos' },
              { id: 'me2', kind: 'check', title: '2. fixed::startsWith', sub: 'Receptor ya es fixed', edgeLabel: 'Solo 1' },
              { id: 'me3', kind: 'error', title: '3. Sobra 1 argumento', sub: '2 != 1', edgeLabel: 'Choca' },
              { id: 'me4', kind: 'error', title: '4. Error de compilación', sub: 'invalid method reference', edgeLabel: 'ERROR' },
            ],
            note: '`fixed::startsWith` solo encaja con `Predicate<String>`, nunca con `BiPredicate<String, String>`.',
          },
        ],
      },
      traps: [
        '¡Ojo con instancias `null`! Si `String s = null; Predicate<String> p = s::equals;` lanza `NullPointerException` en el momento de **crear** la referencia `s::equals`, incluso antes de llamar `p.test(...)`.',
      ],
      relatedQuestions: ['ch08-q05', 'ch08-q10'],
      sandboxCode: [
        'BiPredicate<String, String> starts = String::startsWith;',
        'String prefixTarget = "OCP-Java-17";',
        'Predicate<String> startsFixed = prefixTarget::startsWith;',
        'System.out.println(starts.test("Java17", "Java") + " | " + startsFixed.test("OCP"));',
      ],
    },
  ],
};
