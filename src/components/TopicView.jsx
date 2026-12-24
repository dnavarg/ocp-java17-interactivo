import { useState, useEffect, useRef } from 'react';
import { STUDY_AVAILABLE } from '../data/study';
import StudyModule from './StudyModule';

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
  compilerMode,
  studyGuide,
  isLoadingStudy,
  activeTab: controlledTab,
  statusFilter: controlledFilter,
  initialLessonId = null,
  backLabel = '← Volver a Tópicos',
  onTabChange,
  onStatusFilterChange,
  onBack,
  onSelectTheme,
  onSelectQuestion,
}) {
  const hasStudy = STUDY_AVAILABLE.has(topic.topicId);
  const [localTab, setLocalTab] = useState(hasStudy ? 'study' : 'practice');
  const [localFilter, setLocalFilter] = useState('all');
  const activeTab = controlledTab ?? localTab;
  const statusFilter = controlledFilter ?? localFilter;
  const setActiveTab = (next) => {
    setLocalTab(next);
    onTabChange?.(next);
  };
  const setStatusFilter = (next) => {
    setLocalFilter(next);
    onStatusFilterChange?.(next);
  };
  const studyTabRef = useRef(null);
  const practiceTabRef = useRef(null);

  useEffect(() => {
    if (!controlledTab) {
      setLocalTab(STUDY_AVAILABLE.has(topic.topicId) ? 'study' : 'practice');
    }
    if (!controlledFilter) {
      setLocalFilter('all');
    }
  }, [topic.topicId]);

  const activeTheme =
    topic.themes.find((t) => t.themeId === selectedThemeId) ?? topic.themes[0];

  const totalTopicQuestions = topic.themes.reduce((sum, th) => sum + th.questions.length, 0);

  const visibleQuestions = activeTheme.questions.filter((q) => {
    const record = progress[q.id];
    if (statusFilter === 'pending') return !record;
    if (statusFilter === 'correct') return Boolean(record?.isCorrect);
    if (statusFilter === 'wrong') return Boolean(record && !record.isCorrect);
    return true;
  });

  const handleTabKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = activeTab === 'study' ? 'practice' : 'study';
      setActiveTab(next);
      (next === 'study' ? studyTabRef : practiceTabRef).current?.focus();
    }
  };

  return (
    <section className="topic-view" aria-labelledby="topic-heading">
      <div className="breadcrumb-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          {backLabel}
        </button>
        <h1 id="topic-heading" className="breadcrumb-title" tabIndex={-1}>
          {topic.title}
        </h1>
      </div>

      {/* Accessible tab bar: Contenido estudiable vs Preguntas de práctica */}
      <div
        className="topic-tabs"
        role="tablist"
        aria-label="Secciones del capítulo"
        onKeyDown={handleTabKeyDown}
      >
        <button
          ref={studyTabRef}
          id="tab-study"
          type="button"
          role="tab"
          className="topic-tab"
          aria-selected={activeTab === 'study'}
          aria-controls="panel-study"
          tabIndex={activeTab === 'study' ? 0 : -1}
          onClick={() => setActiveTab('study')}
        >
          📖 Contenido estudiable
          {hasStudy && <span className="pill study-pill">Interactivo</span>}
        </button>
        <button
          ref={practiceTabRef}
          id="tab-practice"
          type="button"
          role="tab"
          className="topic-tab"
          aria-selected={activeTab === 'practice'}
          aria-controls="panel-practice"
          tabIndex={activeTab === 'practice' ? 0 : -1}
          onClick={() => setActiveTab('practice')}
        >
          🎯 Preguntas de práctica ({totalTopicQuestions})
        </button>
      </div>

      {activeTab === 'study' ? (
        <div id="panel-study" role="tabpanel" aria-labelledby="tab-study">
          {isLoadingStudy ? (
            <p className="loading-state" role="status">
              Cargando guía interactiva...
            </p>
          ) : studyGuide ? (
            <StudyModule
              topic={topic}
              studyGuide={studyGuide}
              progress={progress}
              compilerMode={compilerMode}
              initialLessonId={initialLessonId}
              onGoToPractice={() => setActiveTab('practice')}
              onSelectQuestion={onSelectQuestion}
            />
          ) : (
            <div className="study-coming-soon">
              <h2>No se pudo cargar la guía interactiva</h2>
              <p>
                Ocurrió un error al cargar el <strong>Contenido estudiable</strong> de{' '}
                <strong>{topic.title}</strong>. Puedes recargar la página o ir directamente al
                banco de preguntas.
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setActiveTab('practice')}
              >
                🎯 Ir a las preguntas de este capítulo →
              </button>
            </div>
          )}
        </div>
      ) : (
        <div id="panel-practice" role="tabpanel" aria-labelledby="tab-practice">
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
        </div>
      )}
    </section>
  );
}
