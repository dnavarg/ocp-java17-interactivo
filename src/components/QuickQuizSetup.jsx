import { useState, useMemo, useId } from 'react';

const PRESETS = [10, 15, 20, 25];

export default function QuickQuizSetup({
  topicsMeta,
  progress,
  isStarting,
  loadError = '',
  onBack,
  onStartQuiz,
}) {
  const [count, setCount] = useState(15);
  const [includeApproved, setIncludeApproved] = useState(false);
  const [scopeMode, setScopeMode] = useState('all'); // 'all' | 'custom'
  const [selectedTopicIds, setSelectedTopicIds] = useState([]);
  const rangeId = useId();

  const topicStats = useMemo(
    () =>
      topicsMeta.map((topic) => {
        const total = topic.questionIds.length;
        const approved = topic.questionIds.filter((id) => progress[id]?.isCorrect).length;
        const pending = total - approved;
        const eligible = includeApproved ? total : pending;
        return {
          ...topic,
          total,
          approved,
          pending,
          eligible,
        };
      }),
    [topicsMeta, progress, includeApproved],
  );

  const activeTopics = useMemo(() => {
    if (scopeMode === 'all') return topicStats;
    const picked = new Set(selectedTopicIds);
    return topicStats.filter((t) => picked.has(t.topicId));
  }, [scopeMode, topicStats, selectedTopicIds]);

  const availableCount = useMemo(
    () => activeTopics.reduce((sum, t) => sum + t.eligible, 0),
    [activeTopics],
  );

  const approvedInScopeCount = useMemo(
    () => activeTopics.reduce((sum, t) => sum + t.approved, 0),
    [activeTopics],
  );

  const effectiveCount = Math.min(count, availableCount);
  const canStart =
    !isStarting &&
    availableCount > 0 &&
    (scopeMode === 'all' || selectedTopicIds.length > 0);

  const toggleTopic = (topicId) => {
    setSelectedTopicIds((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId],
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canStart) return;
    onStartQuiz({
      count: effectiveCount,
      includeApproved,
      topicIds: activeTopics.map((t) => t.topicId),
    });
  };

  return (
    <section className="quick-setup" aria-labelledby="quick-setup-heading">
      <div className="breadcrumb-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Volver a Tópicos
        </button>
        <h1 id="quick-setup-heading" className="breadcrumb-title" tabIndex={-1}>
          Configurar Test Rápido
        </h1>
      </div>

      <form className="setup-card" onSubmit={handleSubmit}>
        {/* 1. Cantidad de preguntas */}
        <div className="setup-section">
          <div className="setup-section-head">
            <h2 className="setup-title">1. Cantidad de preguntas (10 a 25)</h2>
            <span className="pill">{count} preguntas</span>
          </div>
          <div className="preset-row" role="group" aria-label="Atajos de cantidad de preguntas">
            {PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                className={`preset-btn ${count === n ? 'is-active' : ''}`}
                aria-pressed={count === n}
                onClick={() => setCount(n)}
              >
                {n} preguntas
              </button>
            ))}
          </div>
          <div className="range-row">
            <label htmlFor={rangeId} className="visually-hidden">
              Seleccionar cantidad exacta entre 10 y 25 preguntas
            </label>
            <input
              id={rangeId}
              type="range"
              min={10}
              max={25}
              step={1}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
            <div className="range-bounds" aria-hidden="true">
              <span>10</span>
              <span>25</span>
            </div>
          </div>
        </div>

        {/* 2. Repetir aprobadas */}
        <div className="setup-section">
          <h2 className="setup-title">2. ¿Deseas repetir preguntas que ya aprobaste?</h2>
          <div className="radio-choice-grid">
            <label className={`radio-choice-card ${!includeApproved ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name="includeApproved"
                checked={!includeApproved}
                onChange={() => setIncludeApproved(false)}
              />
              <div>
                <strong>No repetir aprobadas (Recomendado)</strong>
                <p className="setup-hint">
                  Solo incluye preguntas pendientes o que fallaste anteriormente.
                </p>
              </div>
            </label>
            <label className={`radio-choice-card ${includeApproved ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name="includeApproved"
                checked={includeApproved}
                onChange={() => setIncludeApproved(true)}
              />
              <div>
                <strong>Sí, incluir aprobadas</strong>
                <p className="setup-hint">
                  Mezcla todo el banco elegido, incluyendo las {approvedInScopeCount} ya aprobadas.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* 3. Alcance de tópicos */}
        <div className="setup-section">
          <div className="setup-section-head">
            <h2 className="setup-title">3. ¿Qué tópicos incluir?</h2>
            <div className="scope-toggle" role="group" aria-label="Alcance de tópicos">
              <button
                type="button"
                className={`scope-toggle-btn ${scopeMode === 'all' ? 'is-active' : ''}`}
                aria-pressed={scopeMode === 'all'}
                onClick={() => setScopeMode('all')}
              >
                Todos los capítulos ({topicsMeta.length})
              </button>
              <button
                type="button"
                className={`scope-toggle-btn ${scopeMode === 'custom' ? 'is-active' : ''}`}
                aria-pressed={scopeMode === 'custom'}
                onClick={() => setScopeMode('custom')}
              >
                Elegir capítulos específicos
              </button>
            </div>
          </div>

          {scopeMode === 'custom' && (
            <div className="scope-custom-wrap">
              <div className="scope-actions-bar">
                <span className="setup-hint">
                  Seleccionados: <strong>{selectedTopicIds.length}</strong> de {topicsMeta.length}
                </span>
                <div className="toolbar-mini">
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    onClick={() => setSelectedTopicIds(topicsMeta.map((t) => t.topicId))}
                  >
                    Seleccionar todos
                  </button>
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    onClick={() => setSelectedTopicIds([])}
                  >
                    Limpiar
                  </button>
                </div>
              </div>

              <div className="scope-grid">
                {topicStats.map((topic) => {
                  const checked = selectedTopicIds.includes(topic.topicId);
                  return (
                    <label
                      key={topic.topicId}
                      className={`scope-item ${checked ? 'is-selected' : ''} ${
                        topic.eligible === 0 ? 'is-empty' : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTopic(topic.topicId)}
                      />
                      <span className="scope-item-title">{topic.title}</span>
                      <span className="pill">{topic.eligible} disp.</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Resumen y CTA */}
        <div className="setup-footer">
          <div className="setup-summary">
            {loadError && (
              <p className="setup-warn" role="alert">
                {loadError}
              </p>
            )}
            {scopeMode === 'custom' && selectedTopicIds.length === 0 ? (
              <p className="setup-warn">Selecciona al menos un capítulo para armar el test.</p>
            ) : availableCount === 0 ? (
              <p className="setup-warn">
                No hay preguntas pendientes en los capítulos elegidos. Activa “Sí, incluir
                aprobadas” para practicar con ellas.
              </p>
            ) : availableCount < count ? (
              <p className="setup-note">
                Hay <strong>{availableCount}</strong>{' '}
                {availableCount === 1 ? 'pregunta disponible' : 'preguntas disponibles'} con estos
                filtros; el test se armará con <strong>{availableCount}</strong>{' '}
                {availableCount === 1 ? 'pregunta aleatoria' : 'preguntas aleatorias'}.
              </p>
            ) : (
              <p className="setup-note">
                Disponibles: <strong>{availableCount}</strong> preguntas. Se elegirán{' '}
                <strong>{effectiveCount}</strong> al azar.
              </p>
            )}
          </div>

          <button type="submit" className="btn-primary" disabled={!canStart}>
            {isStarting
              ? '⏳ Armando el test...'
              : `▶ Iniciar Test Rápido (${effectiveCount} ${effectiveCount === 1 ? 'pregunta' : 'preguntas'})`}
          </button>
        </div>
      </form>
    </section>
  );
}
