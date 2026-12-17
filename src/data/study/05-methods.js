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
        '• **Variables de instancia `final`:** deben quedar inicializadas **antes de que termine el constructor** (en la declaración, en un bloque inicializador `{}` o en **todos** los constructores).',
      tableMarkdown:
        '| Regla | ¿Compila? | Detalle |\n' +
        '|---|---|---|\n' +
        '| `final public static void m() {}` | Sí | Los modificadores pueden ir en cualquier orden antes del retorno. |\n' +
        '| `public void final m() {}` | No | `final` no puede ir después del tipo de retorno `void`. |\n' +
        '| `static void f() { instanceVar++; }` | No | Contexto `static` no ve miembros de instancia. |\n' +
        '| `final String name;` sin asignar en constructor | No | `final` de instancia debe inicializarse siempre. |',
      diagram: {
        title: '¿Por qué un contexto static no puede acceder a instancia?',
        subtitle: 'Compara el acceso directo prohibido frente al acceso válido.',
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
        ],
      },
      traps: [
        '`static final` y `final static` son igual de válidos; lo único prohibido es poner modificadores **después** del tipo de retorno.',
        'Los parámetros de un método pueden ser `final` (`void m(final int x)`), pero nunca `static`.',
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
        subtitle: 'Observa la diferencia entre mutar el objeto y reasignar el parámetro.',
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
        ],
      },
      traps: [
        'Pasar `null` a un `varargs` (`m((String) null)` vs `m((String[]) null)`): el primero pasa un array de longitud 1 con `[null]`; el segundo pasa `null` como el array entero (y `arr.length` lanzará `NullPointerException`).',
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
            note: 'Java jamás hace *widening + autoboxing* en la misma llamada. En cambio, `Long` sí puede hacer *unboxing + widening* (`Long` → `long` → `double`? No directo a `double` salvo `long` primitivo; `Long` → `long` sí).',
          },
        ],
      },
      traps: [
        'Dos métodos que solo difieren en el **tipo de retorno** (`int m()` y `void m()`) NO son sobrecarga válida: dan error de método duplicado.',
        'Un literal binario `0b1101_1010` es de tipo `int`; revisa siempre si encaja con `int` antes que con `short` o `byte`.',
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
