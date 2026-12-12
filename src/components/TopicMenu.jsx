export default function TopicMenu({ topics, progress, onSelectTopic, onResetProgress }) {
  const hasAnyProgress = Object.keys(progress).length > 0;

  return (
    <section className="topic-menu" aria-labelledby="menu-heading">
      <div className="section-head">
        <div>
          <h1 id="menu-heading">Selecciona un Tópico de estudio</h1>
          <p className="subtitle">
            Ejercicios cortos estilo examen real con código de ejemplo y compilador paso a paso.
          </p>
        </div>
        {hasAnyProgress && (
          <button type="button" className="btn-ghost btn-sm" onClick={onResetProgress}>
            Reiniciar progreso
          </button>
        )}
      </div>

      <div className="topic-grid">
        {topics.map((topic) => {
          const allQuestions = topic.themes.flatMap((t) => t.questions);
          const total = allQuestions.length;
          const solved = allQuestions.filter((q) => progress[q.id]?.isCorrect).length;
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
                <span className="pill">{total} {total === 1 ? 'pregunta' : 'preguntas'}</span>
              </div>
              <p className="topic-card-desc">{topic.description}</p>
              <div className="topic-card-foot">
                <span className="topic-themes-count">
                  {topic.themes.length} {topic.themes.length === 1 ? 'tema' : 'temas'}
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
    </section>
  );
}
