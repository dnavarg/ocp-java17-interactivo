export default {
  topicId: 'ch11-exceptions-localization',
  title: '11. Exceptions & Localization — Guía Interactiva',
  intro:
    'Domina el manejo de excepciones en Java 17 (`multi-catch`, jerarquía checked/unchecked), el orden inverso de cierre y excepciones suprimidas en `try-with-resources`, más `Locale`, `DateTimeFormatter` y `ResourceBundle`.',
  lessons: [
    {
      id: 'exceptions-multicatch',
      shortTitle: '1. Excepciones y Multi-catch',
      title: 'Jerarquía de Excepciones y Reglas de Multi-catch',
      analogyTitle: 'La red de seguridad ordenada de específica a general',
      analogy:
        'Los bloques `catch` son redes colocadas una debajo de otra: primero debes poner la red pequeña para peces concretos (`OutOfStockException` o `FileNotFoundException`) y abajo la red grande (`StockException` o `IOException`). Si pones la red grande arriba, `javac` protesta porque la de abajo nunca atraparía nada. Y en un `multi-catch` (`catch (A | B e)`), la variable `e` es `final` implícita.',
      summaryMarkdown:
        'Reglas clave de `catch` y `multi-catch`:\n' +
        '• **Checked vs Unchecked:** `Exception` (y sus hijas que no extienden `RuntimeException`) son **checked** (obligan `try/catch` o `throws`). `RuntimeException` y `Error` son **unchecked**.\n' +
        '• **Orden de `catch`:** las subclases deben ir **antes** que las superclases.\n' +
        '• **Multi-catch (`catch (ExA | ExB e)`):**\n' +
        '  1. Prohibido poner una subclase y su superclase juntas (`FileNotFoundException | IOException` no compila).\n' +
        '  2. La variable `e` es **effectively final**: no puedes reasignarla dentro del `catch`.',
      tableMarkdown:
        '| Regla | ¿Compila? | Motivo |\n' +
        '|---|---|---|\n' +
        '| `catch (SubEx | SuperEx e)` | No | Subclase redundante con superclase en multi-catch. |\n' +
        '| `catch (IOException | SQLException e) { e = null; }` | No | En multi-catch `e` es implícitamente `final`. |\n' +
        '| `catch (IOException e) { e = new IOException(); }` | Sí | En catch simple `e` no es `final`. |',
      diagram: {
        title: '¿Qué valida javac en un bloque multi-catch?',
        subtitle: 'Comprueba los dos errores clásicos que pueden aparecer juntos en la misma pregunta.',
        scenarios: [
          {
            id: 'multicatch-err',
            label: '❌ Subclase + reasignar e',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (alternatives related by subclassing + final e)',
            code: [
              'try { throw new FileNotFoundException(); }',
              'catch (FileNotFoundException | IOException e) { // Relacionadas',
              '    e = new IOException();                      // e es final',
              '}',
            ],
            nodes: [
              { id: 'mc1', kind: 'start', title: '1. Lee multi-catch', sub: 'FileNotFound | IO' },
              { id: 'mc2', kind: 'error', title: '2. FileNotFound ⊂ IO', sub: 'Subclase redundante', edgeLabel: 'Error 1' },
              { id: 'mc3', kind: 'error', title: '3. e = new IOException()', sub: 'e es final en multi-catch', edgeLabel: 'Error 2' },
              { id: 'mc4', kind: 'error', title: '4. Error de compilación', sub: 'Falla por ambos motivos', edgeLabel: 'ERROR' },
            ],
            note: 'En multi-catch usa solo excepciones hermanas sin relación padre-hijo y nunca reasignes `e`.',
          },
          {
            id: 'multicatch-ok',
            label: '✅ Hermanas sin reasignar',
            verdict: 'OK',
            verdictLabel: 'javac: COMPILA',
            code: [
              'try { if (true) throw new IOException("disk"); }',
              'catch (IOException | IllegalArgumentException e) {',
              '    System.out.println("Capturada: " + e.getMessage());',
              '}',
            ],
            nodes: [
              { id: 'mo1', kind: 'start', title: '1. IOEx | IllegalArgEx', sub: 'No tienen relación directa' },
              { id: 'mo2', kind: 'ok', title: '2. Solo lee e', sub: 'No reasigna e', edgeLabel: 'OK' },
              { id: 'mo3', kind: 'ok', title: '3. Tipo efectivo común', sub: 'Exception', edgeLabel: 'Inferido' },
              { id: 'mo4', kind: 'ok', title: '4. Maneja ambas', sub: 'Compila limpio', edgeLabel: 'COMPILA' },
            ],
            note: 'El tipo de `e` dentro del bloque es el ancestro común más cercano, suficiente para llamar `getMessage()`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Multi-catch y reglas de catch',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'void process(boolean fail) throws IOException {',
          '    try {',
          '        if (fail) throw new FileNotFoundException("missing");',
          '    } catch (FileNotFoundException | IOException e) {',
          '        e = new IOException("wrapped");',
          '        throw e;',
          '    }',
          '}',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Compilación: firma del método',
            explanation: '`process` declara `throws IOException` (checked). Esto habilita lanzar o propagar `IOException` y sus subclases.',
            examTrap: 'Si un método hijo sobrescribe `process`, puede declarar `FileNotFoundException` o nada, pero nunca `Exception`.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Compilación: throw checked dentro de try',
            explanation: '`FileNotFoundException` es subclase de `IOException` y se lanza dentro de un bloque `try`. Hasta aquí todo es válido.',
            examTrap: 'No puedes tener un `catch (SQLException e)` si el bloque `try` no puede lanzar `SQLException` (checked).',
          },
          {
            line: 4,
            javacStatus: 'ERROR',
            title: 'Error de javac: subclases relacionadas en multi-catch',
            explanation: '`FileNotFoundException` hereda de `IOException`. JLS §14.20 prohíbe listar alternativas relacionadas por herencia en un mismo `multi-catch`.',
            examTrap: 'En `multi-catch` el orden no importa (`IOException | FileNotFoundException` también falla); ninguna puede heredar de la otra.',
          },
          {
            line: 5,
            javacStatus: 'ERROR',
            title: 'Error de javac: reasignación de e en multi-catch',
            explanation: 'La variable `e` de un `multi-catch` es implícitamente `final`. Intentar `e = new IOException(...)` produce un segundo error de compilación.',
            examTrap: 'En un `catch (IOException e)` simple (de un solo tipo), `e` NO es `final` y sí puede reasignarse.',
          },
          {
            line: 4,
            javacStatus: 'ERROR',
            title: 'Veredicto final del ejercicio',
            explanation: 'NO compila con `javac 17` por dos razones en el `multi-catch`: relación padre-hijo entre excepciones y reasignación de `e`.',
            examTrap: 'Siempre revisa ambos puntos cuando veas `|` en un `catch` en el examen 1Z0-829.',
          },
        ],
      },
      traps: [
        'Si un método padre declara `throws IOException`, un método hijo que lo sobrescriba puede declarar `throws FileNotFoundException` o nada, pero nunca `throws Exception`.',
        'No puedes capturar una excepción **checked** (como `IOException` o `SQLException`) si el bloque `try` no la lanza ni llama a ningún método que la declare en `throws`.',
        'En un `multi-catch`, el parámetro `e` es `final` implícito y las clases no pueden tener relación de herencia entre sí.',
      ],
      relatedQuestions: ['ch11-q05', 'ocp17-q45'],
      sandboxCode: [
        'try {',
        '    throw new IllegalArgumentException("dato inválido");',
        '} catch (IllegalArgumentException | IllegalStateException e) {',
        '    System.out.println("Capturada: " + e.getMessage());',
        '}',
      ],
      references: [
        {
          label: 'Oracle JLS SE 17 — §11.2 & §14.20 (Exceptions & Multi-catch)',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-14.html#jls-14.20',
          note: 'Reglas formales de multi-catch, parámetro final implícito y excepciones alcanzables.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 11',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/Exception.html',
          note: 'Sección "Handling Exceptions" y jerarquía checked vs unchecked.',
        },
      ],
    },
    {
      id: 'try-with-resources-suppressed',
      shortTitle: '2. Try-with-resources y Suppressed',
      title: 'try-with-resources, AutoCloseable y Suppressed Exceptions',
      analogyTitle: 'Cerrar las puertas en orden inverso al que las abriste',
      analogy:
        'Si abres primero la puerta `d1` y luego la `d2` dentro de `try (var d1 = ...; var d2 = ...)`, Java siempre cierra en **orden inverso (LIFO)**: primero `d2.close()`, luego `d1.close()`, y **después** ejecuta `catch` y `finally`. Y si ocurre un incendio dentro del `try` (excepción primaria) y otra falla al cerrar la puerta (`close()`), la excepción del `try` es la **principal** y la de `close()` va en la mochila como **suppressed** (`e.getSuppressed()`).',
      summaryMarkdown:
        'Reglas clave de `try-with-resources`:\n' +
        '• **Requisito:** todo recurso en `try (...)` debe implementar `AutoCloseable` (o `Closeable`) y su `close()` debe ser `public`.\n' +
        '• **Orden exacto de ejecución:** cuerpo `try` → `close()` en **orden inverso** → `catch` → `finally`.\n' +
        '• **Excepciones suprimidas:** si `try` lanza una excepción y `close()` lanza otra, gana la del `try` y la del `close()` queda adjunta en `e.getSuppressed()`.\n' +
        '• **Variables externas:** desde Java 9 puedes usar una variable declarada antes del `try` (`try (d1)`), siempre que sea `final` o *effectively final*.',
      tableMarkdown:
        '| Orden | Paso en `try (d1; d2) { ... } finally { ... }` |\n' +
        '|---|---|\n' +
        '| 1 | Se ejecuta el cuerpo del `try` |\n' +
        '| 2 | Se cierra `d2.close()` (el último abierto) |\n' +
        '| 3 | Se cierra `d1.close()` (el primero abierto) |\n' +
        '| 4 | Se ejecuta `catch` (si hubo excepción) y luego `finally` |',
      diagram: {
        title: 'Orden de cierre LIFO y Excepción Primaria vs Suppressed',
        subtitle: 'Sigue el flujo exacto cuando `try` y `close()` lanzan excepciones o la variable no es final.',
        scenarios: [
          {
            id: 'twr-order',
            label: '✅ Orden de cierre (d1, d2 -> T21F)',
            verdict: 'OK',
            verdictLabel: 'Salida: T21F',
            code: [
              'try (var d1 = new Door("1"); var d2 = new Door("2")) {',
              '    System.out.print("T");',
              '} finally { System.out.print("F"); }',
              '// Imprime: T21F',
            ],
            nodes: [
              { id: 'tw1', kind: 'start', title: '1. Abre d1, luego d2', sub: 'En orden de declaración' },
              { id: 'tw2', kind: 'action', title: '2. Cuerpo try', sub: 'Imprime T', edgeLabel: 'T' },
              { id: 'tw3', kind: 'ok', title: '3. Cierre inverso', sub: 'd2.close() -> d1.close()', edgeLabel: '21' },
              { id: 'tw4', kind: 'ok', title: '4. finally', sub: 'Imprime F (Total: T21F)', edgeLabel: 'F' },
            ],
            note: 'Los recursos implícitos siempre se cierran **antes** de que comience cualquier `catch` o `finally` del usuario.',
          },
          {
            id: 'twr-suppressed',
            label: '⚠️ Excepción en try + close()',
            verdict: 'OK',
            verdictLabel: 'Primaria="try", Suppressed=1',
            code: [
              'try (var b = new Box()) { throw new RuntimeException("try"); }',
              'catch (Exception e) { System.out.println(e.getMessage() + " / " + e.getSuppressed().length); }',
              '// Box.close() lanzó IllegalStateException -> queda suprimida!',
            ],
            nodes: [
              { id: 'ts1', kind: 'start', title: '1. try lanza "try"', sub: 'Excepción primaria' },
              { id: 'ts2', kind: 'check', title: '2. Auto-close() lanza', sub: '"close" durante salida', edgeLabel: 'Adjunta' },
              { id: 'ts3', kind: 'ok', title: '3. catch recibe "try"', sub: 'e.getMessage() == "try"', edgeLabel: 'Primaria' },
              { id: 'ts4', kind: 'ok', title: '4. getSuppressed()[0]', sub: 'Contiene "close" (len=1)', edgeLabel: 'Suprimida' },
            ],
            note: 'La excepción del `try` nunca es reemplazada por la de `close()`; en cambio, si `finally` lanza una excepción, esa sí oculta a las anteriores.',
          },
          {
            id: 'twr-nonfinal',
            label: '❌ Recurso externo reasignado',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (not final or effectively final)',
            code: [
              'var d = new Door("1");',
              'try (d) { System.out.print("T"); }',
              'd = null; // ❌ Hace que d deje de ser effectively final!',
            ],
            nodes: [
              { id: 'tn1', kind: 'start', title: '1. var d = new Door()', sub: 'Declarada fuera del try' },
              { id: 'tn2', kind: 'check', title: '2. try (d)', sub: 'Exige effectively final', edgeLabel: 'Valida' },
              { id: 'tn3', kind: 'error', title: '3. d = null después', sub: 'Rompe effectively final', edgeLabel: 'Muta' },
              { id: 'tn4', kind: 'error', title: '4. Error de compilación', sub: 'Variable d no es final', edgeLabel: 'ERROR' },
            ],
            note: 'Aunque la reasignación ocurra *después* del `try (d)`, `javac` lo rechaza porque `d` ya no es *effectively final*.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Orden LIFO y Suppressed Exceptions',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'class Door implements AutoCloseable {',
          '    final String id;',
          '    Door(String id) { this.id = id; }',
          '    public void close() { throw new IllegalStateException("close-" + id); }',
          '}',
          'try (var d1 = new Door("1"); var d2 = new Door("2")) {',
          '    throw new RuntimeException("try");',
          '} catch (Exception e) {',
          '    System.out.println(e.getMessage() + " sup=" + e.getSuppressed().length);',
          '} finally {',
          '    System.out.println("F");',
          '}',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Compilación: implements AutoCloseable',
            explanation: '`Door` implementa `AutoCloseable`, requisito obligatorio para aparecer dentro de `try (...)`.',
            examTrap: 'Si `Door` no implementara `AutoCloseable`, `javac` fallaría en la línea 6.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Compilación: firma de close()',
            explanation: '`public void close()` cumple con `AutoCloseable.close()` y no declara checked exceptions (puede restringir `throws Exception` a nada).',
            examTrap: 'Omitir `public` en `close()` provoca error de compilación por reducir visibilidad.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Runtime: apertura d1 luego d2',
            explanation: 'Se crean `d1` ("1") y luego `d2` ("2") en orden de declaración. Ambos recursos quedan registrados para cierre automático.',
            examTrap: 'Si el constructor de `d2` lanzara excepción, `d1.close()` aún se llamaría antes de entrar al `catch`.',
          },
          {
            line: 7,
            javacStatus: 'RUNTIME',
            title: 'Runtime: try lanza excepción primaria',
            explanation: 'El cuerpo `try` lanza `RuntimeException("try")`. Antes de buscar el `catch`, la JVM ejecuta los `close()` en orden inverso (LIFO).',
            examTrap: 'Muchos piensan que primero corre `catch` y luego `close()`: es exactamente al revés.',
          },
          {
            line: 4,
            javacStatus: 'RUNTIME',
            title: 'Runtime: cierre LIFO (d2 luego d1) genera 2 suppressed',
            explanation: '`d2.close()` lanza `"close-2"` (se adjunta como `suppressed[0]`) y luego `d1.close()` lanza `"close-1"` (se adjunta como `suppressed[1]`).',
            examTrap: 'Aunque `d2.close()` falle, Java igual intenta cerrar `d1.close()`.',
          },
          {
            line: 9,
            javacStatus: 'OK',
            title: 'Runtime: catch recibe la primaria y cuenta suppressed',
            explanation: '`e.getMessage()` es `"try"` y `e.getSuppressed().length` es `2`. Imprime `try sup=2`.',
            examTrap: 'El orden en `getSuppressed()` refleja el orden de cierre: `[0]` es `close-2` y `[1]` es `close-1`.',
          },
          {
            line: 11,
            javacStatus: 'OK',
            title: 'Veredicto final: imprime "try sup=2" y luego "F"',
            explanation: 'Tras el `catch` se ejecuta `finally`, imprimiendo `F`. Clave de examen: apertura en orden, cierre en orden inverso antes de `catch`/`finally`, primaria gana y las de `close()` se suprimen.',
            examTrap: 'Si `finally` lanzara otra excepción, reemplazaría por completo a `"try"` y perderías las suprimidas.',
          },
        ],
      },
      traps: [
        'En `AutoCloseable`, `close()` es `public void close() throws Exception`. Al implementarla no puedes reducir visibilidad a package-private ni omitir `public`.',
        'Una variable externa usada en `try (res)` (Java 9+) debe ser `final` o *effectively final* en todo su ámbito, incluso después del bloque `try`.',
        'Si `finally` lanza una excepción, esta oculta tanto la excepción primaria del `try` como las excepciones suprimidas de `close()`.',
      ],
      relatedQuestions: ['ch11-q01', 'ch11-q02', 'ch11-q04', 'ocp17-q46'],
      sandboxCode: [
        'class Box implements AutoCloseable {',
        '    public void close() { throw new IllegalStateException("close"); }',
        '}',
        'class Demo {',
        '    public static void main(String[] args) {',
        '        try (var b = new Box()) { throw new RuntimeException("try"); }',
        '        catch (Exception e) {',
        '            System.out.println(e.getMessage() + " | suppressed=" + e.getSuppressed().length);',
        '        }',
        '    }',
        '}',
      ],
      references: [
        {
          label: 'Oracle JLS SE 17 — §14.20.3 (try-with-resources)',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-14.html#jls-14.20.3',
          note: 'Orden de inicialización, cierre inverso y manejo de excepciones suprimidas.',
        },
        {
          label: 'Oracle JDK 17 Javadoc — java.lang.AutoCloseable',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/AutoCloseable.html',
          note: 'Contrato de close() y diferencia con java.io.Closeable.',
        },
      ],
    },
    {
      id: 'locale-formatter-resourcebundle',
      shortTitle: '3. Locale, Formatter y ResourceBundle',
      title: 'Locale, DateTimeFormatter (Literales) y ResourceBundle Lookup',
      analogyTitle: 'La búsqueda en cascada del diccionario',
      analogy:
        '`ResourceBundle.getBundle("Zoo", fr_CA)` busca las traducciones como alguien que entra a una librería: primero pide el libro exacto de **Francia-Canadá** (`Zoo_fr_CA`), si no está pide **Francés general** (`Zoo_fr`), si tampoco está pide el **idioma de casa** (`Locale.getDefault()`, ej. `Zoo_en_US` → `Zoo_en`), y como último recurso agarra el libro base sin idioma (`Zoo.properties`).',
      summaryMarkdown:
        'Reglas clave de Localización:\n' +
        '• **Crear `Locale` en Java 17:** usa `new Locale("fr", "CA")`, `Locale.US`, `Locale.forLanguageTag("fr-CA")` o `new Locale.Builder().setLanguage("fr").setRegion("CA").build()`. (No uses el factory method de Java 19+).\n' +
        '• **`DateTimeFormatter.ofPattern(...)`:** cualquier texto literal que incluya letras (como `at` o `de`) debe ir entre **comillas simples** (`\'at\'`). Sin comillas simples lanza `IllegalArgumentException`.\n' +
        '• **`ResourceBundle` orden de búsqueda:**\n' +
        '  1. `base_lang_COUNTRY` (solicitado) → 2. `base_lang` (solicitado)\n' +
        '  3. `base_defaultLang_defaultCountry` → 4. `base_defaultLang` (solo si no se halló nada de la rama solicitada)\n' +
        '  5. `base` (si tampoco existe → `MissingResourceException`).\n' +
        '• **Herencia de claves:** una vez encontrado el bundle, si una clave falta ahí, sube hacia su padre (`base_fr` → `base`), nunca salta a la rama del default.',
      tableMarkdown:
        '| Paso | Archivo buscado (solicitado `fr_CA`, default `en_US`) |\n' +
        '|---|---|\n' +
        '| 1 | `Zoo_fr_CA.properties` |\n' +
        '| 2 | `Zoo_fr.properties` |\n' +
        '| 3 | `Zoo_en_US.properties` |\n' +
        '| 4 | `Zoo_en.properties` |\n' +
        '| 5 | `Zoo.properties` |',
      diagram: {
        title: 'Cascada de búsqueda en ResourceBundle.getBundle()',
        subtitle: 'Observa qué ocurre cuando el archivo solicitado no existe o cuando DateTimeFormatter lleva letras sin comillas.',
        scenarios: [
          {
            id: 'rb-cascade',
            label: '✅ Cascada fr_CA con default en_US',
            verdict: 'OK',
            verdictLabel: 'Encuentra Zoo_fr.properties antes de caer al default',
            code: [
              '// Default: en_US | Solicitado: fr_CA',
              '// Disponibles: Zoo.properties, Zoo_en.properties, Zoo_fr.properties',
              'ResourceBundle.getBundle("Zoo", new Locale.Builder().setLanguage("fr").setRegion("CA").build()); // Usa Zoo_fr!',
            ],
            nodes: [
              { id: 'rb1', kind: 'start', title: '1. Zoo_fr_CA', sub: 'No existe -> baja' },
              { id: 'rb2', kind: 'ok', title: '2. Zoo_fr', sub: 'Existe! Seleccionado', edgeLabel: 'Match' },
              { id: 'rb3', kind: 'action', title: '3. Padres de Zoo_fr', sub: 'Solo hereda de Zoo.properties', edgeLabel: 'Fallback' },
              { id: 'rb4', kind: 'ok', title: '4. Nunca mezcla en_US', sub: 'Ya encontró rama fr', edgeLabel: 'Listo' },
            ],
            note: 'En cuanto encuentra **cualquier** archivo de la rama solicitada (`Zoo_fr`), **nunca** vuelve atrás a usar los archivos del Locale por defecto (`Zoo_en_US`).',
          },
          {
            id: 'dtf-literal-err',
            label: '❌ DateTimeFormatter sin comillas',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: IllegalArgumentException (Unknown pattern letter)',
            code: [
              'DateTimeFormatter.ofPattern("yyyy-MM-dd \'at\' HH:mm"); // OK',
              'DateTimeFormatter.ofPattern("yyyy-MM-dd at HH:mm");   // "t" no es patrón!',
            ],
            nodes: [
              { id: 'dt1', kind: 'start', title: '1. Lee patrón', sub: 'Encuentra letra "t"' },
              { id: 'dt2', kind: 'check', title: '2. ¿Está en \'...\'?', sub: 'No tiene comillas simples', edgeLabel: 'Revisa' },
              { id: 'dt3', kind: 'error', title: '3. Letra desconocida', sub: 't no es símbolo de fecha', edgeLabel: 'Falla' },
              { id: 'dt4', kind: 'error', title: '4. Excepción en runtime', sub: 'IllegalArgumentException', edgeLabel: 'RUNTIME' },
            ],
            note: 'Para imprimir una comilla simple literal dentro del patrón se escribe doble (`\'\'`).',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — DateTimeFormatter y Locale',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'var loc = new Locale.Builder().setLanguage("es").setRegion("MX").build();',
          'var dt = LocalDateTime.of(2026, 5, 10, 14, 30);',
          'var ok = DateTimeFormatter.ofPattern("dd/MM/yyyy \'a las\' HH:mm", loc);',
          'System.out.println(dt.format(ok));',
          'var bad = DateTimeFormatter.ofPattern("dd/MM/yyyy at HH:mm", loc);',
          'System.out.println(dt.format(bad));',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Compilación: Locale.Builder en Java 17',
            explanation: '`Locale.Builder` construye `es_MX` limpiamente en Java 17 sin usar constructores deprecados ni métodos de fábrica de Java 19+.',
            examTrap: 'En Java 17, usa `Locale.Builder`, `Locale.forLanguageTag(...)` o `new Locale(...)`; los factory methods nuevos de Java 19+ no compilan.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Compilación y Runtime: literales escapados',
            explanation: '`\'a las\'` está encerrado entre comillas simples, así que `DateTimeFormatter` lo trata como texto literal. Imprime `10/05/2026 a las 14:30`.',
            examTrap: 'La `M` mayúscula es mes y `m` minúscula es minuto; invertirlas no falla en compilación, pero da números erróneos.',
          },
          {
            line: 5,
            javacStatus: 'RUNTIME',
            title: 'Runtime: IllegalArgumentException por letra "t"',
            explanation: '`javac 17` **sí compila** esta línea porque el argumento es un `String` válido. En runtime, `ofPattern` interpreta `a` (AM/PM) y luego falla en `t` con `IllegalArgumentException: Unknown pattern letter: t`.',
            examTrap: 'Cualquier letra ASCII sin comillas simples en `ofPattern` se interpreta como símbolo de fecha/hora.',
          },
          {
            line: 6,
            javacStatus: 'RUNTIME',
            title: 'Veredicto final del ejercicio',
            explanation: 'Compila con `javac 17`, imprime `10/05/2026 a las 14:30` en la línea 4 y lanza `IllegalArgumentException` en la línea 5.',
            examTrap: 'Recuerda también: si formateas un `LocalDate` con un patrón que incluye `HH:mm`, compila pero lanza `UnsupportedTemporalTypeException`.',
          },
        ],
      },
      traps: [
        '¡Ojo con los nombres de archivo en el examen! Si el bundle base es `"Captions"` y el archivo se llama `Caption_US.properties` (sin `s` ni idioma), Java **lo ignora** por completo.',
        'En Java 17 usa `new Locale(...)`, `Locale.US`, `Locale.forLanguageTag(...)` o `Locale.Builder`; los factory methods introducidos en Java 19+ no existen en 1Z0-829.',
        'Formatear un `LocalDate` con un `DateTimeFormatter` que incluye hora (`HH:mm`) o un `LocalTime` con año (`yyyy`) lanza `UnsupportedTemporalTypeException` en runtime.',
      ],
      relatedQuestions: ['ch11-q03', 'ch11-q06', 'ch11-q07', 'ocp17-q44'],
      sandboxCode: [
        'var dt = LocalDateTime.of(2026, 5, 10, 14, 30);',
        'var fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd \'at\' HH:mm");',
        'System.out.println(dt.format(fmt));',
        'System.out.println(java.text.NumberFormat.getCurrencyInstance(Locale.US).format(125.5));',
      ],
      references: [
        {
          label: 'Oracle JDK 17 Javadoc — java.util.ResourceBundle',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/ResourceBundle.html#getBundle(java.lang.String,java.util.Locale)',
          note: 'Algoritmo exacto de búsqueda de candidatos y herencia de claves.',
        },
        {
          label: 'Oracle JDK 17 Javadoc — java.time.format.DateTimeFormatter',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/time/format/DateTimeFormatter.html',
          note: 'Tabla oficial de símbolos de patrón y escape de literales con comillas simples.',
        },
      ],
    },
  ],
};
