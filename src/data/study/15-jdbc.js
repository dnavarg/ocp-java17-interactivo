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
        '• **Índices 1-based:** `ps.setString(0, "a")` compila, pero lanza **`SQLException`** en runtime.\n' +
        '• **Reutilización de parámetros:** si ejecutas un `PreparedStatement` con 2 `?` y para el segundo `executeUpdate()` solo llamas `setInt(1, ...)`, el parámetro `2` **conserva el valor anterior** (no se borra).\n' +
        '• **Métodos `execute*`:**\n' +
        '  - `executeQuery()`: solo `SELECT` (con `INSERT`/`UPDATE` lanza `SQLException`).\n' +
        '  - `executeUpdate()`: `INSERT`, `UPDATE`, `DELETE` → retorna `int` (número de filas afectadas).\n' +
        '  - `execute()`: cualquiera → `boolean` (`true` si hay `ResultSet`, `false` si hay `updateCount`).',
      tableMarkdown:
        '| Método | SQL válido | Tipo de retorno |\n' +
        '|---|---|---|\n' +
        '| `executeQuery()` | `SELECT` | `ResultSet` |\n' +
        '| `executeUpdate()` | `INSERT`, `UPDATE`, `DELETE` | `int` (filas afectadas) |\n' +
        '| `execute()` | Cualquiera | `boolean` (`true` = `ResultSet`) |',
      diagram: {
        title: '¿Qué botón execute* usar y qué devuelve JDBC?',
        subtitle: 'Compara el flujo válido de `executeUpdate()` contra el error de índice 0.',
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
            note: 'En `PreparedStatement`, siempre usa las versiones sin argumentos (`ps.executeUpdate()`), y recuerda numerar desde `1`.',
          },
        ],
      },
      traps: [
        'Si reutilizas un `PreparedStatement` en un bucle, cada `setX(...)` sobreescribe solo esa posición; las demás conservan su valor de la llamada anterior.',
      ],
      relatedQuestions: ['ch15-q01', 'ch15-q02', 'ch15-q04', 'ocp17-q49'],
      sandboxCode: [
        'System.out.println("executeUpdate() retorna int (filas modificadas).");',
        'System.out.println("executeQuery() retorna ResultSet para SELECT.");',
        'System.out.println("Índices en PreparedStatement son 1-based (1, 2, ...).");',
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
        '• **Posición inicial:** `rs.next()` mueve el cursor a la siguiente fila y devuelve `false` cuando ya no hay más. Leer sin llamar `next()` (o cuando devolvió `false`) lanza `SQLException`.\n' +
        '• **Getters válidos:** existen `getInt`, `getLong`, `getDouble`, `getBoolean`, `getString`, `getObject`, etc. **NO existe** `rs.getChar(...)` (error de compilación).\n' +
        '• **Tipos de `ResultSet`:** `TYPE_FORWARD_ONLY` (default), `TYPE_SCROLL_INSENSITIVE` (navega en cualquier dirección sin ver cambios externos), `TYPE_SCROLL_SENSITIVE`.\n' +
        '• **`CallableStatement` (`OUT`):** antes de `cs.execute()` debes llamar `cs.registerOutParameter(index, Types.INTEGER)` (o equivalente).',
      tableMarkdown:
        '| Tipo / Método | Detalle clave |\n' +
        '|---|---|\n' +
        '| `rs.next()` obligatorio | Cursor inicia *beforeFirst* |\n' +
        '| `rs.getChar(1)` | **No existe** (no compila) |\n' +
        '| `ResultSet.TYPE_SCROLL_INSENSITIVE` | Permite `previous()`, `first()`, `last()`, `absolute()` |\n' +
        '| `cs.registerOutParameter(1, Types.INTEGER)` | Obligatorio para parámetros `OUT` antes de `execute()` |',
      diagram: {
        title: 'Movimiento del cursor en ResultSet y uso de CallableStatement',
        subtitle: 'Comprueba qué pasa si lees antes de llamar `rs.next()`.',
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
              { id: 'ro2', kind: 'ok', title: '2. rs.next() → true', sub: 'Baja a Fila 1', edgeLabel: 'Avanza' },
              { id: 'ro3', kind: 'ok', title: '3. rs.getObject(1)', sub: 'Lee columna 1 (1-based)', edgeLabel: 'Lee' },
              { id: 'ro4', kind: 'ok', title: '4. Cierre automático', sub: 'try-with-resources cierra rs', edgeLabel: 'OK' },
            ],
            note: 'Recuerda también que en `ResultSet` tanto los índices de columna (`getString(1)`) como los parámetros `?` son 1-based.',
          },
        ],
      },
      traps: [
        'Si intentas llamar `rs.previous()` o `rs.absolute(2)` en un `ResultSet` creado con `TYPE_FORWARD_ONLY`, lanza `SQLException`.',
      ],
      relatedQuestions: ['ch15-q03', 'ch15-q06', 'ch15-q08', 'ch15-q09'],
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
        '• **`setAutoCommit(false)`:** los cambios no son visibles/permanentes hasta llamar `conn.commit()`. Si llamas `conn.rollback()`, se deshacen todos los cambios desde el último commit.\n' +
        '• **`Savepoint`:** `var sp = conn.setSavepoint();` permite hacer `conn.rollback(sp)` parcial (solo disponible con `autoCommit == false`).\n' +
        '• **Orden de cierre:** **`ResultSet` → `Statement`/`PreparedStatement` → `Connection`**. (Cerrar una `Connection` también cierra sus statements y result sets asociados, pero el examen pregunta el orden explícito correcto).',
      tableMarkdown:
        '| Operación | Efecto |\n' +
        '|---|---|\n' +
        '| `conn.setAutoCommit(false)` | Inicia transacción explícita |\n' +
        '| `conn.commit()` | Confirma todas las operaciones pendientes |\n' +
        '| `conn.rollback()` | Deshace operaciones desde el último `commit()` |\n' +
        '| Orden de cierre manual | `rs.close()` → `ps.close()` → `conn.close()` |',
      diagram: {
        title: 'Flujo de transacción con rollback() y orden de cierre',
        subtitle: 'Sigue el ciclo completo de `setAutoCommit(false)` y cierre en orden inverso.',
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
              { id: 'tx2', kind: 'action', title: '2. 2 × executeUpdate()', sub: 'Cambios sin confirmar', edgeLabel: 'Pendiente' },
              { id: 'tx3', kind: 'check', title: '3. conn.rollback()', sub: 'Revierte transacción', edgeLabel: 'Deshace' },
              { id: 'tx4', kind: 'ok', title: '4. BD intacta', sub: '0 filas insertadas', edgeLabel: 'Limpio' },
            ],
            note: 'Si después de `setAutoCommit(false)` vuelves a llamar `setAutoCommit(true)`, JDBC hace `commit()` automático de lo pendiente.',
          },
        ],
      },
      traps: [
        'Cerrar un `Statement` cierra automáticamente su `ResultSet` actual; cerrar una `Connection` cierra sus `Statement`s. Pero en cierre manual siempre va `rs` → `ps` → `conn`.',
      ],
      relatedQuestions: ['ch15-q05', 'ch15-q07'],
      sandboxCode: [
        'System.out.println("Orden recomendado de cierre: ResultSet -> PreparedStatement -> Connection");',
        'System.out.println("Con setAutoCommit(false), rollback() revierte todo hasta el último commit().");',
      ],
    },
  ],
};
