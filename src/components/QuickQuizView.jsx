import { useState, useMemo } from 'react';
import QuestionWorkspace from './QuestionWorkspace';

export default function QuickQuizView({
  quiz,
  compilerMode,
  onSubmitAnswer,
  onRetryAnswer,
  onSelectIndex,
  onFinish,
  onReviewQuestion,
  onNewQuiz,
  onGoHome,
}) {
  const [reviewFilter, setReviewFilter] = useState('all'); // 'all' | 'missed'

  const { items, currentIndex, sessionAnswers, finished, title = 'Test Rápido', returnView } = quiz;
  const isExamTopicsSession = returnView === 'examtopics';
  const isFocusSession = returnView === 'focus';
  const backButtonLabel = isFocusSession
    ? '← Volver a Modo Enfoque'
    : isExamTopicsSession
      ? '← Volver a ExamTopics'
      : '← Configurar otro test';
  const total = items.length;
  const answeredCount = useMemo(
    () => items.filter((it) => Boolean(sessionAnswers[it.question.id])).length,
    [items, sessionAnswers],
  );
  const correctInSession = useMemo(
    () => items.filter((it) => sessionAnswers[it.question.id]?.isCorrect).length,
    [items, sessionAnswers],
  );

  const chapterBreakdown = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      if (!map.has(item.topicId)) {
        map.set(item.topicId, {
          topicId: item.topicId,
          topicTitle: item.topicTitle,
          total: 0,
          correct: 0,
        });
      }
      const entry = map.get(item.topicId);
      entry.total += 1;
      if (sessionAnswers[item.question.id]?.isCorrect) {
        entry.correct += 1;
      }
    }
    return Array.from(map.values());
  }, [items, sessionAnswers]);

  if (finished) {
    const scorePct = total > 0 ? Math.round((correctInSession / total) * 100) : 0;
    const passed = scorePct >= 68;
    const reviewItems = items
      .map((item, idx) => ({ item, idx, ans: sessionAnswers[item.question.id] }))
      .filter(({ ans }) => (reviewFilter === 'missed' ? !ans?.isCorrect : true));

    return (
      <section className="quiz-summary" aria-labelledby="quick-summary-heading">
        <div className="breadcrumb-bar">
          <button type="button" className="btn-ghost" onClick={onGoHome}>
            ← Volver a Tópicos
          </button>
          <h1 id="quick-summary-heading" className="breadcrumb-title" tabIndex={-1}>
            Resumen — {title}
          </h1>
        </div>

        <div className="summary-score-card">
          <div className="summary-score-main">
            <span className={`summary-pct ${passed ? 'is-ok' : 'is-warn'}`}>{scorePct}%</span>
            <div>
              <h2 className="summary-headline">
                {correctInSession} de {total} respuestas correctas
              </h2>
              <p className="summary-sub">
                {passed
                  ? '✓ Superaste el puntaje referencial del examen 1Z0-829 (≥ 68%).'
                  : 'Meta referencial del examen 1Z0-829: 68%. Revisa abajo las preguntas falladas.'}
              </p>
              <p className="summary-meta">
                Respondidas: {answeredCount}/{total} · Sin responder: {total - answeredCount}
              </p>
            </div>
          </div>
          <div className="summary-actions">
            <button type="button" className="btn-primary" onClick={onNewQuiz}>
              {isFocusSession
                ? '← Volver a Modo Enfoque'
                : isExamTopicsSession
                  ? '← Volver a ExamTopics'
                  : '🔄 Nuevo Test Rápido'}
            </button>
            <button type="button" className="btn-ghost" onClick={onGoHome}>
              Ir al Menú Principal
            </button>
          </div>
        </div>

        <div className="summary-block">
          <h2 className="summary-block-title">Desglose por capítulo</h2>
          <div className="summary-chapter-grid">
            {chapterBreakdown.map((ch) => {
              const pct = ch.total > 0 ? Math.round((ch.correct / ch.total) * 100) : 0;
              return (
                <div key={ch.topicId} className="summary-chapter-card">
                  <div className="summary-chapter-head">
                    <strong>{ch.topicTitle}</strong>
                    <span className="pill">
                      {ch.correct}/{ch.total} ({pct}%)
                    </span>
                  </div>
                  <div className="mini-bar" aria-hidden="true">
                    <div className="mini-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="summary-block">
          <div className="summary-review-head">
            <h2 className="summary-block-title">Revisión de preguntas</h2>
            <div className="scope-toggle" role="group" aria-label="Filtrar preguntas del resumen">
              <button
                type="button"
                className={`scope-toggle-btn ${reviewFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => setReviewFilter('all')}
              >
                Todas ({total})
              </button>
              <button
                type="button"
                className={`scope-toggle-btn ${reviewFilter === 'missed' ? 'is-active' : ''}`}
                onClick={() => setReviewFilter('missed')}
              >
                Falladas o pendientes ({total - correctInSession})
              </button>
            </div>
          </div>

          {reviewItems.length === 0 ? (
            <p className="empty-filter-msg">¡Excelente! Acertaste todas las preguntas del test.</p>
          ) : (
            <ul className="summary-review-list">
              {reviewItems.map(({ item, idx, ans }) => {
                const statusClass = !ans
                  ? 'status-pending'
                  : ans.isCorrect
                    ? 'status-ok'
                    : 'status-err';
                const statusText = !ans ? 'Sin responder' : ans.isCorrect ? '✓ Correcta' : '✗ Incorrecta';
                return (
                  <li key={item.question.id}>
                    <button
                      type="button"
                      className="question-row"
                      onClick={() => onReviewQuestion(idx)}
                    >
                      <div className="question-row-main">
                        <span className="question-num">#{idx + 1}</span>
                        <span className="question-row-title">
                          {item.question.title} ·{' '}
                          <span className="summary-q-topic">{item.topicTitle}</span>
                        </span>
                      </div>
                      <div className="question-row-meta">
                        <span className={`status-badge ${statusClass}`}>{statusText}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    );
  }

  const currentItem = items[currentIndex] ?? items[0];
  const isLast = currentIndex >= total - 1;

  return (
    <div className="quick-quiz-shell">
      <div className="quiz-strip" role="region" aria-label="Progreso del Test Rápido">
        <div className="quiz-strip-top">
          <div className="quiz-strip-stats">
            <span className="panel-label">{title}</span>
            <span className="quiz-strip-meta">
              Respondidas <strong>{answeredCount}/{total}</strong> · Aciertos{' '}
              <strong>{correctInSession}</strong>
            </span>
          </div>
          <button type="button" className="btn-secondary btn-sm" onClick={onFinish}>
            Finalizar y ver resumen
          </button>
        </div>

        <div className="quiz-dots" role="navigation" aria-label="Navegar entre preguntas del test">
          {items.map((item, idx) => {
            const ans = sessionAnswers[item.question.id];
            const stateClass = ans ? (ans.isCorrect ? 'is-ok' : 'is-err') : '';
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={item.question.id}
                type="button"
                className={`quiz-dot ${stateClass} ${isCurrent ? 'is-current' : ''}`}
                onClick={() => onSelectIndex(idx)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Pregunta ${idx + 1}${ans ? (ans.isCorrect ? ', correcta' : ', incorrecta') : ', pendiente'}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      <QuestionWorkspace
        topicTitle={currentItem.topicTitle}
        themeTitle={title}
        question={currentItem.question}
        questionIndex={currentIndex}
        totalInTheme={total}
        savedResult={sessionAnswers[currentItem.question.id]}
        hasPrevQuestion={currentIndex > 0}
        hasNextQuestion={true}
        compilerMode={compilerMode}
        backLabel={backButtonLabel}
        nextLabel={isLast ? 'Ver resultados del Test →' : 'Siguiente pregunta →'}
        onBack={onNewQuiz}
        onSubmitAnswer={onSubmitAnswer}
        onRetryAnswer={onRetryAnswer}
        onPrevQuestion={() => onSelectIndex(currentIndex - 1)}
        onNextQuestion={() => (isLast ? onFinish() : onSelectIndex(currentIndex + 1))}
      />
    </div>
  );
}
