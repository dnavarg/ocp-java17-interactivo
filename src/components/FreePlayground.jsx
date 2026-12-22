import { useState, useId, useRef, useEffect } from 'react';
import { compileAndRunJava } from '../utils/javaCompiler';

const STARTERS = [
  {
    id: 'var-switch',
    label: 'Switch & var',
    code: `int day = 2;
var label = switch (day) {
    case 1 -> "Lunes";
    case 2 -> {
        var tmp = "Martes";
        yield tmp.toUpperCase();
    }
    default -> "Otro";
};
System.out.println(label);`,
  },
  {
    id: 'records',
    label: 'Records',
    code: `public record Packet(int id, String... tags) {
    public Packet {
        if (id < 0) throw new IllegalArgumentException();
        tags = new String[]{"default"};
    }
    public static void main(String[] args) {
        var p = new Packet(1, "a", "b");
        System.out.println(Arrays.toString(p.tags()));
    }
}`,
  },
  {
    id: 'sealed',
    label: 'Sealed Classes',
    code: `public sealed interface Shape permits Circle, Square {}
public final class Circle implements Shape {}
public non-sealed class Square implements Shape {}

class Demo {
    public static void main(String[] args) {
        Shape s = new Circle();
        System.out.println(s.getClass().getSimpleName());
    }
}`,
  },
  {
    id: 'streams',
    label: 'Streams & Collectors',
    code: `var words = List.of("java", "ocp", "stream", "record");
var grouped = words.stream()
    .collect(Collectors.groupingBy(String::length));
System.out.println(grouped);`,
  },
  {
    id: 'twr',
    label: 'Try-with-resources',
    code: `class Door implements AutoCloseable {
    private final String id;
    Door(String id) { this.id = id; }
    public void close() { System.out.print(id); }
}

class Demo {
    public static void main(String[] args) {
        try (var d1 = new Door("1"); var d2 = new Door("2")) {
            System.out.print("T");
        } finally {
            System.out.print("F");
        }
    }
}`,
  },
];

export default function FreePlayground({ compilerMode, backLabel = '← Volver', onBack }) {
  const [code, setCode] = useState(STARTERS[0].code);
  const [runResult, setRunResult] = useState(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [runError, setRunError] = useState('');
  const editorId = useId();
  const abortRef = useRef(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const handleRun = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++reqIdRef.current;

    setIsCompiling(true);
    setRunError('');
    try {
      const res = await compileAndRunJava(code, {
        mode: compilerMode,
        signal: controller.signal,
      });
      if (reqId !== reqIdRef.current) return;
      setRunResult(res);
    } catch (err) {
      if (err.name === 'AbortError' || reqId !== reqIdRef.current) return;
      setRunResult(null);
      setRunError(
        compilerMode === 'local'
          ? 'No se pudo conectar al runner local (http://127.0.0.1:3001). Ejecuta "npm run runner" o cambia a modo Nube.'
          : `Error al contactar el compilador: ${err.message}`,
      );
    } finally {
      if (reqId === reqIdRef.current) {
        setIsCompiling(false);
      }
    }
  };

  return (
    <section className="free-playground" aria-labelledby="free-heading">
      <div className="breadcrumb-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          {backLabel}
        </button>
        <h1 id="free-heading" className="breadcrumb-title" tabIndex={-1}>
          Compilador Libre — Java 17
        </h1>
      </div>

      <div className="starter-row" role="group" aria-label="Plantillas de inicio">
        <span className="starter-label">Plantillas rápidas:</span>
        {STARTERS.map((s) => (
          <button
            key={s.id}
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => {
              abortRef.current?.abort();
              reqIdRef.current += 1;
              setIsCompiling(false);
              setCode(s.code);
              setRunResult(null);
              setRunError('');
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="free-split">
        <div className="playground-panel">
          <div className="card-header-row">
            <label htmlFor={editorId} className="panel-label">
              Código Java 17 (snippet libre o clases completas)
            </label>
            <button
              type="button"
              className="btn-primary btn-sm"
              disabled={isCompiling}
              onClick={handleRun}
            >
              {isCompiling ? '⏳ Compilando...' : '▶ Compilar y ejecutar'}
            </button>
          </div>
          <textarea
            id={editorId}
            className="playground-editor free-editor"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            rows={16}
          />
        </div>

        <div className="playground-panel">
          <div className="card-header-row">
            <span className="panel-label">Salida de javac / ejecución</span>
          </div>

          {!runResult && !runError && (
            <p className="compiler-locked-msg">
              Escribe o modifica cualquier código Java 17 y presiona{' '}
              <strong>Compilar y ejecutar</strong> para ver errores reales de{' '}
              <code>javac --release 17</code> o la salida en consola.
            </p>
          )}

          {runError && (
            <div className="playground-output is-err" role="alert">
              {runError}
            </div>
          )}

          {runResult && (
            <div className="playground-output" aria-live="polite">
              <div className="output-status-row">
                {runResult.ok ? (
                  <span className="status-badge status-ok">
                    ✓ Compiló y ejecutó ({runResult.durationMs} ms)
                  </span>
                ) : !runResult.compiled ? (
                  <span className="status-badge status-err">
                    ✗ Error de compilación (javac 17)
                  </span>
                ) : (
                  <span className="status-badge diff-medium">
                    ⚠ Error en ejecución (exit {runResult.exitCode})
                  </span>
                )}
                <span className="output-engine">{runResult.engine}</span>
              </div>

              {runResult.compilerError && (
                <pre className="output-pre is-err">{runResult.compilerError}</pre>
              )}
              {runResult.compilerWarning && (
                <pre className="output-pre is-warn">{runResult.compilerWarning}</pre>
              )}
              {runResult.stdout && (
                <pre className="output-pre">{runResult.stdout}</pre>
              )}
              {runResult.stderr && (
                <pre className="output-pre is-err">{runResult.stderr}</pre>
              )}
              {runResult.ok && !runResult.stdout && !runResult.stderr && (
                <p className="output-note">(Ejecutado sin salida por consola)</p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
