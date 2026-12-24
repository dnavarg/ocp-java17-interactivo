import { useState, useMemo } from 'react';
import {
  FOCUS_META,
  FOCUS_STRENGTHS,
  FOCUS_CHECKLIST,
  FOCUS_BLOCKS,
  FOCUS_ALL_QUESTION_IDS,
} from '../data/focusPlan';

const FILTERS = [
  { id: 'all', label: 'Todos los días (9)' },
  { id: 'P1', label: 'P1 · Puntos rápidos' },
  { id: 'P2', label: 'P2 · Alta frecuencia' },
  { id: 'P3', label: 'P3 · OOP y Runtime' },
  { id: 'pending', label: 'Solo con pendientes' },
];

export default function FocusModeView({
  progress,
  isStartingQuiz,
  quizError,
  onBack,
  onOpenLesson,
  onStartFocusQuiz,
  onOpenExamTopics,
}) {
  const [filter, setFilter] = useState('all');

  const totalQuestions = FOCUS_ALL_QUESTION_IDS.length;
  const solvedTotal = useMemo(
    () => FOCUS_ALL_QUESTION_IDS.filter((id) => Boolean(progress[id]?.isCorrect)).length,
    [progress],
  );
  const pendingTotal = Math.max(0, totalQuestions - solvedTotal);
  const pctTotal = totalQuestions > 0 ? Math.round((solvedTotal / totalQuestions) * 100) : 0;

  const visibleBlocks = useMemo(() => {
    return FOCUS_BLOCKS.filter((block) => {
      if (filter === 'P1' || filter === 'P2' || filter === 'P3') {
        return block.priority === filter;
      }
      if (filter === 'pending') {
        return block.questionIds.some((id) => !progress[id]?.isCorrect);
      }
      return true;
    });
  }, [filter, progress]);

  return (
    <section className="focus-view" aria-labelledby="focus-heading">
      <div className="breadcrumb-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Volver a Tópicos
        </button>
        <h1 id="focus-heading" className="breadcrumb-title" tabIndex={-1}>
          🎯 Modo Enfoque — Plan {FOCUS_META.lastScore}% → {FOCUS_META.targetScore}%+
        </h1>
      </div>

      <div className="focus-hero-card">
        <div className="focus-hero-top">
          <div className="focus-hero-info">
            <div className="focus-score-pills">
              <span className="pill">Último intento: {FOCUS_META.lastScore}%</span>
              <span className="pill">Aprobación: {FOCUS_META.passingScore}%</span>
              <span className="pill study-pill">
                Meta segura: {FOCUS_META.targetScore}%+ ({FOCUS_META.totalObjectives} objetivos)
              </span>
            </div>
            <p className="focus-hero-meta">
              Preguntas de tus 15 objetivos fallados dominadas:{' '}
              <strong>
                {solvedTotal}/{totalQuestions}
              </strong>{' '}
              ({pctTotal}%) · Pendientes/Falladas: <strong>{pendingTotal}</strong>
            </p>
            <div className="mini-bar" aria-hidden="true">
              <div className="mini-bar-fill" style={{ width: `${pctTotal}%` }} />
            </div>
          </div>

          <div className="focus-hero-actions">
            <button
              type="button"
              className="btn-primary btn-sm"
              disabled={isStartingQuiz || pendingTotal === 0}
              onClick={() =>
                onStartFocusQuiz({
                  questionIds: FOCUS_ALL_QUESTION_IDS,
                  onlyPending: true,
                  shuffle: true,
                  maxCount: 25,
                  title: 'Modo Enfoque (Pendientes)',
                })
              }
            >
              {isStartingQuiz
                ? 'Cargando preguntas...'
                : `▶ Practicar pendientes (${Math.min(25, pendingTotal)})`}
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              disabled={isStartingQuiz}
              onClick={() =>
                onStartFocusQuiz({
                  questionIds: FOCUS_ALL_QUESTION_IDS,
                  onlyPending: false,
                  shuffle: true,
                  maxCount: 25,
                  title: 'Simulacro Modo Enfoque (25)',
                })
              }
            >
              🔀 Simulacro Enfoque (25 aleatorias)
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              disabled={isStartingQuiz}
              onClick={onOpenExamTopics}
            >
              📝 Día 10: Simulacro ExamTopics (50)
            </button>
          </div>
        </div>

        {quizError && (
          <p className="quiz-error-msg" role="alert">
            {quizError}
          </p>
        )}
      </div>

      <details className="focus-strategy-details">
        <summary className="focus-strategy-summary">
          🧭 Checklist mental de javac 17 (4 pasos por pregunta) y tus fortalezas ya dominadas
        </summary>
        <div className="focus-strategy-grid">
          <div>
            <h2 className="panel-label">Checklist javac 17 antes de ejecutar</h2>
            <ol className="focus-checklist">
              {FOCUS_CHECKLIST.map((item) => (
                <li key={item.step}>
                  <strong>{item.title}:</strong> {item.detail}
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="panel-label">Ya dominado en tu reporte (repaso ligero)</h2>
            <ul className="focus-strengths-list">
              {FOCUS_STRENGTHS.map((s, idx) => (
                <li key={idx}>✓ {s}</li>
              ))}
            </ul>
          </div>
        </div>
      </details>

      <div className="questions-panel-head">
        <span className="panel-label">Plan de 10 días por prioridad (P1 → P3 + Día 10)</span>
        <div className="filter-pills" role="group" aria-label="Filtrar bloques por prioridad">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-pill ${filter === f.id ? 'is-active' : ''}`}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {visibleBlocks.length === 0 ? (
        <p className="empty-filter-msg">
          ¡Felicidades! No quedan preguntas pendientes en este filtro del Modo Enfoque.
        </p>
      ) : (
        <div className="focus-block-list">
          {visibleBlocks.map((block) => {
            const total = block.questionIds.length;
            const solved = block.questionIds.filter((id) => Boolean(progress[id]?.isCorrect)).length;
            const pending = Math.max(0, total - solved);
            const pct = total > 0 ? Math.round((solved / total) * 100) : 0;

            return (
              <article key={block.id} className="focus-block-card">
                <div className="focus-block-head">
                  <div className="focus-block-titles">
                    <div className="focus-block-badges">
                      <span className="focus-day-badge">{block.dayLabel}</span>
                      <span className={`priority-badge priority-${block.priority}`}>
                        {block.priorityLabel}
                      </span>
                    </div>
                    <h2 className="focus-block-title">{block.title}</h2>
                  </div>
                  <div className="focus-block-progress">
                    <span>
                      <strong>{solved}/{total}</strong> ({pct}%)
                    </span>
                    <div className="mini-bar" aria-hidden="true">
                      <div className="mini-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>

                <div className="focus-block-section">
                  <span className="focus-sub-label">Objetivos fallados del reporte Oracle:</span>
                  <ul className="focus-objectives-list">
                    {block.oracleObjectives.map((obj, i) => (
                      <li key={i}>{obj}</li>
                    ))}
                  </ul>
                </div>

                <div className="focus-block-section">
                  <span className="focus-sub-label">Qué validar como javac 17:</span>
                  <ul className="focus-rules-list">
                    {block.javacFocus.map((rule, i) => (
                      <li key={i}>{rule}</li>
                    ))}
                  </ul>
                </div>

                <div className="focus-block-section">
                  <span className="focus-sub-label">📖 Estudiar lecciones exactas:</span>
                  <div className="focus-lessons-row">
                    {block.studyLessons.map((lesson) => (
                      <button
                        key={`${lesson.topicId}:${lesson.lessonId}`}
                        type="button"
                        className="focus-lesson-chip"
                        onClick={() => onOpenLesson(lesson.topicId, lesson.lessonId)}
                      >
                        📖 {lesson.label} →
                      </button>
                    ))}
                  </div>
                </div>

                <div className="focus-block-actions">
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    disabled={isStartingQuiz || pending === 0}
                    onClick={() =>
                      onStartFocusQuiz({
                        questionIds: block.questionIds,
                        onlyPending: true,
                        shuffle: false,
                        title: `${block.dayLabel}: ${block.title}`,
                      })
                    }
                  >
                    ▶ Practicar pendientes ({pending})
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    disabled={isStartingQuiz}
                    onClick={() =>
                      onStartFocusQuiz({
                        questionIds: block.questionIds,
                        onlyPending: false,
                        shuffle: true,
                        title: `${block.dayLabel}: ${block.title}`,
                      })
                    }
                  >
                    🔀 Bloque completo ({total})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
