export default {
  topicId: 'ch07-beyond-classes',
  title: '07. Beyond Classes — Guía Interactiva',
  intro:
    'Explora las herramientas modernas de modelado en Java 17: interfaces (`default`/`static`), `enum`, clases y interfaces `sealed`, `record` con constructor compacto, clases anidadas y casts polimórficos.',
  lessons: [
    {
      id: 'interfaces-casting',
      shortTitle: '1. Interfaces y Casting',
      title: 'Interfaces (default, static, private), Conflictos y Casting',
      analogyTitle: 'El contrato de enchufes y dos manuales contradictorios',
      analogy:
        'Una interfaz es un **contrato**: promete qué botones existen. Si dos interfaces que implementas traen un botón `default` con el **mismo nombre**, Java no adivina cuál usar y te obliga a escribir tu propia versión en la clase. Y los métodos `static` de una interfaz pertenecen solo al contrato (`IFace.m3()`), nunca se heredan a la clase ni a las variables.',
      summaryMarkdown:
        'Reglas clave de interfaces y casts:\n' +
        '• **Implícitos en interfaz:** las constantes son `public static final` (deben inicializarse); los métodos sin cuerpo son `public abstract`.\n' +
        '• **Métodos `static` en interfaz:** solo se llaman usando el **nombre de la interfaz** (`IFace.m3()`), jamás con `new MyC().m3()` ni `myObj.m3()`.\n' +
        '• **Conflicto `default`:** si una clase implementa dos interfaces con el mismo método `default`, la clase **debe sobrescribirlo** para resolver la ambigüedad.\n' +
        '• **Casting:** el compilador permite casts entre una clase no-`final` y una interfaz (por si una subclase la implementa), pero en ejecución lanza `ClassCastException` si el objeto real no la implementa.',
      tableMarkdown:
        '| Tipo de método en Interfaz | ¿Cómo se llama? | ¿Se hereda? |\n' +
        '|---|---|---|\n' +
        '| `abstract` (sin cuerpo) | En instancia tras implementar | Sí |\n' +
        '| `default` | En instancia (`obj.m2()`) | Sí (sobrescribible) |\n' +
        '| `static` | Solo `NombreInterfaz.m3()` | **No** |\n' +
        '| `private` / `private static` | Solo dentro de la misma interfaz | **No** |',
      diagram: {
        title: 'Llamadas en interfaces y detección de conflictos default',
        subtitle: 'Observa qué invocaciones acepta `javac` y cuándo exige desambiguar.',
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
        ],
      },
      traps: [
        'Si una clase es `final`, `javac` **sí** puede rechazar un cast a una interfaz que esa clase no implementa (en vez de esperar a runtime).',
      ],
      relatedQuestions: ['ch07-q04', 'ch07-q06', 'ocp17-q36'],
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
        'Reglas estrictas de `sealed` en Java 17:\n' +
        '• **Subclases obligatorias:** toda subclase directa listada en `permits` **debe** declarar exactamente uno de estos tres modificadores: `final`, `sealed` o `non-sealed`.\n' +
        '• **Mismo paquete o módulo:** si no usas módulos, el padre `sealed` y todas las subclases permitidas deben estar en el **mismo paquete**.\n' +
        '• **Interfaces `sealed`:** una sub-interfaz no puede ser `final`, así que debe ser `sealed` o `non-sealed` (y `record` es implícitamente `final`, así que puede implementar una interfaz `sealed`).\n' +
        '• **Enums:** sus constructores son implícitamente **`private`** (`public` no compila), `ordinal()` empieza en `0`, y cada constante puede sobrescribir un método.',
      tableMarkdown:
        '| Tipo hijo de `sealed` | Modificadores permitidos |\n' +
        '|---|---|\n' +
        '| `class` | `final`, `sealed` o `non-sealed` |\n' +
        '| `interface` | `sealed` o `non-sealed` (`final` prohibido) |\n' +
        '| `record` | Implícitamente `final` (no necesita escribirlo) |',
      diagram: {
        title: 'Validación de jerarquías sealed por javac',
        subtitle: 'Comprueba los modificadores y paquetes exigidos en las subclases permitidas.',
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
            note: 'Si todos los hijos están en el **mismo archivo `.java`**, incluso puedes omitir la cláusula `permits` y `javac` la infiere.',
          },
          {
            id: 'sealed-err',
            label: '❌ Hijo sin modificador / otro paquete',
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
        ],
      },
      traps: [
        'Un `enum` no puede extender ninguna clase (ya extiende `java.lang.Enum`), pero sí puede implementar interfaces.',
        '`Enum.values()` devuelve las constantes en orden de declaración (`ordinal()` `0, 1, 2...`).',
      ],
      relatedQuestions: ['ch07-q02', 'ocp17-q07', 'ocp17-q11', 'ocp17-q37'],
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
        'Reglas de `record` y clases locales/anidadas:\n' +
        '• **Restricciones del `record`:** es implícitamente `final` (no puede extender clases ni ser `abstract`). **Prohibido** declarar campos de instancia extra dentro del cuerpo (solo `static` fields).\n' +
        '• **Compact constructor (`public R { ... }`):** no lleva paréntesis, no puede asignar `this.campo = ...` (lo hace Java al final), pero sí puede reasignar el parámetro (`tags = ...`).\n' +
        '• **Local & Anonymous classes:** solo pueden leer variables locales del método que las rodea si son `final` o **effectively final** (nunca se reasignan).',
      tableMarkdown:
        '| Regla en `record` | ¿Compila? | Motivo |\n' +
        '|---|---|---|\n' +
        '| `static int count = 0;` dentro del record | Sí | Campos `static` están permitidos. |\n' +
        '| `int extra = 5;` dentro del record | No | Campos de instancia solo van en la cabecera `record R(...)`. |\n' +
        '| `this.id = 1;` dentro del compact constructor | No | La asignación a `this.*` la hace `javac` al final. |',
      diagram: {
        title: 'Flujo del Compact Constructor en Record y Regla Effectively Final',
        subtitle: 'Observa qué ocurre dentro de `public Packet { ... }` y cuándo falla una clase local.',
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
        ],
      },
      traps: [
        'Si sobrescribes el constructor canónico completo (`public Packet(int id, String[] tags)`), entonces **sí** debes asignar todos los `this.campo = ...` manualmente.',
      ],
      relatedQuestions: ['ch07-q01', 'ch07-q03', 'ch07-q05', 'ocp17-q06'],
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
