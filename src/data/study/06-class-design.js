export default {
  topicId: 'ch06-class-design',
  title: '06. Class Design — Guía Interactiva',
  intro:
    'Comprende la herencia en Java 17 sin memorizar a ciegas: cómo encadenan `super()` y `this()`, en qué orden exacto se inicializa una clase, y la diferencia vital entre *Overriding* y *Hiding*.',
  lessons: [
    {
      id: 'constructors-initialization-order',
      shortTitle: '1. Constructores y Orden de Inicialización',
      title: 'super(), this() y Orden de Inicialización en Herencia',
      analogyTitle: 'Construir una casa de abajo hacia arriba',
      analogy:
        'Para construir el **segundo piso** (`Child`), primero tiene que estar construido el **primer piso** (`Parent`). Por eso todo constructor de `Child` llama como primerísima línea a `super(...)` (o a `this(...)` para pasar por otro constructor hermano que al final llama a `super(...)`). Y antes de amueblar los pisos, el terreno (`static` de `Parent` y `Child`) se prepara una sola vez.',
      summaryMarkdown:
        'Reglas de constructores que `javac` verifica siempre:\n' +
        '• **Primera sentencia obligatoria:** `this(...)` o `super(...)` **siempre** debe ser la primera línea del constructor (nunca después de `System.out.println`).\n' +
        '• **`super()` implícito:** si no escribes `super(...)` ni `this(...)`, `javac` inserta `super();` automáticamente. Si el padre solo tiene constructores con parámetros (sin constructor sin args), **no compila**.\n' +
        '• **Ciclo infinito:** `A() { this(1); }` y `A(int x) { this(); }` provoca error de compilación (*recursive constructor invocation*).\n' +
        '• **Orden de inicialización exacto:**\n' +
        '  1. Bloques/campos `static` de `Parent` → luego `static` de `Child` (1 sola vez).\n' +
        '  2. Bloques/campos de instancia de `Parent` → constructor de `Parent`.\n' +
        '  3. Bloques/campos de instancia de `Child` → constructor de `Child`.',
      tableMarkdown:
        '| Paso | Qué se ejecuta | Cuántas veces |\n' +
        '|---|---|---|\n' +
        '| 1 | `static` de Superclase → `static` de Subclase | 1 vez al cargar clases |\n' +
        '| 2 | Instancia de Superclase → Constructor de Superclase | Por cada `new` |\n' +
        '| 3 | Instancia de Subclase → Constructor de Subclase | Por cada `new` |',
      diagram: {
        title: 'Orden de inicialización y verificación de super()',
        subtitle: 'Observa el orden exacto de impresión al instanciar `Child` y por qué falla un `super()` ausente.',
        scenarios: [
          {
            id: 'init-order',
            label: '✅ Orden Parent -> Child',
            verdict: 'OK',
            verdictLabel: 'Orden: static P -> static C -> inst P -> ctor P -> inst C -> ctor C',
            code: [
              'class Parent { static { System.out.print("PS "); } { System.out.print("PI "); } Parent() { System.out.print("PC "); } }',
              'class Child extends Parent { static { System.out.print("CS "); } { System.out.print("CI "); } Child() { System.out.print("CC"); } }',
              '// new Child(); imprime: PS CS PI PC CI CC',
            ],
            nodes: [
              { id: 'io1', kind: 'start', title: '1. Static', sub: 'PS → CS (al cargar)' },
              { id: 'io2', kind: 'action', title: '2. Instancia Parent', sub: 'PI → PC', edgeLabel: 'super()' },
              { id: 'io3', kind: 'action', title: '3. Instancia Child', sub: 'CI → CC', edgeLabel: 'Vuelve' },
              { id: 'io4', kind: 'ok', title: '4. Resultado', sub: 'PS CS PI PC CI CC', edgeLabel: 'Salida' },
            ],
            note: 'El constructor de `Parent` siempre termina **antes** de que corran los bloques de instancia y constructor de `Child`.',
          },
          {
            id: 'missing-noarg',
            label: '❌ Padre sin constructor vacío',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (constructor Parent cannot be applied)',
            code: [
              'class Mammal { public Mammal(int age) {} }',
              'class Elephant extends Mammal { /* javac inserta super(); ❌ */ }',
            ],
            nodes: [
              { id: 'mn1', kind: 'start', title: '1. Elephant sin ctors', sub: 'javac crea Elephant()' },
              { id: 'mn2', kind: 'check', title: '2. Inserta super();', sub: 'Busca Mammal()', edgeLabel: 'Busca' },
              { id: 'mn3', kind: 'error', title: '3. No existe Mammal()', sub: 'Solo hay Mammal(int)', edgeLabel: 'Falta' },
              { id: 'mn4', kind: 'error', title: '4. Error de compilación', sub: 'cannot be applied to given types', edgeLabel: 'ERROR' },
            ],
            note: 'Si defines cualquier constructor en el padre, Java deja de crear el constructor sin argumentos por defecto.',
          },
          {
            id: 'this-not-first',
            label: '❌ this() no es primera línea',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (call to this must be first statement)',
            code: [
              'class Box {',
              '    Box() { System.out.println("init"); this(10); } // ❌',
              '    Box(int size) {}',
              '}',
            ],
            nodes: [
              { id: 'tf1', kind: 'start', title: '1. Lee Box()', sub: 'Primera línea println' },
              { id: 'tf2', kind: 'check', title: '2. Lee this(10)', sub: 'Segunda sentencia', edgeLabel: 'Valida' },
              { id: 'tf3', kind: 'error', title: '3. Posición ilegal', sub: 'Debe ser la 1ª línea', edgeLabel: 'Falla' },
              { id: 'tf4', kind: 'error', title: '4. Error de compilación', sub: 'must be first statement', edgeLabel: 'ERROR' },
            ],
            note: 'Nunca puedes tener `this(...)` y `super(...)` en el mismo constructor porque ambos exigen ser la primera sentencia.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Orden de Inicialización y Cadena super()/this()',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'class Bird {',
          '    static { System.out.print("B1 "); }',
          '    { System.out.print("B2 "); }',
          '    Bird(String s) { System.out.print("B3 "); }',
          '}',
          'class Hawk extends Bird {',
          '    static { System.out.print("H1 "); }',
          '    { System.out.print("H2 "); }',
          '    Hawk() { this(1); System.out.print("H4 "); }',
          '    Hawk(int x) { super("ok"); System.out.print("H3 "); }',
          '    public static void main(String[] args) {',
          '        new Hawk(); new Hawk(2);',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 10,
            javacStatus: 'OK',
            title: 'Compila: Hawk(int) llama explícitamente a super("ok")',
            explanation: '`Bird` no tiene constructor sin argumentos, pero `Hawk(int)` llama a `super("ok")` en la primera línea y `Hawk()` delega con `this(1)` a `Hawk(int)`. No hay ciclo ni `super()` implícito faltante.',
            examTrap: 'Si `Hawk(int)` no tuviera `super("ok")`, `javac` insertaría `super();` y fallaría porque `Bird` solo tiene `Bird(String)`.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Fase 1 (Static): B1 luego H1 (una sola vez)',
            explanation: 'Al cargar `Hawk` para ejecutar `main`, primero corre el bloque `static` de `Bird` (`B1 `) y después el `static` de `Hawk` (`H1 `).',
            examTrap: 'Los bloques `static` se ejecutan al cargar la clase, incluso antes de entrar al cuerpo de `main`.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Primer new Hawk(): inicialización de instancia Padre -> Hijo',
            explanation: '`Hawk()` llama a `this(1)` → `super("ok")`. Corre instancia de `Bird` (`B2 B3 `), luego instancia de `Hawk` (`H2 `), termina `Hawk(int)` (`H3 `) y finalmente termina `Hawk()` (`H4 `).',
            examTrap: 'El bloque de instancia `H2 ` corre **una sola vez** por objeto (justo después de `super("ok")`), NO dos veces aunque haya `this(1)` + `Hawk(int)`.',
          },
          {
            line: 12,
            javacStatus: 'OK',
            title: 'Segundo new Hawk(2): static NO se repite',
            explanation: 'En el segundo `new Hawk(2)`, los bloques `static` (`B1`, `H1`) ya no corren. Se ejecuta `B2 B3 H2 H3 `.',
            examTrap: 'Salida completa: `B1 H1 B2 B3 H2 H3 H4 B2 B3 H2 H3 `. Memoriza: static una sola vez; instancia + constructor en cada `new`.',
          },
        ],
      },
      traps: [
        'Si creas un segundo objeto `new Child()`, los bloques `static` **ya no vuelven a ejecutarse**.',
        'Un método llamado `void Child()` (con `void`) NO es un constructor; es un método normal.',
        'No puedes llamar a `this(...)` y `super(...)` en el mismo constructor, ni poner `System.out.println(...)` antes de ellos.',
      ],
      references: [
        {
          label: 'Java Language Specification SE 17 — §8.8.7 Constructor Body',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html#jls-8.8.7',
          note: 'Reglas de invocación explícita (`this(...)` / `super(...)`) e implícita de constructores.',
        },
        {
          label: 'Java Language Specification SE 17 — §12.5 Creation of New Class Instances',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-12.html#jls-12.5',
          note: 'Orden exacto de ejecución de inicializadores y constructores en la jerarquía de clases.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 6: Class Design',
          note: 'Secciones "Creating Constructors" y "Initializing Objects".',
        },
      ],
      relatedQuestions: ['ch06-q02', 'ch06-q03', 'ch06-q06', 'ch06-q09'],
      sandboxCode: [
        'class Parent {',
        '    static { System.out.print("PS "); }',
        '    { System.out.print("PI "); }',
        '    Parent() { System.out.print("PC "); }',
        '}',
        'class Child extends Parent {',
        '    static { System.out.print("CS "); }',
        '    { System.out.print("CI "); }',
        '    Child() { System.out.print("CC"); }',
        '}',
        'class Demo {',
        '    public static void main(String[] args) { new Child(); }',
        '}',
      ],
    },
    {
      id: 'overriding-vs-hiding',
      shortTitle: '2. Overriding vs Hiding',
      title: 'Overriding (Polimorfismo) vs Hiding (static y Campos)',
      analogyTitle: 'Cambiar el motor vs pintar el letrero de la puerta',
      analogy:
        'Sobrescribir un método de instancia (**Overriding**) es cambiar el motor dentro del coche: no importa qué etiqueta tenga por fuera la variable (`Parent p = new Child()`), al acelerar suena el motor del `Child`. En cambio, ocultar un método `static` o un campo (**Hiding**) es solo un letrero pintado en el tipo de la referencia: si la variable es tipo `Parent`, Java lee el letrero de `Parent`.',
      summaryMarkdown:
        'Las 4 reglas de oro para un **Overriding** válido:\n' +
        '1. **Misma firma** (nombre + parámetros).\n' +
        '2. **Visibilidad igual o más amplia** (`protected` → `public` válido; `public` → `protected` error).\n' +
        '3. **Retorno covariante:** mismo tipo o un **subtipo** (ej. `Number` → `Integer` válido; `Integer` → `Number` error; primitivos deben ser idénticos).\n' +
        '4. **Excepciones checked:** no puede lanzar excepciones checked nuevas o más amplias (sí puede lanzar menos o ninguna, o `RuntimeException`).\n' +
        '• **Hiding (`static` y atributos):** ambos deben ser `static` (no puedes mezclar `static` y no-`static`). La versión ejecutada depende del **tipo de referencia**, no del objeto real.',
      tableMarkdown:
        '| Elemento | ¿Polimórfico (usa objeto real)? | ¿Usa tipo de referencia? |\n' +
        '|---|---|---|\n' +
        '| Método de instancia (Overriding) | Sí | No |\n' +
        '| Método `static` (Hiding) | No | Sí |\n' +
        '| Campo / atributo (Hiding) | No | Sí |\n' +
        '| Método `private` o `final` | No (no se sobrescribe) | Sí |',
      diagram: {
        title: 'Referencia Parent p = new Child(): ¿qué versión se ejecuta?',
        subtitle: 'Compara métodos de instancia sobrescritos contra métodos static, campos ocultos y errores de overriding.',
        scenarios: [
          {
            id: 'override-vs-hide',
            label: '✅ Instancia vs static/campo',
            verdict: 'OK',
            verdictLabel: 'Método instancia -> Child | static/campo -> Parent',
            code: [
              'class Parent { int x = 1; static void s() { System.out.print("PS "); } void m() { System.out.print("PM "); } }',
              'class Child extends Parent { int x = 2; static void s() { System.out.print("CS "); } void m() { System.out.print("CM "); } }',
              'Parent p = new Child(); // p.m()="CM", p.s()="PS", p.x=1',
            ],
            nodes: [
              { id: 'oh1', kind: 'start', title: '1. Parent p = new Child()', sub: 'Ref=Parent, Obj=Child' },
              { id: 'oh2', kind: 'ok', title: '2. p.m() (instancia)', sub: 'Despacho dinámico → CM', edgeLabel: 'Objeto' },
              { id: 'oh3', kind: 'check', title: '3. p.s() (static)', sub: 'Hiding → PS', edgeLabel: 'Ref' },
              { id: 'oh4', kind: 'check', title: '4. p.x (campo)', sub: 'Hiding → 1', edgeLabel: 'Ref' },
            ],
            note: 'Solo los métodos de instancia no-private participan en el polimorfismo en tiempo de ejecución.',
          },
          {
            id: 'bad-override',
            label: '❌ Checked exception más amplia',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (overridden method does not throw Exception)',
            code: [
              'class Base { void read() throws java.io.IOException {} }',
              'class Sub extends Base { void read() throws Exception {} } // ❌',
            ],
            nodes: [
              { id: 'bo1', kind: 'start', title: '1. Base.read()', sub: 'throws IOException' },
              { id: 'bo2', kind: 'check', title: '2. Sub.read()', sub: 'throws Exception', edgeLabel: 'Compara' },
              { id: 'bo3', kind: 'error', title: '3. Exception > IOException', sub: 'Más amplia que el padre', edgeLabel: 'Viola' },
              { id: 'bo4', kind: 'error', title: '4. Error de compilación', sub: 'overridden does not throw', edgeLabel: 'ERROR' },
            ],
            note: 'En el hijo puedes lanzar `FileNotFoundException` (subclase de `IOException`) o ninguna excepción, pero nunca `Exception`.',
          },
          {
            id: 'covariant-err',
            label: '❌ Retorno no covariante',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (incompatible return type)',
            code: [
              'class A { Integer get() { return 1; } }',
              'class B extends A { Number get() { return 1; } } // ❌',
            ],
            nodes: [
              { id: 'cv1', kind: 'start', title: '1. A.get() -> Integer', sub: 'Retorno en padre' },
              { id: 'cv2', kind: 'check', title: '2. B.get() -> Number', sub: '¿Number es subtipo?', edgeLabel: 'Valida' },
              { id: 'cv3', kind: 'error', title: '3. Number es supertipo', sub: 'Covarianza al revés', edgeLabel: 'Falla' },
              { id: 'cv4', kind: 'error', title: '4. Error de compilación', sub: 'attempting to use incompatible', edgeLabel: 'ERROR' },
            ],
            note: 'El hijo puede prometer un tipo **más específico** (`Number` → `Integer`), nunca uno más general (`Integer` → `Number`).',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Overriding, Hiding y Regla de static',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'class Canine {',
          '    int legs = 4;',
          '    static String kind() { return "Canine"; }',
          '    Number speed() { return 10; }',
          '}',
          'class Wolf extends Canine {',
          '    int legs = 5;',
          '    static String kind() { return "Wolf"; }',
          '    Integer speed() { return 20; }',
          '    public static void main(String[] args) {',
          '        Canine c = new Wolf();',
          '        System.out.println(c.legs + " " + c.kind() + " " + c.speed());',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 8,
            javacStatus: 'OK',
            title: 'Hiding válido de método static',
            explanation: 'Tanto `Canine.kind()` como `Wolf.kind()` son `static` con la misma firma. Es *method hiding*, no *overriding*.',
            examTrap: 'Si uno fuera `static` y el otro de instancia, `javac` daría error inmediato (`overriding method is static` o `overridden method is static`).',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Overriding válido con retorno covariante',
            explanation: '`Wolf.speed()` devuelve `Integer`, que es subclase de `Number` (retorno de `Canine.speed()`). La visibilidad también es igual (package-private).',
            examTrap: 'Si `Canine.speed()` devolviera `double` y `Wolf.speed()` devolviera `int`, NO compilaría: la covarianza no aplica a primitivos.',
          },
          {
            line: 11,
            javacStatus: 'OK',
            title: 'Referencia Canine apuntando a objeto Wolf',
            explanation: 'El tipo de referencia en compilación es `Canine` y el objeto real en Heap en tiempo de ejecución es `Wolf`.',
            examTrap: 'Usa esta distinción (Referencia vs Objeto) para resolver `c.legs`, `c.kind()` y `c.speed()`.',
          },
          {
            line: 12,
            javacStatus: 'OK',
            title: 'Veredicto final: Compila e imprime "4 Canine 20"',
            explanation: '`c.legs` (`4`) y `c.kind()` (`"Canine"`) usan el **tipo de referencia** (`Canine`) por ser campo y método `static` (hiding). `c.speed()` (`20`) usa el **objeto real** (`Wolf`) por ser método de instancia (overriding).',
            examTrap: 'En `static` y campos gana la izquierda del `=`; en métodos de instancia no-`private` gana la derecha (`new ...`).',
          },
        ],
      },
      traps: [
        'Los retornos covariantes aplican solo a objetos (`Number` → `Integer`), **nunca** a primitivos (`long` → `int` no compila).',
        'Un método `private` en el padre no se hereda ni se sobrescribe; el hijo simplemente define un método nuevo independiente.',
        'Mezclar `static` en el padre con no-`static` en el hijo (o viceversa) en un método con la misma firma siempre provoca error de compilación.',
      ],
      references: [
        {
          label: 'Java Language Specification SE 17 — §8.4.8 Inheritance, Overriding, and Hiding',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html#jls-8.4.8',
          note: 'Reglas de firma, visibilidad, retorno covariante, excepciones `throws` y ocultamiento de `static`.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 6: Class Design',
          note: 'Sección "Inheriting Members" (Overriding a Method vs Hiding Static Methods and Variables).',
        },
      ],
      relatedQuestions: ['ch06-q01', 'ch06-q04', 'ch06-q07', 'ch06-q08'],
      sandboxCode: [
        'class Parent {',
        '    int val = 10;',
        '    static void st() { System.out.print("P-static "); }',
        '    void inst() { System.out.print("P-inst "); }',
        '}',
        'class Child extends Parent {',
        '    int val = 20;',
        '    static void st() { System.out.print("C-static "); }',
        '    void inst() { System.out.print("C-inst "); }',
        '}',
        'class Demo {',
        '    public static void main(String[] args) {',
        '        Parent p = new Child();',
        '        p.inst(); p.st(); System.out.println("val=" + p.val);',
        '    }',
        '}',
      ],
    },
    {
      id: 'abstract-final-polymorphism',
      shortTitle: '3. Abstract, Final y Polimorfismo',
      title: 'Clases Abstract, Final y Polimorfismo (Compilación vs Ejecución)',
      analogyTitle: 'El control remoto universal vs el televisor real',
      analogy:
        'El **tipo de la referencia** (izquierda del `=`) es como el control remoto: decide **qué botones puedes presionar** en tiempo de compilación. El **objeto real** (`new ...()` a la derecha) es el televisor real: decide **qué ocurre en pantalla** cuando presionas un botón que sí existe en el control.',
      summaryMarkdown:
        'Reglas clave:\n' +
        '• **Clases `abstract` y `final`:** una clase `abstract` **no** puede instanciarse directamente con `new` y **no** puede combinarse con `final` (`final abstract class` es contradictorio y no compila). La primera subclase **concreta** debe implementar todos los métodos `abstract`.\n' +
        '• **Polimorfismo en compilación:** `javac` revisa que el método exista en el **tipo declarado** de la referencia (`A obj = new C();` → solo ve métodos de `A`, no de `C`).\n' +
        '• **Casting y `ClassCastException`:** hacer cast a un tipo no relacionado en la jerarquía da error de compilación; hacer cast a una subclase válida en compilación pero incompatible en runtime lanza `ClassCastException`.',
      tableMarkdown:
        '| Declaración | ¿Compila? | Motivo |\n' +
        '|---|---|---|\n' +
        '| `abstract final class X {}` | No | `abstract` exige herencia; `final` la prohíbe. |\n' +
        '| `abstract void m() {}` | No | Método `abstract` no lleva cuerpo `{}`. |\n' +
        '| `A c = new C();` con `c instanceof C x` | Sí | Pattern matching da acceso a métodos de `C`. |',
      diagram: {
        title: '¿Cómo separa javac compilación de ejecución en polimorfismo?',
        subtitle: 'Comprueba cómo actúa `A obj = new C();`, por qué falla `final abstract` y cuándo ocurre `ClassCastException`.',
        scenarios: [
          {
            id: 'poly-dispatch',
            label: '✅ Despacho dinámico',
            verdict: 'OK',
            verdictLabel: 'Compila por A; ejecuta versión de C',
            code: [
              'class A { void m() { System.out.println("mA"); } }',
              'class B extends A { void m() { System.out.println("mB"); } }',
              'class C extends B { void m() { System.out.println("mC"); } }',
              'A obj = new C(); obj.m(); // imprime mC',
            ],
            nodes: [
              { id: 'pd1', kind: 'start', title: '1. A obj = new C()', sub: 'Compilación ve tipo A' },
              { id: 'pd2', kind: 'ok', title: '2. ¿Tiene A un m()?', sub: 'Sí → Compila', edgeLabel: 'javac' },
              { id: 'pd3', kind: 'action', title: '3. Runtime ve new C()', sub: 'Busca m() en C', edgeLabel: 'JVM' },
              { id: 'pd4', kind: 'ok', title: '4. Ejecuta C.m()', sub: 'Imprime "mC"', edgeLabel: 'Salida' },
            ],
            note: 'En compilación solo importa que `A` tenga `m()`. En ejecución la JVM invoca la implementación más específica (`C`).',
          },
          {
            id: 'abstract-final',
            label: '❌ final abstract class',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (illegal combination of modifiers)',
            code: [
              'final abstract class Ghost { // ❌ Contradictorio',
              '    abstract void boo();',
              '}',
            ],
            nodes: [
              { id: 'af1', kind: 'start', title: '1. Lee modificadores', sub: 'final + abstract' },
              { id: 'af2', kind: 'check', title: '2. Valida compatibilidad', sub: 'final prohíbe extends', edgeLabel: 'Choca' },
              { id: 'af3', kind: 'error', title: '3. Imposible subclasear', sub: 'abstract exige subclase', edgeLabel: 'Inviable' },
              { id: 'af4', kind: 'error', title: '4. Error de compilación', sub: 'illegal combination of modifiers', edgeLabel: 'ERROR' },
            ],
            note: 'Tampoco puedes marcar un método como `abstract final` ni `abstract static` ni `abstract private`.',
          },
          {
            id: 'cast-runtime-trap',
            label: '⚠️ ClassCastException en runtime',
            verdict: 'OK',
            verdictLabel: 'Compila por herencia, falla en runtime con ClassCastException',
            code: [
              'class Animal {}',
              'class Dog extends Animal {}',
              'class Cat extends Animal {}',
              'Animal a = new Dog(); Cat c = (Cat) a; // Compila, falla en runtime',
            ],
            nodes: [
              { id: 'cc1', kind: 'start', title: '1. Animal a = new Dog()', sub: 'Ref Animal, Obj Dog' },
              { id: 'cc2', kind: 'check', title: '2. Cast (Cat) a', sub: 'Cat extiende Animal', edgeLabel: 'javac OK' },
              { id: 'cc3', kind: 'error', title: '3. Verifica objeto real', sub: 'Dog no es un Cat', edgeLabel: 'Falla' },
              { id: 'cc4', kind: 'error', title: '4. ClassCastException', sub: 'Falla en tiempo de ejecución', edgeLabel: 'RUNTIME' },
            ],
            note: '`javac` permite el cast porque `Cat` es subclase de `Animal`, pero en runtime el objeto real es `Dog` y lanza `ClassCastException`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Abstract, Referencia vs Objeto y Casting',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'abstract class Machine { abstract String start(); }',
          'class Printer extends Machine {',
          '    String start() { return "Printing"; }',
          '    void ink() { System.out.println("Ink OK"); }',
          '}',
          'class Scanner extends Machine { String start() { return "Scanning"; } }',
          'class Test {',
          '    public static void main(String[] args) {',
          '        Machine m = new Printer();',
          '        System.out.println(m.start());',
          '        m.ink();',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Subclase concreta implementa método abstract',
            explanation: '`Printer` y `Scanner` heredan de `Machine` e implementan `start()` con firma y retorno idénticos. Ambas clases concretas compilan.',
            examTrap: 'Si `Printer` no implementara `start()`, tendría que declararse `abstract class Printer` o daría error de compilación.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Polimorfismo válido: referencia Machine, objeto Printer',
            explanation: 'Aunque no puedes hacer `new Machine()` por ser `abstract`, sí puedes declarar variables de tipo `Machine` apuntando a un hijo concreto (`new Printer()`).',
            examTrap: 'En `Machine m`, el "control remoto" en compilación solo tiene los botones definidos en `Machine` (y `Object`).',
          },
          {
            line: 10,
            javacStatus: 'OK',
            title: 'm.start() compila y ejecutaría "Printing"',
            explanation: '`Machine` declara `start()`, por lo que `javac` lo aprueba y en runtime se ejecutaría `Printer.start()`.',
            examTrap: 'Sin embargo, `javac` sigue revisando todo el archivo antes de ejecutar nada.',
          },
          {
            line: 11,
            javacStatus: 'ERROR',
            title: 'Error de javac: cannot find symbol method ink() on Machine',
            explanation: 'Aunque el objeto real es `Printer`, la referencia `m` es de tipo `Machine`, y `Machine` no declara `ink()`. `javac` rechaza `m.ink()`.',
            examTrap: 'Veredicto: **NO compila en la línea 11**. Para llamar a `ink()` necesitarías `if (m instanceof Printer p) p.ink();`.',
          },
        ],
      },
      traps: [
        'Una clase `abstract` **puede** no tener ningún método `abstract`, e incluso tener constructores (llamados vía `super()` desde sus hijos).',
        'Los métodos `abstract` no pueden ser `final`, `static` ni `private`.',
        'Hacer cast entre dos clases sin relación de herencia (`String s = (String) new Integer(1);`) es error de **compilación**, no `ClassCastException`.',
      ],
      references: [
        {
          label: 'Java Language Specification SE 17 — §8.1.1.1 abstract Classes',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html#jls-8.1.1.1',
          note: 'Definición de clases abstractas, incompatibilidad con `final` y requisitos de subclases concretas.',
        },
        {
          label: 'Java Language Specification SE 17 — §5.5 Casting Contexts',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-5.html#jls-5.5',
          note: 'Cuándo un cast falla en compilación frente a cuándo lanza `ClassCastException` en runtime.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 6: Class Design',
          note: 'Secciones "Creating Abstract Classes" y "Understanding Polymorphism" (Reference vs Object Type).',
        },
      ],
      relatedQuestions: ['ch06-q05', 'ocp17-q12', 'ocp17-q35'],
      sandboxCode: [
        'abstract class Shape { abstract String draw(); }',
        'class Circle extends Shape { String draw() { return "O"; } }',
        'class Demo {',
        '    public static void main(String[] args) {',
        '        Shape s = new Circle();',
        '        System.out.println("Draw: " + s.draw());',
        '    }',
        '}',
      ],
    },
  ],
};
