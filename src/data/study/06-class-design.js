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
        ],
      },
      traps: [
        'Si creas un segundo objeto `new Child()`, los bloques `static` **ya no vuelven a ejecutarse**.',
        'Un método llamado `void Child()` (con `void`) NO es un constructor; es un método normal.',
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
        subtitle: 'Compara métodos de instancia sobrescritos contra métodos static y campos ocultos.',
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
        ],
      },
      traps: [
        'Los retornos covariantes aplican solo a objetos (`Number` → `Integer`), **nunca** a primitivos (`long` → `int` no compila).',
        'Un método `private` en el padre no se hereda ni se sobrescribe; el hijo simplemente define un método nuevo independiente.',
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
        '• **Sobrecarga vs Sobrescritura:** con `A obj = new B();`, si `B` tiene una sobrecarga distinta (`m(B)` vs `m(A)`), `javac` decide la firma usando la referencia `A`.',
      tableMarkdown:
        '| Declaración | ¿Compila? | Motivo |\n' +
        '|---|---|---|\n' +
        '| `abstract final class X {}` | No | `abstract` exige herencia; `final` la prohíbe. |\n' +
        '| `abstract void m() {}` | No | Método `abstract` no lleva cuerpo `{}`. |\n' +
        '| `A c = new C();` con `c instanceof C x` | Sí | Pattern matching da acceso a métodos de `C`. |',
      diagram: {
        title: '¿Cómo separa javac compilación de ejecución en polimorfismo?',
        subtitle: 'Comprueba cómo actúa `A obj = new C();` cuando se llama un método sobrescrito.',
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
        ],
      },
      traps: [
        'Una clase `abstract` **puede** no tener ningún método `abstract`, e incluso tener constructores (llamados vía `super()` desde sus hijos).',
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
