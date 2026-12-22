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
        'Los bloques `catch` son redes colocadas una debajo de otra: primero debes poner la red pequeña para peces concretos (`OutofStockException` o `FileNotFoundException`) y abajo la red grande (`StockException` o `IOException`). Si pones la red grande arriba, `javac` protesta porque la de abajo nunca atraparía nada. Y en un `multi-catch` (`catch (A | B e)`), la variable `e` es `final` implícita.',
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
              'catch (FileNotFoundException | IOException e) { // ❌ Relacionadas',
              '    e = new IOException();                      // ❌ e es final',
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
              { id: 'mo1', kind: 'start', title: '1. IOException | IllegalArg', sub: 'No tienen relación directa' },
              { id: 'mo2', kind: 'ok', title: '2. Solo lee e', sub: 'No reasigna e', edgeLabel: 'OK' },
              { id: 'mo3', kind: 'ok', title: '3. Tipo efectivo común', sub: 'Exception', edgeLabel: 'Inferido' },
              { id: 'mo4', kind: 'ok', title: '4. Maneja ambas', sub: 'Compila limpio', edgeLabel: 'COMPILA' },
            ],
            note: 'El tipo de `e` dentro del bloque es el ancestro común más cercano, suficiente para llamar `getMessage()`.',
          },
        ],
      },
      traps: [
        'Si un método padre declara `throws IOException`, un método hijo que lo sobrescriba puede declarar `throws FileNotFoundException` o nada, pero nunca `throws Exception`.',
      ],
      relatedQuestions: ['ch11-q05', 'ocp17-q45'],
      sandboxCode: [
        'try {',
        '    throw new IllegalArgumentException("dato inválido");',
        '} catch (IllegalArgumentException | IllegalStateException e) {',
        '    System.out.println("Capturada: " + e.getMessage());',
        '}',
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
        subtitle: 'Sigue el flujo exacto cuando `try` y `close()` lanzan excepciones.',
        scenarios: [
          {
            id: 'twr-order',
            label: '✅ Orden de cierre (d1, d2 -> 21F)',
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
              { id: 'tw3', kind: 'ok', title: '3. Cierre inverso', sub: 'd2.close() → d1.close()', edgeLabel: '21' },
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
        ],
      },
      traps: [
        'En `AutoCloseable`, `close()` es `public void close() throws Exception`. Al implementarla no puedes reducir visibilidad a package-private ni `final void close()` sin `public`.',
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
        '• **`DateTimeFormatter.ofPattern(...)`:** cualquier texto literal que incluya letras (como `at` o `de`) debe ir entre **comillas simples** (`\'at\'`). Sin comillas simples lanza `IllegalArgumentException`.\n' +
        '• **`ResourceBundle` orden de búsqueda:**\n' +
        '  1. `base_lang_COUNTRY` (solicitado)\n' +
        '  2. `base_lang` (solicitado)\n' +
        '  3. `base_defaultLang_defaultCountry` (solo si el solicitado no era igual al default)\n' +
        '  4. `base_defaultLang`\n' +
        '  5. `base` (bundle por defecto; si tampoco existe → `MissingResourceException`).\n' +
        '• **Herencia de claves:** una vez encontrado el bundle, si una clave falta ahí, sube hacia su padre (`base_en` → `base`), nunca salta a otra rama.',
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
        subtitle: 'Observa qué ocurre cuando el archivo solicitado no existe o cuando el nombre base está mal escrito.',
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
              { id: 'rb1', kind: 'start', title: '1. Zoo_fr_CA', sub: 'No existe → baja' },
              { id: 'rb2', kind: 'ok', title: '2. Zoo_fr', sub: '¡Existe! Seleccionado', edgeLabel: 'Match' },
              { id: 'rb3', kind: 'action', title: '3. Padres de Zoo_fr', sub: 'Solo hereda de Zoo.properties', edgeLabel: 'Fallback clave' },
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
              'DateTimeFormatter.ofPattern("yyyy-MM-dd \'at\' HH:mm"); // ✅ OK',
              'DateTimeFormatter.ofPattern("yyyy-MM-dd at HH:mm");   // ❌ "t" no es patrón!',
            ],
            nodes: [
              { id: 'dt1', kind: 'start', title: '1. Lee patrón', sub: 'Encuentra letra "t"' },
              { id: 'dt2', kind: 'check', title: '2. ¿Está en \'...\'?', sub: 'No tiene comillas simples', edgeLabel: 'Revisa' },
              { id: 'dt3', kind: 'error', title: '3. Letra desconocida', sub: 't no es símbolo de fecha', edgeLabel: 'Falla' },
              { id: 'dt4', kind: 'error', title: '4. IllegalArgumentException', sub: 'Unknown pattern letter: t', edgeLabel: 'RUNTIME' },
            ],
            note: 'Para imprimir una comilla simple literal dentro del patrón se escribe doble (`\'\'`).',
          },
        ],
      },
      traps: [
        '¡Ojo con los nombres de archivo en el examen! Si el bundle base es `"Captions"` y el archivo se llama `Caption_US.properties` (sin `s` ni idioma), Java **lo ignora** por completo.',
      ],
      relatedQuestions: ['ch11-q03', 'ch11-q06', 'ch11-q07', 'ocp17-q44'],
      sandboxCode: [
        'var dt = LocalDateTime.of(2026, 5, 10, 14, 30);',
        'var fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd \'at\' HH:mm");',
        'System.out.println(dt.format(fmt));',
        'System.out.println(java.text.NumberFormat.getCurrencyInstance(Locale.US).format(125.5));',
      ],
    },
  ],
};
