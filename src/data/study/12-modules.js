export default {
  topicId: 'ch12-modules',
  title: '12. Modules (JPMS) — Guía Interactiva',
  intro:
    'Entiende el Sistema de Módulos de Java (JPMS) sin enredos: `module-info.java`, `requires transitive`, `exports` vs `opens`, servicios (`provides`/`uses`), `jlink`, módulos automáticos y migración.',
  lessons: [
    {
      id: 'module-info-directives',
      shortTitle: '1. Directivas de module-info.java',
      title: 'requires, requires transitive, exports, opens y Dependencias Cíclicas',
      analogyTitle: 'La embajada con ventanas transparentes y cajas fuertes',
      analogy:
        'Un módulo es una **embajada**: por defecto todo lo que hay adentro es privado, incluso las clases `public`. Si quieres que otro módulo use tu clase `public`, debes abrir esa puerta con `exports paquete;`. Si además necesitas que puedan usar **reflexión** sobre miembros privados, usas `opens paquete;`. Y si tu embajada depende de otra y quieres que tus invitados también la lean sin pedir permiso aparte, usas `requires transitive`.',
      summaryMarkdown:
        'Directivas esenciales de `module-info.java`:\n' +
        '• **`java.base`:** todos los módulos dependen de `java.base` de forma implícita (como `java.lang` en las clases).\n' +
        '• **`requires mod;` vs `requires transitive mod;`:** con `requires transitive`, cualquier módulo que requiera al mío también lee automáticamente a `mod`.\n' +
        '• **`exports pkg;` vs `exports pkg to mod;`:** expone solo tipos `public` en compilación y ejecución (no habilita reflexión profunda).\n' +
        '• **`opens pkg;`:** habilita **reflexión** en runtime (incluso sobre miembros `private`), sin exponer en compilación si no hay `exports`.\n' +
        '• **Dependencias cíclicas:** `A requires B` y `B requires A` **nunca compila** (*cyclic module dependence*).',
      tableMarkdown:
        '| Directiva | Acceso en Compilación | Reflexión profunda (private) |\n' +
        '|---|---|---|\n' +
        '| Sin directiva | No | No |\n' +
        '| `exports com.pkg;` | Sí (tipos `public`) | No |\n' +
        '| `opens com.pkg;` | No | Sí |\n' +
        '| `exports` + `opens` (u `open module`) | Sí | Sí |',
      diagram: {
        title: '¿Cómo viaja el permiso de lectura con requires transitive?',
        subtitle: 'Compara `requires transitive`, ciclos prohibidos y `exports` vs `opens`.',
        scenarios: [
          {
            id: 'transitive-ok',
            label: '✅ B usa requires transitive A',
            verdict: 'OK',
            verdictLabel: 'C lee automáticamente a A sin escribir requires A',
            code: [
              '// module-info de B:',
              'module com.b { requires transitive com.a; }',
              '// module-info de C:',
              'module com.c { requires com.b; } // Ya puede usar tipos de com.a!',
            ],
            nodes: [
              { id: 'mt1', kind: 'start', title: '1. module com.c', sub: 'requires com.b' },
              { id: 'mt2', kind: 'action', title: '2. Lee module com.b', sub: 'Ve requires transitive com.a', edgeLabel: 'Lee B' },
              { id: 'mt3', kind: 'ok', title: '3. Propaga lectura', sub: 'com.c -> com.a automático', edgeLabel: 'Transitive' },
              { id: 'mt4', kind: 'ok', title: '4. Compila limpio', sub: 'No requiere requires com.a', edgeLabel: 'COMPILA' },
            ],
            note: 'Útil cuando un método `public` de `com.b` devuelve o recibe tipos definidos en `com.a`.',
          },
          {
            id: 'cycle-err',
            label: '❌ Ciclo A <-> B',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (cyclic module dependence)',
            code: [
              'module com.a { requires com.b; }',
              'module com.b { requires com.a; } // Ciclo prohibido!',
            ],
            nodes: [
              { id: 'cy1', kind: 'start', title: '1. com.a requires com.b', sub: 'Arista A -> B' },
              { id: 'cy2', kind: 'check', title: '2. com.b requires com.a', sub: 'Arista B -> A', edgeLabel: 'Cierra ciclo' },
              { id: 'cy3', kind: 'error', title: '3. Grafo no es DAG', sub: 'Ciclo en compilación', edgeLabel: 'Prohibido' },
              { id: 'cy4', kind: 'error', title: '4. Error de compilación', sub: 'cyclic module dependence', edgeLabel: 'ERROR' },
            ],
            note: 'JPMS prohíbe dependencias circulares entre módulos tanto en compilación como en arranque.',
          },
          {
            id: 'exports-vs-opens',
            label: '⚠️ Reflexión solo con exports',
            verdict: 'ERROR',
            verdictLabel: 'Runtime: InaccessibleObjectException',
            code: [
              'module com.lib { exports com.lib.model; } // Sin opens!',
              '// En runtime, setAccessible(true) sobre private falla.',
            ],
            nodes: [
              { id: 'eo1', kind: 'start', title: '1. exports com.lib.model', sub: 'Sin directiva opens' },
              { id: 'eo2', kind: 'ok', title: '2. Acceso a public', sub: 'Compila y ejecuta normal', edgeLabel: 'OK' },
              { id: 'eo3', kind: 'error', title: '3. setAccessible(true)', sub: 'Intenta reflexión privada', edgeLabel: 'Bloqueado' },
              { id: 'eo4', kind: 'error', title: '4. Excepción en runtime', sub: 'InaccessibleObjectException', edgeLabel: 'RUNTIME' },
            ],
            note: 'Para permitir reflexión profunda (como Spring o Hibernate) debes usar `opens com.lib.model;` o `open module com.lib`.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Directivas en module-info.java',
        prompt: 'Analiza este `module-info.java` línea por línea como el compilador de Java 17:',
        code: [
          'module com.app {',
          '    requires java.sql;',
          '    requires transitive com.model;',
          '    exports com.app.api;',
          '    opens com.app.internal to com.framework;',
          '    export com.app.util;',
          '}',
        ],
        steps: [
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Compilación: requires java.sql',
            explanation: 'Declara dependencia explícita del módulo JDK `java.sql` (necesario para JDBC; `java.base` ya es implícito).',
            examTrap: 'Escribir `requires java.base;` es válido pero redundante; nunca es obligatorio.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Compilación: requires transitive com.model',
            explanation: 'Todo módulo que haga `requires com.app;` leerá automáticamente `com.model` sin tener que declararlo.',
            examTrap: 'El orden de las palabras es `requires transitive`, nunca `transitive requires`.',
          },
          {
            line: 4,
            javacStatus: 'OK',
            title: 'Compilación: exports com.app.api',
            explanation: 'Expone los tipos `public` de `com.app.api` a cualquier módulo que lea `com.app`, pero NO habilita reflexión profunda.',
            examTrap: '`exports` requiere que el paquete exista y contenga al menos un archivo `.java` en el módulo.',
          },
          {
            line: 5,
            javacStatus: 'OK',
            title: 'Compilación: opens calificado (to)',
            explanation: 'Permite reflexión profunda sobre `com.app.internal` únicamente al módulo `com.framework`.',
            examTrap: 'En un `open module com.app { ... }`, usar `opens` dentro del cuerpo produce error de compilación.',
          },
          {
            line: 6,
            javacStatus: 'ERROR',
            title: 'Error de javac: falta la "s" en exports',
            explanation: '`javac` rechaza `export com.app.util;` porque todas las directivas terminan en `s`: `exports`, `requires`, `opens`, `uses`, `provides`.',
            examTrap: 'En el examen 1Z0-829 es un clásico poner `export` o `require` sin la `s` final.',
          },
        ],
      },
      traps: [
        '¡Ojo con la ortografía! Las directivas llevan `s` al final: `exports`, `requires`, `opens`, `uses`, `provides ... with ...` (nunca `export`, `require` ni `provide`).',
        'Si declaras `open module com.foo { ... }`, todos sus paquetes ya están abiertos: agregar `opens ...;` dentro del cuerpo es un error de compilación.',
        'Un módulo no puede depender de sí mismo ni formar ciclos (`A -> B -> A`): `javac` lo rechaza en compilación.',
      ],
      relatedQuestions: ['ch12-q01', 'ch12-q02', 'ch12-q04', 'ch12-q07'],
      sandboxCode: [
        'Module base = Object.class.getModule();',
        'System.out.println("Módulo base: " + base.getName());',
        'System.out.println("Exporta java.lang: " + base.isExported("java.lang"));',
        'System.out.println("java.sql presente en boot layer: " + ModuleLayer.boot().findModule("java.sql").isPresent());',
      ],
      references: [
        {
          label: 'Oracle JLS SE 17 — §7.7 (Module Declarations)',
          url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-7.html#jls-7.7',
          note: 'Sintaxis oficial de requires, transitive, exports, opens y detección de ciclos.',
        },
        {
          label: 'Oracle JDK 17 Javadoc — java.lang.Module',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/Module.html',
          note: 'API de introspección de módulos en runtime (isExported, isOpen, getName).',
        },
      ],
    },
    {
      id: 'services-and-jlink',
      shortTitle: '2. Servicios (uses/provides) y jlink',
      title: 'Servicios JPMS (provides ... with, uses) y jlink',
      analogyTitle: 'El enchufe estándar y el proveedor escondido',
      analogy:
        'En el patrón de Servicios de JPMS hay 3 piezas: el **enchufe** (`Service Interface`, exportado con `exports`), el **fabricante** (`Service Provider`, que declara `provides Interfaz with Implementación;` sin necesidad de exportar la clase concreta), y el **buscador** (`Service Locator`, que declara `uses Interfaz;` y llama a `ServiceLoader.load(...)`). Y cuando quieres empaquetar solo los módulos necesarios en un ejecutable liviano, usas `jlink`.',
      summaryMarkdown:
        'Reglas de Servicios y `jlink`:\n' +
        '• **Service Provider Interface (SPI):** el módulo de la interfaz hace `exports com.pkg;`.\n' +
        '• **Service Provider:** `provides com.pkg.Car with com.pkg.impl.CarImpl;` (¡sin `;` antes de `with`!). No necesita `exports com.pkg.impl`.\n' +
        '• **Service Locator:** `uses com.pkg.Car;` + `ServiceLoader.load(Car.class)`.\n' +
        '• **`jlink`:** crea un runtime Java personalizado y mínimo con `--module-path`, `--add-modules` y `--output` (a diferencia de `jdeps`, que solo analiza dependencias).',
      tableMarkdown:
        '| Rol / Herramienta | Directiva / Comando clave |\n' +
        '|---|---|\n' +
        '| Interfaz del servicio (SPI) | `exports com.transport.vehicle.cars;` |\n' +
        '| Proveedor (implementación) | `provides Car with CarImpl;` |\n' +
        '| Consumidor / Locator | `uses Car;` + `ServiceLoader.load(Car.class)` |\n' +
        '| Crear runtime mínimo | `jlink --module-path ... --add-modules ... --output dir` |',
      diagram: {
        title: 'Conexión de los módulos de Servicios con ServiceLoader',
        subtitle: 'Verifica qué directiva va en cada `module-info.java` y el error clásico de sintaxis.',
        scenarios: [
          {
            id: 'service-ok',
            label: '✅ Arquitectura de Servicios JPMS',
            verdict: 'OK',
            verdictLabel: 'Desacoplado: consumidor no requiere al proveedor',
            code: [
              '// 1. SPI:      exports com.cars;',
              '// 2. Provider: provides com.cars.Car with com.cars.impl.CarImpl;',
              '// 3. Locator:  uses com.cars.Car; -> ServiceLoader.load(Car.class)',
            ],
            nodes: [
              { id: 'sv1', kind: 'start', title: '1. SPI (exports)', sub: 'Expone interfaz Car' },
              { id: 'sv2', kind: 'ok', title: '2. Provider (provides)', sub: 'provides Car with CarImpl', edgeLabel: 'Registra' },
              { id: 'sv3', kind: 'ok', title: '3. Locator (uses)', sub: 'uses Car + ServiceLoader', edgeLabel: 'Descubre' },
              { id: 'sv4', kind: 'ok', title: '4. Sin acoplamiento', sub: 'Locator no conoce CarImpl', edgeLabel: 'OK' },
            ],
            note: 'El consumidor solo necesita `requires` del módulo SPI y `uses` de la interfaz; nunca importa la clase `CarImpl`.',
          },
          {
            id: 'service-syntax-err',
            label: '❌ Error de sintaxis en provides',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (punto y coma antes de with)',
            code: [
              'module com.provider {',
              '    requires com.spi;',
              '    provides com.spi.Car; with com.provider.Sedan; // ❌ ; rompe la directiva',
              '}',
            ],
            nodes: [
              { id: 'se1', kind: 'start', title: '1. provides com.spi.Car;', sub: 'Cierra sentencia antes' },
              { id: 'se2', kind: 'error', title: '2. Falta with en provides', sub: 'Sintaxis exige with <impl>', edgeLabel: 'Error 1' },
              { id: 'se3', kind: 'error', title: '3. with com.provider...', sub: 'Token inesperado tras ;', edgeLabel: 'Error 2' },
              { id: 'se4', kind: 'error', title: '4. Error de compilación', sub: 'Todo va en una directiva', edgeLabel: 'ERROR' },
            ],
            note: '`provides <Interfaz> with <Implementación>;` es una única directiva terminada en `;` al final.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Servicios JPMS (provides y uses)',
        prompt: 'Analiza ambos `module-info.java` línea por línea como el compilador de Java 17:',
        code: [
          'module com.provider {',
          '    requires com.spi;',
          '    provides com.spi.Car with com.provider.Sedan;',
          '}',
          'module com.locator {',
          '    requires com.spi;',
          '    uses com.spi.Car;',
          '}',
        ],
        steps: [
          {
            line: 2,
            javacStatus: 'OK',
            title: 'Provider: requires com.spi',
            explanation: 'El proveedor debe requerir el módulo que exporta la interfaz `com.spi.Car` para poder implementarla.',
            examTrap: 'No necesita exportar `com.provider` para que `ServiceLoader` instancie `Sedan`.',
          },
          {
            line: 3,
            javacStatus: 'OK',
            title: 'Provider: provides ... with ...',
            explanation: 'Registra `com.provider.Sedan` como implementación del servicio `com.spi.Car`. Debe tener constructor público sin argumentos (o método `provider()`).',
            examTrap: 'Nunca pongas `;` entre la interfaz y `with`.',
          },
          {
            line: 6,
            javacStatus: 'OK',
            title: 'Locator: requires com.spi',
            explanation: 'El consumidor requiere el módulo SPI (`com.spi`), pero NO requiere `com.provider`.',
            examTrap: 'Si `com.locator` hiciera `requires com.provider`, perdería el desacoplamiento del patrón ServiceLoader.',
          },
          {
            line: 7,
            javacStatus: 'OK',
            title: 'Veredicto: uses com.spi.Car habilita ServiceLoader',
            explanation: 'Compila limpio. Con `uses com.spi.Car;`, `ServiceLoader.load(Car.class)` descubrirá `Sedan` en tiempo de ejecución si `com.provider` está en el `--module-path`.',
            examTrap: 'Sin `uses com.spi.Car;`, el código compila pero `ServiceLoader.load(Car.class)` lanza `ServiceConfigurationError` en runtime.',
          },
        ],
      },
      traps: [
        '¡Error de sintaxis clásico! `provides Car; with CarImpl;` (con punto y coma en medio) NO compila; va todo en una sola directiva.',
        'El módulo **Provider** NO necesita hacer `exports` del paquete de `CarImpl`; `provides ... with ...` otorga acceso a `ServiceLoader` sin exponer la implementación.',
        '`jlink` crea una imagen runtime personalizada (`--module-path`, `--add-modules`, `--output`), mientras que `jdeps` solo analiza dependencias y no genera ningún ejecutable.',
      ],
      relatedQuestions: ['ch12-q05', 'ch12-q08', 'ocp17-q39'],
      sandboxCode: [
        'System.out.println("ServiceLoader class: " + ServiceLoader.class.getName());',
        'System.out.println("Java runtime: " + Runtime.version());',
      ],
      references: [
        {
          label: 'Oracle JDK 17 Javadoc — java.util.ServiceLoader',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/ServiceLoader.html',
          note: 'Descubrimiento de proveedores, método provider() y ServiceConfigurationError.',
        },
        {
          label: 'Oracle JDK 17 Tools — jlink',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/specs/man/jlink.html',
          note: 'Opciones --module-path, --add-modules y --output para imágenes runtime.',
        },
      ],
    },
    {
      id: 'module-types-naming-migration',
      shortTitle: '3. Named, Automatic, Unnamed y Migración',
      title: 'Tipos de Módulos, Nombres Automáticos y Estrategias de Migración',
      analogyTitle: 'Con pasaporte, con permiso temporal o sin papeles',
      analogy:
        'En JPMS, un JAR con `module-info.class` en `--module-path` es un **Named Module** (tiene pasaporte completo). Un JAR normal *sin* `module-info` puesto en `--module-path` recibe un permiso temporal (**Automatic Module**: exporta todo y lee todo, y Java inventa su nombre quitando la versión del `.jar`). Y todo lo que pongas en `--class-path` cae al **Unnamed Module** (puede leer todos los módulos, pero los Named Modules NO lo pueden leer a él).',
      summaryMarkdown:
        'Reglas clave de tipos de módulos y nombres automáticos:\n' +
        '• **Named Module:** en `--module-path` con `module-info.class`. Solo lee lo que declara en `requires` (y no puede leer el Unnamed Module).\n' +
        '• **Automatic Module:** JAR sin `module-info` en `--module-path`. Exporta todos sus paquetes, lee todos los demás módulos (incluso el Unnamed) y su nombre se deriva del `Automatic-Module-Name` del `MANIFEST.MF` o del nombre del JAR:\n' +
        '  - Quita `.jar` y el sufijo de versión (`-1.0.0-SNAPSHOT`).\n' +
        '  - Reemplaza caracteres no alfanuméricos por `.`, colapsa puntos repetidos y quita `.` al inicio/final.\n' +
        '  - Ejemplos: `display-ascii-0.2.jar` → `display.ascii`; `commons2-x-1.0.0-SNAPSHOT.jar` → `commons2.x`.\n' +
        '• **Migración Bottom-Up vs Top-Down:**\n' +
        '  - **Bottom-Up:** empiezas moviendo las dependencias de más abajo (las que no dependen de nadie) al `--module-path` con `module-info.java`; el código aún no migrado queda en `--class-path` (Unnamed).\n' +
        '  - **Top-Down:** mueves **todo** al `--module-path` desde el principio (lo no migrado actúa como *Automatic Modules*) y vas agregando `module-info.java` desde arriba hacia abajo.',
      tableMarkdown:
        '| Tipo de Módulo | Ruta | ¿Tiene `module-info`? | ¿Exporta paquetes? | ¿Lee Unnamed? |\n' +
        '|---|---|---|---|---|\n' +
        '| Named | `--module-path` | Sí | Solo los de `exports` | **No** |\n' +
        '| Automatic | `--module-path` | No | Todos | **Sí** |\n' +
        '| Unnamed | `--class-path` | No | Todos (solo al classpath/auto) | Sí |',
      diagram: {
        title: 'Reglas de Automatic Module y Visibilidad entre Tipos',
        subtitle: 'Derivación de nombre desde el JAR y por qué un Named Module no puede leer el classpath.',
        scenarios: [
          {
            id: 'auto-name',
            label: '✅ display-ascii-0.2.jar -> display.ascii',
            verdict: 'OK',
            verdictLabel: 'Nombre derivado: display.ascii',
            code: [
              '// JAR en --module-path sin module-info.class:',
              '// Archivo: display-ascii-0.2.jar',
              '// Nombre automático derivado: display.ascii',
            ],
            nodes: [
              { id: 'an1', kind: 'start', title: '1. Quita .jar', sub: 'display-ascii-0.2' },
              { id: 'an2', kind: 'action', title: '2. Quita versión -0.2', sub: 'display-ascii', edgeLabel: 'Versión' },
              { id: 'an3', kind: 'action', title: '3. Guiones -> puntos', sub: 'display.ascii', edgeLabel: 'Normaliza' },
              { id: 'an4', kind: 'ok', title: '4. Resultado', sub: 'display.ascii', edgeLabel: 'Nombre' },
            ],
            note: 'El sufijo de versión comienza con un guion seguido de un dígito (`-0.2`, `-1.0.0-SNAPSHOT`), por eso `commons2-x-1.0.0` conserva el `2` y queda `commons2.x`.',
          },
          {
            id: 'named-cannot-unnamed',
            label: '❌ Named lee Unnamed (classpath)',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (package does not exist)',
            code: [
              '// legacy.jar está en --class-path (Unnamed Module)',
              '// app.jar es Named Module en --module-path',
              '// app.jar NO puede hacer requires ni importar clases de legacy.jar!',
            ],
            nodes: [
              { id: 'nu1', kind: 'start', title: '1. app.jar (Named)', sub: 'En --module-path' },
              { id: 'nu2', kind: 'check', title: '2. legacy.jar (Unnamed)', sub: 'En --class-path', edgeLabel: 'Busca' },
              { id: 'nu3', kind: 'error', title: '3. Named -> Unnamed', sub: 'Lectura prohibida en JPMS', edgeLabel: 'Bloqueado' },
              { id: 'nu4', kind: 'error', title: '4. Error de compilación', sub: 'Mueve legacy a --module-path', edgeLabel: 'ERROR' },
            ],
            note: 'Para que un Named Module use un JAR sin `module-info.java`, debes mover ese JAR al `--module-path` para convertirlo en Automatic Module.',
          },
        ],
      },
      walkthrough: {
        title: 'Actúa como javac 17 — Automatic Modules y Migración',
        prompt: 'Analiza este escenario conceptual de JPMS paso a paso antes de responder en el examen:',
        theoretical: true,
        code: [],
        steps: [
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 1: Ubicación en --module-path sin module-info',
            explanation: 'Un JAR llamado `commons2-x-1.0.0-SNAPSHOT.jar` colocado en `--module-path` sin `module-info.class` se convierte en un **Automatic Module** (si estuviera en `--class-path`, sería parte del Unnamed Module).',
            examTrap: 'Un JAR con `module-info.class` puesto en `--class-path` también es tratado como Unnamed Module.',
          },
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 2: Derivación del nombre automático',
            explanation: 'Si `MANIFEST.MF` no define `Automatic-Module-Name`, Java quita `.jar`, elimina el sufijo de versión desde `-1.0.0-SNAPSHOT` (guion + dígito) dejando `commons2-x`, y reemplaza `-` por `.` -> **`commons2.x`**.',
            examTrap: 'El `2` de `commons2` NO se elimina porque no va precedido de guion.',
          },
          {
            line: 1,
            javacStatus: 'OK',
            title: 'Paso 3: Visibilidad en migración Top-Down vs Bottom-Up',
            explanation: 'En **Top-Down**, todo se pone en `--module-path` desde el inicio: los Named Modules pueden hacer `requires commons2.x;` porque es un Automatic Module. En **Bottom-Up**, lo no migrado queda en `--class-path` y solo los Automatic Modules o el propio classpath pueden leerlo.',
            examTrap: 'Un Named Module nunca puede leer el Unnamed Module (`--class-path`).',
          },
        ],
      },
      traps: [
        '¡No confundas Bottom-Up con Top-Down! En **Bottom-Up** las capas bajas van al `--module-path` y lo demás queda en `--class-path`; en **Top-Down** todo va al `--module-path` como *automatic modules*.',
        'Si `MANIFEST.MF` incluye `Automatic-Module-Name: mi.modulo`, ese nombre tiene prioridad absoluta sobre la derivación automática del nombre del `.jar`.',
        'Un **Named Module** nunca puede leer código del **Unnamed Module** (`--class-path`); en cambio, un **Automatic Module** sí puede leer tanto a Named como a Unnamed.',
      ],
      relatedQuestions: ['ch12-q03', 'ch12-q06', 'ocp17-q15', 'ocp17-q27', 'ocp17-q28'],
      sandboxCode: [
        'var layers = ModuleLayer.boot().modules().stream()',
        '    .map(Module::getName)',
        '    .filter(n -> n.startsWith("java.logging") || n.equals("java.base"))',
        '    .sorted()',
        '    .toList();',
        'System.out.println("Módulos activos: " + layers);',
      ],
      references: [
        {
          label: 'Oracle JDK 17 Javadoc — ModuleFinder.of(Path...)',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/module/ModuleFinder.html#of(java.nio.file.Path...)',
          note: 'Reglas oficiales de derivación de nombres de Automatic Modules y Automatic-Module-Name.',
        },
        {
          label: 'OCP Java SE 17 Study Guide (Selikoff & Boyarsky) — Ch. 12: Modules',
          url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/ModuleLayer.html',
          note: 'Secciones "Comparing Types of Modules" y "Migrating an Application".',
        },
      ],
    },
  ],
};
