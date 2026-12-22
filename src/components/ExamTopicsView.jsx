const FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendientes' },
  { id: 'wrong', label: 'Falladas' },
  { id: 'correct', label: 'Correctas' },
];

export default function ExamTopicsView({
  items,
  isLoading,
  loadError,
  progress,
  statusFilter,
  onStatusFilterChange,
  onBack,
  onSelectQuestion,
  onStartQuizSession,
}) {
  const total = items?.length ?? 50;
  const solvedCount = items
    ? items.filter((it) => Boolean(progress[it.question.id]?.isCorrect)).length
    : 0;
  const pendingCount = Math.max(0, total - solvedCount);
  const pct = total > 0 ? Math.round((solvedCount / total) * 100) : 0;

  const visibleItems = items
    ? items.filter((it) => {
        const record = progress[it.question.id];
        if (statusFilter === 'pending') return !record;
        if (statusFilter === 'correct') return Boolean(record?.isCorrect);
        if (statusFilter === 'wrong') return Boolean(record && !record.isCorrect);
        return true;
      })
    : [];

  return (
    <section className="examtopics-view" aria-labelledby="examtopics-heading">
      <div className="breadcrumb-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Volver a Tópicos
        </button>
        <h1 id="examtopics-heading" className="breadcrumb-title" tabIndex={-1}>
          Banco ExamTopics 1Z0-829 ({total} preguntas)
        </h1>
      </div>

      {isLoading && !items && (
        <p className="loading-state" role="status">
          Cargando las 50 preguntas de ExamTopics...
        </p>
      )}

      {!isLoading && loadError && !items && (
        <div className="error-fallback-card" role="alert">
          <h2>No se pudo cargar el banco de ExamTopics</h2>
          <p>{loadError}</p>
          <button type="button" className="btn-primary" onClick={onBack}>
            ← Volver a Tópicos
          </button>
        </div>
      )}

      {items && (
        <>
          <div className="examtopics-toolbar">
            <div className="examtopics-toolbar-top">
              <div className="examtopics-progress-info">
                <span className="panel-label">Solo preguntas oficiales ExamTopics (#1–#50)</span>
                <p className="examtopics-progress-meta">
                  Dominadas: <strong>{solvedCount}/{total}</strong> ({pct}%) · Pendientes/Falladas:{' '}
                  <strong>{pendingCount}</strong>
                </p>
                <div className="mini-bar" aria-hidden="true">
                  <div className="mini-bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="examtopics-actions">
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={pendingCount === 0}
                  onClick={() => onStartQuizSession({ onlyPending: true, shuffle: false })}
                >
                  ▶ Practicar pendientes ({pendingCount})
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => onStartQuizSession({ onlyPending: false, shuffle: true })}
                >
                  🔀 Mezclar las {total} preguntas
                </button>
              </div>
            </div>

            <div className="questions-panel-head">
              <span className="panel-label">Listado completo (#1 a #50)</span>
              <div className="filter-pills" role="group" aria-label="Filtrar preguntas por estado">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`filter-pill ${statusFilter === f.id ? 'is-active' : ''}`}
                    aria-pressed={statusFilter === f.id}
                    onClick={() => onStatusFilterChange(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {visibleItems.length === 0 ? (
            <p className="empty-filter-msg">
              No hay preguntas de ExamTopics con el filtro seleccionado.
            </p>
          ) : (
            <div className="question-list">
              {visibleItems.map((it) => {
                const q = it.question;
                const qNum = Number(q.id.slice(7));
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
                      <span className="question-num">#{qNum}</span>
                      <span className="question-row-title">{q.title}</span>
                    </div>
                    <div className="question-row-meta">
                      <span className="source-badge">{it.topicTitle}</span>
                      <span className={`diff-badge diff-${q.difficulty}`}>{q.difficulty}</span>
                      <span className={`status-badge ${statusClass}`}>{statusLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
