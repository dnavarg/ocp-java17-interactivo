import { useState, useEffect, useId } from 'react';
import { highlightJavaLine } from '../utils/javaHighlight';
import CompilerStepper from './CompilerStepper';

export default function QuestionWorkspace({
  topicTitle,
  themeTitle,
  question,
  questionIndex,
  totalInTheme,
  savedResult,
  hasNextQuestion,
  onBack,
  onSubmitAnswer,
  onNextQuestion,
}) {
  const [selected, setSelected] = useState(savedResult?.selected ?? []);
  const [submitted, setSubmitted] = useState(Boolean(savedResult));
  const [playgroundCode, setPlaygroundCode] = useState(question.playground.code.join('\n'));
  const [playgroundOutput, setPlaygroundOutput] = useState(null);
  const playgroundId = useId();

  useEffect(() => {
    setSelected(savedResult?.selected ?? []);
    setSubmitted(Boolean(savedResult));
    setPlaygroundCode(question.playground.code.join('\n'));
    setPlaygroundOutput(null);
  }, [question.id]);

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

  const handleRunPlayground = () => {
    const edited = playgroundCode.trim() !== question.playground.code.join('\n').trim();
    setPlaygroundOutput({
      output: question.playground.expectedOutput,
      hint: question.playground.hint,
      edited,
    });
  };

  const handleResetPlayground = () => {
    setPlaygroundCode(question.playground.code.join('\n'));
    setPlaygroundOutput(null);
  };

  const correct = submitted && isSelectionCorrect();

  return (
    <section className="workspace" aria-labelledby="workspace-heading">
      <div className="breadcrumb-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Volver al Tema
        </button>
        <h1 id="workspace-heading" className="breadcrumb-title">
          {themeTitle} · #{questionIndex + 1} de {totalInTheme} — {question.title}
        </h1>
        <span className={`diff-badge diff-${question.difficulty}`}>{question.difficulty}</span>
      </div>

      {/* TOP: Question in English + Question Code */}
      <article className="question-card">
        <div className="card-header-row">
          <span className="panel-label">Question (EN)</span>
          <span className="topic-crumb">{topicTitle}</span>
        </div>
        <p className="question-prompt" lang="en">
          {question.questionEn}
          {question.multiSelect && (
            <span className="multi-hint"> (Choose all that apply)</span>
          )}
        </p>
        <div className="code-frame" role="region" aria-label="Código de la pregunta">
          {question.code.map((line, idx) => (
            <div key={idx} className="code-line">
              <span className="line-num">{idx + 1}</span>
              <code className="line-text">{highlightJavaLine(line)}</code>
            </div>
          ))}
        </div>
      </article>

      {/* MIDDLE SPLIT: Left Answers | Right Try Example Code */}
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
                      {opt.text}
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
                <button type="button" className="btn-ghost" onClick={handleRetry}>
                  Intentar de nuevo
                </button>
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
              Try Example Code
            </label>
            <button type="button" className="btn-ghost btn-sm" onClick={handleResetPlayground}>
              Restaurar
            </button>
          </div>
          <textarea
            id={playgroundId}
            className="playground-editor"
            value={playgroundCode}
            onChange={(e) => setPlaygroundCode(e.target.value)}
            spellCheck={false}
            rows={7}
          />
          <div className="playground-actions">
            <button type="button" className="btn-secondary" onClick={handleRunPlayground}>
              ▶ Probar ejemplo
            </button>
          </div>
          {playgroundOutput && (
            <div className="playground-output" aria-live="polite">
              <div className="output-label">Salida esperada del ejemplo:</div>
              <pre className="output-pre">{playgroundOutput.output}</pre>
              <p className="output-hint">{playgroundOutput.hint}</p>
              {playgroundOutput.edited && (
                <p className="output-note">
                  Nota: En GitHub Pages (modo estático) se muestra la salida de referencia; para
                  compilar código libre puedes usar <code>jshell</code> local.
                </p>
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
