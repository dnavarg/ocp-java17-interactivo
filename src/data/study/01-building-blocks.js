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
          {
            id: 'two-public-classes',
            label: '❌ Dos clases public en 1 archivo',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (class B is public, should be declared in B.java)',
            code: [
              '// Archivo: A.java',
              'public class A {}',
              'public class B {} // ❌ Solo 1 public por archivo',
            ],
            nodes: [
              { id: 'p1', kind: 'start', title: '1. Archivo A.java', sub: 'Contiene class A y class B' },
              { id: 'p2', kind: 'ok', title: '2. public class A', sub: 'Coincide con A.java', edgeLabel: 'OK' },
              { id: 'p3', kind: 'error', title: '3. public class B', sub: 'Segunda clase public', edgeLabel: 'Ilegal' },
              { id: 'p4', kind: 'error', title: '4. Error de javac', sub: 'Máximo 1 tipo public', edgeLabel: 'ERROR' },
            ],
            note: 'Un archivo `.java` puede tener varias clases de nivel superior, pero como máximo una `public` (y con el nombre exacto del archivo).',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Orden PIC, identificadores y literales',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'package zoo;',
          'import java.util.*;',
          'public class Gate {',
          '    public static void main(String[] args) {',
          '        int $count = 1_000;',
          '        double _rate = 2.5_0;',
          '        int hex = 0xA_B;',
          '        System.out.println($count + _rate + hex);',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Verifica orden PIC: package primero',
            explanation: '`package zoo;` aparece antes de cualquier `import` o `class`. Solo los comentarios pueden ir antes de `package`.',
            examTrap: 'Si `import` aparece antes de `package`, `javac` falla inmediatamente en la línea del `package`.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Verifica orden PIC: import y clase public',
            explanation: '`import java.util.*;` va después de `package` y antes de `public class Gate`. Si el archivo se llama `Gate.java`, cumple la regla de único tipo `public`.',
            examTrap: 'Un archivo sin clases `public` puede llamarse como quieras; si tiene una clase `public`, el nombre del archivo debe coincidir exactamente.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Identificador $count y literal 1_000',
            explanation: '`$count` es un identificador válido porque empieza con `$`. El literal `1_000` tiene el guion bajo `_` entre dos dígitos (`1` y `0`).',
            examTrap: 'Un identificador llamado simplemente `_` no compila desde Java 9, pero `_a` o `$a` sí compilan.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Identificador _rate y literal 2.5_0',
            explanation: '`_rate` empieza con `_` seguido de letra (válido). En `2.5_0`, el `_` está entre los dígitos `5` y `0`, lejos del punto decimal `.`.',
            examTrap: 'Si fuera `2._50` o `2_.50` o `2.50_`, `javac` lanzaría error de *illegal underscore*.',
          },
          {
            line: 8,
            javacStatus: 'OK',
            title: 'Veredicto: compila y suma en runtime (1173.5)',
            explanation: '`0xA_B` es hexadecimal (`10*16 + 11 = 171`). En ejecución suma `1000 + 2.5 + 171 = 1173.5` (promovido a `double`). En el examen, valida primero PIC, luego identificadores (`_` solo no vale) y finalmente posición de `_` en literales.',
            examTrap: 'No confundas `0x` (hexadecimal, base 16) con `0b` (binario, base 2) ni con `0` inicial (octal, base 8).',
          },
        ],
      },
      traps: [
        'En un archivo `.java` puede haber varias clases, pero **como máximo una** puede ser `public`, y debe llamarse exactamente igual que el archivo.',
        'Los comentarios (`//`, `/* */`) pueden ir en cualquier parte, incluso antes de `package`.',
      ],
      references: [
        {
          label: 'JLS SE 17 — §3.8 Identifiers & §3.10.1 Integer Literals',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-3.html#jls-3.8',
          note: 'Reglas oficiales de identificadores válidos y guiones bajos en literales numéricos.',
        },
        {
          label: 'JLS SE 17 — §7.3 Compilation Units',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-7.html#jls-7.3',
          note: 'Orden obligatorio package → import → declaraciones de tipos.',
        },
        {
          label: 'OCP Java SE 17 (Selikoff & Boyarsky) — Cap. 1: Building Blocks',
          note: 'Secciones "Understanding the Class Structure", "Ordering Elements in a Class" y "Understanding Data Types".',
        },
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
          {
            id: 'var-as-name',
            label: '✅ int var = 5 (Nombre válido)',
            verdict: 'OK',
            verdictLabel: 'javac: COMPILA (var no es keyword)',
            code: [
              'int var = 5;       // ✅ var como nombre de variable',
              'var x = var + 10;  // ✅ x se infiere como int (15)',
              'System.out.println(x);',
            ],
            nodes: [
              { id: 'vn1', kind: 'start', title: '1. int var = 5', sub: 'var es reserved type name' },
              { id: 'vn2', kind: 'ok', title: '2. Válido como variable', sub: 'No es palabra clave', edgeLabel: 'OK' },
              { id: 'vn3', kind: 'ok', title: '3. var x = var + 10', sub: 'Infiere int = 15', edgeLabel: 'Infiere' },
              { id: 'vn4', kind: 'ok', title: '4. Imprime 15', sub: 'Compila y ejecuta', edgeLabel: 'COMPILA' },
            ],
            note: 'Como `var` es un *reserved type name* (no una palabra reservada), puedes usarlo como nombre de variable o método, pero nunca como nombre de clase.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Inferencia var y Wrappers',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'var list = new ArrayList<>();',
          'list.add(10);',
          'list.add("OCP");',
          'int var = 5;',
          'var total = var + Integer.parseInt("20");',
          'System.out.println(list.size() + "-" + total);',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'javac infiere ArrayList<Object>',
            explanation: '`list` es variable local con inicializador en la misma línea. Al usar `<>` sin tipo explícito, `javac` infiere `ArrayList<Object>`.',
            examTrap: 'Si la línea fuera `var list = null;` o estuviera como atributo de clase, `javac` fallaría.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Autoboxing y compatibilidad con Object',
            explanation: 'En líneas 2 y 3, `list.add(10)` hace autoboxing de `int` a `Integer` (subtipo de `Object`) y `"OCP"` también es `Object`. Ambos compilan sin error.',
            examTrap: 'Si hubiera sido `var list = new ArrayList<String>();`, `list.add(10)` fallaría en compilación.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'var usado como identificador de variable',
            explanation: '`int var = 5;` compila porque `var` no es una palabra clave reservada (*keyword*), sino un *reserved type name*.',
            examTrap: 'En cambio, `class var {}` o `interface var {}` SÍ dan error de compilación.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Veredicto: compila e imprime "2-25"',
            explanation: '`Integer.parseInt("20")` devuelve `int` `20`; `var + 20` da `int` `25`, así que `total` se infiere como `int`. Al final imprime `2-25`. En el examen, comprueba siempre: ¿es local?, ¿tiene inicializador no-null en la misma línea?',
            examTrap: '`Integer.parseInt` devuelve primitivo `int`, mientras `Integer.valueOf` devuelve objeto `Integer`.',
          },
        ],
      },
      traps: [
        'No existe `new Integer("250")` recomendado ni `Integer("250")` sin `new`; usa `Integer.parseInt(s)` o `Integer.valueOf(s)`.',
        '`var` NO es una palabra clave reservada (*keyword*), sino un *reserved type name*, así que `int var = 5;` (nombre de variable) ¡sí compila!, aunque `class var {}` falla.',
      ],
      references: [
        {
          label: 'JLS SE 17 — §14.4.1 Local Variable Declarators and Types (var)',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-14.html#jls-14.4.1',
          note: 'Reglas formales de inferencia de tipos para variables locales con `var`.',
        },
        {
          label: 'JDK 17 Javadoc — java.lang.Integer',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/Integer.html',
          note: 'Métodos `parseInt(String)` y `valueOf(String)` para conversión desde `String`.',
        },
        {
          label: 'OCP Java SE 17 (Selikoff & Boyarsky) — Cap. 1: Building Blocks',
          note: 'Sección "Inferring the Type with var" y "Using Reference Types".',
        },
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
          {
            id: 'pass-by-value',
            label: '⚠️ Paso por valor de referencia',
            verdict: 'OK',
            verdictLabel: 'Muta el objeto, pero no reasigna caller',
            code: [
              'void swap(Pet p) {',
              '    p.name = "Cat";      // ✅ cambia el objeto',
              '    p = new Pet("Bird"); // solo cambia copia local p',
              '}',
            ],
            nodes: [
              { id: 'pb1', kind: 'start', title: '1. Llama swap(p1)', sub: 'Copia la referencia a p' },
              { id: 'pb2', kind: 'action', title: '2. p.name = "Cat"', sub: 'Muta mismo objeto en Heap', edgeLabel: 'Muta' },
              { id: 'pb3', kind: 'check', title: '3. p = new Pet("Bird")', sub: 'Reasigna solo la copia p', edgeLabel: 'Reasigna' },
              { id: 'pb4', kind: 'ok', title: '4. p1 sigue en "Cat"', sub: 'Nuevo Pet("Bird") → GC', edgeLabel: 'Retorna' },
            ],
            note: 'Java siempre pasa argumentos por valor. En objetos, el valor copiado es la dirección de memoria: puedes mutar el objeto, pero reasignar el parámetro no afecta al original.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Scope, Shadowing y Garbage Collection',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 y traza las referencias en el Heap:',
        code: [
          'class Toy {',
          '    String tag;',
          '    Toy(String tag) { this.tag = tag; }',
          '    static void update(Toy t) {',
          '        t.tag = "Fixed";',
          '        t = new Toy("Temp");',
          '    }',
          '    public static void main(String[] args) {',
          '        Toy a = new Toy("Old");',
          '        Toy b = a;',
          '        update(a);',
          '        a = null;',
          '        System.out.println(b.tag);',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Shadowing resuelto con this.tag',
            explanation: 'El parámetro `tag` oculta (*shadows*) al atributo `tag`. Usar `this.tag = tag;` asigna al campo de instancia; escribir `tag = tag;` solo se asignaría al parámetro.',
            examTrap: 'Si `tag` fuera variable local sin inicializar, leerla daría error; como es campo de instancia, inicia en `null`.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Heap: nace Toy("Old") con 2 referencias',
            explanation: 'En línea 9, `a` apunta a `Toy("Old")`. En línea 10, `Toy b = a;` copia la referencia: ahora `a` y `b` sostienen el mismo objeto.',
            examTrap: 'No se crea un segundo objeto en `b = a;`; solo se copia la referencia.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'update(a) muta el objeto compartido',
            explanation: 'Al entrar a `update(a)`, `t` es una copia de la referencia `a`. `t.tag = "Fixed";` modifica el atributo del objeto original en el Heap.',
            examTrap: 'El cambio en `t.tag` SÍ es visible a través de `a` y `b`.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Reasignar t no cambia a ni b',
            explanation: '`t = new Toy("Temp");` apunta la variable local `t` a un nuevo objeto. Al terminar `update`, `t` sale de scope y `Toy("Temp")` queda elegible para GC.',
            examTrap: 'En el examen, `t = new ...` dentro de un método nunca cambia la referencia original del llamador.',
          },
          {
            line: 12,
            javacStatus: 'OK',
            title: 'a = null, pero b sigue vivo',
            explanation: '`a = null;` corta una cuerda de `Toy("Fixed")`, pero `b` todavía apunta a él, así que `Toy("Fixed")` NO es elegible para GC.',
            examTrap: 'Un objeto solo es elegible para GC cuando **cero** referencias alcanzables apuntan a él.',
          },
          {
            line: 13,
            javacStatus: 'OK',
            title: 'Veredicto: compila e imprime "Fixed"',
            explanation: '`b.tag` imprime `"Fixed"` sin lanzar `NullPointerException`. Para resolver preguntas de GC en el 1Z0-829, dibuja flechas por cada variable y cuenta qué objetos quedan con 0 flechas al final.',
            examTrap: '`System.gc()` solo sugiere ejecutar el recolector; nunca garantiza cuándo se ejecutará.',
          },
        ],
      },
      traps: [
        'Java siempre pasa **copias del valor** de la referencia al llamar un método; reasignar el parámetro dentro del método no cambia la variable original.',
        'Declarar una variable dentro de un `if { int a = 1; }` impide usarla fuera de esas llaves.',
      ],
      references: [
        {
          label: 'JLS SE 17 — §6.3 Scope of a Declaration',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-6.html#jls-6.3',
          note: 'Reglas de alcance de variables locales, parámetros y campos de clase.',
        },
        {
          label: 'JLS SE 17 — §12.6 Finalization of Class Instances',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-12.html#jls-12.6',
          note: 'Cuándo un objeto se vuelve inalcanzable y elegible para Garbage Collection.',
        },
        {
          label: 'OCP Java SE 17 (Selikoff & Boyarsky) — Cap. 1: Building Blocks',
          note: 'Secciones "Managing Variable Scope" y "Destroying Objects".',
        },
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
