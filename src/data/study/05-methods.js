export default {
  topicId: 'ch05-methods',
  title: '05. Methods — Guía Interactiva',
  intro:
    'Entiende cómo `javac` valida firmas de métodos, cuándo un miembro `static` puede o no ver uno de instancia, cómo pasa Java los argumentos (*pass-by-value*) y en qué orden exacto resuelve la sobrecarga (*overloading*).',
  lessons: [
    {
      id: 'modifiers-static-final',
      shortTitle: '1. Modificadores, static y final',
      title: 'Modificadores de Método, Reglas de static y Campos final',
      analogyTitle: 'El plano del edificio vs la casa construida',
      analogy:
        'Un miembro `static` pertenece al **plano del edificio** (la clase): existe aunque no hayas construido ninguna casa (`new`). Un miembro de instancia pertenece a **una casa concreta**. Desde el plano (`main` o método `static`) no puedes encender la luz de "la sala" porque todavía no existe ninguna casa específica, a menos que crees una (`new Casa()`) primero.',
      summaryMarkdown:
        'Reglas que `javac` exige en firmas y modificadores:\n' +
        '• **Orden de declaración:** modificadores de acceso (`public`, `protected`, `private`) y opcionales (`static`, `final`, `abstract`, `synchronized`) van **antes** del tipo de retorno (`void`, `int`, etc.). `void public m()` **no compila**.\n' +
        '• **Regla `static` → instancia:** un método `static` no puede llamar directamente a un método o variable de instancia sin una referencia a objeto.\n' +
        '• **Variables de instancia `final`:** deben quedar inicializadas **antes de que termine el constructor** (en la declaración, en un bloque inicializador `{}` o en **todos** los constructores).\n' +
        '• **Constantes `static final`:** deben inicializarse en su declaración o en un bloque `static {}` (nunca en un constructor).',
      tableMarkdown:
        '| Regla | ¿Compila? | Detalle |\n' +
        '|---|---|---|\n' +
        '| `final public static void m() {}` | Sí | Los modificadores pueden ir en cualquier orden antes del retorno. |\n' +
        '| `public void final m() {}` | No | `final` no puede ir después del tipo de retorno `void`. |\n' +
        '| `static void f() { instanceVar++; }` | No | Contexto `static` no ve miembros de instancia. |\n' +
        '| `final String name;` sin asignar en constructor | No | `final` de instancia debe inicializarse siempre. |',
      diagram: {
        title: '¿Por qué un contexto static no puede acceder a instancia?',
        subtitle: 'Compara el acceso directo prohibido, la inicialización `final` válida y el modificador mal ubicado.',
        scenarios: [
          {
            id: 'static-err',
            label: '❌ static accede a instancia',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (non-static cannot be referenced from static)',
            code: [
              'class Counter {',
              '    int total = 0;',
              '    public static void add() { total++; } // ❌',
              '}',
            ],
            nodes: [
              { id: 'st1', kind: 'start', title: '1. static void add()', sub: 'Pertenece a la clase' },
              { id: 'st2', kind: 'check', title: '2. Lee total++', sub: 'total es de instancia', edgeLabel: 'Busca this' },
              { id: 'st3', kind: 'error', title: '3. Sin referencia this', sub: 'No hay objeto en static', edgeLabel: 'Falta' },
              { id: 'st4', kind: 'error', title: '4. Error de compilación', sub: 'non-static referenced from static', edgeLabel: 'ERROR' },
            ],
            note: 'Para solucionarlo: o haces `total` `static`, o quitas `static` de `add()`, o recibes una instancia `Counter c` por parámetro.',
          },
          {
            id: 'final-ctor',
            label: '✅ final inicializado en constructor',
            verdict: 'OK',
            verdictLabel: 'javac: COMPILA',
            code: [
              'class PolarBear {',
              '    final String name;',
              '    public PolarBear() { this.name = "Polar"; }',
              '}',
            ],
            nodes: [
              { id: 'fn1', kind: 'start', title: '1. final String name;', sub: 'Sin valor aún' },
              { id: 'fn2', kind: 'check', title: '2. Analiza constructores', sub: 'Revisa todos los caminos', edgeLabel: 'Verifica' },
              { id: 'fn3', kind: 'ok', title: '3. PolarBear() asigna', sub: 'name = "Polar"', edgeLabel: 'Asigna' },
              { id: 'fn4', kind: 'ok', title: '4. Garantizado', sub: 'Toda instancia tiene name', edgeLabel: 'COMPILA' },
            ],
            note: 'Si tu clase tiene 2 constructores, **ambos** deben inicializar `name` (o delegar con `this(...)` al que sí lo hace).',
          },
          {
            id: 'modifier-order',
            label: '❌ Modificador tras retorno',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (illegal start of expression)',
            code: [
              'final public static void ok() {} // ✅ Antes de void',
              'public void final bad() {}       // ❌ Después de void',
            ],
            nodes: [
              { id: 'mo1', kind: 'start', title: '1. Lee public void', sub: 'Ya leyó el retorno' },
              { id: 'mo2', kind: 'check', title: '2. Espera nombre', sub: 'Tras retorno va el nombre', edgeLabel: 'Valida' },
              { id: 'mo3', kind: 'error', title: '3. Encuentra final', sub: 'Palabra reservada', edgeLabel: 'Inválido' },
              { id: 'mo4', kind: 'error', title: '4. Error de compilación', sub: 'Firma mal formada', edgeLabel: 'ERROR' },
            ],
            note: 'Los especificadores opcionales (`static`, `final`, `synchronized`) pueden mezclarse antes o después del modificador de acceso, pero **siempre** antes del tipo de retorno.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Modificadores, static y variables final',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'class Penguin {',
          '    static final int MAX_EGGS;',
          '    final String name;',
          '    static { MAX_EGGS = 2; }',
          '    Penguin(String name) { this.name = name; }',
          '    static int getMax() { return MAX_EGGS; }',
          '    public final static void info(Penguin p) {',
          '        System.out.println(p.name + ":" + getMax());',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Campo static final pendiente de asignación',
            explanation: '`MAX_EGGS` se declara sin valor aquí, lo cual es válido siempre que se inicialice exactamente una vez en un bloque `static {}` de la misma clase.',
            examTrap: 'Si `MAX_EGGS` se intentara asignar dentro del constructor `Penguin(...)`, `javac` fallaría porque un `static final` no puede inicializarse por cada instancia.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Bloque static {} inicializa MAX_EGGS',
            explanation: 'El bloque `static` asigna `2` a `MAX_EGGS`. Queda garantizado por `javac` que tendrá valor al cargarse la clase.',
            examTrap: 'Si hubiera un segundo bloque `static` intentando reasignar `MAX_EGGS = 3;`, daría error de compilación.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Constructor inicializa el campo final de instancia',
            explanation: 'Al tener un único constructor y asignar `this.name = name;`, `javac` verifica que `name` queda inicializado en todo objeto `Penguin`.',
            examTrap: 'Si existiera un segundo constructor `Penguin() {}` sin `this("...")` ni asignación a `name`, fallaría la compilación.',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Orden válido: public final static void',
            explanation: 'Aunque lo habitual es `public static final`, el orden entre modificadores de acceso y especificadores opcionales es libre antes del tipo de retorno `void`.',
            examTrap: 'En cambio, `public void static info(...)` NO compilaría por ir después de `void`.',
          },
          {
            line: 8,
            javacStatus: 'OK',
            title: 'Acceso válido a instancia mediante referencia p',
            explanation: '`info` es `static`, pero accede a `p.name` usando la referencia explícita `p` (no `this.name`) y llama al método estático `getMax()`.',
            examTrap: 'Veredicto: **Compila sin errores**. Reconoce el patrón buscando 1) modificadores antes del retorno, 2) inicialización de `final`, y 3) uso de referencia explícita en `static`.',
          },
        ],
      },
      traps: [
        '`static final` y `final static` son igual de válidos; lo único prohibido es poner modificadores **después** del tipo de retorno.',
        'Los parámetros de un método pueden ser `final` (`void m(final int x)`), pero nunca `static`.',
        'Un método cuyo tipo de retorno no es `void` (por ejemplo `String`) debe tener un `return` alcanzable en **todas** las ramas de ejecución (`if`/`else`).',
      ],
      references: [
        {
          label: 'Java Language Specification SE 17 — §8.4 Method Declarations',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html#jls-8.4',
          note: 'Gramática oficial de modificadores, tipo de retorno, firma y cuerpo de métodos.',
        },
        {
          label: 'Java Language Specification SE 17 — §8.3.1.2 final Fields',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html#jls-8.3.1.2',
          note: 'Reglas de asignación definitiva (*definite assignment*) para campos `final` y `static final`.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 5: Methods',
          note: 'Secciones "Designing Methods", "Applying the static Keyword" y "Declaring Local and Instance Variables".',
        },
      ],
      relatedQuestions: ['ch05-q03', 'ch05-q06', 'ch05-q07', 'ocp17-q32'],
      sandboxCode: [
        'class Item {',
        '    static String name = "OCP17";',
        '    final int code;',
        '    Item(int code) { this.code = code; }',
        '    static void show() { System.out.println("Static name: " + name); }',
        '}',
        'class Demo {',
        '    public static void main(String[] args) {',
        '        Item.show();',
        '        System.out.println("Code: " + new Item(829).code);',
        '    }',
        '}',
      ],
    },
    {
      id: 'pass-by-value-varargs',
      shortTitle: '2. Pass-by-Value y Varargs',
      title: 'Pass-by-Value (Primitivos vs Objetos) y Reglas de Varargs (...)',
      analogyTitle: 'Fotocopia del número vs fotocopia de la llave de casa',
      analogy:
        'Java **siempre** pasa argumentos por valor (*pass-by-value*): saca una fotocopia. Si pasas un `int x = 5`, el método recibe una copia de `5`; cambiarla dentro no afecta al `x` original. Si pasas un `StringBuilder sb`, Java saca una fotocopia de la **llave de la casa**: si el método entra con esa llave y pinta la pared (`sb.append("!")`), el dueño ve la pared pintada; pero si el método tira su llave a la basura y compra otra (`sb = new StringBuilder()`), la casa original sigue intacta.',
      summaryMarkdown:
        'Reglas esenciales de parámetros y `varargs`:\n' +
        '• **Pass-by-value siempre:** reasignar un parámetro nunca cambia la variable del llamador. Mutar el objeto apuntado sí se refleja afuera.\n' +
        '• **Reglas de `varargs` (`Tipo... nombre`):**\n' +
        '  1. Debe ser el **último** parámetro del método.\n' +
        '  2. Como máximo **un** parámetro `varargs` por método.\n' +
        '  3. Internamente se comporta como un **array** (`Tipo[]`). Puede recibir 0, 1, N argumentos o un array ya creado.',
      tableMarkdown:
        '| Firma de método | ¿Compila? | Motivo |\n' +
        '|---|---|---|\n' +
        '| `void m(int a, String... b)` | Sí | `varargs` es único y está al final. |\n' +
        '| `void m(int... a, int b)` | No | `varargs` no está al final. |\n' +
        '| `void m(int... a, String... b)` | No | Solo se permite un `varargs`. |\n' +
        '| `void m(int[] a)` + `void m(int... a)` en la misma clase | No | Misma firma tras compilar (ambos son `int[]`). |',
      diagram: {
        title: '¿Qué pasa en memoria cuando llamas a un método?',
        subtitle: 'Observa la diferencia entre mutar el objeto, reasignar el parámetro y pasar `null` a un varargs.',
        scenarios: [
          {
            id: 'pass-val',
            label: '✅ Mutar vs Reasignar',
            verdict: 'OK',
            verdictLabel: 'x sigue en 5; sb cambia a "Hi!"',
            code: [
              'void change(int n, StringBuilder s) {',
              '    n = 99;               // Solo cambia la copia local',
              '    s.append("!");        // Muta el objeto compartido',
              '    s = new StringBuilder("X"); // Solo reasigna la copia',
              '}',
            ],
            nodes: [
              { id: 'pv1', kind: 'start', title: '1. Copia n=5, ref s', sub: 'Stack del método' },
              { id: 'pv2', kind: 'action', title: '2. n = 99', sub: 'Original x sigue en 5', edgeLabel: 'No afecta' },
              { id: 'pv3', kind: 'ok', title: '3. s.append("!")', sub: 'Muta objeto en Heap', edgeLabel: 'Sí afecta' },
              { id: 'pv4', kind: 'action', title: '4. s = new(...)', sub: 'Original sigue apuntando a "Hi!"', edgeLabel: 'No afecta' },
            ],
            note: 'El llamador verá `x == 5` y `sb == "Hi!"`. Reasignar `s` dentro del método jamás cambia a qué apunta la variable externa.',
          },
          {
            id: 'varargs-bad',
            label: '❌ Varargs mal ubicado',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (varargs parameter must be the last)',
            code: [
              'void ok(int a, int... b) {}      // ✅ último parámetro',
              'void bad(int... a, int b) {}     // ❌ no es el último',
            ],
            nodes: [
              { id: 'va1', kind: 'start', title: '1. Lee firma bad()', sub: '(int... a, int b)' },
              { id: 'va2', kind: 'check', title: '2. Posición de ...', sub: '¿Es el último parámetro?', edgeLabel: 'Revisa' },
              { id: 'va3', kind: 'error', title: '3. Hay int b después', sub: 'Ambiguo al invocar', edgeLabel: 'No' },
              { id: 'va4', kind: 'error', title: '4. Error de compilación', sub: 'must be the last parameter', edgeLabel: 'ERROR' },
            ],
            note: '`javac` exige que cualquier `varargs` sea único y vaya al final de la lista de parámetros.',
          },
          {
            id: 'varargs-null',
            label: '⚠️ Varargs con null',
            verdict: 'OK',
            verdictLabel: 'Compila, pero m(null) pasa array null -> NPE al leer .length',
            code: [
              'void run(int... nums) {',
              '    System.out.println(nums.length);',
              '}',
              '// run(); -> 0 | run(null); -> NullPointerException!',
            ],
            nodes: [
              { id: 'vn1', kind: 'start', title: '1. Llama run(null)', sub: 'Un argumento null' },
              { id: 'vn2', kind: 'check', title: '2. Trata como int[]', sub: 'nums = (int[]) null', edgeLabel: 'Asigna' },
              { id: 'vn3', kind: 'error', title: '3. Lee nums.length', sub: 'nums es null en Heap', edgeLabel: 'NPE' },
              { id: 'vn4', kind: 'error', title: '4. Excepción Runtime', sub: 'NullPointerException', edgeLabel: 'RUNTIME' },
            ],
            note: 'Si llamas `run()` sin argumentos, Java crea un array vacío `new int[0]` (`length == 0`). Pero `run(null)` pasa directamente `null` como el array.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Pass-by-Value y Varargs con null',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'class PassTest {',
          '    static void tweak(int a, StringBuilder sb, String... tags) {',
          '        a += 10; sb.append("17");',
          '        sb = new StringBuilder("Reset");',
          '        System.out.println(tags.length);',
          '    }',
          '    public static void main(String[] args) {',
          '        int x = 5;',
          '        var text = new StringBuilder("Java");',
          '        tweak(x, text);',
          '        System.out.println(x + " " + text);',
          '        tweak(x, text, (String[]) null);',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Firma válida con varargs al final',
            explanation: '`String... tags` es el último y único parámetro `varargs`, por lo que `javac` lo compila como `String[] tags`.',
            examTrap: 'Si `String... tags` estuviera antes de `sb`, fallaría la compilación.',
          },
          {
            line: 10,
            javacStatus: 'OK',
            title: 'Primera llamada sin argumentos varargs',
            explanation: '`tweak(x, text)` omite `tags`. Java crea automáticamente `new String[0]`, así que en la línea 5 `tags.length` imprime `0`.',
            examTrap: 'Omitir el argumento `varargs` nunca pasa `null`; siempre crea un array de longitud 0.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Mutar el objeto vs reasignar la copia',
            explanation: 'En la línea 3 `sb.append("17")` muta el objeto original a `"Java17"`. En la línea 4, `sb = new ...` solo cambia la copia local `sb`; `text` en `main` sigue apuntando a `"Java17"`.',
            examTrap: 'En `main` (línea 11), `x` sigue valiendo `5` y `text` vale `"Java17"`, imprimiendo `5 Java17`.',
          },
          {
            line: 12,
            javacStatus: 'RUNTIME',
            title: 'Segunda llamada con (String[]) null -> NullPointerException',
            explanation: 'Al pasar `(String[]) null`, `tags` recibe directamente `null` en lugar de un array. Al llegar a `tags.length` en la línea 5, la JVM lanza `NullPointerException`.',
            examTrap: 'Si se pasara `(String) null`, Java crearía un array de 1 elemento `[null]` y `tags.length` sería `1` sin lanzar excepción.',
          },
        ],
      },
      traps: [
        'Pasar `null` a un `varargs` (`m((String) null)` vs `m((String[]) null)`): el primero pasa un array de longitud 1 con `[null]`; el segundo pasa `null` como el array entero (y `arr.length` lanzará `NullPointerException`).',
        'No puedes declarar `void m(int[] a)` y `void m(int... a)` en la misma clase: para `javac` tienen exactamente la misma firma.',
      ],
      references: [
        {
          label: 'Java Language Specification SE 17 — §8.4.1 Formal Parameters (Variable Arity)',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html#jls-8.4.1',
          note: 'Reglas formales de parámetros `varargs` y su equivalencia con arrays.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 5: Methods',
          note: 'Secciones "Working with Varargs" y "Passing Data among Methods".',
        },
      ],
      relatedQuestions: ['ch05-q04', 'ch05-q05'],
      sandboxCode: [
        'class Demo {',
        '    static void change(int x, StringBuilder sb, int... nums) {',
        '        x = 99;',
        '        sb.append("!");',
        '        sb = new StringBuilder("Otro");',
        '        System.out.println("varargs len=" + nums.length);',
        '    }',
        '    public static void main(String[] args) {',
        '        int x = 5;',
        '        var sb = new StringBuilder("Hola");',
        '        change(x, sb, 10, 20);',
        '        System.out.println("x=" + x + ", sb=" + sb);',
        '    }',
        '}',
      ],
    },
    {
      id: 'overloading-resolution',
      shortTitle: '3. Sobrecarga (Overloading)',
      title: 'Orden de Resolución de Sobrecarga (Overloading) y Regla de 1 Paso',
      analogyTitle: 'La escalera de 4 escalones (máximo 1 salto)',
      analogy:
        'Cuando llamas a `fly(5)` (`int`), Java busca qué método `fly` encaja mejor subiendo una escalera de 4 escalones en orden estricto: **1º Exacto (`int`) → 2º Primitivo más grande (`long`/`double`) → 3º Autoboxing (`Integer`) → 4º Varargs (`int...`)**. Pero Java **solo puede dar un salto a la vez**: puede convertir `int → long` o `int → Integer`, pero **jamás** `int → long → Long` (dos saltos = error de compilación).',
      summaryMarkdown:
        'Orden oficial de `javac` al resolver sobrecarga:\n' +
        '1. **Coincidencia exacta:** `fly(5)` → `fly(int)`.\n' +
        '2. **Primitivo más ancho (widening):** `fly(5)` → `fly(long)` o `fly(double)`.\n' +
        '3. **Autoboxing:** `fly(5)` → `fly(Integer)` (o `Number`/`Object` porque `Integer` es subtipo).\n' +
        '4. **Varargs:** `fly(5)` → `fly(int...)` (siempre es la última opción).\n' +
        '• **Prohibido doble conversión:** `int` **no** puede convertirse automáticamente a `Long` ni `Double` (primitivo → ampliar → autoboxing = 2 pasos).',
      tableMarkdown:
        '| Llamada | Sobrecargas disponibles | Ganador |\n' +
        '|---|---|---|\n' +
        '| `m(5)` | `m(long)`, `m(Integer)`, `m(int...)` | `m(long)` (Paso 2 gana a Paso 3 y 4) |\n' +
        '| `m(5)` | `m(Integer)`, `m(int...)` | `m(Integer)` (Paso 3 gana a Paso 4) |\n' +
        '| `m(5)` | Solo `m(Long)` | **No compila** (`int` → `long` → `Long` son 2 pasos) |\n' +
        '| `m("a")` | `m(String)`, `m(Object)` | `m(String)` (más específico) |',
      diagram: {
        title: 'Escalera de decisión de javac al resolver métodos sobrecargados',
        subtitle: 'Compara una resolución exitosa por widening vs el error de doble conversión `int -> Long`.',
        scenarios: [
          {
            id: 'overload-order',
            label: '✅ int -> long gana a Integer',
            verdict: 'OK',
            verdictLabel: 'javac elige m(long)',
            code: [
              'void m(Integer i) { System.out.println("Integer"); }',
              'void m(long l)    { System.out.println("long"); }',
              'void m(int... v)  { System.out.println("varargs"); }',
              '// m(5); imprime "long"',
            ],
            nodes: [
              { id: 'o1', kind: 'start', title: '1. ¿Exacto m(int)?', sub: 'No existe' },
              { id: 'o2', kind: 'ok', title: '2. ¿Widening m(long)?', sub: '¡Sí! int → long', edgeLabel: 'Gana' },
              { id: 'o3', kind: 'action', title: '3. m(Integer)', sub: 'No se evalúa', edgeLabel: 'Omitido' },
              { id: 'o4', kind: 'action', title: '4. m(int...)', sub: 'Último recurso', edgeLabel: 'Omitido' },
            ],
            note: 'El widening de primitivo (`int` → `long`) siempre tiene prioridad sobre el autoboxing (`int` → `Integer`).',
          },
          {
            id: 'double-conv-err',
            label: '❌ int -> Long (2 pasos)',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (int cannot be converted to Long)',
            code: [
              'void accept(Long l) {}',
              '// accept(5); ❌ int -> long -> Long prohibido!',
              '// accept(5L); ✅ long -> Long (1 paso) sí compila',
            ],
            nodes: [
              { id: 'dc1', kind: 'start', title: '1. Argumento 5 (int)', sub: 'Solo existe accept(Long)' },
              { id: 'dc2', kind: 'check', title: '2. ¿int → Long directo?', sub: 'No son compatibles', edgeLabel: 'Falla' },
              { id: 'dc3', kind: 'error', title: '3. Requeriría 2 pasos', sub: 'int → long → Long', edgeLabel: 'Prohibido' },
              { id: 'dc4', kind: 'error', title: '4. Error de compilación', sub: 'cannot be converted to Long', edgeLabel: 'ERROR' },
            ],
            note: 'Java jamás hace *widening + autoboxing* en la misma llamada (`int` → `long` → `Long`). En cambio, `Long` sí puede hacer *unboxing + widening* (`Long` → `long` → `double`) cuando no hay sobrecarga de supertipo más cercana.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Resolución de Sobrecarga y Regla de 1 Paso',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'class Glider {',
          '    static String glide(String s) { return "1"; }',
          '    static String glide(String... s) { return "2"; }',
          '    static String glide(Object o) { return "3"; }',
          '    static String glide(String s, String t) { return "4"; }',
          '    static void box(Long l) {}',
          '    public static void main(String[] args) {',
          '        System.out.print(glide("a"));',
          '        System.out.print(glide("a", "b"));',
          '        System.out.print(glide("a", "b", "c"));',
          '        box(10);',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 8,
            javacStatus: 'OK',
            title: 'Llamada glide("a"): coincidencia exacta gana',
            explanation: 'Aunque `String` es `Object` y encaja en `String...`, `glide(String)` es coincidencia exacta (Paso 1), así que imprime `"1"`.',
            examTrap: 'Si `glide(String)` no existiera, `glide(Object)` ganaría a `glide(String...)` porque `varargs` siempre es el último recurso.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Llamada glide("a", "b"): 2 parámetros exactos ganan a varargs',
            explanation: '`glide(String, String)` coincide exactamente con 2 argumentos, venciendo a `glide(String...)`, e imprime `"4"`.',
            examTrap: 'Muchos candidatos piensan que `String...` da ambigüedad con `(String, String)`, pero Java siempre prefiere aridad fija.',
          },
          {
            line: 10,
            javacStatus: 'OK',
            title: 'Llamada glide("a", "b", "c"): solo varargs encaja',
            explanation: 'Con 3 argumentos `String`, la única sobrecarga compatible es `glide(String...)`, que imprime `"2"`.',
            examTrap: 'Hasta aquí la salida sería `"142"`, pero falta validar la línea 11 en compilación.',
          },
          {
            line: 11,
            javacStatus: 'ERROR',
            title: 'Error de javac: box(10) intenta int -> long -> Long',
            explanation: '`10` es un `int`. Para llamar a `box(Long)` Java tendría que ampliar `int -> long` y luego hacer autoboxing `long -> Long` (2 pasos), lo cual `javac` prohíbe.',
            examTrap: 'Veredicto: **NO compila en la línea 11**. Si fuera `box(10L)`, compilaría sin problemas porque `long -> Long` es un solo paso.',
          },
        ],
      },
      traps: [
        'Dos métodos que solo difieren en el **tipo de retorno** (`int m()` y `void m()`) NO son sobrecarga válida: dan error de método duplicado.',
        'Un literal binario `0b1101_1010` o hexadecimal `0xFF` es de tipo `int`; revisa siempre si encaja con `int` antes que con `short` o `byte`.',
        'Si tienes `m(int... a)` y `m(Integer... a)` y llamas `m(1, 2)`, puede haber ambigüedad si ambos aplican.',
      ],
      references: [
        {
          label: 'Java Language Specification SE 17 — §15.12.2 Compile-Time Step 2: Determine Method Signature',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.12.2',
          note: 'Las 3 fases oficiales de `javac`: coincidencia estricta, boxing/unboxing y aridad variable (`varargs`).',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 5: Methods',
          note: 'Sección "Overloading Methods" y tabla de orden de conversión.',
        },
      ],
      relatedQuestions: ['ch05-q01', 'ch05-q02', 'ocp17-q10', 'ocp17-q34'],
      sandboxCode: [
        'class Demo {',
        '    static void m(Integer i) { System.out.println("Integer"); }',
        '    static void m(long l) { System.out.println("long"); }',
        '    static void m(int... v) { System.out.println("varargs"); }',
        '    public static void main(String[] args) {',
        '        m(5);',
        '        m(Integer.valueOf(5));',
        '        m(1, 2);',
        '    }',
        '}',
      ],
    },
  ],
};
