export default {
  topicId: 'ch01-building-blocks',
  title: '01. Building Blocks — Guía Interactiva',
  intro:
    'Domina los cimientos de Java 17: cómo se organiza un archivo `.java`, qué nombres y literales acepta `javac`, cómo funciona `var`, y cuándo vive o muere un objeto en memoria.',
  lessons: [
    {
      id: 'structure-identifiers-literals',
      shortTitle: '1. Estructura, Nombres y Literales',
      title: 'Estructura de un archivo .java, Identificadores y Literales con _',
      analogyTitle: 'La dirección postal y las reglas del formulario',
      analogy:
        'Un archivo `.java` es como una carta oficial: primero va el país (`package`, opcional), luego los contactos (`import`, opcionales) y finalmente la casa (`class`). Si cambias ese orden, el cartero (`javac`) devuelve la carta. Igual pasa con los nombres de variables: pueden empezar con letra, `$` o `_`, pero nunca con un número ni ser `_` a secas.',
      summaryMarkdown:
        'Reglas que `javac` revisa primero:\n' +
        '• **Orden PIC obligatorio:** `package` (si hay) → `import` (si hay) → declaración de `class`/`interface`/`record`/`enum`.\n' +
        '• **Identificadores válidos:** empiezan con letra, `$` o `_` (nunca dígito). Desde Java 9, un guion bajo solo (`_`) es palabra reservada y **no compila**.\n' +
        '• **Guiones bajos en números (`_`):** solo pueden ir **entre dos dígitos** (`1_000_000`). Nunca al inicio (`_100`), al final (`100_`) ni junto al punto decimal (`1_.0`, `1._0`).\n' +
        '• **Declaración múltiple:** `int a = 1, b = 2;` es válido (mismo tipo); `int a = 1, double b = 2.0;` no compila.',
      tableMarkdown:
        '| Ejemplo | ¿Compila? | Motivo |\n' +
        '|---|---|---|\n' +
        '| `int $price_1 = 1_000;` | Sí | `$` al inicio válido; `_` entre dígitos válido. |\n' +
        '| `String _ = "x";` | No | `_` solo está prohibido desde Java 9. |\n' +
        '| `double d = 1_000_.0;` | No | `_` pegado al punto decimal `.` es ilegal. |\n' +
        '| `int a = 1, b = 2;` | Sí | Varias variables del mismo tipo en una línea. |',
      diagram: {
        title: '¿Cómo valida javac un archivo .java y sus literales?',
        subtitle: 'Cambia de escenario para ver qué rechaza el parser de Java 17.',
        scenarios: [
          {
            id: 'pic-valid',
            label: '✅ Orden PIC + Literales',
            verdict: 'OK',
            verdictLabel: 'javac: COMPILA',
            code: [
              'package app;          // P (opcional)',
              'import java.util.*;   // I (opcional)',
              'public class Demo {   // C (obligatorio)',
              '    int million = 1_000_000;',
              '}',
            ],
            nodes: [
              { id: 'n1', kind: 'start', title: '1. package app;', sub: 'Debe ir primero' },
              { id: 'n2', kind: 'ok', title: '2. import ...;', sub: 'Después de package', edgeLabel: 'OK' },
              { id: 'n3', kind: 'ok', title: '3. class Demo', sub: 'Al menos 1 tipo', edgeLabel: 'OK' },
              { id: 'n4', kind: 'ok', title: '4. 1_000_000', sub: '_ entre dígitos válido', edgeLabel: 'COMPILA' },
            ],
            note: 'El parser sigue estrictamente el orden Package → Import → Class (PIC) y verifica que los `_` solo separen dígitos.',
          },
          {
            id: 'bad-literal',
            label: '❌ _ junto al punto o inicio',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (illegal underscore)',
            code: [
              'double a = _1000.00;   // ❌ _ al inicio (es identificador)',
              'double b = 1000_.00;   // ❌ _ antes del punto',
              'String _ = "hola";     // ❌ _ solo prohibido',
            ],
            nodes: [
              { id: 'e1', kind: 'start', title: '1. Token _1000', sub: 'Empieza con _ → identificador' },
              { id: 'e2', kind: 'error', title: '2. 1000_.00', sub: '_ junto a punto decimal', edgeLabel: 'Ilegal' },
              { id: 'e3', kind: 'error', title: '3. String _', sub: '_ es keyword en Java 9+', edgeLabel: 'Ilegal' },
              { id: 'e4', kind: 'error', title: '4. Detiene compilación', sub: 'Rechazado por lexer', edgeLabel: 'ERROR' },
            ],
            note: 'Regla de oro para el examen: el guion bajo en un número solo puede ir si tiene un dígito a su izquierda Y otro dígito a su derecha.',
          },
        ],
      },
      traps: [
        'En un archivo `.java` puede haber varias clases, pero **como máximo una** puede ser `public`, y debe llamarse exactamente igual que el archivo.',
        'Los comentarios (`//`, `/* */`) pueden ir en cualquier parte, incluso antes de `package`.',
      ],
      relatedQuestions: ['ch01-q02', 'ch01-q04', 'ch01-q07', 'ch01-q09'],
      sandboxCode: [
        'int hex = 0xFF_EC;',
        'int bin = 0b1010_0101;',
        'double money = 1_250.50;',
        'int $a = 10, _b = 20;',
        'System.out.println(hex + " | " + bin + " | " + money + " | " + ($a + _b));',
      ],
    },
    {
      id: 'var-and-wrappers',
      shortTitle: '2. var, Primitivos y Wrappers',
      title: 'Inferencia de tipos con var, Primitivos y Wrappers',
      analogyTitle: 'La etiqueta automática de la caja',
      analogy:
        'Cuando escribes `var x = 10;`, no significa que `x` pueda cambiar de tipo como en JavaScript. Significa que le dices a `javac`: *"mira lo que metí a la derecha (`10` es `int`) y escribe la etiqueta `int` por mí"*. Una vez pegada la etiqueta en compilación, `x` será `int` para siempre.',
      summaryMarkdown:
        'Dónde **SÍ** y dónde **NO** puedes usar `var`:\n' +
        '• **Solo variables locales** (dentro de métodos, constructores, inicializadores o cabeceras de `for`/`try`). **Prohibido** en atributos de clase, parámetros de métodos o tipos de retorno.\n' +
        '• **Inicialización obligatoria en la misma línea:** `var x; x = 5;` y `var s = null;` **no compilan** porque `javac` no tiene tipo que inferir (aunque `var s = (String) null;` sí compila).\n' +
        '• **Primitivos vs Wrappers:** los campos de instancia primitivos se inicializan en `0`/`false` y los wrappers (`Integer`, `Boolean`) en `null`. Para convertir `String` a número usa `Integer.parseInt(s)` (devuelve `int`) o `Integer.valueOf(s)` (devuelve `Integer`).',
      tableMarkdown:
        '| Declaración | ¿Compila? | Tipo inferido / Error |\n' +
        '|---|---|---|\n' +
        '| `var x = new ArrayList<>();` | Sí | `ArrayList<Object>` (puede añadir `10` y `"30"`). |\n' +
        '| `var a = 10; a = "hola";` | No | `a` es `int`, no puede recibir `String`. |\n' +
        '| `var s = null;` | No | No se puede inferir tipo desde literal `null`. |\n' +
        '| `class A { var count = 1; }` | No | `var` no está permitido en campos de clase. |',
      diagram: {
        title: '¿Cómo infiere javac el tipo de var?',
        subtitle: 'Observa qué ocurre cuando el compilador evalúa el lado derecho del `=`.',
        scenarios: [
          {
            id: 'var-poly',
            label: '✅ var con herencia y <>',
            verdict: 'OK',
            verdictLabel: 'javac: INFIERE EN COMPILACIÓN',
            code: [
              'var list = new ArrayList<>();',
              'list.add(10);',
              'list.add("Java");',
              'System.out.println(list);',
            ],
            nodes: [
              { id: 'v1', kind: 'start', title: '1. Lee lado derecho', sub: 'new ArrayList<>()' },
              { id: 'v2', kind: 'check', title: '2. Operador diamante', sub: 'Sin tipo explícito → Object', edgeLabel: 'Infiere' },
              { id: 'v3', kind: 'ok', title: '3. Fija tipo de list', sub: 'ArrayList<Object>', edgeLabel: 'Fija' },
              { id: 'v4', kind: 'ok', title: '4. Acepta 10 y "Java"', sub: 'Ambos son Object', edgeLabel: 'COMPILA' },
            ],
            note: 'Al usar `var` con `new ArrayList<>()`, el operador diamante infiere `Object`, así que `list` es `ArrayList<Object>`.',
          },
          {
            id: 'var-fail',
            label: '❌ var null o campo de clase',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (cannot infer type)',
            code: [
              'class Demo {',
              '    var field = 10;      // ❌ campo',
              '    void m() { var n = null; } // ❌ null',
              '}',
            ],
            nodes: [
              { id: 'vf1', kind: 'start', title: '1. Revisa posición', sub: '¿Es variable local?' },
              { id: 'vf2', kind: 'error', title: '2. field es atributo', sub: 'var prohibido en campos', edgeLabel: 'No' },
              { id: 'vf3', kind: 'error', title: '3. n = null', sub: 'null no tiene tipo', edgeLabel: 'Falla' },
              { id: 'vf4', kind: 'error', title: '4. Rechaza compilación', sub: 'cannot infer type', edgeLabel: 'ERROR' },
            ],
            note: '`var` es exclusivamente para variables locales con inicializador no-null en la misma sentencia.',
          },
        ],
      },
      traps: [
        'No existe `new Integer("250")` recomendado ni `Integer("250")` sin `new`; usa `Integer.parseInt(s)` o `Integer.valueOf(s)`.',
        '`var` NO es una palabra reservada (*reserved type name*), así que `int var = 5;` (nombre de variable) ¡sí compila!',
      ],
      relatedQuestions: ['ch01-q01', 'ch01-q03', 'ch01-q08', 'ocp17-q25', 'ocp17-q40'],
      sandboxCode: [
        'var list = new ArrayList<>();',
        'list.add(10);',
        'list.add("OCP 17");',
        'String s = "1000";',
        'Integer total = 250 + Integer.parseInt(s);',
        'System.out.println(list + " -> " + total);',
      ],
    },
    {
      id: 'scope-and-gc',
      shortTitle: '3. Scope y Garbage Collection',
      title: 'Scope, Variables sin inicializar, Referencias y Garbage Collection',
      analogyTitle: 'Globos atados con cuerdas',
      analogy:
        'Un objeto en memoria (Heap) es como un **globo flotando**, y una variable es una **cuerda** que lo sostiene. Puedes atar dos cuerdas al mismo globo (`p2 = p1`). Mientras exista al menos **una** cuerda sujeta al globo, sigue vivo. En el instante en que cortas todas las cuerdas (reasignas la variable o pones `null`), el globo queda suelto y el recolector de basura (**GC**) ya puede llevárselo.',
      summaryMarkdown:
        'Reglas esenciales de vida y alcance:\n' +
        '• **Variables locales sin inicializar:** a diferencia de los campos de clase, las variables locales **no** tienen valor por defecto; leerlas sin haberles asignado valor en todos los caminos da error de compilación.\n' +
        '• **Scope y Shadowing:** dentro de un método, una variable local con el mismo nombre oculta (*shadows*) al campo de instancia; usa `this.campo` para referirte al atributo del objeto.\n' +
        '• **Elegibilidad para GC:** un objeto es elegible cuando no tiene referencias alcanzables. `System.gc()` solo **sugiere** a la JVM ejecutar el GC, nunca garantiza cuándo correrá.',
      tableMarkdown:
        '| Concepto | Regla clave en Java 17 |\n' +
        '|---|---|\n' +
        '| Variable local | Sin valor default; debe inicializarse antes de leer. |\n' +
        '| Campo de instancia | Default `0`, `false` o `null`. |\n' +
        '| `this.x` vs `x` | `this.x` accede al campo; `x` a la variable local/parámetro. |\n' +
        '| Objeto elegible para GC | Cuando 0 referencias activas apuntan a él. |',
      diagram: {
        title: '¿Cuándo queda un objeto elegible para Garbage Collection?',
        subtitle: 'Sigue las referencias en el Heap paso a paso.',
        scenarios: [
          {
            id: 'gc-eligible',
            label: '✅ Objeto suelto (Elegible)',
            verdict: 'OK',
            verdictLabel: 'Heap: Objeto A elegible para GC',
            code: [
              'Object a = new Object(); // Obj1',
              'Object b = a;            // Obj1 tiene 2 refs',
              'a = new Object();        // Obj1 tiene 1 ref (b)',
              'b = null;                // Obj1 tiene 0 refs -> Elegible!',
            ],
            nodes: [
              { id: 'g1', kind: 'start', title: '1. a = new()', sub: 'Obj1: 1 ref (a)' },
              { id: 'g2', kind: 'action', title: '2. b = a', sub: 'Obj1: 2 refs (a, b)', edgeLabel: 'Copia ref' },
              { id: 'g3', kind: 'check', title: '3. a = new()', sub: 'Obj1: 1 ref (b)', edgeLabel: 'Reasigna a' },
              { id: 'g4', kind: 'ok', title: '4. b = null', sub: 'Obj1: 0 refs → GC', edgeLabel: 'Elegible' },
            ],
            note: 'Solo cuando la última referencia (`b`) deja de apuntar a `Obj1`, ese objeto queda elegible para ser recolectado.',
          },
          {
            id: 'uninit-local',
            label: '❌ Local sin inicializar',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (might not have been initialized)',
            code: [
              'int x;',
              'boolean flag = false;',
              'if (flag) x = 10;',
              'System.out.println(x); // ❌ si flag fuera false, x no tiene valor',
            ],
            nodes: [
              { id: 'u1', kind: 'start', title: '1. int x;', sub: 'Local sin valor' },
              { id: 'u2', kind: 'check', title: '2. if (flag)', sub: 'Rama else no asigna x', edgeLabel: 'Analiza' },
              { id: 'u3', kind: 'error', title: '3. println(x)', sub: 'x no garantizado', edgeLabel: 'Falla' },
              { id: 'u4', kind: 'error', title: '4. Error de compilación', sub: 'might not have been initialized', edgeLabel: 'ERROR' },
            ],
            note: '`javac` no evalúa el valor de `flag` en tiempo de ejecución (salvo constantes `final`): exige que `x` tenga valor en TODAS las ramas posibles.',
          },
        ],
      },
      traps: [
        'Java siempre pasa **copias del valor** de la referencia al llamar un método; reasignar el parámetro dentro del método no cambia la variable original.',
        'Declarar una variable dentro de un `if { int a = 1; }` impide usarla fuera de esas llaves.',
      ],
      relatedQuestions: ['ch01-q05', 'ch01-q06', 'ocp17-q09', 'ocp17-q23', 'ocp17-q50'],
      sandboxCode: [
        'class Pet {',
        '    String name;',
        '    Pet(String name) { this.name = name; }',
        '}',
        'class Demo {',
        '    public static void main(String[] args) {',
        '        Pet p1 = new Pet("Dog");',
        '        Pet p2 = p1;',
        '        p1.name = "Cat";',
        '        System.out.println(p1.name + " - " + p2.name);',
        '    }',
        '}',
      ],
    },
  ],
};
