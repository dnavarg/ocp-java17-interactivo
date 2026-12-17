import { useState, useEffect, useId, useMemo, useRef } from 'react';
import { highlightJavaLines } from '../utils/javaHighlight';
import { compileAndRunJava } from '../utils/javaCompiler';
import CompilerStepper from './CompilerStepper';
import RichText from './RichText';

export default function QuestionWorkspace({
  topicTitle,
  themeTitle,
  question,
  questionIndex,
  totalInTheme,
  savedResult,
  hasPrevQuestion,
  hasNextQuestion,
  compilerMode,
  onBack,
  onSubmitAnswer,
  onPrevQuestion,
  onNextQuestion,
}) {
  const [selected, setSelected] = useState(savedResult?.selected ?? []);
  const [submitted, setSubmitted] = useState(Boolean(savedResult));
  const [playgroundCode, setPlaygroundCode] = useState(question.playground.code.join('\n'));
  const [runResult, setRunResult] = useState(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [runError, setRunError] = useState('');
  const [showHint, setShowHint] = useState(false);
  const playgroundId = useId();
  const abortRef = useRef(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    abortRef.current?.abort();
    reqIdRef.current += 1;
    setSelected(savedResult?.selected ?? []);
    setSubmitted(Boolean(savedResult));
    setPlaygroundCode(question.playground.code.join('\n'));
    setRunResult(null);
    setRunError('');
    setIsCompiling(false);
    setShowHint(false);
  }, [question.id]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const highlightedCode = useMemo(() => highlightJavaLines(question.code), [question.code]);

  const handleOptionChange = (key) => {
    if (submitted) return;
    if (question.multiSelect) {
      setSelected((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key].sort(),
      );
    } else {
      setSelected([key]);
    }
  };

  const isSelectionCorrect = () => {
    const a = [...selected].sort().join(',');
    const b = [...question.correctAnswers].sort().join(',');
    return a === b;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selected.length === 0) return;
    const correct = isSelectionCorrect();
    setSubmitted(true);
    onSubmitAnswer(question.id, selected, correct);
  };

  const handleRetry = () => {
    setSelected([]);
    setSubmitted(false);
  };

  const handleRunPlayground = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++reqIdRef.current;

    setIsCompiling(true);
    setRunError('');
    try {
      const res = await compileAndRunJava(playgroundCode, {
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

  const handleCopyQuestionCode = () => {
    setPlaygroundCode(question.code.join('\n'));
    setRunResult(null);
    setRunError('');
  };

  const handleResetPlayground = () => {
    setPlaygroundCode(question.playground.code.join('\n'));
    setRunResult(null);
    setRunError('');
  };

  const correct = submitted && isSelectionCorrect();
  const showAllApplyHint =
    question.multiSelect && !/\(choose\s/i.test(question.questionEn);

  return (
    <section className="workspace" aria-labelledby="workspace-heading">
      <div className="breadcrumb-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Volver al Tema
        </button>
        <h1 id="workspace-heading" className="breadcrumb-title" tabIndex={-1}>
          {themeTitle} · #{questionIndex + 1} de {totalInTheme} — {question.title}
        </h1>
        <span className={`diff-badge diff-${question.difficulty}`}>{question.difficulty}</span>
      </div>

      {/* TOP: Question in English + Question Code */}
      <article className="question-card">
        <div className="card-header-row">
          <span className="panel-label">Question (EN)</span>
          <div className="question-header-meta">
            {question.source && <span className="source-badge">{question.source}</span>}
            <span className="topic-crumb">{topicTitle}</span>
          </div>
        </div>
        <div className="question-prompt" lang="en">
          <RichText text={question.questionEn} />
          {showAllApplyHint && (
            <span className="multi-hint"> (Choose all that apply)</span>
          )}
        </div>
        <div className="code-frame" role="region" aria-label="Código de la pregunta">
          {highlightedCode.map((tokens, idx) => (
            <div key={idx} className="code-line">
              <span className="line-num">{idx + 1}</span>
              <code className="line-text">{tokens}</code>
            </div>
          ))}
        </div>
      </article>

      {/* MIDDLE SPLIT: Left Answers | Right Live Java 17 Compiler */}
      <div className="middle-split">
        <form className="answers-panel" onSubmit={handleSubmit}>
          <fieldset className="answers-fieldset">
            <legend className="panel-label">Answers</legend>
            <div className="options-stack">
              {question.options.map((opt) => {
                const isChecked = selected.includes(opt.key);
                const isRightOption = submitted && question.correctAnswers.includes(opt.key);
                const isWrongChosen = submitted && isChecked && !isRightOption;
                const optId = `opt-${question.id}-${opt.key}`;

                return (
                  <label
                    key={opt.key}
                    htmlFor={optId}
                    className={`option-row ${isChecked ? 'is-selected' : ''} ${
                      isRightOption ? 'is-correct' : ''
                    } ${isWrongChosen ? 'is-wrong' : ''}`}
                  >
                    <input
                      id={optId}
                      type={question.multiSelect ? 'checkbox' : 'radio'}
                      name={`answer-${question.id}`}
                      value={opt.key}
                      checked={isChecked}
                      disabled={submitted}
                      onChange={() => handleOptionChange(opt.key)}
                    />
                    <span className="option-key">{opt.key}.</span>
                    <span className="option-text" lang="en">
                      <RichText text={opt.text} />
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {!submitted ? (
            <button
              type="submit"
              className="btn-primary submit-btn"
              disabled={selected.length === 0}
            >
              Submit Answer
            </button>
          ) : (
            <div className="result-actions" aria-live="polite">
              <div className={`result-banner ${correct ? 'is-ok' : 'is-err'}`}>
                {correct ? (
                  <>
                    <strong>✓ ¡Correcto!</strong> La respuesta es{' '}
                    {question.correctAnswers.join(', ')}.
                  </>
                ) : (
                  <>
                    <strong>✗ Incorrecto.</strong> La respuesta correcta es{' '}
                    {question.correctAnswers.join(', ')}.
                  </>
                )}
              </div>
              <div className="action-row">
                <div className="action-row-nav">
                  {hasPrevQuestion && (
                    <button type="button" className="btn-ghost" onClick={onPrevQuestion}>
                      ← Anterior
                    </button>
                  )}
                  <button type="button" className="btn-ghost" onClick={handleRetry}>
                    Intentar de nuevo
                  </button>
                </div>
                {hasNextQuestion && (
                  <button type="button" className="btn-primary" onClick={onNextQuestion}>
                    Siguiente pregunta →
                  </button>
                )}
              </div>
            </div>
          )}
        </form>

        <div className="playground-panel">
          <div className="card-header-row">
            <label htmlFor={playgroundId} className="panel-label">
              Live Java 17 Sandbox
            </label>
            <div className="toolbar-mini">
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={handleCopyQuestionCode}
              >
                Copiar pregunta
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={handleResetPlayground}
              >
                Restaurar
              </button>
            </div>
          </div>
          <textarea
            id={playgroundId}
            className="playground-editor"
            value={playgroundCode}
            onChange={(e) => setPlaygroundCode(e.target.value)}
            spellCheck={false}
            rows={8}
          />
          <div className="playground-actions">
            <button
              type="button"
              className="btn-secondary"
              disabled={isCompiling}
              onClick={handleRunPlayground}
            >
              {isCompiling ? '⏳ Compilando con javac 17...' : '▶ Compilar y ejecutar'}
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setShowHint((h) => !h)}
            >
              {showHint ? 'Ocultar pista' : 'Ver pista'}
            </button>
          </div>

          {showHint && (
            <div className="playground-hint-box">
              <strong>Pista:</strong> {question.playground.hint}
            </div>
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

      {/* BOTTOM: Interactive Step-by-Step Compiler */}
      <CompilerStepper
        code={question.code}
        steps={question.compilerSteps}
        isUnlocked={submitted}
      />
    </section>
  );
}
