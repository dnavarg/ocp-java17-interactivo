import { useState, useEffect, useMemo } from 'react';
import { highlightJavaLines } from '../utils/javaHighlight';
import RichText from './RichText';

export default function CompilerStepper({ code, steps, isUnlocked }) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    setStepIndex(0);
  }, [code, isUnlocked]);

  const highlightedLines = useMemo(() => highlightJavaLines(code), [code]);

  if (!steps || steps.length === 0) {
    return null;
  }

  if (!isUnlocked) {
    return (
      <section className="compiler-panel is-locked" aria-labelledby="compiler-heading">
        <div className="compiler-head">
          <h2 id="compiler-heading" className="panel-label">
            Interactive Compiler — Paso a Paso
          </h2>
          <span className="pill">Bloqueado hasta Submit</span>
        </div>
        <p className="compiler-locked-msg">
          Selecciona tu respuesta y presiona <strong>Submit Answer</strong> para revelar la respuesta
          correcta y activar la explicación línea por línea del compilador.
        </p>
      </section>
    );
  }

  const totalSteps = steps.length;
  const activeStep = steps[stepIndex] ?? steps[0];

  const statusClass =
    activeStep.javacStatus === 'ERROR'
      ? 'javac-err'
      : activeStep.javacStatus === 'RUNTIME'
        ? 'javac-warn'
        : 'javac-ok';

  return (
    <section className="compiler-panel" aria-labelledby="compiler-heading">
      <div className="compiler-head">
        <h2 id="compiler-heading" className="panel-label">
          Interactive Compiler — Paso {stepIndex + 1} de {totalSteps}
        </h2>
        <div className="compiler-controls">
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          >
            ← Anterior
          </button>
          <button
            type="button"
            className="btn-primary btn-sm"
            disabled={stepIndex >= totalSteps - 1}
            onClick={() => setStepIndex((i) => Math.min(totalSteps - 1, i + 1))}
          >
            Siguiente →
          </button>
        </div>
      </div>

      <div className="compiler-body">
        <div className="code-frame compiler-code" role="region" aria-label="Código analizado paso a paso">
          {highlightedLines.map((tokens, idx) => {
            const lineNum = idx + 1;
            const isActive = lineNum === activeStep.line;
            return (
              <div
                key={lineNum}
                className={`code-line ${isActive ? 'is-highlighted' : ''}`}
              >
                <span className="line-num">{lineNum}</span>
                <code className="line-text">{tokens}</code>
                {isActive && <span className="line-pointer">← Paso {stepIndex + 1}</span>}
              </div>
            );
          })}
        </div>

        <div className="compiler-explain" aria-live="polite">
          <div className="explain-top">
            <span className={`javac-pill ${statusClass}`}>
              javac: {activeStep.javacStatus}
            </span>
            <h3 className="explain-title">
              <RichText text={activeStep.title} inline />
            </h3>
          </div>
          <div className="explain-text">
            <RichText text={activeStep.explanation} />
          </div>
          {activeStep.examTrap && (
            <div className="trap-callout">
              <strong>Trampa típica de Oracle:</strong> <RichText text={activeStep.examTrap} inline />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
