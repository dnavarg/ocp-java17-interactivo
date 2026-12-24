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
        '• **Parámetros:** si declaras tipo en un parámetro, debes declararlo en **todos** (`(int a, var b) -> ...` y `(int a, b) -> ...` no compilan). Si hay 2+ parámetros o usas tipo/var, los paréntesis `(...)` son obligatorios.\n' +
        '• **`@FunctionalInterface`:** exige exactamente 1 método abstracto. Los métodos `default`, `static`, `private` y los métodos públicos de `java.lang.Object` (`equals(Object)`, `hashCode()`, `toString()`) **no** rompen la regla SAM.\n' +
        '• **`var` y scope:** `var fn = (String s) -> s.length();` **no compila** (sin *target type*). Además, una lambda no puede redeclarar una variable local ya existente ni leer variables locales que no sean *effectively final*.',
      tableMarkdown:
        '| Expresión | ¿Compila? | Motivo |\n' +
        '|---|---|---|\n' +
        '| `Predicate<String> p = s -> s.isEmpty();` | Sí | Expresión única sin `{}` ni `return`. |\n' +
        '| `Predicate<String> p = s -> { s.isEmpty(); };` | No | Con `{}` falta `return` explícito. |\n' +
        '| `var fn = (String s) -> s.length();` | No | `var` no provee interfaz funcional destino. |\n' +
        '| `@FunctionalInterface interface I { void go(); String toString(); }` | Sí | `toString()` es método público de `Object`. |',
      diagram: {
        title: '¿Cómo valida javac una lambda y su @FunctionalInterface?',
        subtitle: 'Compara una lambda válida con los errores de target typing, bloques y scope.',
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
              { id: 'l1', kind: 'start', title: '1. @FunctionalInterface', sub: 'Cuenta métodos abstractos' },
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
              'var fn = (String s) -> s.length();          // ❌ Sin target type',
              'Predicate<String> p = s -> { s.isEmpty(); }; // ❌ Falta return',
            ],
            nodes: [
              { id: 'lv1', kind: 'start', title: '1. Evalúa var fn', sub: 'Derecha es lambda' },
              { id: 'lv2', kind: 'error', title: '2. Busca interfaz destino', sub: 'var no tiene tipo previo', edgeLabel: 'Falta' },
              { id: 'lv3', kind: 'error', title: '3. Bloque { } sin return', sub: 'Predicate exige boolean', edgeLabel: 'Falta' },
              { id: 'lv4', kind: 'error', title: '4. Error de compilación', sub: 'Rechazado por javac', edgeLabel: 'ERROR' },
            ],
            note: 'Para usar `var` en los parámetros de una lambda (ej. `(var s) -> s.length()`), la variable izquierda igual debe ser `Function<String, Integer>`.',
          },
          {
            id: 'lambda-scope-err',
            label: '❌ Shadowing o no effectively final',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (variable already defined / effectively final)',
            code: [
              'int limit = 5;',
              'limit = 6; // Ya no es effectively final',
              'Predicate<Integer> p = x -> x > limit; // ❌ Falla',
            ],
            nodes: [
              { id: 'ls1', kind: 'start', title: '1. limit = 5; limit = 6;', sub: 'limit fue reasignada' },
              { id: 'ls2', kind: 'check', title: '2. Lambda captura limit', sub: 'Exige effectively final', edgeLabel: 'Revisa' },
              { id: 'ls3', kind: 'error', title: '3. Reasignación detectada', sub: 'No es effectively final', edgeLabel: 'Falla' },
              { id: 'ls4', kind: 'error', title: '4. Error de compilación', sub: 'Rechazado por javac', edgeLabel: 'ERROR' },
            ],
            note: 'Una lambda sí puede leer y modificar campos de instancia o `static`, pero las variables locales deben ser `final` o *effectively final*.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Reglas de Lambdas y SAM',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          '@FunctionalInterface',
          'interface Rule {',
          '    boolean check(String a, String b);',
          '    String toString();',
          '}',
          'public class Check {',
          '    public static void main(String[] args) {',
          '        int min = 2;',
          '        Rule r1 = (var x, var y) -> x.length() + y.length() > min;',
          '        Rule r2 = (String x, y) -> { return x.equals(y); };',
          '        System.out.println(r1.check("ab", "c"));',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Verifica @FunctionalInterface en Rule',
            explanation: '`Rule` tiene `check(String, String)` y `toString()`. Como `toString()` coincide exactamente con la firma pública de `java.lang.Object`, no cuenta como segundo método abstracto. SAM = 1.',
            examTrap: 'Ojo: si declararas `String toString(int x);` (otra firma), eso SÍ contaría como segundo método abstracto y rompería `@FunctionalInterface`.',
          },
          {
            line: 8,
            javacStatus: 'OK',
            title: 'Variable local min es effectively final',
            explanation: '`min` se inicializa en `2` y nunca se reasigna en todo el método `main`, así que puede ser capturada por lambdas.',
            examTrap: 'Si hubiera un `min++;` incluso **después** de la lambda en la línea 11, `javac` rechazaría la lambda.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Inferencia válida con (var x, var y)',
            explanation: 'Todos los parámetros usan `var` (consistentes) y van entre paréntesis. `javac` infiere `String` para ambos y verifica que `> min` retorna `boolean`.',
            examTrap: 'No puedes escribir `var x -> ...` sin paréntesis: cuando usas `var` o un tipo explícito, los paréntesis son obligatorios incluso con 1 parámetro.',
          },
          {
            line: 10,
            javacStatus: 'ERROR',
            title: 'Veredicto: ERROR en (String x, y)',
            explanation: 'En Java 17 no puedes mezclar un parámetro con tipo explícito (`String x`) y otro sin tipo (`y`), ni mezclar `String` con `var` (`(String x, var y)`). Si todos son `(x, y)` o `(String x, String y)`, compila perfecto.',
            examTrap: 'Regla de oro: en la lista de parámetros de una lambda es todo o nada: todos inferidos, todos con tipo explícito, o todos con `var`.',
          },
          {
            line: 11,
            javacStatus: 'OK',
            title: 'Llamada a r1.check("ab", "c")',
            explanation: 'Si corriges la línea 10, `r1.check("ab", "c")` evalúa `2 + 1 > 2` → imprime `true`.',
            examTrap: 'Recuerda que `javac` aborta todo el archivo si hay un error en `r2`, aunque `r2` nunca se use en `main`.',
          },
        ],
      },
      traps: [
        'Si dentro de un método ya existe `int a = 5;`, escribir `Consumer<Integer> c = a -> {};` falla porque `a` ya está definida en el mismo scope.',
        'En una lambda sin llaves `{}` está **prohibido** escribir `return`; con llaves `{}`, si el método funcional no es `void`, el `return` y el `;` son obligatorios.',
        'El método `clone()` de `Object` es `protected`, no `public`, así que declararlo como `public Object clone();` en una interfaz SÍ cuenta como método abstracto.',
      ],
      relatedQuestions: ['ch08-q01', 'ch08-q02', 'ch08-q03', 'ch08-q08'],
      references: [
        {
          label: 'JLS SE 17 §15.27 — Lambda Expressions',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.27',
          note: 'Reglas formales de parámetros, cuerpos, target typing y effectively final.',
        },
        {
          label: 'JDK 17 Javadoc — @FunctionalInterface',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/FunctionalInterface.html',
          note: 'Definición oficial de SAM y excepción para métodos públicos de Object.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 8',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0+829-p-9781119864585',
          note: 'Secciones "Writing Simple Lambdas" y "Working with Variables in Lambdas".',
        },
      ],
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
        '• **`Consumer<T>` / `BiConsumer<T,U>`:** `void accept(...)` (encadena solo con `.andThen()`).\n' +
        '• **`Predicate<T>` / `BiPredicate<T,U>`:** `boolean test(...)` (encadena con `.and()`, `.or()`, `.negate()`, y helper `Predicate.not(...)`).\n' +
        '• **`Function<T,R>` / `UnaryOperator<T>` / `BinaryOperator<T>`:** `apply(...)` (encadena con `.andThen()` y `.compose()`; nota: `BiFunction` solo tiene `.andThen()`, no `.compose()`).\n' +
        '• **Primitivas:** `BooleanSupplier.getAsBoolean()`, `IntSupplier.getAsInt()`, `DoubleToIntFunction.applyAsInt(double)` (ojo: `ToIntFunction<T>` recibe `T` y devuelve `int`, mientras `IntFunction<R>` recibe `int` y devuelve `R`).',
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
        subtitle: 'Observa el orden opuesto en que se ejecutan las dos funciones y qué métodos existen.',
        scenarios: [
          {
            id: 'fn-compose',
            label: '✅ addTwo.compose(timesThree) con 4',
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
            label: '✅ addTwo.andThen(timesThree) con 4',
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
          {
            id: 'consumer-compose-err',
            label: '❌ Consumer.compose() no existe',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (cannot find symbol: method compose)',
            code: [
              'Consumer<String> c1 = s -> System.out.print(s);',
              'Consumer<String> c2 = s -> System.out.print("!");',
              'c1.compose(c2).accept("Hi"); // ❌ Consumer solo tiene andThen',
            ],
            nodes: [
              { id: 'cc1', kind: 'start', title: '1. c1.compose(c2)', sub: 'c1 es Consumer<String>' },
              { id: 'cc2', kind: 'check', title: '2. Busca compose()', sub: 'En interfaz Consumer', edgeLabel: 'Busca' },
              { id: 'cc3', kind: 'error', title: '3. Método inexistente', sub: 'Consumer solo tiene andThen', edgeLabel: 'Falta' },
              { id: 'cc4', kind: 'error', title: '4. Error de compilación', sub: 'cannot find symbol', edgeLabel: 'ERROR' },
            ],
            note: 'Solo `Function` y `UnaryOperator` (que extiende `Function`) tienen `compose()`. `Consumer` y `BiFunction` solo tienen `andThen()`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Composición y Primitivos',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 y traza su salida exacta:',
        code: [
          'Function<Integer, Integer> add2 = x -> x + 2;',
          'Function<Integer, Integer> mul3 = x -> x * 3;',
          'Predicate<Integer> isEven = n -> n % 2 == 0;',
          'Predicate<Integer> gt10 = n -> n > 10;',
          'int res1 = add2.compose(mul3).apply(4);',
          'int res2 = add2.andThen(mul3).apply(4);',
          'boolean ok = isEven.and(gt10).negate().test(res1);',
          'System.out.println(res1 + ":" + res2 + ":" + ok);',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Define add2 y mul3 como Function<Integer, Integer>',
            explanation: 'Ambas toman `Integer` y devuelven `Integer` (por autoboxing). Al ser `Function`, ambas tienen tanto `compose` como `andThen`.',
            examTrap: 'Si usas `IntUnaryOperator`, el método para ejecutar es `applyAsInt(int)`, no `apply(int)`.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Define dos Predicate<Integer>',
            explanation: '`isEven` y `gt10` implementan `boolean test(Integer)`.',
            examTrap: 'Recuerda que `Predicate` nunca usa `apply()`, siempre `test()`.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Traza add2.compose(mul3).apply(4)',
            explanation: '`compose` ejecuta primero el argumento (`mul3`): `4 * 3 = 12`, y luego `add2`: `12 + 2 = 14`. Por tanto `res1 = 14`.',
            examTrap: 'Invertir el orden de `compose` da `18` en vez de `14` — es el distractor clásico del examen.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Traza add2.andThen(mul3).apply(4)',
            explanation: '`andThen` ejecuta primero `add2`: `4 + 2 = 6`, y luego `mul3`: `6 * 3 = 18`. Por tanto `res2 = 18`.',
            examTrap: 'Nota que `res1 != res2` porque `+ 2` y `* 3` no conmutan.',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Encadena Predicate con and() y negate()',
            explanation: 'Con `res1 = 14`: `isEven.test(14)` es `true`, `gt10.test(14)` es `true`, `.and(...)` da `true`, y `.negate()` lo invierte a `false`.',
            examTrap: 'El orden de encadenamiento importa: `isEven.and(gt10).negate()` niega toda la conjunción, distinto de `isEven.negate().and(gt10)`.',
          },
          {
            line: 8,
            javacStatus: 'OK',
            title: 'Veredicto: COMPILA e imprime 14:18:false',
            explanation: 'Todo el código compila limpiamente en Java 17 y produce `14:18:false`.',
            examTrap: 'En el examen, verifica siempre los nombres exactos de los métodos (`get`, `accept`, `test`, `apply`, `getAsBoolean`, `applyAsInt`).',
          },
        ],
      },
      traps: [
        '¡No existe `Consumer.compose()`, ni `Predicate.compose()`, ni `BiFunction.compose()`! Solo `Function` y `UnaryOperator` tienen `compose()`.',
        'No confundas `ToIntFunction<String>` (`int applyAsInt(String)`) con `IntFunction<String>` (`String apply(int)`).',
        '`Supplier` no tiene métodos de composición (`andThen`/`compose`).',
      ],
      relatedQuestions: ['ch08-q04', 'ch08-q06', 'ch08-q07', 'ch08-q09'],
      references: [
        {
          label: 'JDK 17 Javadoc — Package java.util.function',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/function/package-summary.html',
          note: 'Lista completa de las 43 interfaces funcionales estándar y primitivas.',
        },
        {
          label: 'JDK 17 Javadoc — Function<T,R>',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/function/Function.html',
          note: 'Documentación oficial de apply, compose y andThen.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 8',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0+829-p-9781119864585',
          note: 'Sección "Using Built-in Functional Interfaces" y "Checking Functional Interfaces".',
        },
      ],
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
        '2. **Instancia particular (objeto ya creado):** `str::startsWith` → `p -> str.startsWith(p)` (1 parámetro; la expresión `str` se evalúa **al crear** la referencia).\n' +
        '3. **Instancia de parámetro arbitrario:** `String::isEmpty` (1 parámetro: `s -> s.isEmpty()`) o `String::startsWith` (2 parámetros: `(s, p) -> s.startsWith(p)`).\n' +
        '4. **Constructor:** `ArrayList::new` → `() -> new ArrayList<>()` (también `int[]::new` para `IntFunction<int[]>`).',
      tableMarkdown:
        '| Method Reference | Lambda equivalente | Aridad |\n' +
        '|---|---|---|\n' +
        '| `String::isEmpty` | `s -> s.isEmpty()` | 1 (`Predicate<String>`) |\n' +
        '| `String::startsWith` | `(s, p) -> s.startsWith(p)` | 2 (`BiPredicate<String, String>`) |\n' +
        '| `fixed::startsWith` | `p -> fixed.startsWith(p)` | 1 (`Predicate<String>`) |\n' +
        '| `String::new` | `() -> new String()` | 0 (`Supplier<String>`) |',
      diagram: {
        title: '¿Cómo deduce javac los parámetros de ::?',
        subtitle: 'Compara `String::startsWith` (2 args), `fixed::startsWith` (1 arg) y receptor `null`.',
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
              { id: 'm2', kind: 'check', title: '2. String::startsWith', sub: 'Método instancia 1 arg', edgeLabel: 'Mapea' },
              { id: 'm3', kind: 'ok', title: '3. s1 es receptor', sub: 's1.startsWith(s2)', edgeLabel: 'Encaja' },
              { id: 'm4', kind: 'ok', title: '4. Retorna boolean', sub: 'true', edgeLabel: 'COMPILA' },
            ],
            note: 'Al usar el nombre de la clase (`String::startsWith`), el primer parámetro del `BiPredicate` actúa como `this` de `startsWith`.',
          },
          {
            id: 'mr-arity-err',
            label: '❌ fixed::startsWith en BiPredicate',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (invalid method reference)',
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
          {
            id: 'mr-null-npe',
            label: '⚠️ Receptor null en obj::metodo',
            verdict: 'RUNTIME',
            verdictLabel: 'Compila, pero lanza NullPointerException al crear ::',
            code: [
              'String s = null;',
              'Predicate<String> p = s::equals; // ⚠️ Lanza NPE aquí mismo',
            ],
            nodes: [
              { id: 'mn1', kind: 'start', title: '1. String s = null;', sub: 'Referencia nula' },
              { id: 'mn2', kind: 'action', title: '2. Evalúa s::equals', sub: 'Desreferencia s al crear', edgeLabel: 'Runtime' },
              { id: 'mn3', kind: 'error', title: '3. s es null', sub: 'No espera a p.test()', edgeLabel: 'Inmediato' },
              { id: 'mn4', kind: 'error', title: '4. NullPointerException', sub: 'Falla en la asignación', edgeLabel: 'RUNTIME' },
            ],
            note: 'En contraste, la lambda `x -> s.equals(x)` solo lanzaría `NullPointerException` cuando alguien llame a `p.test(...)`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Aridad en Method References',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'Function<String, String> f1 = String::new;',
          'Supplier<String> s1 = String::new;',
          'BiPredicate<String, String> bp = String::contains;',
          'String word = "Java17";',
          'Predicate<String> p1 = word::contains;',
          'System.out.println(f1.apply("hi") + s1.get().length());',
          'System.out.println(bp.test(word, "17") + ":" + p1.test("va"));',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Constructor String::new con 1 parámetro',
            explanation: '`Function<String, String>` espera 1 argumento `String`. `javac` selecciona el constructor `new String(String original)` automáticamente.',
            examTrap: 'Un mismo `Clase::new` puede resolver a distintos constructores sobrecargados según la interfaz funcional destino.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Constructor String::new sin parámetros',
            explanation: '`Supplier<String>` no recibe argumentos, así que `javac` selecciona el constructor sin parámetros `new String()`.',
            examTrap: 'Si la clase no tuviera constructor compatible con esa aridad, `javac` daría error.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'String::contains con BiPredicate (2 args)',
            explanation: '`contains(CharSequence)` es método de instancia con 1 parámetro. Al usarse con `String::`, el primer parámetro del `BiPredicate` es el receptor (`s1.contains(s2)`).',
            examTrap: 'Si intentaras `Predicate<String> p = String::contains;`, fallaría porque faltaría el argumento de `contains`.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Veredicto: COMPILA e imprime hi0 y true:true',
            explanation: '`word::contains` fija `word` como receptor y toma 1 argumento (`Predicate<String>`). Línea 6 imprime `hi0` y línea 7 imprime `true:true`.',
            examTrap: 'Recuerda: `obj::m` tiene 1 argumento menos que `Clase::m` porque `obj` ya ocupa el lugar de `this`.',
          },
        ],
      },
      traps: [
        '¡Ojo con instancias `null`! `String s = null; Predicate<String> p = s::equals;` lanza `NullPointerException` en el momento de **crear** la referencia `s::equals`, antes de llamar `p.test(...)`.',
        'No puedes encadenar métodos dentro de un method reference (`str.trim()::isEmpty` es ilegal; solo el receptor puede ser una expresión, nunca con `::` después de otro `::`).',
        'Si una clase tiene un método `static` y otro de instancia con el mismo nombre y firma compatible, `Clase::metodo` puede fallar por ambigüedad.',
      ],
      relatedQuestions: ['ch08-q05', 'ch08-q10'],
      references: [
        {
          label: 'JLS SE 17 §15.13 — Method Reference Expressions',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.13',
          note: 'Los 4 tipos de referencias a métodos y evaluación inmediata del receptor.',
        },
        {
          label: 'JDK 17 Javadoc — BiPredicate<T,U>',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/function/BiPredicate.html',
          note: 'Interfaz funcional de 2 argumentos usada con Tipo::metodoInstancia.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 8',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0+829-p-9781119864585',
          note: 'Sección "Using Method References".',
        },
      ],
      sandboxCode: [
        'BiPredicate<String, String> starts = String::startsWith;',
        'String prefixTarget = "OCP-Java-17";',
        'Predicate<String> startsFixed = prefixTarget::startsWith;',
        'System.out.println(starts.test("Java17", "Java") + " | " + startsFixed.test("OCP"));',
      ],
    },
  ],
};
