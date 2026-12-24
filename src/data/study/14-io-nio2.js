export default {
  topicId: 'ch14-io-nio2',
  title: '14. I/O & NIO.2 — Guía Interactiva',
  intro:
    'Aprende NIO.2 (`Path.resolve`, `relativize`, `normalize`, `Files.lines` vs `readAllLines`), flujos clásicos de I/O (`FileReader`/`FileWriter`, `System.console()`) y las reglas exactas de serialización en Java 17.',
  lessons: [
    {
      id: 'nio2-path-files',
      shortTitle: '1. NIO.2 Path y Files',
      title: 'Path (resolve, relativize, normalize) y Files.lines() vs readAllLines()',
      analogyTitle: 'La ruta absoluta que reinicia el GPS',
      analogy:
        '`p1.resolve(p2)` es como seguir indicaciones en el GPS: si `p2` es una ruta **relativa** (`"dogs"`), la pega al final de `p1` (`/cats/dogs`). Pero si `p2` es una ruta **absoluta** (`"/dogs"`), el GPS ignora de dónde venías y te devuelve `"/dogs"` directamente. Y `p1.relativize(p2)` exige que ambos caminos sean del mismo tipo (ambos relativos o ambos absolutos).',
      summaryMarkdown:
        'Reglas clave de NIO.2:\n' +
        '• **`Path.resolve(other)`:** si `other` es absoluto, retorna `other`; si es relativo, lo concatena a `this`. **No** limpia `.` ni `..` (para eso usa `normalize()`).\n' +
        '• **`Path.relativize(other)`:** si mezclas una ruta absoluta y una relativa, lanza **`IllegalArgumentException`** en runtime.\n' +
        '• **`Files.readAllLines(path)`:** retorna `List<String>` cargando **todo el archivo en memoria** (lanza `IOException`).\n' +
        '• **`Files.lines(path)`:** retorna `Stream<String>` **lazy** (debe cerrarse con `try-with-resources`). ¡Ojo! En `Stream` no existe `.get(i)` (error de compilación), a diferencia de `List`.',
      tableMarkdown:
        '| Llamada | Resultado / Excepción |\n' +
        '|---|---|\n' +
        '| `Path.of("/cats").resolve("dogs")` | `/cats/dogs` |\n' +
        '| `Path.of("/cats").resolve("/dogs")` | `/dogs` (ignora `/cats`) |\n' +
        '| `Path.of("/a").relativize(Path.of("b"))` | `IllegalArgumentException` (mezcla abs + rel) |\n' +
        '| `Files.readAllLines(p)` | `List<String>` (eager en memoria) |\n' +
        '| `Files.lines(p)` | `Stream<String>` (lazy, usar en `try`) |',
      diagram: {
        title: '¿Cómo resuelve, relativiza y lee archivos NIO.2?',
        subtitle: 'Compara `resolve` con ruta absoluta frente al error de `relativize` y `Stream`.',
        scenarios: [
          {
            id: 'path-resolve-abs',
            label: '✅ resolve() con ruta absoluta',
            verdict: 'OK',
            verdictLabel: 'Path.of("/cats").resolve("/dogs") -> /dogs',
            code: [
              'Path p1 = Path.of("/cats");',
              'Path p2 = Path.of("/dogs");',
              'System.out.println(p1.resolve(p2)); // /dogs',
            ],
            nodes: [
              { id: 'pr1', kind: 'start', title: '1. p1.resolve(p2)', sub: 'p2 = "/dogs"' },
              { id: 'pr2', kind: 'check', title: '2. ¿p2.isAbsolute()?', sub: 'Empieza por /', edgeLabel: 'Sí' },
              { id: 'pr3', kind: 'action', title: '3. Descarta p1', sub: 'Ignora "/cats"', edgeLabel: 'Reemplaza' },
              { id: 'pr4', kind: 'ok', title: '4. Retorna /dogs', sub: 'Devuelve p2 directo', edgeLabel: 'OK' },
            ],
            note: 'Solo concatena cuando el argumento pasado a `resolve(...)` es una ruta **relativa**.',
          },
          {
            id: 'path-relativize-err',
            label: '❌ relativize() mixto',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: IllegalArgumentException',
            code: [
              'Path abs = Path.of("/cats/a");',
              'Path rel = Path.of("dogs");',
              'abs.relativize(rel); // ❌ IllegalArgumentException!',
            ],
            nodes: [
              { id: 'rl1', kind: 'start', title: '1. abs.relativize(rel)', sub: 'Uno abs, otro rel' },
              { id: 'rl2', kind: 'check', title: '2. Verifica compatibilidad', sub: '¿Mismo tipo (abs/rel)?', edgeLabel: 'Revisa' },
              { id: 'rl3', kind: 'error', title: '3. Tipos distintos', sub: 'No hay camino relativo común', edgeLabel: 'Falla' },
              { id: 'rl4', kind: 'error', title: '4. Lanza excepción', sub: 'IllegalArgumentException', edgeLabel: 'RUNTIME' },
            ],
            note: 'Ambos `Path` deben ser relativos, o ambos absolutos (y con la misma raíz en Windows).',
          },
          {
            id: 'files-lines-stream',
            label: '❌ Stream.get(0) en Files.lines()',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (Stream no tiene .get(int))',
            code: [
              'try (Stream<String> s = Files.lines(Path.of("data.txt"))) {',
              '    System.out.println(s.get(0)); // ❌ No compila: Stream != List',
              '}',
            ],
            nodes: [
              { id: 'fl1', kind: 'start', title: '1. Files.lines(path)', sub: 'Retorna Stream<String>' },
              { id: 'fl2', kind: 'check', title: '2. s.get(0)', sub: 'Busca método get(int)', edgeLabel: 'javac' },
              { id: 'fl3', kind: 'error', title: '3. No existe en Stream', sub: 'List tiene get(); Stream no', edgeLabel: 'Falla' },
              { id: 'fl4', kind: 'ok', title: '4. Usa findFirst()', sub: 'O usa Files.readAllLines()', edgeLabel: 'Solución' },
            ],
            note: '`Files.lines()` devuelve `Stream<String>`, no `List<String>`. Para indexar con `.get(i)`, usa `Files.readAllLines()`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Path.resolve, normalize y relativize',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'Path p1 = Path.of("/zoo/./cats");',
          'Path p2 = p1.resolve("../dogs").normalize();',
          'Path p3 = Path.of("birds");',
          'System.out.println(p2);',
          'System.out.println(p2.relativize(p3));',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 1: Path.of() con segmentos .',
            explanation: '`Path.of("/zoo/./cats")` compila y crea un `Path` absoluto sin limpiar `.` todavía.',
          },
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Paso 2: resolve() relativo + normalize()',
            explanation: '`resolve("../dogs")` concatena `"../dogs"` dando `"/zoo/./cats/../dogs"`. Luego `.normalize()` elimina `.` y `cats/..`, dejando `"/zoo/dogs"`.',
            examTrap: 'Si faltara `.normalize()`, `resolve` NO eliminaría `..` por sí solo.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Paso 3: Imprime /zoo/dogs',
            explanation: 'Hasta aquí todo ejecuta y muestra `/zoo/dogs` (o `\\zoo\\dogs` en Windows).',
          },
          {
            line: 5,
            javacStatus: 'RUNTIME',
            title: 'Paso 4: relativize() entre absoluto y relativo',
            explanation: '`p2` es absoluto (`"/zoo/dogs"`) y `p3` es relativo (`"birds"`). La firma compila, pero en runtime `relativize()` lanza `IllegalArgumentException`.',
            examTrap: 'Mezclar un `Path` absoluto y uno relativo en `relativize()` SIEMPRE compila y SIEMPRE lanza `IllegalArgumentException` en runtime.',
          },
        ],
      },
      traps: [
        '`Files.walk(path)` y `Files.find(...)` también devuelven `Stream<Path>` que debes cerrar con `try-with-resources`.',
        '`Path` es inmutable: llamar `p.normalize()` sin reasignar el resultado no modifica `p`.',
        '`Files.isSameFile(p1, p2)` verifica si dos rutas apuntan al mismo archivo real y lanza `IOException` si alguno no existe (salvo que sean `equals`).',
      ],
      relatedQuestions: ['ch14-q01', 'ch14-q02', 'ch14-q04', 'ocp17-q31'],
      references: [
        {
          label: 'JDK 17 Javadoc — java.nio.file.Path',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/nio/file/Path.html',
          note: 'Especificación de resolve, relativize, normalize y Path.of.',
        },
        {
          label: 'JDK 17 Javadoc — java.nio.file.Files',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/nio/file/Files.html',
          note: 'Diferencias entre readAllLines, lines, walk y find.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 14',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0-829-p-9781119864585',
          note: 'Secciones "Interacting with NIO.2 Paths" y "Operating on Files and Directories".',
        },
      ],
      sandboxCode: [
        'Path p1 = Path.of("/cats");',
        'System.out.println("resolve rel: " + p1.resolve("kittens"));',
        'System.out.println("resolve abs: " + p1.resolve("/dogs"));',
        'System.out.println("normalize:   " + Path.of("/a/./b/../c").normalize());',
      ],
    },
    {
      id: 'io-streams-console',
      shortTitle: '2. I/O Streams y Console',
      title: 'FileReader / FileWriter con Buffers y System.console()',
      analogyTitle: 'El balde compartido y la terminal única',
      analogy:
        'Si lees caracteres de un archivo usando un balde (`char[] buffer = new char[8]`), `reader.read(buffer)` devuelve **cuántos caracteres nuevos** cayeron en el balde (`len`). Si en la última vuelta solo quedaban 2 caracteres pero escribes `writer.write(buffer)` (todo el balde de 8) en vez de `writer.write(buffer, 0, len)`, ¡escribes basura vieja que quedó en el balde! Y para obtener `Console`, solo existe `System.console()`.',
      summaryMarkdown:
        'Reglas clave de I/O clásico:\n' +
        '• **`System.console()`:** es la **única** forma de obtener `java.io.Console` (su constructor es privado; no existe `new Console()` ni `Console.getInstance()`). Devuelve `null` si se ejecuta sin terminal interactiva.\n' +
        '• **`Console.readPassword()`:** retorna **`char[]`** (no `String`) por seguridad para poder borrarlo de memoria.\n' +
        '• **`Reader.read(char[] buf)` + `Writer.write(char[] buf)`:** si `buf` tiene tamaño 8 y el archivo tiene 10 caracteres (`0123456789`), la 1ª lectura llena `[0..7]` y la 2ª sobrescribe solo `[0..1]` (`89`), dejando `[2..7]` (`234567`) intactos en el buffer. Sin `flush()`/`close()`, `FileWriter` puede dejar datos sin volcar al disco.\n' +
        '• **Byte vs Character streams:** `InputStream`/`OutputStream` trabajan con bytes crudos (`byte`); `Reader`/`Writer` trabajan con texto (`char`) y codificación.',
      tableMarkdown:
        '| Clase / Método | Uso correcto |\n' +
        '|---|---|\n' +
        '| `System.console()` | Único método fábrica para `Console` (puede retornar `null`) |\n' +
        '| `console.readPassword()` | Retorna `char[]` (no `String`) |\n' +
        '| `writer.write(buf, 0, len)` | Escribe solo los `len` caracteres leídos en la última iteración |\n' +
        '| `writer.flush()` / `close()` | Vacía el buffer interno hacia el archivo físico |',
      diagram: {
        title: '¿Por qué FileReader/FileWriter requiere (buf, 0, len) y System.console()?',
        subtitle: 'Observa el buffer de 8 chars leyendo 10 caracteres y la obtención de Console.',
        scenarios: [
          {
            id: 'buf-partial',
            label: '⚠️ Buffer compartido sin flush/len',
            verdict: 'ERROR',
            verdictLabel: 'write(buf) escribe restos; sin flush() queda vacío',
            code: [
              'char[] buf = new char[8];',
              '// 1a lectura: buf = [0,1,2,3,4,5,6,7], len = 8',
              '// 2a lectura: buf = [8,9,2,3,4,5,6,7], len = 2!',
              '// fw.write(buf) escribiría 0123456789234567 (si hace flush).',
            ],
            nodes: [
              { id: 'bf1', kind: 'start', title: '1. Lectura 1 (8 chars)', sub: 'buf = 01234567' },
              { id: 'bf2', kind: 'action', title: '2. Lectura 2 (2 chars)', sub: 'Solo pisa pos 0..1 (89)', edgeLabel: 'Sobrescribe' },
              { id: 'bf3', kind: 'check', title: '3. write(buf) vs (0,len)', sub: 'write(buf) escribe 8 chars', edgeLabel: 'Trampa' },
              { id: 'bf4', kind: 'error', title: '4. Sin flush()/close()', sub: 'Buffer no se vacía al disco', edgeLabel: 'Falta' },
            ],
            note: 'Usa `try (var fr = ...; var fw = ...)` para garantizar `close()` y `flush()`, y `fw.write(buf, 0, len)` para evitar repetir datos viejos.',
          },
          {
            id: 'console-get',
            label: '❌ new Console() vs ✅ System.console()',
            verdict: 'ERROR',
            verdictLabel: 'new Console() no compila; System.console() puede ser null',
            code: [
              'Console c1 = new Console();     // ❌ Constructor privado: no compila',
              'Console c2 = System.console();  // ✅ Compila (puede ser null)',
            ],
            nodes: [
              { id: 'cs1', kind: 'start', title: '1. new Console()', sub: 'Constructor es privado' },
              { id: 'cs2', kind: 'error', title: '2. Error de javac', sub: 'Console() has private access', edgeLabel: 'No compila' },
              { id: 'cs3', kind: 'ok', title: '3. System.console()', sub: 'Único acceso válido', edgeLabel: 'Solución' },
              { id: 'cs4', kind: 'check', title: '4. ¿Hay terminal?', sub: 'Si no, retorna null', edgeLabel: 'Runtime' },
            ],
            note: 'Siempre comprueba `if (console != null)` antes de llamar `readLine()` o `readPassword()` para evitar `NullPointerException`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Copia con buffer char[]',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'var in = new StringReader("0123456789");',
          'var out = new StringWriter();',
          'char[] buf = new char[8];',
          'int len;',
          'while ((len = in.read(buf)) != -1) {',
          '    out.write(buf, 0, len);',
          '}',
          'System.out.println(out.toString());',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 1: Flujos en memoria (10 caracteres)',
            explanation: '`StringReader` contiene 10 caracteres (`"0123456789"`). `buf` tiene capacidad para 8 caracteres.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Paso 2: Primera iteración del while',
            explanation: '`in.read(buf)` lee los primeros 8 caracteres (`01234567`) y asigna `len = 8`. Como `8 != -1`, entra al bucle.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Paso 3: Segunda iteración (lectura parcial)',
            explanation: '`in.read(buf)` lee los últimos 2 caracteres (`89`) en `buf[0..1]` y asigna `len = 2`. `buf[2..7]` aún contienen `234567`, pero `out.write(buf, 0, 2)` solo escribe `"89"`.',
            examTrap: 'Si la línea 6 fuera `out.write(buf);`, escribiría los 8 caracteres completos y la salida sería `"0123456789234567"`.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Paso 4: Tercera iteración (EOF)',
            explanation: '`in.read(buf)` alcanza el fin del flujo y devuelve `-1`, terminando el `while`.',
          },
          {
            line: 8,
            javacStatus: 'OK',
            title: 'Veredicto: Imprime "0123456789"',
            explanation: 'Gracias a `(buf, 0, len)`, la copia es exacta sin caracteres fantasma del ciclo anterior.',
          },
        ],
      },
      traps: [
        '`Console.readPassword()` retorna **`char[]`** (no `String`) por seguridad.',
        '`System.console()` retorna `null` cuando no hay consola interactiva (IDEs, pipes o runners sin TTY).',
        'En `FileWriter`, olvidar `close()` o `flush()` puede dejar el archivo destino con 0 bytes.',
      ],
      relatedQuestions: ['ocp17-q16', 'ocp17-q17'],
      references: [
        {
          label: 'JDK 17 Javadoc — java.io.Console',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/io/Console.html',
          note: 'Métodos readLine, readPassword (char[]) y ausencia de constructor público.',
        },
        {
          label: 'JDK 17 Javadoc — java.io.Reader',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/io/Reader.html',
          note: 'Contrato de read(char[]) y valor de retorno -1 en EOF.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 14',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0-829-p-9781119864585',
          note: 'Secciones "Reading and Writing Files" e "Interacting with Users".',
        },
      ],
      sandboxCode: [
        'var input = new StringReader("0123456789");',
        'var output = new StringWriter();',
        'char[] buf = new char[8];',
        'int len;',
        'while ((len = input.read(buf)) != -1) {',
        '    output.write(buf, 0, len);',
        '}',
        'System.out.println("Copiado exacto: " + output.toString());',
      ],
    },
    {
      id: 'serialization-rules',
      shortTitle: '3. Serialización (Serializable)',
      title: 'Serialización: transient, static y Constructores de Superclase',
      analogyTitle: 'Congelar un objeto y descongelarlo sin llamar al constructor',
      analogy:
        'Serializar (`ObjectOutputStream`) es **congelar** el estado del objeto en bytes. Al **descongelarlo** (`ObjectInputStream`), Java reconstruye el objeto directamente desde esos bytes **sin llamar al constructor ni a los inicializadores de la clase `Serializable`**. ¡Pero ojo! Si tiene una clase padre que **NO** es `Serializable`, Java **sí** llama al constructor sin argumentos del primer padre no serializable.',
      summaryMarkdown:
        'Las 4 reglas de oro de Serialización:\n' +
        '1. **Campos `transient` y `static` no se serializan:** al deserializar, un `transient` vuelve con su valor por defecto (`0`, `false`, `null`), mientras un `static` mantiene el valor actual de la clase en memoria.\n' +
        '2. **Clases `Serializable`:** su constructor e inicializadores de instancia `{ }` **no se ejecutan** al deserializar.\n' +
        '3. **Padre NO `Serializable`:** al deserializar el hijo, se ejecuta el **constructor sin argumentos** de la superclase no serializable (si no tiene constructor sin args -> **`InvalidClassException`** en runtime).\n' +
        '4. **Campos objetos internos:** todo atributo no-`transient` debe ser también `Serializable` (o `null`), si no lanza **`NotSerializableException`**.',
      tableMarkdown:
        '| Escenario al deserializar | ¿Corre constructor? | Valor del campo |\n' +
        '|---|---|---|\n' +
        '| Campo normal de instancia | No | El valor guardado en el stream |\n' +
        '| Campo `transient` | No | Default (`null`, `0`, `false`) |\n' +
        '| Campo `static` | No | Valor actual de la clase en la JVM |\n' +
        '| Padre NO `Serializable` | **Sí** (constructor sin args del padre) | Inicializado por ese constructor |',
      diagram: {
        title: '¿Qué constructores corren al deserializar y qué pasa con transient/static?',
        subtitle: 'Compara padre Serializable, padre NO Serializable y campos omitidos.',
        scenarios: [
          {
            id: 'ser-parent-ser',
            label: '✅ Padre Serializable (no corre ctor)',
            verdict: 'OK',
            verdictLabel: 'No imprime constructor alguno al deserializar',
            code: [
              'class Software implements Serializable { Software() { System.out.print("Soft "); } }',
              'class Game extends Software { Game() { System.out.print("Game "); } }',
              '// Al deserializar Game: NO corre Software() ni Game()!',
            ],
            nodes: [
              { id: 'sr1', kind: 'start', title: '1. readObject()', sub: 'Lee bytes de Game' },
              { id: 'sr2', kind: 'check', title: '2. ¿Padre Serializable?', sub: 'Software SÍ es Serializable', edgeLabel: 'Sí' },
              { id: 'sr3', kind: 'ok', title: '3. Omite constructores', sub: 'Restaura campos desde stream', edgeLabel: 'Restaura' },
              { id: 'sr4', kind: 'ok', title: '4. Salida ctor = vacía', sub: 'Solo restaura estado guardado', edgeLabel: 'Listo' },
            ],
            note: 'Ni los constructores ni los bloques `{ }` de clases `Serializable` se ejecutan al deserializar.',
          },
          {
            id: 'ser-parent-nonser',
            label: '⚠️ Padre NO Serializable (corre ctor padre)',
            verdict: 'OK',
            verdictLabel: 'Corre constructor sin args del padre no serializable',
            code: [
              'class Base { Base() { System.out.print("Base "); } }',
              'class Child extends Base implements Serializable { Child() { System.out.print("Child "); } }',
              '// Al deserializar Child: imprime "Base " (NO "Child ")!',
            ],
            nodes: [
              { id: 'sp1', kind: 'start', title: '1. readObject()', sub: 'Deserializa Child' },
              { id: 'sp2', kind: 'check', title: '2. ¿Base Serializable?', sub: 'No implementa Serializable', edgeLabel: 'No' },
              { id: 'sp3', kind: 'action', title: '3. Corre Base()', sub: 'Exige constructor sin args', edgeLabel: 'Ejecuta' },
              { id: 'sp4', kind: 'ok', title: '4. Omite Child()', sub: 'Solo imprime "Base "', edgeLabel: 'Listo' },
            ],
            note: 'Si `Base` no tuviera constructor sin argumentos, `readObject()` lanzaría `InvalidClassException` en runtime.',
          },
          {
            id: 'ser-transient',
            label: '✅ Campos static y transient',
            verdict: 'OK',
            verdictLabel: 'transient vuelve a default; static no se guarda',
            code: [
              'class Product implements Serializable {',
              '    static double avg = 10.0;       // No se serializa',
              '    transient int discount = 50;    // Al leer vuelve a 0!',
              '}',
            ],
            nodes: [
              { id: 'st1', kind: 'start', title: '1. Serializa Product', sub: 'Solo instancia no-transient' },
              { id: 'st2', kind: 'action', title: '2. static avg', sub: 'Toma valor actual de clase', edgeLabel: 'Clase' },
              { id: 'st3', kind: 'action', title: '3. transient discount', sub: 'No guardado -> vuelve a 0', edgeLabel: 'Default' },
              { id: 'st4', kind: 'ok', title: '4. Resto de campos', sub: 'Conservan su valor', edgeLabel: 'OK' },
            ],
            note: 'Marcar como `transient` un campo no-serializable (como `Thread` o `Connection`) evita `NotSerializableException`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Serialización, transient y superclase',
        prompt: 'Analiza este ejercicio línea por línea como el compilador de Java 17 antes de ejecutarlo:',
        code: [
          'class Base { int id = 7; Base() { System.out.print("B "); } }',
          'class Item extends Base implements Serializable {',
          '    static String tag = "V1";',
          '    transient int secret = 99;',
          '    String name = "OCP";',
          '    Item() { System.out.print("I "); }',
          '}',
          '// Tras new Item(), cambiar Item.tag = "V2" y deserializar:',
          'Item out = (Item) ois.readObject();',
          'System.out.println(out.id + ":" + out.secret + ":" + out.name + ":" + Item.tag);',
        ],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 1: Superclase Base NO es Serializable',
            explanation: '`Base` no implementa `Serializable`, pero tiene constructor sin argumentos (`Base()`). Por eso la deserialización de `Item` será válida y ejecutará `Base()`.',
            examTrap: 'Si `Base` solo tuviera `Base(int x)` sin constructor sin args, compilaría bien pero `readObject()` lanzaría `InvalidClassException`.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Paso 2: Campo static no se serializa',
            explanation: '`tag` pertenece a la clase, no a la instancia. Cuando luego se cambia `Item.tag = "V2"`, el objeto deserializado leerá `"V2"`.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Paso 3: Campo transient vuelve a su default',
            explanation: '`secret` vale `99` al crear el objeto, pero al ser `transient` no se guarda en el stream y al deserializar vuelve a `0`.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Paso 4: Constructor de Item NO corre al deserializar',
            explanation: 'Como `Item` sí es `Serializable`, `readObject()` NO ejecuta `Item()` (no imprime `"I "`), aunque sí ejecutó `Base()` (imprime `"B "`).',
          },
          {
            line: 9,
            javacStatus: 'RUNTIME',
            title: 'Paso 5: Cast y checked exceptions de readObject()',
            explanation: '`ois.readObject()` retorna `Object` y declara `IOException` y `ClassNotFoundException` (ambas checked). Al deserializar imprime `"B "` desde `Base()`.',
          },
          {
            line: 10,
            javacStatus: 'OK',
            title: 'Veredicto: Imprime "B 7:0:OCP:V2"',
            explanation: '`id=7` (inicializado por `Base`), `secret=0` (`transient`), `name="OCP"` (restaurado), `tag="V2"` (`static` actual).',
          },
        ],
      },
      traps: [
        '¡Ojo con los bloques inicializadores `{ }` de instancia! Tampoco corren al deserializar una clase `Serializable`.',
        'Si una superclase NO `Serializable` no tiene constructor sin argumentos accesible, `readObject()` lanza `InvalidClassException` en runtime.',
        'Si un campo no-`transient` guarda un objeto no-`Serializable` (distinto de `null`), `writeObject()` lanza `NotSerializableException`.',
      ],
      relatedQuestions: ['ch14-q03', 'ocp17-q41', 'ocp17-q42', 'ocp17-q43'],
      references: [
        {
          label: 'JDK 17 Javadoc — java.io.Serializable',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/io/Serializable.html',
          note: 'Contrato de serialización, campos transient/static y constructores de superclase.',
        },
        {
          label: 'JDK 17 Javadoc — ObjectInputStream',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/io/ObjectInputStream.html',
          note: 'Comportamiento de readObject() y excepciones checked.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Cap. 14',
          url: 'https://www.wiley.com/en-us/OCP+Oracle+Certified+Professional+Java+SE+17+Developer+Study+Guide%3A+Exam+1Z0-829-p-9781119864585',
          note: 'Sección "Serializing Data".',
        },
      ],
      sandboxCode: [
        'class Item implements Serializable {',
        '    static String category = "Java";',
        '    transient int temp = 99;',
        '    String name = "OCP17";',
        '}',
        'class Demo {',
        '    public static void main(String[] args) throws Exception {',
        '        var baos = new ByteArrayOutputStream();',
        '        try (var oos = new ObjectOutputStream(baos)) { oos.writeObject(new Item()); }',
        '        Item.category = "Changed";',
        '        try (var ois = new ObjectInputStream(new ByteArrayInputStream(baos.toByteArray()))) {',
        '            Item out = (Item) ois.readObject();',
        '            System.out.println(out.name + " | temp=" + out.temp + " | cat=" + Item.category);',
        '        }',
        '    }',
        '}',
      ],
    },
  ],
};
