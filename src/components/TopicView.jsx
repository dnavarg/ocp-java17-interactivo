export default function TopicView({
  topic,
  selectedThemeId,
  progress,
  onBack,
  onSelectTheme,
  onSelectQuestion,
}) {
  const activeTheme =
    topic.themes.find((t) => t.themeId === selectedThemeId) ?? topic.themes[0];

  return (
    <section className="topic-view" aria-labelledby="topic-heading">
      <div className="breadcrumb-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Volver a Tópicos
        </button>
        <h1 id="topic-heading" className="breadcrumb-title">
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
          <h2 className="panel-label">
            Preguntas disponibles — {activeTheme.title}
          </h2>
          <div className="question-list">
            {activeTheme.questions.map((q, idx) => {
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
                    <span className="question-num">#{idx + 1}</span>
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
        </div>
      </div>
    </section>
  );
}
