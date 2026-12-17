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
        '• **Dependencias cíclicas:** `A requires B` y `B requires A` **nunca compila** (*cyclic inheritance / module graph cycle*).',
      tableMarkdown:
        '| Directiva | Acceso en Compilación | Reflexión profunda (private) |\n' +
        '|---|---|---|\n' +
        '| Sin directiva | No | No |\n' +
        '| `exports com.pkg;` | Sí (tipos `public`) | No |\n' +
        '| `opens com.pkg;` | No | Sí |\n' +
        '| `exports` + `opens` (u `open module`) | Sí | Sí |',
      diagram: {
        title: '¿Cómo viaja el permiso de lectura con requires transitive?',
        subtitle: 'Compara `requires` normal contra `requires transitive` entre módulos C → B → A.',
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
              'module com.c { requires com.b; } // ✅ Ya puede usar tipos de com.a!',
            ],
            nodes: [
              { id: 'mt1', kind: 'start', title: '1. module com.c', sub: 'requires com.b' },
              { id: 'mt2', kind: 'action', title: '2. Lee module com.b', sub: 'Ve requires transitive com.a', edgeLabel: 'Lee B' },
              { id: 'mt3', kind: 'ok', title: '3. Propaga lectura', sub: 'com.c → com.a automático', edgeLabel: 'Transitive' },
              { id: 'mt4', kind: 'ok', title: '4. Compila limpio', sub: 'No requiere requires com.a', edgeLabel: 'COMPILA' },
            ],
            note: 'Útil cuando un método `public` de `com.b` devuelve o recibe tipos definidos en `com.a`.',
          },
          {
            id: 'cycle-err',
            label: '❌ Ciclo A <-> B',
            verdict: 'ERROR',
            verdictLabel: 'javac: ERROR (cyclic module dependency)',
            code: [
              'module com.a { requires com.b; }',
              'module com.b { requires com.a; } // ❌ Ciclo prohibido!',
            ],
            nodes: [
              { id: 'cy1', kind: 'start', title: '1. com.a requires com.b', sub: 'Arista A → B' },
              { id: 'cy2', kind: 'check', title: '2. com.b requires com.a', sub: 'Arista B → A', edgeLabel: 'Cierra ciclo' },
              { id: 'cy3', kind: 'error', title: '3. Grafo no es DAG', sub: 'Ciclo en compilación', edgeLabel: 'Prohibido' },
              { id: 'cy4', kind: 'error', title: '4. Error de compilación', sub: 'cyclic module dependence', edgeLabel: 'ERROR' },
            ],
            note: 'JPMS prohíbe dependencias circulares entre módulos tanto en compilación como en arranque.',
          },
        ],
      },
      traps: [
        '¡Ojo con la ortografía! Las directivas llevan `s` al final: `exports`, `requires`, `opens`, `uses`, `provides ... with ...` (nunca `export` ni `provide`).',
      ],
      relatedQuestions: ['ch12-q01', 'ch12-q02', 'ch12-q04', 'ch12-q07'],
      sandboxCode: [
        'Module base = Object.class.getModule();',
        'System.out.println("Módulo base: " + base.getName());',
        'System.out.println("Exporta java.lang: " + base.isExported("java.lang"));',
        'System.out.println("java.sql presente en boot layer: " + ModuleLayer.boot().findModule("java.sql").isPresent());',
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
        '• **Service Provider:** `provides com.pkg.Car with com.pkg.impl.CarImpl;` (¡sin `;` antes de `with`!).\n' +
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
        title: 'Conexión de los 4 módulos de Servicios con ServiceLoader',
        subtitle: 'Verifica qué directiva va en cada `module-info.java`.',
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
        ],
      },
      traps: [
        '¡Error de sintaxis clásico! `provides Car; with CarImpl;` (con punto y coma en medio) NO compila; va todo en una sola directiva.',
      ],
      relatedQuestions: ['ch12-q05', 'ch12-q08', 'ocp17-q39'],
      sandboxCode: [
        'System.out.println("ServiceLoader class: " + ServiceLoader.class.getName());',
        'System.out.println("Java runtime: " + Runtime.version());',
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
        '• **Named Module:** en `--module-path` con `module-info.class`. Solo lee lo que declara en `requires`.\n' +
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
        title: 'Reglas de derivación de nombre de Automatic Module',
        subtitle: 'Observa paso a paso cómo Java convierte el nombre de un JAR en nombre de módulo.',
        scenarios: [
          {
            id: 'auto-name',
            label: 'display-ascii-0.2.jar -> display.ascii',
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
              { id: 'an3', kind: 'action', title: '3. Guiones → puntos', sub: 'display.ascii', edgeLabel: 'Normaliza' },
              { id: 'an4', kind: 'ok', title: '4. Resultado', sub: 'display.ascii', edgeLabel: 'Nombre' },
            ],
            note: 'El sufijo de versión comienza con un guion seguido de un dígito (`-0.2`, `-1.0.0-SNAPSHOT`), por eso `commons2-x-1.0.0` conserva el `2` y queda `commons2.x`.',
          },
        ],
      },
      traps: [
        '¡No confundas Bottom-Up con Top-Down! En **Bottom-Up** las capas bajas van al module-path y lo demás queda en classpath; en **Top-Down** todo va al module-path como automatic modules.',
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
    },
  ],
};
