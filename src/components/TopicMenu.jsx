import { useState, useId } from 'react';
import { STUDY_AVAILABLE } from '../data/study';
import { FOCUS_ALL_QUESTION_IDS, FOCUS_META } from '../data/focusPlan';
import ConfirmDialog from './ConfirmDialog';

export default function TopicMenu({
  topicsMeta,
  progress,
  onSelectTopic,
  onOpenFocusMode,
  onOpenQuickQuiz,
  onOpenExamTopics,
  onResetProgress,
}) {
  const [query, setQuery] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const searchId = useId();
  const hasAnyProgress = Object.keys(progress).length > 0;

  const normalizedQuery = query.trim().toLowerCase();
  const filteredTopics = normalizedQuery
    ? topicsMeta.filter(
        (t) =>
          t.title.toLowerCase().includes(normalizedQuery) ||
          t.description.toLowerCase().includes(normalizedQuery),
      )
    : topicsMeta;

  const examTopicsIds = topicsMeta.flatMap((t) =>
    t.questionIds.filter((id) => id.startsWith('ocp17-q')),
  );
  const examTopicsTotal = examTopicsIds.length;
  const examTopicsSolved = examTopicsIds.filter((id) => progress[id]?.isCorrect).length;
  const examTopicsPct =
    examTopicsTotal > 0 ? Math.round((examTopicsSolved / examTopicsTotal) * 100) : 0;

  const focusTotal = FOCUS_ALL_QUESTION_IDS.length;
  const focusSolved = FOCUS_ALL_QUESTION_IDS.filter((id) => progress[id]?.isCorrect).length;
  const focusPct = focusTotal > 0 ? Math.round((focusSolved / focusTotal) * 100) : 0;

  return (
    <section className="topic-menu" aria-labelledby="menu-heading">
      <div className="section-head">
        <div>
          <h1 id="menu-heading" tabIndex={-1}>
            Selecciona un Tópico de estudio
          </h1>
          <p className="subtitle">
            Ejercicios estilo examen real con código de ejemplo, sandbox Java 17 y compilador paso a paso.
          </p>
        </div>
        <div className="section-head-actions">
          <div className="search-wrap">
            <label htmlFor={searchId} className="visually-hidden">
              Filtrar capítulos
            </label>
            <input
              id={searchId}
              type="search"
              className="search-input"
              placeholder="Buscar capítulo o tema..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {hasAnyProgress && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setConfirmOpen(true)}
            >
              Reiniciar progreso
            </button>
          )}
        </div>
      </div>

      <div className="focus-banner">
        <div className="quick-quiz-banner-text">
          <h2 className="quick-quiz-banner-title">
            🎯 Modo Enfoque — Plan {FOCUS_META.lastScore}% → {FOCUS_META.targetScore}%+ ({FOCUS_META.totalObjectives} objetivos fallados)
          </h2>
          <p className="quick-quiz-banner-desc">
            Plan de 10 días enfocado en los objetivos de tu último intento, con salto directo a
            cada lección y práctica por bloque.
          </p>
          <div className="examtopics-banner-progress">
            <span>
              Dominadas: <strong>{focusSolved}/{focusTotal}</strong> ({focusPct}%)
            </span>
            <div className="mini-bar" aria-hidden="true">
              <div className="mini-bar-fill" style={{ width: `${focusPct}%` }} />
            </div>
          </div>
        </div>
        <button type="button" className="btn-primary" onClick={onOpenFocusMode}>
          Abrir Modo Enfoque →
        </button>
      </div>

      <div className="quick-quiz-banner">
        <div className="quick-quiz-banner-text">
          <h2 className="quick-quiz-banner-title">⚡ Test Rápido (10 a 25 preguntas)</h2>
          <p className="quick-quiz-banner-desc">
            Arma un quiz aleatorio con cualquier tema o elige capítulos específicos, decidiendo si
            quieres repetir preguntas que ya aprobaste.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={onOpenQuickQuiz}>
          Configurar Test Rápido →
        </button>
      </div>

      <div className="examtopics-banner">
        <div className="quick-quiz-banner-text">
          <h2 className="quick-quiz-banner-title">
            📝 Banco ExamTopics 1Z0-829 ({examTopicsTotal} preguntas)
          </h2>
          <p className="quick-quiz-banner-desc">
            Practica exclusivamente las {examTopicsTotal} preguntas reales de ExamTopics (#1 a #50)
            en orden, filtradas por estado o en modo aleatorio.
          </p>
          <div className="examtopics-banner-progress">
            <span>
              Dominadas: <strong>{examTopicsSolved}/{examTopicsTotal}</strong> ({examTopicsPct}%)
            </span>
            <div className="mini-bar" aria-hidden="true">
              <div className="mini-bar-fill" style={{ width: `${examTopicsPct}%` }} />
            </div>
          </div>
        </div>
        <button type="button" className="btn-secondary" onClick={onOpenExamTopics}>
          Practicar ExamTopics →
        </button>
      </div>

      {filteredTopics.length === 0 ? (
        <p className="empty-filter-msg">
          No se encontraron capítulos que coincidan con “{query}”.
        </p>
      ) : (
        <div className="topic-grid">
          {filteredTopics.map((topic) => {
            const total = topic.questionCount;
            const solved = topic.questionIds.filter((id) => progress[id]?.isCorrect).length;
            const pct = total > 0 ? Math.round((solved / total) * 100) : 0;

            return (
              <button
                key={topic.topicId}
                type="button"
                className="topic-card"
                onClick={() => onSelectTopic(topic.topicId)}
              >
                <div className="topic-card-top">
                  <h2 className="topic-card-title">{topic.title}</h2>
                  <div className="topic-card-badges">
                    {STUDY_AVAILABLE.has(topic.topicId) && (
                      <span className="pill study-pill">📖 Guía</span>
                    )}
                    <span className="pill">
                      {total} {total === 1 ? 'pregunta' : 'preguntas'}
                    </span>
                  </div>
                </div>
                <p className="topic-card-desc">{topic.description}</p>
                <div className="topic-card-foot">
                  <span className="topic-themes-count">
                    {topic.themeCount} {topic.themeCount === 1 ? 'tema' : 'temas'}
                  </span>
                  <span className="topic-pct">{pct}% dominado</span>
                </div>
                <div className="mini-bar" aria-hidden="true">
                  <div className="mini-bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="¿Reiniciar todo tu progreso?"
        message="Se borrarán las respuestas guardadas en este navegador para los 15 capítulos. Esta acción no se puede deshacer."
        confirmLabel="Sí, reiniciar"
        cancelLabel="Cancelar"
        onConfirm={() => {
          setConfirmOpen(false);
          onResetProgress();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </section>
  );
}
