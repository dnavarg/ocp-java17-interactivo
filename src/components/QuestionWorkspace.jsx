import { useState, useEffect, useId, useMemo, useRef } from 'react';
import { highlightJavaLines } from '../utils/javaHighlight';
import { compileAndRunJava } from '../utils/javaCompiler';
import CompilerStepper from './CompilerStepper';
import RichText from './RichText';

function shuffleOptions(options, previousKeys = null) {
  const arr = [...options];
  if (arr.length <= 1) return arr;

  for (let attempt = 0; attempt < 6; attempt++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (!previousKeys || arr.map((o) => o.key).join(',') !== previousKeys) {
      break;
    }
  }
  return arr;
}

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
  backLabel = '← Volver al Tema',
  nextLabel = 'Siguiente pregunta →',
  onBack,
  onSubmitAnswer,
  onRetryAnswer,
  onPrevQuestion,
  onNextQuestion,
}) {
  const isTheoretical =
    Boolean(question.theoretical) || !question.code || question.code.length === 0;
  const [displayedOptions, setDisplayedOptions] = useState(() =>
    shuffleOptions(question.options),
  );
  const [selected, setSelected] = useState(savedResult?.selected ?? []);
  const [submitted, setSubmitted] = useState(Boolean(savedResult));
  const [sandboxUnlocked, setSandboxUnlocked] = useState(false);
  const [playgroundCode, setPlaygroundCode] = useState(question.playground?.code?.join('\n') ?? '');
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
    setDisplayedOptions(shuffleOptions(question.options));
    setSelected(savedResult?.selected ?? []);
    setSubmitted(Boolean(savedResult));
    setSandboxUnlocked(false);
    setPlaygroundCode(question.playground?.code?.join('\n') ?? '');
    setRunResult(null);
    setRunError('');
    setIsCompiling(false);
    setShowHint(false);
  }, [question.id]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  // Sync if savedResult is cleared externally (e.g. another tab cleared progress)
  useEffect(() => {
    if (!savedResult && submitted) {
      setSelected([]);
      setSubmitted(false);
      setSandboxUnlocked(false);
    }
  }, [savedResult]);

  const highlightedCode = useMemo(
    () => (isTheoretical ? [] : highlightJavaLines(question.code || [])),
    [isTheoretical, question.code],
  );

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
    abortRef.current?.abort();
    reqIdRef.current += 1;
    setIsCompiling(false);
    setDisplayedOptions((prev) =>
      shuffleOptions(question.options, prev.map((o) => o.key).join(',')),
    );
    setSelected([]);
    setSubmitted(false);
    setSandboxUnlocked(false);
    setPlaygroundCode(question.playground?.code?.join('\n') ?? '');
    setRunResult(null);
    setRunError('');
    setShowHint(false);
    onRetryAnswer?.(question.id);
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
    abortRef.current?.abort();
    reqIdRef.current += 1;
    setIsCompiling(false);
    setPlaygroundCode((question.code || []).join('\n'));
    setRunResult(null);
    setRunError('');
  };

  const handleResetPlayground = () => {
    abortRef.current?.abort();
    reqIdRef.current += 1;
    setIsCompiling(false);
    setPlaygroundCode(question.playground?.code?.join('\n') ?? '');
    setRunResult(null);
    setRunError('');
  };

  const correct = submitted && isSelectionCorrect();
  const isSandboxOpen = submitted || sandboxUnlocked;
  const showAllApplyHint =
    question.multiSelect && !/\(choose\s/i.test(question.questionEn);

  return (
    <section className="workspace" aria-labelledby="workspace-heading">
      <div className="breadcrumb-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          {backLabel}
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
            {isTheoretical && <span className="pill study-pill">📘 Teórica</span>}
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
        {!isTheoretical && highlightedCode.length > 0 && (
          <div className="code-frame" role="region" aria-label="Código de la pregunta">
            {highlightedCode.map((tokens, idx) => (
              <div key={idx} className="code-line">
                <span className="line-num">{idx + 1}</span>
                <code className="line-text">{tokens}</code>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* MIDDLE SPLIT: Left Answers | Right Live Java 17 Compiler (hidden on purely theoretical questions) */}
      <div className={`middle-split ${isTheoretical ? 'is-single-col' : ''}`}>
        <form className="answers-panel" onSubmit={handleSubmit}>
          <fieldset className="answers-fieldset">
            <legend className="panel-label">Answers</legend>
            <div className="options-stack">
              {displayedOptions.map((opt) => {
                const isChecked = selected.includes(opt.key);
                const isRightOption = submitted && question.correctAnswers.includes(opt.key);
                const isWrongChosen = submitted && isChecked && !isRightOption;
                const optId = `opt-${question.id}-${opt.key}`;
                const cleanOptText = opt.text.replace(/^[A-H][.)]\s+/i, '');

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
                    <span className="option-text" lang="en">
                      <RichText text={cleanOptText} inline />
                    </span>
                    {isRightOption && (
                      <span className="option-result-tag is-ok">✓ Correcta</span>
                    )}
                    {isWrongChosen && (
                      <span className="option-result-tag is-err">✗ Tu elección</span>
                    )}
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
                    <strong>✓ ¡Correcto!</strong> Has seleccionado{' '}
                    {question.multiSelect
                      ? 'todas las respuestas correctas.'
                      : 'la respuesta correcta.'}
                  </>
                ) : (
                  <>
                    <strong>✗ Incorrecto.</strong> Revisa{' '}
                    {question.multiSelect
                      ? 'las opciones marcadas en verde'
                      : 'la opción marcada en verde'}{' '}
                    y el análisis paso a paso abajo.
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
                    {nextLabel}
                  </button>
                )}
              </div>
            </div>
          )}
        </form>

        {!isTheoretical && (
          <div className={`playground-panel ${!isSandboxOpen ? 'is-locked' : ''}`}>
          {!isSandboxOpen ? (
            <>
              <div className="card-header-row">
                <span className="panel-label">Live Java 17 Sandbox</span>
                <span className="pill">Bloqueado</span>
              </div>
              <div className="sandbox-locked-body">
                <p className="sandbox-locked-msg">
                  El sandbox está bloqueado para no adelantar la respuesta ni la salida del compilador.
                  Responde y presiona <strong>Submit Answer</strong> para habilitarlo automáticamente, o
                  desbloquéalo ahora si necesitas probar el código como pista.
                </p>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setSandboxUnlocked(true)}
                >
                  Desbloquear sandbox (pista)
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="card-header-row">
                <label htmlFor={playgroundId} className="panel-label">
                  Live Java 17 Sandbox
                </label>
                <div className="toolbar-mini">
                  {sandboxUnlocked && !submitted && <span className="pill">Modo pista</span>}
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
            </>
          )}
          </div>
        )}
      </div>

      {/* BOTTOM: Interactive Step-by-Step Compiler / Conceptual Analyzer */}
      <CompilerStepper
        code={question.code}
        steps={question.compilerSteps}
        isUnlocked={submitted}
        isTheoretical={isTheoretical}
        references={question.references}
      />
    </section>
  );
}
