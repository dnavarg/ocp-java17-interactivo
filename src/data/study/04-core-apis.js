export default {
  topicId: 'ch04-core-apis',
  title: '04. Core APIs — Guía Interactiva',
  intro:
    'Aprende a dominar las APIs centrales de Java 17: inmutabilidad de `String` vs `StringBuilder`, Text Blocks, utilidades de `Arrays`/`Math`, y fechas/horas con `Period`, `Duration` y DST.',
  lessons: [
    {
      id: 'strings-textblocks-sb',
      shortTitle: '1. String, StringBuilder y Text Blocks',
      title: 'Inmutabilidad de String, String Pool, StringBuilder y Text Blocks',
      analogyTitle: 'Tinta permanente vs pizarra borrable',
      analogy:
        '`String` es como escribir con **tinta permanente** en un papel: si llamas a `s.concat("!")` o `s.replace(...)` pero no guardas el papel nuevo (`s = ...`), el papel original sigue igual. En cambio, `StringBuilder` es una **pizarra borrable**: cada `append` modifica directamente la misma pizarra sin crear copias nuevas.',
      summaryMarkdown:
        'Reglas que debes recordar:\n' +
        '• **String Pool (`==` vs `.equals()`):** los literales idénticos (`"java"` y `"java"`) y las concatenaciones constantes en compilación (`"ja" + "va"`) comparten referencia en el Pool (`==` es `true`), pero `new String("java")` o resultados en runtime (`s.trim()` cuando cambia) crean otro objeto (`==` puede ser `false`, `.equals()` es `true`).\n' +
        '• **Text Blocks (`"""`):** las comillas de apertura **obligan** un salto de línea justo después de `"""` (`"""hola"""` no compila). `indent(n)` y `stripIndent()` normalizan saltos de línea y espacios.\n' +
        '• **StringBuilder:** es mutable; `sb.append("x")`, `insert(...)` y `delete(...)` modifican `sb` in-place y devuelven `this`. ¡Ojo! `sb.substring(...)` devuelve un **`String`** nuevo y **no** modifica `sb`.',
      tableMarkdown:
        '| Operación | ¿Cambia el objeto original? | `==` vs `.equals()` |\n' +
        '|---|---|---|\n' +
        '| `String s = "a"; s.concat("b");` | No (`s` sigue siendo `"a"`) | — |\n' +
        '| `var sb = new StringBuilder("a"); sb.append("b");` | Sí (`sb` es `"ab"`) | — |\n' +
        '| `sb.substring(0, 1);` | No (retorna un `String` aparte) | — |\n' +
        '| `String a = "hi"; String b = new String("hi");` | — | `a == b` es `false`; `a.equals(b)` es `true`. |\n' +
        '| `String t = """hi""";` | No compila | Falta salto de línea tras `"""`. |',
      diagram: {
        title: '¿Por qué String no cambia y cómo funciona el String Pool?',
        subtitle: 'Compara el comportamiento en memoria de `String`, `new String`, Text Blocks y `StringBuilder`.',
        scenarios: [
          {
            id: 'string-pool',
            label: '✅ String Pool vs new String',
            verdict: 'OK',
            verdictLabel: '== compara referencias; equals() compara contenido',
            code: [
              'String s1 = "Java";',
              'String s2 = "Java";',
              'String s3 = new String("Java");',
              'System.out.println((s1 == s2) + " " + (s1 == s3) + " " + s1.equals(s3));',
            ],
            nodes: [
              { id: 'sp1', kind: 'start', title: '1. s1 = "Java"', sub: 'Entra al String Pool' },
              { id: 'sp2', kind: 'ok', title: '2. s2 = "Java"', sub: 'Reusa misma ref (s1==s2)', edgeLabel: 'Pool' },
              { id: 'sp3', kind: 'check', title: '3. new String("Java")', sub: 'Crea objeto aparte en Heap', edgeLabel: 'new' },
              { id: 'sp4', kind: 'ok', title: '4. Resultado', sub: 'true false true', edgeLabel: 'Salida' },
            ],
            note: 'Los Text Blocks también entran al String Pool si tienen el mismo contenido exacto que un literal `String`.',
          },
          {
            id: 'textblock-err',
            label: '❌ Text Block en una línea',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (illegal text block open delimiter)',
            code: [
              'String ok = """',
              '    Hola""";      // ✅ Salto de línea tras """',
              'String bad = """Hola"""; // ❌ No compila',
            ],
            nodes: [
              { id: 'tb1', kind: 'start', title: '1. Lee """', sub: 'Apertura de Text Block' },
              { id: 'tb2', kind: 'check', title: '2. Busca \\n', sub: 'Obligatorio tras """', edgeLabel: 'Valida' },
              { id: 'tb3', kind: 'error', title: '3. Ve "Hola"', sub: 'Falta salto de línea', edgeLabel: 'Falla' },
              { id: 'tb4', kind: 'error', title: '4. Error de compilación', sub: 'missing line terminator', edgeLabel: 'ERROR' },
            ],
            note: 'Solo puede haber espacios en blanco entre `"""` de apertura y el salto de línea; cualquier otro carácter rompe la compilación.',
          },
          {
            id: 'sb-substring',
            label: '⚠️ StringBuilder.substring()',
            verdict: 'OK',
            verdictLabel: 'Compila, pero substring() NO muta el StringBuilder',
            code: [
              'var sb = new StringBuilder("animals");',
              'sb.substring(3);          // Devuelve "mals", sb sigue igual',
              'sb.append("!");           // Muta sb -> "animals!"',
              'System.out.println(sb);',
            ],
            nodes: [
              { id: 'sb1', kind: 'start', title: '1. sb = "animals"', sub: 'Buffer mutable en Heap' },
              { id: 'sb2', kind: 'check', title: '2. sb.substring(3)', sub: 'Retorna String "mals"', edgeLabel: 'No muta' },
              { id: 'sb3', kind: 'action', title: '3. sb.append("!")', sub: 'Modifica sb in-place', edgeLabel: 'Sí muta' },
              { id: 'sb4', kind: 'ok', title: '4. Imprime "animals!"', sub: 'substring fue ignorado', edgeLabel: 'Salida' },
            ],
            note: 'En `StringBuilder`, casi todo muta (`append`, `insert`, `delete`, `reverse`), pero `substring()`, `charAt()`, `indexOf()` y `length()` son de solo lectura.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Inmutabilidad, StringBuilder y Text Blocks',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'String s = 1 + 2 + "a";',
          's.concat("b");',
          'var sb = new StringBuilder(s);',
          'sb.append("c").substring(1, 3);',
          'String tb = """',
          '    3ac""";',
          'System.out.println(s + " | " + sb + " | " + (tb == "3ac"));',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Compila: concatenación de izquierda a derecha',
            explanation: '`javac` evalúa `1 + 2` como suma numérica (`int` `3`) y luego `3 + "a"` como concatenación a `String`, produciendo `"3a"`.',
            examTrap: 'Si la expresión fuera `"a" + 1 + 2`, el resultado sería `"a12"` porque desde el primer operando `String` todo pasa a concatenación.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Compila, pero el resultado se descarta en runtime',
            explanation: '`s.concat("b")` crea un nuevo `String` `"3ab"`, pero al no reasignarse a `s`, la variable `s` sigue apuntando a `"3a"`.',
            examTrap: 'Oracle suele poner `s.replace(...)` o `s.trim()` sin `s = ...` en medio del código para hacerte creer que `s` cambió.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Encadenamiento: append() muta, substring() NO',
            explanation: '`sb.append("c")` muta `sb` a `"3ac"` y devuelve `this`. Luego `.substring(1, 3)` devuelve un `String` (`"ac"`) que se descarta sin mutar `sb`.',
            examTrap: '¡Trampa clásica! `substring()` en `StringBuilder` retorna `String`, no `StringBuilder`, así que ni muta `sb` ni puedes encadenar `.append()` después.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Text Block válido con salto de línea tras """',
            explanation: 'Tras `"""` en la línea 5 hay salto de línea inmediato (válido). En la línea 6, la indentación común de 4 espacios se elimina, dejando exactamente `"3ac"`.',
            examTrap: 'Si `"""` estuviera en una línea nueva debajo de `3ac`, `tb` tendría un `\\n` al final y `tb == "3ac"` sería `false`.',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Veredicto final: Compila y muestra "3a | 3ac | true"',
            explanation: 'En tiempo de ejecución, `tb` y el literal `"3ac"` tienen exactamente los mismos caracteres y comparten referencia en el String Pool (`true`).',
            examTrap: 'Reconoce estos ejercicios revisando: 1) salto de línea tras `"""`, 2) asignaciones perdidas en `String`, 3) `substring` en `StringBuilder`.',
          },
        ],
      },
      traps: [
        '`String.indexOf("Java")` busca desde el índice 0; si no lo encuentra retorna `-1`. Recuerda que los métodos de `String` encadenados (`a.replace(...).trim()`) no mutan `a`.',
        'En un Text Block, la línea de cierre `"""` (o la línea no vacía menos indentada) controla la indentación incidental eliminada; poner `"""` en la misma línea al final evita un `\\n` extra.',
        '`StringBuilder.substring(start, end)` devuelve un `String` y **no** modifica el `StringBuilder` original.',
      ],
      references: [
        {
          label: 'Java Language Specification SE 17 — §3.10.6 Text Blocks',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-3.html#jls-3.10.6',
          note: 'Sintaxis oficial de delimitadores de apertura/cierre e indentación incidental en Java 17.',
        },
        {
          label: 'JDK 17 Javadoc — java.lang.StringBuilder',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/StringBuilder.html',
          note: 'Diferencia entre métodos mutadores (`append`, `delete`, `insert`) y métodos de lectura (`substring`).',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 4: Core APIs',
          note: 'Secciones "Creating and Manipulating Strings" y "Using the StringBuilder Class".',
        },
      ],
      relatedQuestions: ['ch04-q01', 'ch04-q02', 'ch04-q03', 'ch04-q09', 'ocp17-q18', 'ocp17-q19'],
      sandboxCode: [
        'String s1 = "Hello Java 17";',
        'String s2 = """',
        '    Hello Java 17""";',
        'StringBuilder sb = new StringBuilder("Hello");',
        'sb.append(" Java 17");',
        'System.out.println("Pool == : " + (s1 == s2) + " | SB equals: " + s1.equals(sb.toString()));',
      ],
    },
    {
      id: 'arrays-and-math',
      shortTitle: '2. Arrays y Math',
      title: 'Arrays (compare, mismatch, binarySearch) y Math.round',
      analogyTitle: 'El diccionario ordenado y la balanza',
      analogy:
        '`Arrays.binarySearch` es como buscar una palabra en un **diccionario**: solo funciona si las páginas están **ordenadas**. Si el diccionario está desordenado, el resultado es impredecible. Y `Arrays.compare` compara dos listas elemento por elemento como un árbitro: el primer número distinto decide quién gana (`-` si el primero es menor, `+` si es mayor, `0` si son iguales).',
      summaryMarkdown:
        'Métodos clave de `Arrays` y `Math`:\n' +
        '• **`Arrays.compare(a, b)`:** devuelve `0` si son iguales, `< 0` si `a` es menor lexicográficamente (o prefijo más corto, o `null` antes que no-`null`), `> 0` si `a` es mayor.\n' +
        '• **`Arrays.mismatch(a, b)`:** devuelve el **índice** del primer elemento diferente, o `-1` si son idénticos.\n' +
        '• **`Arrays.binarySearch(arr, key)`:** exige array ordenado; si no existe, devuelve `-(puntoDeInserción) - 1`.\n' +
        '• **`Math.round(...)`:** `Math.round(double)` retorna **`long`** (no `int`); `Math.round(float)` retorna **`int`**.',
      tableMarkdown:
        '| Llamada | Tipo de retorno / Resultado |\n' +
        '|---|---|\n' +
        '| `Arrays.compare(new int[]{1, 2}, new int[]{1, 2, 3})` | `< 0` (`-1`, prefijo más corto es menor) |\n' +
        '| `Arrays.mismatch(new int[]{1, 2}, new int[]{1, 9})` | `1` (difieren en índice 1) |\n' +
        '| `Arrays.binarySearch(new int[]{2, 4, 6}, 3)` | `-2` (se insertaría en índice 1: `-1 - 1`) |\n' +
        '| `Math.round(3.5)` (`double`) | `long` (`4L`) |\n' +
        '| `Math.round(3.5f)` (`float`) | `int` (`4`) |',
      diagram: {
        title: 'Arrays.compare vs Arrays.mismatch y tipo de Math.round',
        subtitle: 'Visualiza cómo comparan arrays, cómo calcula `binarySearch` y por qué `int x = Math.round(3.5);` falla.',
        scenarios: [
          {
            id: 'arrays-cmp',
            label: '✅ compare vs mismatch',
            verdict: 'OK',
            verdictLabel: 'compare=-1, mismatch=1',
            code: [
              'int[] a = {1, 2};',
              'int[] b = {1, 5, 9};',
              'System.out.println(Arrays.compare(a, b) + " / " + Arrays.mismatch(a, b));',
            ],
            nodes: [
              { id: 'a1', kind: 'start', title: '1. Índice 0', sub: '1 == 1 (empate)' },
              { id: 'a2', kind: 'check', title: '2. Índice 1', sub: '2 vs 5 (difieren)', edgeLabel: 'Difiere' },
              { id: 'a3', kind: 'ok', title: '3. compare(a,b)', sub: '2 < 5 → negativo (-1)', edgeLabel: 'Signo' },
              { id: 'a4', kind: 'ok', title: '4. mismatch(a,b)', sub: 'Primer índice distinto = 1', edgeLabel: 'Índice' },
            ],
            note: 'Ambos se detienen en el primer índice donde difieren: `compare` dice quién es mayor/menor y `mismatch` dice en qué posición ocurrió.',
          },
          {
            id: 'math-round',
            label: '❌ int c = Math.round(3.5)',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (possible lossy conversion long to int)',
            code: [
              'long ok = Math.round(3.5);   // ✅ 3.5 es double -> retorna long',
              'int bad = Math.round(3.5);   // ❌ long no cabe en int',
              'int ok2 = Math.round(3.5f);  // ✅ 3.5f es float -> retorna int',
            ],
            nodes: [
              { id: 'm1', kind: 'start', title: '1. Literal 3.5', sub: 'Tipo es double (64b)' },
              { id: 'm2', kind: 'check', title: '2. Overload elegido', sub: 'round(double) -> long', edgeLabel: 'Resuelve' },
              { id: 'm3', kind: 'error', title: '3. Asigna a int', sub: 'long (64b) -> int (32b)', edgeLabel: 'No cabe' },
              { id: 'm4', kind: 'error', title: '4. Error de compilación', sub: 'lossy conversion', edgeLabel: 'ERROR' },
            ],
            note: 'Trampa clásica: en Java un decimal sin `f` (`3.5`) es `double`, así que `Math.round(3.5)` devuelve `long`, no `int`.',
          },
          {
            id: 'binary-search-unsorted',
            label: '⚠️ binarySearch sin ordenar',
            verdict: 'OK',
            verdictLabel: 'Compila sin error, pero el resultado es indefinido',
            code: [
              'int[] nums = {9, 2, 5}; // ¡No está ordenado!',
              'int pos = Arrays.binarySearch(nums, 9); // Indefinido',
              'Arrays.sort(nums);      // {2, 5, 9}',
              'int ok = Arrays.binarySearch(nums, 9);  // 2 garantizado',
            ],
            nodes: [
              { id: 'bs1', kind: 'start', title: '1. {9, 2, 5}', sub: 'Array desordenado' },
              { id: 'bs2', kind: 'check', title: '2. binarySearch(9)', sub: 'Mira el centro (2)', edgeLabel: 'Salta' },
              { id: 'bs3', kind: 'action', title: '3. Busca a derecha', sub: '9 no está en {5} → falla', edgeLabel: 'Desorden' },
              { id: 'bs4', kind: 'ok', title: '4. Tras Arrays.sort', sub: 'Encuentra índice 2', edgeLabel: 'Ordenado' },
            ],
            note: '`javac` nunca comprueba si el array está ordenado; si no llamas a `Arrays.sort()` antes, el resultado de `binarySearch` es impredecible.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Arrays.compare, binarySearch y Math.round',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'int[] a = {2, 4, 6};',
          'int[] b = {2, 4, 8, 10};',
          'int cmp = Arrays.compare(a, b);',
          'int mis = Arrays.mismatch(a, b);',
          'int idx = Arrays.binarySearch(a, 5);',
          'int rounded = Math.round(4.5);',
          'System.out.println(cmp + " " + mis + " " + idx + " " + rounded);',
        ],
        steps: [
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Compila: compare y mismatch entre int[] y int[]',
            explanation: 'Ambos arrays son del mismo tipo `int[]`. `javac` acepta `Arrays.compare(a, b)` y `Arrays.mismatch(a, b)` porque retornan `int`.',
            examTrap: 'Si `a` fuera `int[]` y `b` fuera `long[]`, `Arrays.compare(a, b)` daría error de compilación por tipos incompatibles.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Compila: binarySearch sobre array ordenado',
            explanation: '`a` es `{2, 4, 6}` (ya ordenado). Al buscar `5`, no existe y su punto de inserción sería el índice `2`, así que `idx` será `-(2) - 1 = -3`.',
            examTrap: 'Recuerda la fórmula exacta cuando no se encuentra: `-(puntoDeInserción) - 1`, nunca solo `-puntoDeInserción`.',
          },
          {
            line: 6,
            javacStatus: 'ERROR',
            title: 'Error de javac: Math.round(double) retorna long',
            explanation: 'El literal `4.5` es `double`. `javac` elige `Math.round(double)` cuyo retorno es `long`, que no cabe implícitamente en `int rounded` (`possible lossy conversion from long to int`).',
            examTrap: 'Para que compile debes usar `long rounded = Math.round(4.5);` o pasar un `float` (`Math.round(4.5f)`).',
          },
          {
            line: 7,
            javacStatus: 'ERROR',
            title: 'Veredicto final: NO compila por la línea 6',
            explanation: 'Aunque `cmp` (`-1`), `mis` (`2`) e `idx` (`-3`) serían válidos en runtime, el programa entero falla al compilar en la línea 6.',
            examTrap: 'En el examen, cuando veas `Math.round(...)` o `Math.floor(...)` asignados a `int`, verifica inmediatamente el tipo del argumento y del retorno.',
          },
        ],
      },
      traps: [
        '`Arrays.binarySearch` sobre un array desordenado compila sin aviso, pero su resultado es indefinido.',
        '`Arrays.compare` no acepta dos arrays de tipos incompatibles (ej. `int[]` y `String[]`).',
        '`Math.floor(3.9)` y `Math.ceil(3.1)` retornan `double` (no `int` ni `long`), mientras `Math.round(double)` retorna `long`.',
      ],
      references: [
        {
          label: 'JDK 17 Javadoc — java.util.Arrays',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Arrays.html',
          note: 'Especificación exacta de `compare`, `mismatch`, `sort` y `binarySearch`.',
        },
        {
          label: 'JDK 17 Javadoc — java.lang.Math',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/Math.html',
          note: 'Sobrecargas de `round(double)` -> `long` y `round(float)` -> `int`.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 4: Core APIs',
          note: 'Secciones "Understanding Arrays" y "Using the Math APIs".',
        },
      ],
      relatedQuestions: ['ch04-q04', 'ch04-q05', 'ch04-q10'],
      sandboxCode: [
        'int[] a = {1, 2, 3};',
        'int[] b = {1, 2, 9};',
        'System.out.println("compare=" + Arrays.compare(a, b));',
        'System.out.println("mismatch=" + Arrays.mismatch(a, b));',
        'long r = Math.round(3.5);',
        'System.out.println("round(3.5)=" + r);',
      ],
    },
    {
      id: 'dates-periods-dst',
      shortTitle: '3. Fechas, Duration, Period y DST',
      title: 'LocalDate/ZonedDateTime, Period vs Duration, Instant y Cambio de Hora (DST)',
      analogyTitle: 'Calendario de pared vs Cronómetro',
      analogy:
        '`Period` es un **calendario de pared** (días, meses, años: "en 1 mes", `P1M`). `Duration` es un **cronómetro exacto** (horas, minutos, segundos: "en 24 horas", `PT24H`). Si le pides al calendario `LocalDate` (que no tiene reloj) que sume `Duration.ofHours(2)`, falla porque no sabe qué hora es. Y en cambio de horario de verano (**DST**), si el reloj salta de 2:00 AM a 3:00 AM, el cronómetro cuenta horas reales mientras el reloj salta.',
      summaryMarkdown:
        'Reglas clave de `java.time`:\n' +
        '• **Inmutabilidad:** `LocalDate`, `LocalTime`, `LocalDateTime`, `ZonedDateTime` e `Instant` son **inmutables** (`date.plusDays(1);` sin reasignar no cambia `date`).\n' +
        '• **`Period` vs `Duration`:** `LocalDate` solo acepta `Period` (pasar `Duration` lanza `UnsupportedTemporalTypeException` en runtime). `Instant` soporta `truncatedTo(ChronoUnit.DAYS/HOURS)` pero no sumar/restar años o meses con `ChronoUnit.YEARS/MONTHS`.\n' +
        '• **Formato ISO-8601:** `Period.ofDays(6)` imprime `P6D`; `Duration.ofMinutes(60)` normaliza a `PT1H` y `Duration.ofSeconds(5000)` normaliza a `PT1H23M20S`.\n' +
        '• **DST (Daylight Saving Time):** en primavera (*spring forward*), la hora 2:30 AM no existe y salta a 3:30 AM; en otoño (*fall back*), la 1:30 AM ocurre dos veces.',
      tableMarkdown:
        '| Tipo | ¿Tiene Fecha? | ¿Tiene Hora? | ¿Tiene Zona/DST? | ¿Acepta `Duration`? |\n' +
        '|---|---|---|---|---|\n' +
        '| `LocalDate` | Sí | No | No | No (excepción runtime) |\n' +
        '| `LocalTime` | No | Sí | No | Sí |\n' +
        '| `ZonedDateTime` | Sí | Sí | Sí | Sí |\n' +
        '| `Instant` | Sí (UTC) | Sí (UTC) | UTC | Sí |',
      diagram: {
        title: '¿Qué ocurre en LocalDate + Duration y durante un cambio DST?',
        subtitle: 'Compara el error de compatibilidad temporal con el ajuste automático de zona horaria y la trampa static de Period.',
        scenarios: [
          {
            id: 'date-duration-err',
            label: '❌ LocalDate + Duration',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: UnsupportedTemporalTypeException',
            code: [
              'var d = LocalDate.of(2026, 3, 1);',
              'd.plus(Duration.ofHours(2)); // ❌ LocalDate no tiene horas!',
            ],
            nodes: [
              { id: 'dt1', kind: 'start', title: '1. LocalDate', sub: 'Solo Año-Mes-Día' },
              { id: 'dt2', kind: 'check', title: '2. plus(Duration)', sub: 'Pide sumar segundos/horas', edgeLabel: 'Intenta' },
              { id: 'dt3', kind: 'error', title: '3. Sin campo hora', sub: 'ChronoUnit.SECONDS ausente', edgeLabel: 'Falla' },
              { id: 'dt4', kind: 'error', title: '4. Excepción Runtime', sub: 'UnsupportedTemporalTypeException', edgeLabel: 'RUNTIME' },
            ],
            note: 'El código **sí compila** porque `Duration` implementa `TemporalAmount`, pero falla al ejecutarse porque `LocalDate` no soporta horas ni segundos.',
          },
          {
            id: 'dst-spring',
            label: '✅ DST Spring Forward',
            verdict: 'OK',
            verdictLabel: 'Salta de 01:30 a 03:30 (-04:00)',
            code: [
              'var zdt = ZonedDateTime.of(2022, 3, 13, 1, 30, 0, 0, ZoneId.of("US/Eastern"));',
              'System.out.println(zdt.plusHours(1)); // 03:30-04:00',
            ],
            nodes: [
              { id: 'z1', kind: 'start', title: '1. 01:30 (-05:00)', sub: 'Antes del salto DST' },
              { id: 'z2', kind: 'action', title: '2. plusHours(1)', sub: 'Suma 1 hora real', edgeLabel: '+1h' },
              { id: 'z3', kind: 'check', title: '3. 02:00 → 03:00', sub: 'La 02:xx no existe', edgeLabel: 'Salta' },
              { id: 'z4', kind: 'ok', title: '4. 03:30 (-04:00)', sub: 'Cambia hora y offset', edgeLabel: 'Resultado' },
            ],
            note: 'En *Spring Forward*, sumar 1 hora a las 01:30 pasa a las 03:30 y actualiza el offset de `-05:00` a `-04:00`.',
          },
          {
            id: 'period-static-trap',
            label: '⚠️ Period.of(...).ofDays()',
            verdict: 'OK',
            verdictLabel: 'Compila, pero ofDays() es static e ignora el primer Period',
            code: [
              'var p = Period.ofYears(1).ofDays(5); // ¡ofDays es static!',
              'System.out.println(p);             // Imprime P5D, NO P1Y5D',
            ],
            nodes: [
              { id: 'ps1', kind: 'start', title: '1. Period.ofYears(1)', sub: 'Crea objeto P1Y' },
              { id: 'ps2', kind: 'check', title: '2. .ofDays(5)', sub: 'Método static de Period', edgeLabel: 'Ignora P1Y' },
              { id: 'ps3', kind: 'action', title: '3. Retorna P5D', sub: 'Descarta el P1Y previo', edgeLabel: 'Solo 5d' },
              { id: 'ps4', kind: 'ok', title: '4. Imprime P5D', sub: 'Para combinar usa of(1,0,5)', edgeLabel: 'Salida' },
            ],
            note: 'En `Period`, los métodos `of*()` son estáticos. Encadenarlos no suma periodos; solo el último `of*()` sobrevive.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — ZonedDateTime, DST y Period vs Duration',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'var zone = ZoneId.of("US/Eastern");',
          'var date = LocalDate.of(2022, Month.MARCH, 13);',
          'var time = LocalTime.of(1, 30);',
          'var zdt = ZonedDateTime.of(date, time, zone);',
          'zdt.plusHours(1);',
          'var p = Period.ofYears(1).ofDays(2);',
          'System.out.println(zdt.getHour() + " " + p);',
          'date.plus(Duration.ofHours(1));',
        ],
        steps: [
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Compila: construcción de ZonedDateTime antes de DST',
            explanation: 'El 13 de marzo de 2022 a la 01:30 en `US/Eastern` es justo 30 minutos antes del salto de horario de verano (de 02:00 a 03:00). Todos los tipos de `java.time` son válidos.',
            examTrap: 'En `LocalDate.of(...)` y `LocalTime.of(...)` los constructores son privados; siempre se usan métodos factory `of(...)`.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Inmutabilidad: zdt.plusHours(1) se descarta',
            explanation: 'Aunque `zdt.plusHours(1)` calcula `03:30-04:00` (saltando la hora inexistente de 02:00), el resultado no se asigna a `zdt`. `zdt` sigue siendo `01:30`.',
            examTrap: 'Si hubiéramos escrito `zdt = zdt.plusHours(1);`, `zdt.getHour()` imprimiría `3`, no `2`.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Método static encadenado en Period',
            explanation: '`Period.ofYears(1).ofDays(2)` llama al método `static` `ofDays(2)`, descartando el año. `p` vale `P2D`.',
            examTrap: 'Nunca encadenes `Period.ofYears(1).ofMonths(2)`; usa `Period.of(1, 2, 0)` o `Period.ofYears(1).plusDays(2)`.',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Salida antes de la excepción: "1 P2D"',
            explanation: '`zdt.getHour()` devuelve `1` (por la inmutabilidad de la línea 5) y `p.toString()` devuelve `"P2D"`.',
            examTrap: 'Fíjate que `System.out.println` ocurre antes de la línea 8, por lo que sí llega a imprimirse.',
          },
          {
            line: 8,
            javacStatus: 'RUNTIME',
            title: 'Lanza UnsupportedTemporalTypeException en runtime',
            explanation: '`date` es `LocalDate` (sin hora). `date.plus(Duration.ofHours(1))` compila porque `Duration` es un `TemporalAmount`, pero falla al ejecutarse al intentar sumar segundos a una fecha sin reloj.',
            examTrap: 'Distinción clave del examen: `LocalDate + Duration` **compila** pero lanza excepción en runtime; no es error de `javac`.',
          },
        ],
      },
      traps: [
        '¡Ojo con la inmutabilidad! `d.plusDays(5);` sin asignar `d = d.plusDays(5);` deja `d` intacta.',
        '`Period.of(1, 2, 3).ofDays(5)` es un método **`static`**, así que ignora el `Period.of(1, 2, 3)` anterior y devuelve solo `P5D`.',
        '`LocalDate.of(2023, 2, 29)` compila sin problemas, pero lanza `DateTimeException` en runtime porque 2023 no es bisiesto.',
      ],
      references: [
        {
          label: 'JDK 17 Javadoc — java.time.ZonedDateTime',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/time/ZonedDateTime.html',
          note: 'Comportamiento de `plusHours` y transiciones DST (*spring forward* y *fall back*).',
        },
        {
          label: 'JDK 17 Javadoc — java.time.Duration & Period',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/time/Duration.html',
          note: 'Unidades basadas en tiempo (`PT...`) frente a unidades basadas en calendario (`P...`).',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 4: Core APIs',
          note: 'Sección "Working with Dates and Times" (Period, Duration, Instant y Daylight Saving Time).',
        },
      ],
      relatedQuestions: ['ch04-q06', 'ch04-q07', 'ch04-q08', 'ocp17-q03', 'ocp17-q04', 'ocp17-q05'],
      sandboxCode: [
        'var zdt = ZonedDateTime.of(2022, 3, 13, 1, 30, 0, 0, ZoneId.of("US/Eastern"));',
        'System.out.println("Antes: " + zdt);',
        'System.out.println("Después +1h: " + zdt.plusHours(1));',
        'System.out.println("Duration 90m: " + Duration.ofMinutes(90));',
        'System.out.println("Period 6d: " + Period.ofDays(6));',
      ],
    },
  ],
};
