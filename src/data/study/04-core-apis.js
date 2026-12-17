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
        '• **String Pool (`==` vs `.equals()`):** los literales idénticos (`"java"` y `"java"`) comparten referencia en el Pool (`==` es `true`), pero `new String("java")` o resultados en runtime (`s.trim()` cuando cambia) crean otro objeto (`==` puede ser `false`, `.equals()` es `true`).\n' +
        '• **Text Blocks (`"""`):** las comillas de apertura **obligan** un salto de línea justo después de `"""` (`"""hola"""` no compila). `indent(n)` y `stripIndent()` normalizan saltos de línea y espacios.\n' +
        '• **StringBuilder:** es mutable; `sb.append("x")` modifica `sb` in-place y devuelve `this`.',
      tableMarkdown:
        '| Operación | ¿Cambia el objeto original? | `==` vs `.equals()` |\n' +
        '|---|---|---|\n' +
        '| `String s = "a"; s.concat("b");` | No (`s` sigue siendo `"a"`) | — |\n' +
        '| `var sb = new StringBuilder("a"); sb.append("b");` | Sí (`sb` es `"ab"`) | — |\n' +
        '| `String a = "hi"; String b = new String("hi");` | — | `a == b` es `false`; `a.equals(b)` es `true`. |\n' +
        '| `String t = """hi""";` | No compila | Falta salto de línea tras `"""`. |',
      diagram: {
        title: '¿Por qué String no cambia y cómo funciona el String Pool?',
        subtitle: 'Compara el comportamiento en memoria de `String`, `new String` y `StringBuilder`.',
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
        ],
      },
      traps: [
        '`String.indexOf("Java")` busca desde el índice 0; si no lo encuentra retorna `-1`. Recuerda que los métodos de `String` encadenados (`a.replace(...).trim()`) no mutan `a`.',
        'En un Text Block, la línea de cierre `"""` controla la indentación común eliminada (*incidental whitespace*).',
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
        '• **`Arrays.compare(a, b)`:** devuelve `0` si son iguales, `< 0` si `a` es menor lexicográficamente (o prefijo más corto), `> 0` si `a` es mayor.\n' +
        '• **`Arrays.mismatch(a, b)`:** devuelve el **índice** del primer elemento diferente, o `-1` si son idénticos.\n' +
        '• **`Arrays.binarySearch(arr, key)`:** exige array ordenado; si no existe, devuelve `-(puntoDeInserción) - 1`.\n' +
        '• **`Math.round(...)`:** `Math.round(double)` retorna **`long`** (no `int`); `Math.round(float)` retorna **`int`**.',
      tableMarkdown:
        '| Llamada | Tipo de retorno / Resultado |\n' +
        '|---|---|\n' +
        '| `Arrays.compare(new int[]{1, 2}, new int[]{1, 2, 3})` | `-1` (prefijo es menor) |\n' +
        '| `Arrays.mismatch(new int[]{1, 2}, new int[]{1, 9})` | `1` (difieren en índice 1) |\n' +
        '| `Math.round(3.5)` (`double`) | `long` (`4L`) |\n' +
        '| `Math.round(3.5f)` (`float`) | `int` (`4`) |',
      diagram: {
        title: 'Arrays.compare vs Arrays.mismatch y tipo de Math.round',
        subtitle: 'Visualiza cómo comparan arrays y por qué `int x = Math.round(3.5);` falla.',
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
        ],
      },
      traps: [
        '`Arrays.binarySearch` sobre un array desordenado compila sin aviso, pero su resultado es indefinido.',
        '`Arrays.compare` no acepta dos arrays de tipos incompatibles (ej. `int[]` y `String[]`).',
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
        '• **`Period` vs `Duration`:** `LocalDate` solo acepta `Period` (no `Duration` → `UnsupportedTemporalTypeException` en runtime). `Instant` soporta `truncatedTo(ChronoUnit.DAYS/HOURS)` pero no años/meses.\n' +
        '• **Formato ISO-8601:** `Period.ofDays(6)` imprime `P6D`; `Duration.ofMinutes(60)` imprime `PT1H` (convierte múltiplos de 60 min a horas) y `Duration.ofSeconds(5000)` imprime `PT1H23M20S` (o `PT5000S` según unidad base? ¡Ojo: `Duration.ofSeconds(5000).toString()` normaliza a `PT1H23M20S`!).\n' +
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
        subtitle: 'Compara el error de compatibilidad temporal con el ajuste automático de zona horaria.',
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
        ],
      },
      traps: [
        '¡Ojo con la inmutabilidad! `d.plusDays(5);` sin asignar `d = d.plusDays(5);` deja `d` intacta.',
        '`Period.of(1, 2, 3).ofDays(5)` es un método **`static`**, así que ignora el `Period.of(1, 2, 3)` anterior y devuelve solo `P5D`.',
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
