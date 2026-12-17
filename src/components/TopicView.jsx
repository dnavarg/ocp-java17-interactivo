import { useState } from 'react';

const FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendientes' },
  { id: 'wrong', label: 'Falladas' },
  { id: 'correct', label: 'Correctas' },
];

export default function TopicView({
  topic,
  selectedThemeId,
  progress,
  onBack,
  onSelectTheme,
  onSelectQuestion,
}) {
  const [statusFilter, setStatusFilter] = useState('all');

  const activeTheme =
    topic.themes.find((t) => t.themeId === selectedThemeId) ?? topic.themes[0];

  const visibleQuestions = activeTheme.questions.filter((q) => {
    const record = progress[q.id];
    if (statusFilter === 'pending') return !record;
    if (statusFilter === 'correct') return Boolean(record?.isCorrect);
    if (statusFilter === 'wrong') return Boolean(record && !record.isCorrect);
    return true;
  });

  return (
    <section className="topic-view" aria-labelledby="topic-heading">
      <div className="breadcrumb-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Volver a Tópicos
        </button>
        <h1 id="topic-heading" className="breadcrumb-title" tabIndex={-1}>
          {topic.title}
        </h1>
      </div>

      <div className="topic-split">
        <aside className="themes-sidebar" aria-label="Temas del tópico">
          <h2 className="panel-label">Temas del tópico</h2>
          <div className="theme-list">
            {topic.themes.map((theme) => {
              const total = theme.questions.length;
              const solved = theme.questions.filter((q) => progress[q.id]?.isCorrect).length;
              const isActive = theme.themeId === activeTheme.themeId;

              return (
                <button
                  key={theme.themeId}
                  type="button"
                  className={`theme-item ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => onSelectTheme(theme.themeId)}
                >
                  <span className="theme-item-name">{theme.title}</span>
                  <span className="theme-item-count">
                    {solved}/{total}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="questions-panel">
          <div className="questions-panel-head">
            <h2 className="panel-label">
              Preguntas disponibles — {activeTheme.title}
            </h2>
            <div className="filter-pills" role="group" aria-label="Filtrar por estado">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`filter-pill ${statusFilter === f.id ? 'is-active' : ''}`}
                  aria-pressed={statusFilter === f.id}
                  onClick={() => setStatusFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {visibleQuestions.length === 0 ? (
            <p className="empty-filter-msg">
              No hay preguntas en este tema con el filtro seleccionado.
            </p>
          ) : (
            <div className="question-list">
              {visibleQuestions.map((q) => {
                const origIdx = activeTheme.questions.findIndex((item) => item.id === q.id);
                const record = progress[q.id];
                let statusLabel = 'Pendiente';
                let statusClass = 'status-pending';
                if (record) {
                  statusLabel = record.isCorrect ? 'Correcta' : 'Fallada';
                  statusClass = record.isCorrect ? 'status-ok' : 'status-err';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    className="question-row"
                    onClick={() => onSelectQuestion(q.id)}
                  >
                    <div className="question-row-main">
                      <span className="question-num">#{origIdx + 1}</span>
                      <span className="question-row-title">{q.title}</span>
                    </div>
                    <div className="question-row-meta">
                      {q.source && <span className="source-badge">{q.source}</span>}
                      <span className={`diff-badge diff-${q.difficulty}`}>{q.difficulty}</span>
                      <span className={`status-badge ${statusClass}`}>{statusLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
