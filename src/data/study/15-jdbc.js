export default {
  topicId: 'ch15-jdbc',
  title: '15. JDBC — Guía Interactiva',
  intro:
    'Domina JDBC en el 1Z0-829: índices 1-based de `PreparedStatement`, `executeQuery` vs `executeUpdate` vs `execute`, navegación y tipos de `ResultSet`, `CallableStatement`, transacciones y cierre de recursos.',
  lessons: [
    {
      id: 'preparedstatement-execute-methods',
      shortTitle: '1. PreparedStatement y execute*',
      title: 'PreparedStatement (1-based, Reuso) y executeQuery / executeUpdate / execute',
      analogyTitle: 'Los 3 botones correctos según tu SQL',
      analogy:
        '`PreparedStatement` tiene 3 botones: `executeQuery()` es solo para **preguntar (`SELECT`)** y devuelve una tabla (`ResultSet`); `executeUpdate()` es solo para **modificar (`INSERT`/`UPDATE`/`DELETE`)** y devuelve cuántas filas cambiaron (`int`); y `execute()` es el botón universal que devuelve `true` si salió un `ResultSet` o `false` si fue un conteo. Y recuerda: en JDBC los índices `?` siempre empiezan en **1**, nunca en 0.',
      summaryMarkdown:
        'Reglas clave de `PreparedStatement`:\n' +
        '• **Índices 1-based:** `ps.setString(0, "a")` compila en `javac`, pero lanza **`SQLException`** en runtime.\n' +
        '• **Reutilización de parámetros:** si ejecutas un `PreparedStatement` con 2 `?` y para el segundo `executeUpdate()` solo llamas `setInt(1, ...)`, el parámetro `2` **conserva el valor anterior** (no se borra salvo con `clearParameters()`).\n' +
        '• **Métodos `execute*`:**\n' +
        '  - `executeQuery()`: solo `SELECT` (con `INSERT`/`UPDATE` lanza `SQLException`).\n' +
        '  - `executeUpdate()`: `INSERT`, `UPDATE`, `DELETE` -> retorna `int` (número de filas afectadas).\n' +
        '  - `execute()`: cualquiera -> `boolean` (`true` si hay `ResultSet`, `false` si hay `updateCount`).',
      tableMarkdown:
        '| Método | SQL válido | Tipo de retorno |\n' +
        '|---|---|---|\n' +
        '| `executeQuery()` | `SELECT` | `ResultSet` |\n' +
        '| `executeUpdate()` | `INSERT`, `UPDATE`, `DELETE` | `int` (filas afectadas) |\n' +
        '| `execute()` | Cualquiera | `boolean` (`true` = `ResultSet`) |',
      diagram: {
        title: '¿Qué botón execute* usar y qué devuelve JDBC?',
        subtitle: 'Compara el flujo válido de `executeUpdate()` y `execute()` contra el error de índice 0.',
        scenarios: [
          {
            id: 'jdbc-update-ok',
            label: '✅ executeUpdate() en UPDATE',
            verdict: 'OK',
            verdictLabel: 'Retorna int (filas afectadas, ej. 2)',
            code: [
              'String qry = "UPDATE course SET COURSE_FEE = ? WHERE COURSE_LEVEL = ?";',
              'prStmt.setDouble(1, 600.00);',
              'prStmt.setInt(2, 2);',
              'int rows = prStmt.executeUpdate(); // Imprime 2 si 2 filas tenían nivel 2',
            ],
            nodes: [
              { id: 'ju1', kind: 'start', title: '1. setDouble(1, 600)', sub: '1er ? (1-based)' },
              { id: 'ju2', kind: 'ok', title: '2. setInt(2, 2)', sub: '2do ? (1-based)', edgeLabel: 'OK' },
              { id: 'ju3', kind: 'action', title: '3. executeUpdate()', sub: 'Ejecuta UPDATE en BD', edgeLabel: 'SQL' },
              { id: 'ju4', kind: 'ok', title: '4. Retorna int (2)', sub: 'No boolean, no ResultSet', edgeLabel: 'Filas' },
            ],
            note: '`executeUpdate()` siempre devuelve un entero (`int`) con la cantidad de filas modificadas, nunca `true`/`false`.',
          },
          {
            id: 'jdbc-zero-err',
            label: '❌ Índice 0 o executeQuery(INSERT)',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: SQLException',
            code: [
              'ps.setString(0, "Lion");  // ❌ Índice 0 inválido -> SQLException',
              'ps.executeQuery("INSERT INTO zoo VALUES (1)"); // ❌ INSERT en executeQuery',
            ],
            nodes: [
              { id: 'jz1', kind: 'start', title: '1. Compila en javac', sub: 'Firmas válidas' },
              { id: 'jz2', kind: 'error', title: '2. setString(0, ...)', sub: 'JDBC empieza en 1', edgeLabel: 'Error 1' },
              { id: 'jz3', kind: 'error', title: '3. executeQuery(INSERT)', sub: 'No devuelve ResultSet', edgeLabel: 'Error 2' },
              { id: 'jz4', kind: 'error', title: '4. Lanza SQLException', sub: 'Fallo en tiempo de ejecución', edgeLabel: 'RUNTIME' },
            ],
            note: 'En `PreparedStatement`, usa las versiones sin argumentos (`ps.executeUpdate()`), y recuerda numerar desde `1`.',
          },
          {
            id: 'jdbc-execute-bool',
            label: '✅ execute() universal',
            verdict: 'OK',
            verdictLabel: 'Retorna boolean (true = ResultSet, false = updateCount)',
            code: [
              'boolean isResultSet = ps.execute();',
              'if (isResultSet) { ResultSet rs = ps.getResultSet(); }',
              'else { int count = ps.getUpdateCount(); }',
            ],
            nodes: [
              { id: 'je1', kind: 'start', title: '1. ps.execute()', sub: 'Acepta cualquier SQL' },
              { id: 'je2', kind: 'check', title: '2. ¿Retornó true?', sub: 'Significa que hay ResultSet', edgeLabel: 'Evalúa' },
              { id: 'je3', kind: 'ok', title: '3. true -> getResultSet()', sub: 'Para SELECT', edgeLabel: 'Sí' },
              { id: 'je4', kind: 'ok', title: '4. false: getUpdateCount()', sub: 'Para INSERT/UPDATE/DELETE', edgeLabel: 'No' },
            ],
            note: '`execute()` es útil cuando no sabes de antemano si el SQL es una consulta o una actualización.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Reuso de PreparedStatement',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'String sql = "INSERT INTO names VALUES (?, ?)";',
          'try (PreparedStatement ps = conn.prepareStatement(sql)) {',
          '    ps.setInt(1, 10);',
          '    ps.setString(2, "Ada");',
          '    ps.executeUpdate();',
          '    ps.setInt(1, 20);',
          '    ps.executeUpdate();',
          '}',
        ],
        steps: [
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Paso 1: prepareStatement(sql) en try-with-resources',
            explanation: '`PreparedStatement` extiende `Statement` y `AutoCloseable`, así que se cierra automáticamente al salir del `try`.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Paso 2: Parámetros 1 y 2 (1-based)',
            explanation: 'Se asigna `10` al parámetro `1` y `"Ada"` al parámetro `2`. Ambos índices son válidos (empiezan en `1`).',
            examTrap: 'Si hubiera `ps.setInt(0, 10)`, compilaría sin errores pero lanzaría `SQLException` en runtime.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Paso 3: Primer executeUpdate()',
            explanation: 'Inserta `(10, "Ada")` y retorna `1` (fila insertada).',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Paso 4: Reuso sin reasignar parámetro 2',
            explanation: 'Se actualiza solo el parámetro `1` a `20`. El parámetro `2` **conserva** su valor anterior (`"Ada"`).',
            examTrap: 'Muchos piensan que `executeUpdate()` limpia los parámetros, pero NO es así: solo `clearParameters()` los borra.',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Veredicto: Compila y guarda (10, "Ada") y (20, "Ada")',
            explanation: 'El segundo `executeUpdate()` no falla por falta de parámetro `2`; reutiliza `"Ada"` e inserta `(20, "Ada")`.',
          },
        ],
      },
      traps: [
        'Si reutilizas un `PreparedStatement`, cada `setX(...)` sobreescribe solo esa posición; las demás conservan su valor de la llamada anterior.',
        '`ps.setString(0, "x")` **compila** en `javac`, pero siempre lanza `SQLException` en runtime.',
        'Llamar `ps.executeQuery("SELECT ...")` pasando un `String` sobre un `PreparedStatement` no es la forma correcta: usa `ps.executeQuery()` sin argumentos.',
      ],
      relatedQuestions: ['ch15-q01', 'ch15-q02', 'ch15-q04', 'ocp17-q49'],
      references: [
        {
          label: 'JDK 17 Javadoc — java.sql.PreparedStatement',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.sql/java/sql/PreparedStatement.html',
          note: 'Métodos setX (1-based), executeQuery, executeUpdate, execute y clearParameters.',
        },
        {
          label: 'JDK 17 Javadoc — java.sql.DriverManager',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.sql/java/sql/DriverManager.html',
          note: 'Obtención de Connection mediante URL JDBC.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 15',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0-829-p-9781119864585',
          note: 'Sección "Working with a PreparedStatement".',
        },
      ],
      sandboxCode: [
        'class JdbcDemo {',
        '    static void demo(Connection conn) throws SQLException {',
        '        try (PreparedStatement ps = conn.prepareStatement("UPDATE course SET fee = ? WHERE level = ?")) {',
        '            ps.setDouble(1, 600.0);',
        '            ps.setInt(2, 2);',
        '            int rows = ps.executeUpdate();',
        '            System.out.println("Updated rows: " + rows);',
        '        }',
        '    }',
        '    public static void main(String[] args) {',
        '        System.out.println("PreparedStatement compila con índices 1-based y executeUpdate() -> int.");',
        '    }',
        '}',
      ],
    },
    {
      id: 'resultset-callablestatement',
      shortTitle: '2. ResultSet y CallableStatement',
      title: 'ResultSet (Cursor, Tipos, Getters) y CallableStatement (OUT)',
      analogyTitle: 'El dedo apuntando antes de la primera línea de la lista',
      analogy:
        'Cuando recibes un `ResultSet`, el cursor empieza **por encima de la primera fila** (*beforeFirst*). Si intentas leer `rs.getInt(1)` sin haber bajado el dedo al menos una vez con `if (rs.next())`, JDBC lanza `SQLException` porque estás señalando al aire. Y en `CallableStatement`, si un parámetro es `OUT`, debes registrarlo antes con `registerOutParameter(...)`.',
      summaryMarkdown:
        'Reglas clave de `ResultSet` y `CallableStatement`:\n' +
        '• **Posición inicial:** `rs.next()` mueve el cursor a la siguiente fila y devuelve `false` cuando ya no hay más. Leer sin llamar `next()` (o cuando devolvió `false`) lanza **`SQLException`**.\n' +
        '• **Getters válidos:** existen `getInt`, `getLong`, `getDouble`, `getBoolean`, `getString`, `getObject`, etc. **NO existe** `rs.getChar(...)` (error de compilación en `javac`).\n' +
        '• **Tipos de `ResultSet`:** `TYPE_FORWARD_ONLY` (default), `TYPE_SCROLL_INSENSITIVE` (navega en cualquier dirección sin ver cambios externos), `TYPE_SCROLL_SENSITIVE` (ve cambios externos). Concurrencias: `CONCUR_READ_ONLY`, `CONCUR_UPDATABLE`.\n' +
        '• **`CallableStatement` (`OUT`):** antes de `cs.execute()` debes llamar `cs.registerOutParameter(index, Types.INTEGER)` (o equivalente).',
      tableMarkdown:
        '| Tipo / Método | Detalle clave |\n' +
        '|---|---|\n' +
        '| `rs.next()` obligatorio | Cursor inicia *beforeFirst* |\n' +
        '| `rs.getChar(1)` | **No existe** (no compila en `javac`) |\n' +
        '| `ResultSet.TYPE_SCROLL_INSENSITIVE` | Permite `previous()`, `first()`, `last()`, `absolute()` |\n' +
        '| `ResultSet.TYPE_SCROLL_SENSITIVE` | Igual + refleja cambios en la BD |\n' +
        '| `cs.registerOutParameter(1, Types.INTEGER)` | Obligatorio para parámetros `OUT` antes de `execute()` |',
      diagram: {
        title: 'Movimiento del cursor en ResultSet y getters válidos',
        subtitle: 'Comprueba qué pasa si lees antes de `rs.next()` o si llamas `rs.getChar(1)`.',
        scenarios: [
          {
            id: 'rs-beforefirst',
            label: '❌ Leer sin rs.next()',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: SQLException (before start of result set)',
            code: [
              'try (var rs = ps.executeQuery()) {',
              '    System.out.println(rs.getInt(1)); // ❌ Cursor está beforeFirst!',
              '}',
            ],
            nodes: [
              { id: 'rs1', kind: 'start', title: '1. executeQuery()', sub: 'Cursor en beforeFirst' },
              { id: 'rs2', kind: 'check', title: '2. ¿Llamó rs.next()?', sub: 'No lo llamó', edgeLabel: 'Omite' },
              { id: 'rs3', kind: 'error', title: '3. rs.getInt(1)', sub: 'No hay fila activa', edgeLabel: 'Falla' },
              { id: 'rs4', kind: 'error', title: '4. SQLException', sub: 'Invalid cursor state', edgeLabel: 'RUNTIME' },
            ],
            note: 'Incluso si la consulta devuelve exactamente 1 fila (como `SELECT COUNT(*)`), `if (rs.next())` sigue siendo obligatorio.',
          },
          {
            id: 'rs-ok',
            label: '✅ Con if (rs.next())',
            verdict: 'OK',
            verdictLabel: 'Cursor posicionado en Fila 1',
            code: [
              'try (var rs = ps.executeQuery()) {',
              '    if (rs.next()) System.out.println(rs.getObject(1));',
              '}',
            ],
            nodes: [
              { id: 'ro1', kind: 'start', title: '1. executeQuery()', sub: 'Cursor en beforeFirst' },
              { id: 'ro2', kind: 'ok', title: '2. rs.next() -> true', sub: 'Baja a Fila 1', edgeLabel: 'Avanza' },
              { id: 'ro3', kind: 'ok', title: '3. rs.getObject(1)', sub: 'Lee columna 1 (1-based)', edgeLabel: 'Lee' },
              { id: 'ro4', kind: 'ok', title: '4. Cierre automático', sub: 'try-with-resources cierra rs', edgeLabel: 'OK' },
            ],
            note: 'Recuerda también que en `ResultSet` los índices de columna (`getString(1)`) son 1-based.',
          },
          {
            id: 'rs-no-getchar',
            label: '❌ rs.getChar(1) en javac',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (cannot find symbol getChar)',
            code: [
              'if (rs.next()) {',
              '    char c = rs.getChar(1); // ❌ No existe getChar en ResultSet!',
              '}',
            ],
            nodes: [
              { id: 'gc1', kind: 'start', title: '1. rs.getChar(1)', sub: 'Busca método en ResultSet' },
              { id: 'gc2', kind: 'check', title: '2. Revisa API JDBC', sub: 'getInt, getString, getObject...', edgeLabel: 'Busca' },
              { id: 'gc3', kind: 'error', title: '3. No existe getChar', sub: 'Error en compilación', edgeLabel: 'Falla' },
              { id: 'gc4', kind: 'ok', title: '4. Usa getString(1)', sub: 'Y luego .charAt(0)', edgeLabel: 'Solución' },
            ],
            note: '`ResultSet` tiene getters para `boolean`, `int`, `long`, `double`, `String`, `Object`, etc., pero jamás `getChar()`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — ResultSet y CallableStatement',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'String call = "{call magic_number(?)}";',
          'try (CallableStatement cs = conn.prepareCall(call)) {',
          '    cs.registerOutParameter(1, Types.INTEGER);',
          '    cs.execute();',
          '    System.out.println(cs.getInt(1));',
          '}',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 1: Sintaxis SQL de procedimiento almacenado',
            explanation: '`{call magic_number(?)}` usa la sintaxis estándar JDBC para invocar un procedimiento almacenado con un parámetro.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Paso 2: Registro obligatorio de parámetro OUT',
            explanation: 'Antes de ejecutar, `cs.registerOutParameter(1, Types.INTEGER)` indica al driver el tipo SQL del parámetro `OUT` en la posición `1`.',
            examTrap: 'Omitir `registerOutParameter(...)` en un parámetro `OUT` compila sin problemas, pero lanza `SQLException` en runtime.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Paso 3: cs.execute()',
            explanation: 'Ejecuta el procedimiento almacenado en la base de datos.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Veredicto: Compila y lee el OUT en posición 1',
            explanation: '`cs.getInt(1)` recupera el entero devuelto por el parámetro `OUT`. Si se llamara `rs.getChar(1)` en un `ResultSet`, `javac` fallaría porque `getChar` no existe.',
          },
        ],
      },
      traps: [
        'Si intentas llamar `rs.previous()` o `rs.absolute(2)` en un `ResultSet` creado con `TYPE_FORWARD_ONLY`, lanza `SQLException`.',
        '`rs.getChar(...)` **no existe** en `java.sql.ResultSet` (error de compilación).',
        'Incluso con `SELECT COUNT(*)` que siempre devuelve 1 fila, debes llamar `rs.next()` antes de `rs.getInt(1)`.',
      ],
      relatedQuestions: ['ch15-q03', 'ch15-q06', 'ch15-q08', 'ch15-q09'],
      references: [
        {
          label: 'JDK 17 Javadoc — java.sql.ResultSet',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.sql/java/sql/ResultSet.html',
          note: 'Navegación de cursor, constantes TYPE_SCROLL_* y métodos getX.',
        },
        {
          label: 'JDK 17 Javadoc — java.sql.CallableStatement',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.sql/java/sql/CallableStatement.html',
          note: 'Uso de registerOutParameter() para parámetros OUT e INOUT.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 15',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0-829-p-9781119864585',
          note: 'Secciones "Getting Data from a ResultSet" y "Calling a CallableStatement".',
        },
      ],
      sandboxCode: [
        'System.out.println("ResultSet.TYPE_SCROLL_INSENSITIVE = " + ResultSet.TYPE_SCROLL_INSENSITIVE);',
        'System.out.println("ResultSet.CONCUR_READ_ONLY = " + ResultSet.CONCUR_READ_ONLY);',
        'System.out.println("java.sql.Types.INTEGER = " + java.sql.Types.INTEGER);',
      ],
    },
    {
      id: 'transactions-and-closing',
      shortTitle: '3. Transacciones y Cierre',
      title: 'Transacciones (setAutoCommit, commit, rollback) y Orden de Cierre',
      analogyTitle: 'El carrito de compras antes de pagar y guardar las cajas',
      analogy:
        'Por defecto en JDBC (`autoCommit = true`), cada `INSERT` se guarda al instante como comprar cosa por cosa en caja. Si pones `conn.setAutoCommit(false)`, abres un **carrito de compras**: puedes meter varios `INSERT` y decidir al final si pagas (`conn.commit()`) o vacías el carrito (`conn.rollback()`). Y al terminar la jornada, cierras en orden inverso: primero `ResultSet`, luego `PreparedStatement` y al final `Connection`.',
      summaryMarkdown:
        'Reglas clave de transacciones y recursos:\n' +
        '• **`setAutoCommit(false)`:** los cambios no son permanentes hasta llamar `conn.commit()`. Si llamas `conn.rollback()`, se deshacen todos los cambios desde el último commit.\n' +
        '• **`Savepoint`:** `var sp = conn.setSavepoint();` permite hacer `conn.rollback(sp)` parcial (solo disponible con `autoCommit == false`; si `autoCommit == true` lanza `SQLException`).\n' +
        '• **Orden de cierre:** **`ResultSet` -> `Statement`/`PreparedStatement` -> `Connection`**. En `try-with-resources`, declara `Connection`, luego `PreparedStatement` y luego `ResultSet` para que Java los cierre en orden inverso automático.',
      tableMarkdown:
        '| Operación | Efecto |\n' +
        '|---|---|\n' +
        '| `conn.setAutoCommit(false)` | Inicia transacción explícita |\n' +
        '| `conn.commit()` | Confirma todas las operaciones pendientes |\n' +
        '| `conn.rollback()` | Deshace operaciones desde el último `commit()` |\n' +
        '| `conn.rollback(sp)` | Deshace solo hasta el `Savepoint` `sp` |\n' +
        '| Orden de cierre manual | `rs.close()` -> `ps.close()` -> `conn.close()` |',
      diagram: {
        title: 'Flujo de transacción con rollback(), Savepoint y orden de cierre',
        subtitle: 'Sigue el ciclo de `setAutoCommit(false)` y el cierre automático en `try-with-resources`.',
        scenarios: [
          {
            id: 'tx-rollback',
            label: '✅ Transacción con rollback()',
            verdict: 'OK',
            verdictLabel: '0 filas guardadas tras rollback()',
            code: [
              'conn.setAutoCommit(false);',
              'ps.executeUpdate(); // Insert 1 (pendiente)',
              'ps.executeUpdate(); // Insert 2 (pendiente)',
              'conn.rollback();    // Deshace ambos inserts!',
            ],
            nodes: [
              { id: 'tx1', kind: 'start', title: '1. setAutoCommit(false)', sub: 'Modo transaccional' },
              { id: 'tx2', kind: 'action', title: '2. 2 x executeUpdate()', sub: 'Cambios sin confirmar', edgeLabel: 'Pendiente' },
              { id: 'tx3', kind: 'check', title: '3. conn.rollback()', sub: 'Revierte transacción', edgeLabel: 'Deshace' },
              { id: 'tx4', kind: 'ok', title: '4. BD intacta', sub: '0 filas insertadas', edgeLabel: 'Limpio' },
            ],
            note: 'Si después de `setAutoCommit(false)` vuelves a llamar `setAutoCommit(true)`, JDBC hace `commit()` automático de lo pendiente.',
          },
          {
            id: 'tx-close-order',
            label: '✅ Orden de cierre try-with-resources',
            verdict: 'OK',
            verdictLabel: 'Cierra en orden inverso: rs -> ps -> conn',
            code: [
              'try (Connection conn = DriverManager.getConnection(url);',
              '     PreparedStatement ps = conn.prepareStatement(sql);',
              '     ResultSet rs = ps.executeQuery()) {',
              '    while (rs.next()) { /* ... */ }',
              '} // Cierra rs, luego ps, luego conn',
            ],
            nodes: [
              { id: 'cl1', kind: 'start', title: '1. Abre conn -> ps -> rs', sub: 'Orden de declaración' },
              { id: 'cl2', kind: 'action', title: '2. Sale del try', sub: 'Inicia cierre inverso', edgeLabel: 'Fin try' },
              { id: 'cl3', kind: 'ok', title: '3. rs.close(), ps.close()', sub: 'Libera cursor y sentencia', edgeLabel: 'Inverso' },
              { id: 'cl4', kind: 'ok', title: '4. conn.close()', sub: 'Cierra conexión al final', edgeLabel: 'OK' },
            ],
            note: 'Cerrar en orden inverso evita usar recursos dependientes ya cerrados.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Transacciones y Savepoint',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'conn.setAutoCommit(false);',
          'ps1.executeUpdate();',
          'Savepoint sp = conn.setSavepoint();',
          'ps2.executeUpdate();',
          'conn.rollback(sp);',
          'conn.commit();',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 1: Desactiva autoCommit',
            explanation: 'Con `setAutoCommit(false)`, las sentencias SQL ya no se confirman automáticamente una por una.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Paso 2: Creación de Savepoint tras ps1',
            explanation: '`ps1` ya se ejecutó (pendiente). `conn.setSavepoint()` marca un punto de restauración intermedio.',
            examTrap: 'Llamar `conn.setSavepoint()` o `conn.rollback()` con `autoCommit == true` lanza `SQLException` en runtime.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Paso 3: Rollback parcial al Savepoint',
            explanation: '`conn.rollback(sp)` deshace únicamente lo ejecutado después de `sp` (es decir, `ps2`), manteniendo `ps1` pendiente.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Veredicto: Solo ps1 queda guardado tras commit()',
            explanation: '`conn.commit()` confirma `ps1` en la base de datos mientras `ps2` fue revertido.',
          },
        ],
      },
      traps: [
        'Cerrar un `Statement` cierra automáticamente su `ResultSet` actual; cerrar una `Connection` cierra sus `Statement`s. Pero en cierre manual siempre va `rs` -> `ps` -> `conn`.',
        'Llamar `conn.setSavepoint()` o `conn.rollback()` cuando `autoCommit` es `true` lanza `SQLException`.',
        'Cambiar `conn.setAutoCommit(true)` mientras hay cambios pendientes ejecuta un `commit()` implícito.',
      ],
      relatedQuestions: ['ch15-q05', 'ch15-q07'],
      references: [
        {
          label: 'JDK 17 Javadoc — java.sql.Connection',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.sql/java/sql/Connection.html',
          note: 'Métodos setAutoCommit, commit, rollback, setSavepoint y close.',
        },
        {
          label: 'JDK 17 Javadoc — java.sql.Savepoint',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.sql/java/sql/Savepoint.html',
          note: 'Puntos de guardado parciales dentro de transacciones JDBC.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 15',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0-829-p-9781119864585',
          note: 'Secciones "Controlling Data with Transactions" y "Closing Database Resources".',
        },
      ],
      sandboxCode: [
        'System.out.println("Orden recomendado de cierre: ResultSet -> PreparedStatement -> Connection");',
        'System.out.println("Con setAutoCommit(false), rollback() revierte todo hasta el último commit().");',
      ],
    },
  ],
};
