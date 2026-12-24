import { useState, useEffect, useId, useRef, useMemo } from 'react';
import { compileAndRunJava } from '../utils/javaCompiler';
import CompilerFlowDiagram from './CompilerFlowDiagram';
import CompilerStepper from './CompilerStepper';
import RichText from './RichText';

export default function StudyModule({
  topic,
  studyGuide,
  progress = {},
  compilerMode,
  initialLessonId = null,
  onGoToPractice,
  onSelectQuestion,
}) {
  const [lessonIdx, setLessonIdx] = useState(0);
  const lesson = studyGuide.lessons[lessonIdx] ?? studyGuide.lessons[0];

  const [sandboxCode, setSandboxCode] = useState(lesson.sandboxCode.join('\n'));
  const [runResult, setRunResult] = useState(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [runError, setRunError] = useState('');
  const sandboxId = useId();
  const abortRef = useRef(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    if (initialLessonId) {
      const idx = studyGuide.lessons.findIndex((l) => l.id === initialLessonId);
      setLessonIdx(idx >= 0 ? idx : 0);
    } else {
      setLessonIdx(0);
    }
  }, [studyGuide.topicId, initialLessonId]);

  useEffect(() => {
    abortRef.current?.abort();
    reqIdRef.current += 1;
    setSandboxCode(lesson.sandboxCode.join('\n'));
    setRunResult(null);
    setRunError('');
    setIsCompiling(false);
  }, [lesson.id, studyGuide.topicId]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const questionLookup = useMemo(() => {
    const map = new Map();
    if (!topic?.themes) return map;
    for (const th of topic.themes) {
      th.questions.forEach((q, idx) => {
        map.set(q.id, {
          question: q,
          themeId: th.themeId,
          themeTitle: th.title,
          indexInTheme: idx + 1,
        });
      });
    }
    return map;
  }, [topic]);

  const relatedItems = useMemo(() => {
    const ids = lesson.relatedQuestions ?? [];
    return ids.map((id) => questionLookup.get(id)).filter(Boolean);
  }, [lesson.relatedQuestions, questionLookup]);

  const handleRun = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++reqIdRef.current;

    setIsCompiling(true);
    setRunError('');
    try {
      const res = await compileAndRunJava(sandboxCode, {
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

  const totalLessons = studyGuide.lessons.length;

  return (
    <div className="study-module">
      <div className="study-intro-bar">
        <div className="study-intro-text">
          <RichText text={studyGuide.intro} />
        </div>
        <div className="lesson-pills" role="navigation" aria-label="Lecciones del capítulo">
          {studyGuide.lessons.map((l, idx) => (
            <button
              key={l.id}
              type="button"
              className={`lesson-pill ${idx === lessonIdx ? 'is-active' : ''}`}
              aria-current={idx === lessonIdx ? 'step' : undefined}
              onClick={() => setLessonIdx(idx)}
            >
              {l.shortTitle}
            </button>
          ))}
        </div>
      </div>

      <article className="study-lesson-card">
        <div className="study-lesson-head">
          <span className="pill">
            Lección {lessonIdx + 1} de {totalLessons}
          </span>
          <h2 className="study-lesson-title">{lesson.title}</h2>
        </div>

        {/* Kid-friendly analogy */}
        <div className="analogy-card">
          <div className="analogy-badge">💡 Piénsalo así — {lesson.analogyTitle}</div>
          <div className="analogy-text">
            <RichText text={lesson.analogy} />
          </div>
        </div>

        {/* Core rules & table */}
        <div className="study-rules-block">
          <h3 className="study-subhead">Reglas clave para el examen</h3>
          <div className="study-rules-text">
            <RichText text={lesson.summaryMarkdown} />
          </div>
          {lesson.tableMarkdown && (
            <div className="study-table-block">
              <RichText text={lesson.tableMarkdown} />
            </div>
          )}
        </div>

        {/* Interactive Compiler Flow Diagram */}
        <CompilerFlowDiagram diagram={lesson.diagram} />

        {/* Interactive Compiler Walkthrough */}
        {lesson.walkthrough && (
          <div className="study-walkthrough">
            <CompilerStepper
              heading={lesson.walkthrough.title || 'Actúa como javac 17 — Paso a Paso'}
              prompt={lesson.walkthrough.prompt}
              code={lesson.walkthrough.code || []}
              steps={lesson.walkthrough.steps || []}
              isUnlocked={true}
              isTheoretical={Boolean(lesson.walkthrough.theoretical)}
              references={lesson.references || []}
            />
          </div>
        )}

        {!lesson.walkthrough && lesson.references?.length > 0 && (
          <div className="references-box">
            <h3 className="references-title">📚 Fuentes y referencias para consultar</h3>
            <ul className="references-list">
              {lesson.references.map((ref, idx) => (
                <li key={idx}>
                  {ref.url ? (
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="reference-link"
                    >
                      {ref.label} ↗
                    </a>
                  ) : (
                    <span className="reference-text">{ref.label}</span>
                  )}
                  {ref.note && <span className="reference-note"> — {ref.note}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Oracle exam traps */}
        {lesson.traps?.length > 0 && (
          <div className="trap-callout study-traps">
            <strong>⚠️ Trampas clásicas de Oracle (1Z0-829):</strong>
            <ul className="study-trap-list">
              {lesson.traps.map((t, idx) => (
                <li key={idx}>
                  <RichText text={t} inline />
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Linked Questions from the Chapter Question Bank */}
        {relatedItems.length > 0 && (
          <div className="related-questions-box">
            <div className="related-questions-head">
              <strong>
                🎯 Preguntas del banco donde se evalúa esta lección ({relatedItems.length})
              </strong>
              <span className="related-questions-hint">
                Haz clic en cualquiera para ir directo a practicarla
              </span>
            </div>
            <div className="related-questions-grid">
              {relatedItems.map(({ question, themeId, indexInTheme }) => {
                const rec = progress[question.id];
                const stateClass = rec
                  ? rec.isCorrect
                    ? 'is-ok'
                    : 'is-err'
                  : 'is-pending';
                const stateIcon = rec ? (rec.isCorrect ? '✓' : '✗') : '○';

                return (
                  <button
                    key={question.id}
                    type="button"
                    className={`related-q-chip ${stateClass}`}
                    onClick={() => onSelectQuestion?.(question.id, themeId)}
                  >
                    <span className="related-q-status" aria-hidden="true">
                      {stateIcon}
                    </span>
                    <span className="related-q-id">
                      {question.id} (#{indexInTheme})
                    </span>
                    <span className="related-q-title">{question.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Embedded Live Java 17 Mini-Sandbox */}
        <div className="study-sandbox">
          <div className="card-header-row">
            <label htmlFor={sandboxId} className="panel-label">
              ⚡ Pruébalo en vivo (Java 17)
            </label>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                abortRef.current?.abort();
                reqIdRef.current += 1;
                setIsCompiling(false);
                setSandboxCode(lesson.sandboxCode.join('\n'));
                setRunResult(null);
                setRunError('');
              }}
            >
              Restaurar ejemplo
            </button>
          </div>
          <textarea
            id={sandboxId}
            className="playground-editor"
            value={sandboxCode}
            onChange={(e) => setSandboxCode(e.target.value)}
            spellCheck={false}
            rows={7}
          />
          <div className="playground-actions">
            <button
              type="button"
              className="btn-secondary"
              disabled={isCompiling}
              onClick={handleRun}
            >
              {isCompiling ? '⏳ Compilando con javac 17...' : '▶ Compilar y ejecutar'}
            </button>
          </div>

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
              {runResult.stdout && <pre className="output-pre">{runResult.stdout}</pre>}
              {runResult.stderr && <pre className="output-pre is-err">{runResult.stderr}</pre>}
              {runResult.ok && !runResult.stdout && !runResult.stderr && (
                <p className="output-note">(Ejecutado sin salida por consola)</p>
              )}
            </div>
          )}
        </div>

        {/* Footer navigation */}
        <div className="study-footer-nav">
          <div className="action-row-nav">
            <button
              type="button"
              className="btn-ghost"
              disabled={lessonIdx === 0}
              onClick={() => setLessonIdx((i) => Math.max(0, i - 1))}
            >
              ← Lección anterior
            </button>
            {lessonIdx < totalLessons - 1 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setLessonIdx((i) => Math.min(totalLessons - 1, i + 1))}
              >
                Siguiente lección →
              </button>
            )}
          </div>
          <button type="button" className="btn-primary" onClick={onGoToPractice}>
            🎯 Ir a practicar las preguntas →
          </button>
        </div>
      </article>
    </div>
  );
}
