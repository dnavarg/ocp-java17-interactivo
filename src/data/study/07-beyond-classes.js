export default {
  topicId: 'ch07-beyond-classes',
  title: '07. Beyond Classes — Guía Interactiva',
  intro:
    'Explora las herramientas modernas de modelado en Java 17: interfaces (`default`/`static`/`private`), `enum`, clases e interfaces `sealed`, `record` con constructor compacto, clases anidadas y casts polimórficos.',
  lessons: [
    {
      id: 'interfaces-casting',
      shortTitle: '1. Interfaces y Casting',
      title: 'Interfaces (default, static, private), Conflictos y Casting',
      analogyTitle: 'El contrato de enchufes y dos manuales contradictorios',
      analogy:
        'Una interfaz es un **contrato de enchufes**: promete qué botones existen. Si dos interfaces que implementas traen un botón `default` con el **mismo nombre**, Java no adivina cuál usar y te obliga a escribir tu propia versión en la clase. Los métodos `static` de una interfaz pertenecen solo al contrato (`IFace.m3()`), nunca se heredan a la clase ni a las variables.',
      summaryMarkdown:
        'Reglas clave de interfaces y casts en Java 17:\n' +
        '• **Implícitos en interfaz:** las constantes son `public static final` (deben inicializarse); los métodos sin cuerpo son `public abstract`.\n' +
        '• **Métodos `static` en interfaz:** solo se llaman usando el **nombre de la interfaz** (`IFace.m3()`), jamás con `new MyC().m3()` ni `myObj.m3()`.\n' +
        '• **Métodos `private` / `private static`:** sirven para reutilizar lógica interna dentro de la misma interfaz (`private` desde `default` u otro `private`; `private static` desde cualquier método de la interfaz).\n' +
        '• **Conflicto `default`:** si una clase implementa dos interfaces con el mismo método `default`, la clase **debe sobrescribirlo** para resolver la ambigüedad (pudiendo delegar con `A.super.m()`).\n' +
        '• **Casting:** `javac` permite casts entre una clase **no-`final`** y una interfaz (por si una subclase la implementa), pero en runtime lanza `ClassCastException` si el objeto real no la implementa.',
      tableMarkdown:
        '| Tipo de método en Interfaz | ¿Cómo se llama? | ¿Se hereda? |\n' +
        '|---|---|---|\n' +
        '| `abstract` (sin cuerpo) | En instancia tras implementar | Sí |\n' +
        '| `default` | En instancia (`obj.m2()`) | Sí (sobrescribible) |\n' +
        '| `static` | Solo `NombreInterfaz.m3()` | **No** |\n' +
        '| `private` / `private static` | Solo dentro de la misma interfaz | **No** |',
      diagram: {
        title: 'Llamadas en interfaces, conflictos default y casting',
        subtitle: 'Observa qué acepta `javac`, qué exige desambiguar y cuándo falla en runtime.',
        scenarios: [
          {
            id: 'iface-calls',
            label: '✅ default vs static en interfaz',
            verdict: 'OK',
            verdictLabel: 'new MyC().m2() y IFace.m3() válidos',
            code: [
              'interface IFace {',
              '    default void m2() { System.out.println("m2"); }',
              '    static void m3()  { System.out.println("m3"); }',
              '}',
              'class MyC implements IFace {}',
              '// new MyC().m2(); ✅   IFace.m3(); ✅   new MyC().m3(); ❌',
            ],
            nodes: [
              { id: 'ic1', kind: 'start', title: '1. new MyC().m2()', sub: 'm2 es default' },
              { id: 'ic2', kind: 'ok', title: '2. Heredado en MyC', sub: 'Compila y ejecuta', edgeLabel: 'OK' },
              { id: 'ic3', kind: 'ok', title: '3. IFace.m3()', sub: 'static vía interfaz', edgeLabel: 'OK' },
              { id: 'ic4', kind: 'error', title: '4. myC.m3() falla', sub: 'static no se hereda', edgeLabel: 'Prohibido' },
            ],
            note: 'Recuerda siempre esta regla de examen: un método `static` en una interfaz **nunca** puede invocarse desde una variable ni desde el nombre de la clase implementadora.',
          },
          {
            id: 'default-conflict',
            label: '❌ Conflicto de 2 default',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (inherits unrelated defaults)',
            code: [
              'interface A { default int get() { return 1; } }',
              'interface B { default int get() { return 2; } }',
              'class C implements A, B {} // ❌ Ambiguo',
            ],
            nodes: [
              { id: 'dc1', kind: 'start', title: '1. C implements A, B', sub: 'Ambas tienen get()' },
              { id: 'dc2', kind: 'check', title: '2. ¿C sobrescribe get()?', sub: 'No lo definió', edgeLabel: 'Revisa' },
              { id: 'dc3', kind: 'error', title: '3. Ambigüedad', sub: '¿A.get() o B.get()?', edgeLabel: 'Choca' },
              { id: 'dc4', kind: 'error', title: '4. Error de compilación', sub: 'inherits unrelated defaults', edgeLabel: 'ERROR' },
            ],
            note: 'Para resolverlo en `C`, sobrescribe `public int get()` y si quieres elige una con `A.super.get()`.',
          },
          {
            id: 'cast-runtime-trap',
            label: '⚠️ Cast clase no-final a interfaz',
            verdict: 'RUNTIME',
            verdictLabel: 'Compila, pero lanza ClassCastException en runtime',
            code: [
              'class Wolf {}',
              'interface Canine {}',
              'Wolf w = new Wolf();',
              'Canine c = (Canine) w; // ✅ Compila, ⚠️ ClassCastException',
            ],
            nodes: [
              { id: 'cr1', kind: 'start', title: '1. (Canine) w', sub: 'Wolf no es final' },
              { id: 'cr2', kind: 'check', title: '2. javac permite cast', sub: 'Una subclase podría heredarla', edgeLabel: 'Compila' },
              { id: 'cr3', kind: 'action', title: '3. JVM revisa objeto', sub: 'Objeto real es Wolf', edgeLabel: 'Runtime' },
              { id: 'cr4', kind: 'error', title: '4. ClassCastException', sub: 'Wolf no implementa Canine', edgeLabel: 'Falla' },
            ],
            note: 'Si `Wolf` fuera `final class Wolf {}`, entonces `javac` sabría que ninguna subclase puede implementar `Canine` y rechazaría el cast en compilación.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Interfaces, default y static',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'interface Left { default int id() { return 1; } static void ping() {} }',
          'interface Right { default int id() { return 2; } }',
          'class Both implements Left, Right {',
          '    public int id() { return Right.super.id(); }',
          '}',
          'public class Test {',
          '    public static void main(String[] args) {',
          '        Left ref = new Both();',
          '        System.out.println(ref.id());',
          '        ref.ping();',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Interfaz Left con default y static',
            explanation: '`Left` declara `default int id()` (implícitamente `public`) y `static void ping()` (implícitamente `public static`). Ambas declaraciones son válidas.',
            examTrap: 'Los métodos `static` de una interfaz nunca son heredados por las clases ni por subinterfaces.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Conflicto de default detectado en Both',
            explanation: '`Both` implementa `Left` y `Right`, ambas con `default int id()`. `javac` exige que `Both` sobrescriba `id()` para resolver el conflicto.',
            examTrap: 'Si `Both` no declarara `public int id()`, `javac` fallaría con `class Both inherits unrelated defaults for id() from types Left and Right`.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Desambiguación con Right.super.id()',
            explanation: '`Both` sobrescribe `public int id()` y usa la sintaxis `Interfaz.super.metodo()` para invocar explícitamente la implementación `default` de `Right` (retorna `2`).',
            examTrap: 'Escribir `super.id()` sin el prefijo `Right.` no compila porque `Object` no tiene `id()`.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Polimorfismo válido en ref.id()',
            explanation: '`ref` es de tipo `Left` apuntando a `new Both()`. Tanto `javac` como la JVM resuelven `ref.id()` dinámicamente al método de `Both`, que devuelve `2`.',
            examTrap: 'Aunque el tipo de referencia sea `Left`, la implementación ejecutada es la de `Both` (`Right.super.id()`).',
          },
          {
            line: 10,
            javacStatus: 'ERROR',
            title: 'Veredicto: ERROR de compilación en ref.ping()',
            explanation: '`ping()` es `static` en la interfaz `Left`. Java prohíbe llamar métodos `static` de una interfaz usando una variable de instancia (`ref.ping()`). Solo compila `Left.ping()`.',
            examTrap: 'A diferencia de las clases (donde `obj.staticMethod()` compila aunque sea mala práctica), en interfaces `ref.staticMethod()` es SIEMPRE error de compilación.',
          },
        ],
      },
      traps: [
        'Si una clase es `final`, `javac` **sí** rechaza en compilación un cast a una interfaz que esa clase no implementa (`incompatible types`).',
        'En una interfaz, olvidar `public` al sobrescribir un método `abstract` o `default` en la clase implementadora causa error de compilación (*attempting to assign weaker access privileges*).',
        'Un método `static` de interfaz jamás puede llamarse con `NombreClase.metodo()` ni con `instancia.metodo()`, únicamente con `NombreInterfaz.metodo()`.',
      ],
      relatedQuestions: ['ch07-q04', 'ch07-q06', 'ocp17-q36'],
      references: [
        {
          label: 'JLS SE 17 §9.4 — Interface Method Declarations',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-9.html#jls-9.4',
          note: 'Reglas oficiales de métodos abstract, default, static y private en interfaces.',
        },
        {
          label: 'JLS SE 17 §5.5 — Casting Contexts',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-5.html#jls-5.5',
          note: 'Cuándo javac permite o rechaza casts entre clases e interfaces.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 7',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0+829-p-9781119864585',
          note: 'Sección "Implementing Interfaces" y "Polymorphism and Casting".',
        },
      ],
      sandboxCode: [
        'interface A { default String hi() { return "A"; } static String info() { return "static-A"; } }',
        'interface B { default String hi() { return "B"; } }',
        'class C implements A, B {',
        '    public String hi() { return A.super.hi() + "+" + B.super.hi(); }',
        '}',
        'class Demo {',
        '    public static void main(String[] args) {',
        '        System.out.println(new C().hi() + " | " + A.info());',
        '    }',
        '}',
      ],
    },
    {
      id: 'sealed-and-enums',
      shortTitle: '2. Sealed Classes y Enums',
      title: 'Clases/Interfaces Sealed (permits) y Enumeraciones (enum)',
      analogyTitle: 'La lista VIP de invitados',
      analogy:
        'Una clase o interfaz `sealed` es una fiesta con **lista VIP (`permits`)**: solo los hijos anotados en la lista pueden heredar de ella, y deben vivir en el mismo paquete (o módulo). Además, cada invitado VIP debe declarar qué hace con su propia puerta: la cierra con llave (`final`), la abre a todo el mundo (`non-sealed`) o hace su propia mini-lista VIP (`sealed`).',
      summaryMarkdown:
        'Reglas estrictas de `sealed` y `enum` en Java 17:\n' +
        '• **Subclases obligatorias de `sealed`:** toda subclase directa listada en `permits` **debe** declarar exactamente uno de estos modificadores: `final`, `sealed` o `non-sealed`.\n' +
        '• **Mismo paquete o módulo:** si no usas módulos, el padre `sealed` y todas las subclases permitidas deben estar en el **mismo paquete**.\n' +
        '• **Interfaces y `record` con `sealed`:** una sub-interfaz no puede ser `final`, así que debe ser `sealed` o `non-sealed`. Un `record` es implícitamente `final`, por lo que puede implementar una interfaz `sealed` directamente.\n' +
        '• **Enums:** sus constructores son implícitamente **`private`** (`public` o `protected` no compila), el constructor se ejecuta **una vez por cada constante** al cargar el enum, `ordinal()` empieza en `0`, y si el enum tiene un método `abstract`, **todas** sus constantes deben implementarlo.',
      tableMarkdown:
        '| Tipo hijo de `sealed` | Modificadores permitidos |\n' +
        '|---|---|\n' +
        '| `class` | `final`, `sealed` o `non-sealed` |\n' +
        '| `interface` | `sealed` o `non-sealed` (`final` prohibido) |\n' +
        '| `record` | Implícitamente `final` (no necesita escribirlo) |',
      diagram: {
        title: 'Validación de jerarquías sealed y constructores enum',
        subtitle: 'Comprueba los modificadores exigidos en `sealed` y las reglas de `enum`.',
        scenarios: [
          {
            id: 'sealed-ok',
            label: '✅ Jerarquía sealed válida',
            verdict: 'OK',
            verdictLabel: 'javac: COMPILA',
            code: [
              'sealed interface SInt permits Story, Art {}',
              'non-sealed interface Story extends SInt {}',
              'final class Art implements SInt {}',
            ],
            nodes: [
              { id: 'se1', kind: 'start', title: '1. sealed SInt', sub: 'permits Story, Art' },
              { id: 'se2', kind: 'ok', title: '2. Story (interface)', sub: 'Es non-sealed', edgeLabel: 'OK' },
              { id: 'se3', kind: 'ok', title: '3. Art (class)', sub: 'Es final', edgeLabel: 'OK' },
              { id: 'se4', kind: 'ok', title: '4. Mismo paquete', sub: 'Jerarquía cerrada válida', edgeLabel: 'COMPILA' },
            ],
            note: 'Si todos los hijos están en el **mismo archivo `.java`** (o anidados dentro del padre), puedes omitir `permits` y `javac` lo infiere.',
          },
          {
            id: 'sealed-err',
            label: '❌ Hijo sin modificador',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (sealed, non-sealed or final modifiers expected)',
            code: [
              'sealed class Shape permits Triangle {}',
              'class Triangle extends Shape {} // ❌ Falta final/sealed/non-sealed',
            ],
            nodes: [
              { id: 'sr1', kind: 'start', title: '1. Triangle extends Shape', sub: 'Shape es sealed' },
              { id: 'sr2', kind: 'check', title: '2. Revisa modificador', sub: '¿final/sealed/non-sealed?', edgeLabel: 'Busca' },
              { id: 'sr3', kind: 'error', title: '3. No tiene ninguno', sub: 'Clase abierta ilegal', edgeLabel: 'Falta' },
              { id: 'sr4', kind: 'error', title: '4. Error de compilación', sub: 'modifiers expected', edgeLabel: 'ERROR' },
            ],
            note: 'El error de `javac` dice literalmente: `sealed, non-sealed or final modifiers expected`.',
          },
          {
            id: 'enum-ctor-trap',
            label: '❌ Constructor public en enum',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (modifier public not allowed here)',
            code: [
              'enum Size {',
              '    S(1), M(2);',
              '    public Size(int v) {} // ❌ Solo private permitido',
              '}',
            ],
            nodes: [
              { id: 'ec1', kind: 'start', title: '1. enum Size', sub: 'Tiene constructor' },
              { id: 'ec2', kind: 'check', title: '2. Revisa visibilidad', sub: 'Declara public Size(int)', edgeLabel: 'Verifica' },
              { id: 'ec3', kind: 'error', title: '3. public prohibido', sub: 'Solo private o sin modif.', edgeLabel: 'Ilegal' },
              { id: 'ec4', kind: 'error', title: '4. Error de compilación', sub: 'modifier public not allowed', edgeLabel: 'ERROR' },
            ],
            note: 'Si omites el modificador en el constructor de un `enum`, `javac` inserta `private` automáticamente.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Sealed + Enum en acción',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 y luego traza su ejecución:',
        code: [
          'sealed interface Expr permits Num, Add {}',
          'record Num(int val) implements Expr {}',
          'non-sealed class Add implements Expr { int a = 2, b = 3; }',
          'enum Op {',
          '    PLUS { int apply(int x, int y) { return x + y; } };',
          '    abstract int apply(int x, int y);',
          '}',
          'public class Eval {',
          '    public static void main(String[] args) {',
          '        Expr e = new Num(5);',
          '        System.out.println(Op.PLUS.ordinal() + ":" + Op.PLUS.apply(2, 3));',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Interfaz sealed Expr con permits',
            explanation: '`Expr` declara `sealed` y permite exactamente `Num` y `Add`, ambos en el mismo paquete/archivo.',
            examTrap: 'Si `Num` o `Add` estuvieran en otro paquete (sin módulos), `javac` rechazaría la cláusula `permits`.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Record implementa interfaz sealed',
            explanation: '`Num` es un `record`, que es implícitamente `final` en Java 17. Por eso cumple el requisito de `sealed` sin escribir `final`.',
            examTrap: 'Un `record` no puede extender una `sealed class` (los records ya extienden `java.lang.Record`), pero sí puede implementar una `sealed interface`.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Subclase non-sealed abre la jerarquía',
            explanation: '`Add` se declara `non-sealed`, permitiendo que otras clases hereden de `Add` libremente.',
            examTrap: 'Recuerda: la palabra clave lleva guion (`non-sealed`), no `nonsealed`.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Enum con método abstracto implementado',
            explanation: '`Op` define `abstract int apply(int, int)` y su única constante `PLUS` lo sobrescribe correctamente. El `;` tras `PLUS { ... };` es obligatorio cuando hay miembros debajo.',
            examTrap: 'Si agregas otra constante `MINUS` sin cuerpo `{ ... }`, `javac` falla porque toda constante debe implementar el método `abstract`.',
          },
          {
            line: 10,
            javacStatus: 'OK',
            title: 'Ejecución: instancia Num(5)',
            explanation: 'En runtime, `e` guarda una instancia de `Num` referenciada como `Expr`.',
            examTrap: 'Polimorfismo normal: una variable de tipo `sealed interface` puede apuntar a cualquiera de sus tipos permitidos.',
          },
          {
            line: 11,
            javacStatus: 'OK',
            title: 'Veredicto: COMPILA y imprime 0:5',
            explanation: '`Op.PLUS.ordinal()` es `0` (la primera constante tiene índice 0) y `Op.PLUS.apply(2, 3)` ejecuta el cuerpo de `PLUS`, retornando `5`. Salida: `0:5`.',
            examTrap: 'No confundas `ordinal()` (empieza en `0`) con `1`. Además, el constructor de un `enum` se ejecuta solo una vez por constante al inicializar la clase.',
          },
        ],
      },
      traps: [
        'Un `enum` no puede extender ninguna clase (ya extiende `java.lang.Enum`), ni ser `abstract` explícitamente, aunque sí puede implementar interfaces y contener métodos `abstract`.',
        '`Enum.values()` devuelve un array nuevo en orden de declaración (`ordinal()` `0, 1, 2...`), y `Enum.valueOf("NOMBRE")` distingue mayúsculas/minúsculas (`IllegalArgumentException` si no coincide).',
        'En `sealed class`, si las subclases están en el mismo archivo `.java`, `permits` es opcional; pero cada subclase directa sigue obligada a ser `final`, `sealed` o `non-sealed`.',
      ],
      relatedQuestions: ['ch07-q02', 'ocp17-q07', 'ocp17-q11', 'ocp17-q37'],
      references: [
        {
          label: 'OpenJDK JEP 409 — Sealed Classes (Java 17)',
          url: 'https://openjdk.org/jeps/409',
          note: 'Especificación oficial de sealed, permits y modificadores obligatorios en Java 17.',
        },
        {
          label: 'JLS SE 17 §8.9 — Enum Classes',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html#jls-8.9',
          note: 'Reglas de constructores privados, ordinal() y cuerpos de constantes enum.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 7',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0+829-p-9781119864585',
          note: 'Secciones "Working with Enums" y "Sealing Classes".',
        },
      ],
      sandboxCode: [
        'enum Weather {',
        '    SUNNY, CLOUDY { public String tip() { return "Paraguas"; } };',
        '    public String tip() { return "Gafas"; }',
        '}',
        'sealed interface Shape permits Circle {}',
        'final class Circle implements Shape {}',
        'class Demo {',
        '    public static void main(String[] args) {',
        '        System.out.println(Weather.CLOUDY.ordinal() + " " + Weather.CLOUDY.tip());',
        '    }',
        '}',
      ],
    },
    {
      id: 'records-and-nested',
      shortTitle: '3. Records y Clases Anidadas',
      title: 'Records (Compact Constructor) y Clases Anidadas (effectively final)',
      analogyTitle: 'La cápsula sellada con control de calidad en la entrada',
      analogy:
        'Un `record` es una **cápsula transparente e inmutable**: guarda los datos en campos `private final`, genera getters (`p.id()`, sin `get`), `equals`, `hashCode` y `toString` gratis. Su **constructor compacto** `public Packet { ... }` es un guardia en la puerta: puede validar o limpiar los parámetros *antes* de que Java los selle automáticamente dentro de los campos `this.id`.',
      summaryMarkdown:
        'Reglas de `record` y clases locales/anidadas en Java 17:\n' +
        '• **Restricciones del `record`:** es implícitamente `final` (no puede extender clases ni ser `abstract`, aunque sí puede implementar interfaces). **Prohibido** declarar campos de instancia extra dentro del cuerpo (solo `static` fields).\n' +
        '• **Compact constructor (`public R { ... }`):** no lleva paréntesis, **no** puede asignar `this.campo = ...` (lo hace `javac` al final), pero sí puede reasignar el parámetro (`tags = ...`).\n' +
        '• **Constructor sobrecargado en `record`:** si declaras otro constructor con distinta firma, su primera línea **debe** llamar a `this(...)` para delegar al constructor canónico.\n' +
        '• **Local & Anonymous classes:** solo pueden leer variables locales del método que las rodea si son `final` o **effectively final** (nunca se reasignan).',
      tableMarkdown:
        '| Regla en `record` | ¿Compila? | Motivo |\n' +
        '|---|---|---|\n' +
        '| `static int count = 0;` dentro del record | Sí | Campos `static` están permitidos. |\n' +
        '| `int extra = 5;` dentro del record | No | Campos de instancia solo van en la cabecera `record R(...)`. |\n' +
        '| `this.id = 1;` dentro del compact constructor | No | La asignación a `this.*` la hace `javac` al final. |\n' +
        '| `record R(int x) { R() { this(0); } }` | Sí | Constructor sobrecargado delega con `this(...)`. |',
      diagram: {
        title: 'Compact Constructor en Record y Regla Effectively Final',
        subtitle: 'Observa qué ocurre dentro de `public Packet { ... }` y cuándo rechaza `javac`.',
        scenarios: [
          {
            id: 'record-compact',
            label: '✅ Compact constructor',
            verdict: 'OK',
            verdictLabel: 'Reasigna parámetro; javac asigna this.tags al salir',
            code: [
              'record Packet(int id, String... tags) {',
              '    public Packet {',
              '        if (id < 0) throw new IllegalArgumentException();',
              '        tags = new String[]{"default"}; // Reasigna parámetro',
              '    }',
              '}',
            ],
            nodes: [
              { id: 'rc1', kind: 'start', title: '1. new Packet(1, "a")', sub: 'Recibe parámetros' },
              { id: 'rc2', kind: 'check', title: '2. Valida id < 0', sub: 'Pasa validación', edgeLabel: 'OK' },
              { id: 'rc3', kind: 'action', title: '3. Reasigna parámetro', sub: 'tags = ["default"]', edgeLabel: 'Modifica' },
              { id: 'rc4', kind: 'ok', title: '4. Cierre automático', sub: 'this.id=1, this.tags=tags', edgeLabel: 'Sella' },
            ],
            note: 'El compact constructor modifica el parámetro `tags` antes de que `javac` ejecute `this.tags = tags` al final del bloque.',
          },
          {
            id: 'record-field-err',
            label: '❌ Campo de instancia en record',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (field declaration must be static)',
            code: [
              'record Box(int size) {',
              '    public int extra = 5; // ❌ Prohibido en record',
              '}',
            ],
            nodes: [
              { id: 'rf1', kind: 'start', title: '1. Lee cuerpo del record', sub: 'public int extra = 5;' },
              { id: 'rf2', kind: 'check', title: '2. ¿Es static?', sub: 'No tiene static', edgeLabel: 'Revisa' },
              { id: 'rf3', kind: 'error', title: '3. Viola inmutabilidad', sub: 'Estado fuera de cabecera', edgeLabel: 'Prohibido' },
              { id: 'rf4', kind: 'error', title: '4. Error de compilación', sub: 'field declaration must be static', edgeLabel: 'ERROR' },
            ],
            note: 'Todo el estado de instancia de un `record` debe declararse exclusivamente en su cabecera entre paréntesis.',
          },
          {
            id: 'local-eff-final',
            label: '❌ Variable no effectively final',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (local variables must be final or effectively final)',
            code: [
              'void run() {',
              '    int x = 10;',
              '    x = 20; // Ya no es effectively final',
              '    Runnable r = new Runnable() { public void run() { System.out.println(x); } };',
              '}',
            ],
            nodes: [
              { id: 'ef1', kind: 'start', title: '1. int x = 10; x = 20;', sub: 'x se reasigna' },
              { id: 'ef2', kind: 'check', title: '2. Clase anónima lee x', sub: 'Exige effectively final', edgeLabel: 'Revisa' },
              { id: 'ef3', kind: 'error', title: '3. x fue modificada', sub: 'No cumple regla final', edgeLabel: 'Falla' },
              { id: 'ef4', kind: 'error', title: '4. Error de compilación', sub: 'effectively final required', edgeLabel: 'ERROR' },
            ],
            note: 'Las clases locales y anónimas (igual que las lambdas) solo pueden capturar variables locales que nunca cambian tras inicializarse.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Compact Constructor en Record',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'record Crane(int eggs, String name) {',
          '    public Crane {',
          '        if (eggs < 0) throw new IllegalArgumentException();',
          '        name = name.trim().toUpperCase();',
          '        this.eggs = eggs;',
          '    }',
          '    public Crane(String name) { this(0, name); }',
          '}',
          'public class Zoo {',
          '    public static void main(String[] args) {',
          '        var c = new Crane("  pico ");',
          '        System.out.println(c.eggs() + ":" + c.name());',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Cabecera del record Crane',
            explanation: 'Genera automáticamente campos `private final int eggs` y `private final String name`, además de `eggs()`, `name()`, `equals`, `hashCode` y `toString`.',
            examTrap: 'Los accessors de un `record` se llaman `eggs()` y `name()`, nunca `getEggs()`.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Compact constructor sin paréntesis',
            explanation: '`public Crane {` es la sintaxis válida del constructor compacto. Implícitamente recibe `(int eggs, String name)`.',
            examTrap: 'No puedes declarar un compact constructor y además el constructor canónico completo con `(int eggs, String name)`.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Reasignación del parámetro name',
            explanation: '`name = name.trim().toUpperCase();` modifica el **parámetro** `name`, lo cual es 100% válido antes del cierre del compact constructor.',
            examTrap: 'Muchos piensan que los parámetros de un compact constructor son `final`; no lo son, puedes reasignarlos.',
          },
          {
            line: 5,
            javacStatus: 'ERROR',
            title: 'Veredicto: ERROR en this.eggs = eggs',
            explanation: 'Dentro de un compact constructor está **prohibido** asignar `this.campo = ...`, porque `javac` inserta automáticamente `this.eggs = eggs; this.name = name;` al final del bloque. Si quitas la línea 5, compila e imprime `0:PICO`.',
            examTrap: 'Si usas el constructor canónico completo `public Crane(int eggs, String name)`, entonces SÍ estás obligado a asignar todos los `this.campo`; en el compacto, está prohibido.',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Constructor sobrecargado con this(0, name)',
            explanation: 'La línea 7 sí es válida: un constructor sobrecargado de un `record` debe delegar en su primera línea mediante `this(...)` al constructor canónico.',
            examTrap: 'Si olvidaras `this(0, name);` en la línea 7, `javac` también fallaría.',
          },
        ],
      },
      traps: [
        'Si sobrescribes el constructor canónico completo (`public Packet(int id, String[] tags)`), entonces **sí** debes asignar todos los `this.campo = ...` manualmente; en el compacto está prohibido.',
        'Un `record` es implícitamente `final`: no puede declararse `abstract` ni extender otra clase (`extends`), aunque sí puede `implements` interfaces.',
        'Para instanciar una clase interna no estática (`class Inner`) desde fuera, necesitas una instancia de la clase externa: `outer.new Inner()`.',
      ],
      relatedQuestions: ['ch07-q01', 'ch07-q03', 'ch07-q05', 'ocp17-q06'],
      references: [
        {
          label: 'OpenJDK JEP 395 — Records (Java 16/17)',
          url: 'https://openjdk.org/jeps/395',
          note: 'Especificación oficial de records, compact constructors y restricciones de campos.',
        },
        {
          label: 'JLS SE 17 §8.10 — Record Classes',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html#jls-8.10',
          note: 'Reglas formales de constructores canónicos, compactos y sobrecargados.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 7',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0+829-p-9781119864585',
          note: 'Secciones "Encapsulating Data with Records" y "Creating Nested Classes".',
        },
      ],
      sandboxCode: [
        'record Packet(int id, String... tags) {',
        '    static int created = 0;',
        '    public Packet {',
        '        if (id < 0) throw new IllegalArgumentException();',
        '        tags = new String[]{"default"};',
        '    }',
        '}',
        'class Demo {',
        '    public static void main(String[] args) {',
        '        var p = new Packet(1, "a", "b");',
        '        System.out.println(p.id() + " -> " + Arrays.toString(p.tags()));',
        '    }',
        '}',
      ],
    },
  ],
};
