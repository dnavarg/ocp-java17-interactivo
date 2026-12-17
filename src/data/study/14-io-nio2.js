export default {
  topicId: 'ch14-io-nio2',
  title: '14. I/O & NIO.2 — Guía Interactiva',
  intro:
    'Aprende NIO.2 (`Path.resolve`, `relativize`, `Files.lines` vs `readAllLines`), flujos clásicos de I/O (`FileReader`/`FileWriter`, `System.console()`) y las reglas exactas de serialización en Java 17.',
  lessons: [
    {
      id: 'nio2-path-files',
      shortTitle: '1. NIO.2 Path y Files',
      title: 'Path (resolve, relativize) y Files.lines() vs Files.readAllLines()',
      analogyTitle: 'La ruta absoluta que reinicia el GPS',
      analogy:
        '`p1.resolve(p2)` es como seguir indicaciones en el GPS: si `p2` es una ruta **relativa** (`"dogs"`), la pega al final de `p1` (`/cats/dogs`). Pero si `p2` es una ruta **absoluta** (`"/dogs"`), el GPS ignora de dónde venías y te devuelve `"/dogs"` directamente. Y `p1.relativize(p2)` exige que ambos caminos sean del mismo tipo (ambos relativos o ambos absolutos).',
      summaryMarkdown:
        'Reglas clave de NIO.2:\n' +
        '• **`Path.resolve(other)`:** si `other` es absoluto, retorna `other`; si es relativo, lo concatena a `this`.\n' +
        '• **`Path.relativize(other)`:** si mezclas una ruta absoluta y una relativa, lanza **`IllegalArgumentException`** en runtime.\n' +
        '• **`Files.readAllLines(path)`:** retorna `List<String>` cargando **todo el archivo en memoria**.\n' +
        '• **`Files.lines(path)`:** retorna `Stream<String>` **lazy** (debe cerrarse con `try-with-resources`). ¡Ojo! A diferencia de `List`, en `Stream` no existe `.get(i)` (`stream.get(0)` falla o `List` out of bounds según índice).',
      tableMarkdown:
        '| Llamada | Resultado / Excepción |\n' +
        '|---|---|\n' +
        '| `Path.of("/cats").resolve("dogs")` | `/cats/dogs` |\n' +
        '| `Path.of("/cats").resolve("/dogs")` | `/dogs` (ignora `/cats`) |\n' +
        '| `Path.of("/a").relativize(Path.of("b"))` | `IllegalArgumentException` (mezcla abs + rel) |\n' +
        '| `Files.lines(p)` | `Stream<String>` (lazy, usar en `try`) |',
      diagram: {
        title: '¿Cómo resuelve y relativiza rutas Path en NIO.2?',
        subtitle: 'Compara `resolve` con ruta absoluta frente al error de `relativize`.',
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
              { id: 'rl4', kind: 'error', title: '4. IllegalArgumentException', sub: 'Excepción en runtime', edgeLabel: 'RUNTIME' },
            ],
            note: 'Ambos `Path` deben ser relativos, o ambos absolutos (y con la misma raíz en Windows).',
          },
        ],
      },
      traps: [
        '`Files.walk(path)` y `Files.find(...)` también devuelven `Stream<Path>` que debes cerrar con `try-with-resources`.',
      ],
      relatedQuestions: ['ch14-q01', 'ch14-q02', 'ch14-q04', 'ocp17-q31'],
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
        '• **`System.console()`:** es la **única** forma de obtener `java.io.Console` (no existe `new Console()` ni `Console.getInstance()`). Puede devolver `null` si se ejecuta sin terminal interactiva (ej. IDE o sandbox).\n' +
        '• **`Reader.read(char[] buf)` + `Writer.write(char[] buf)`:** si `buf` tiene tamaño 8 y el archivo tiene 10 caracteres (`0123456789`), la 1ª lectura llena `[0..7]` y la 2ª sobrescribe solo `[0..1]` (`89`), dejando `[2..7]` (`234567`) intactos en el buffer! Además, si no haces `flush()`/`close()`, `FileWriter` puede no volcar los datos al disco.\n' +
        '• **Byte vs Character streams:** `InputStream`/`OutputStream` trabajan con bytes crudos (`byte`); `Reader`/`Writer` trabajan con texto (`char`) y encoding.',
      tableMarkdown:
        '| Clase / Método | Uso correcto |\n' +
        '|---|---|\n' +
        '| `System.console()` | Único método fábrica para `Console` (puede retornar `null`) |\n' +
        '| `writer.write(buf, 0, len)` | Escribe solo los `len` caracteres leídos en la última iteración |\n' +
        '| `writer.flush()` / `close()` | Vacía el buffer interno hacia el archivo físico |',
      diagram: {
        title: '¿Por qué FileReader/FileWriter requiere flush() y (buf, 0, len)?',
        subtitle: 'Observa qué ocurre en un buffer de 8 chars leyendo 10 caracteres (`0123456789`).',
        scenarios: [
          {
            id: 'buf-partial',
            label: '⚠️ Buffer compartido sin flush/len',
            verdict: 'OK',
            verdictLabel: 'Cuidado con restos del buffer y archivo vacío sin flush()',
            code: [
              'char[] buf = new char[8];',
              '// 1a lectura: buf = [0,1,2,3,4,5,6,7], len = 8',
              '// 2a lectura: buf = [8,9,2,3,4,5,6,7], len = 2!',
              '// Sin fw.flush() o try-with-resources, out.txt queda vacío o incompleto.',
            ],
            nodes: [
              { id: 'bf1', kind: 'start', title: '1. Lectura 1 (8 chars)', sub: 'buf = 01234567' },
              { id: 'bf2', kind: 'action', title: '2. Lectura 2 (2 chars)', sub: 'Solo pisa pos 0..1 (89)', edgeLabel: 'Sobrescribe' },
              { id: 'bf3', kind: 'check', title: '3. write(buf) vs (buf,0,len)', sub: 'write(buf) escribe 8 chars', edgeLabel: 'Trampa' },
              { id: 'bf4', kind: 'error', title: '4. Sin flush()/close()', sub: 'Buffer no se vacía al disco', edgeLabel: 'Falta' },
            ],
            note: 'Siempre usa `try (var fr = ...; var fw = ...)` para garantizar `close()` y `flush()`, y `fw.write(buf, 0, len)` para evitar repetir datos viejos.',
          },
        ],
      },
      traps: [
        '`Console.readPassword()` retorna **`char[]`** (no `String`) por seguridad para poder limpiar la contraseña de memoria.',
      ],
      relatedQuestions: ['ocp17-q16', 'ocp17-q17'],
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
        '2. **Clases `Serializable`:** su constructor e inicializadores de instancia **no se ejecutan** al deserializar.\n' +
        '3. **Padre NO `Serializable`:** al deserializar el hijo, se ejecuta el **constructor sin argumentos** de la superclase no serializable (si no tiene constructor sin args → `InvalidClassException` en runtime).\n' +
        '4. **Campos objetos internos:** todo atributo no-`transient` debe ser también `Serializable` (o `null`), si no lanza `NotSerializableException`.',
      tableMarkdown:
        '| Escenario al deserializar | ¿Corre constructor? | Valor del campo |\n' +
        '|---|---|---|\n' +
        '| Campo normal de instancia | No | El valor guardado en el stream |\n' +
        '| Campo `transient` | No | Default (`null`, `0`, `false`) |\n' +
        '| Campo `static` | No | Valor actual de la clase en la JVM |\n' +
        '| Padre NO `Serializable` | **Sí** (constructor sin args del padre) | Inicializado por ese constructor |',
      diagram: {
        title: '¿Qué constructores corren al deserializar Software -> Game?',
        subtitle: 'Observa la diferencia cuando el padre SÍ implementa `Serializable` vs cuando NO la implementa.',
        scenarios: [
          {
            id: 'ser-parent-ser',
            label: 'Padre Serializable (no corre ctor)',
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
              { id: 'sr4', kind: 'ok', title: '4. Salida ctor = vacía', sub: 'Solo imprime errores si los hay', edgeLabel: 'Listo' },
            ],
            note: 'Si `Software` **no** implementara `Serializable`, entonces al deserializar `Game` sí correría `Software()`, pero no `Game()`.',
          },
          {
            id: 'ser-transient',
            label: 'Campos static y transient',
            verdict: 'OK',
            verdictLabel: 'transient vuelve a default; static no se guarda',
            code: [
              'class Product implements Serializable {',
              '    static double avg = 10.0;       // No se serializa',
              '    transient int discount = 50;    // Al leer vuelve a 0!',
              '}',
            ],
            nodes: [
              { id: 'st1', kind: 'start', title: '1. Serializa Product', sub: 'Guarda solo campos no-static/no-transient' },
              { id: 'st2', kind: 'action', title: '2. static avg', sub: 'Toma valor actual de clase', edgeLabel: 'Clase' },
              { id: 'st3', kind: 'action', title: '3. transient discount', sub: 'No guardado → vuelve a 0', edgeLabel: 'Default' },
              { id: 'st4', kind: 'ok', title: '4. Resto de campos', sub: 'Conservan su valor', edgeLabel: 'OK' },
            ],
            note: 'Marcar como `transient` un campo no-serializable (como un `Connection` o `Thread`) evita `NotSerializableException`.',
          },
        ],
      },
      traps: [
        '¡Ojo con los bloques inicializadores `{ }` de instancia! Tampoco corren al deserializar una clase `Serializable`.',
      ],
      relatedQuestions: ['ch14-q03', 'ocp17-q41', 'ocp17-q42', 'ocp17-q43'],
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
