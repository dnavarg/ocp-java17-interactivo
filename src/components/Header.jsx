export default function Header({
  totalQuestions,
  correctCount,
  isDarkRendered,
  onToggleTheme,
  onGoHome,
}) {
  const pct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={onGoHome}
          aria-label="Ir al menú principal de tópicos"
        >
          <span className="brand-badge">1Z0-829</span>
          <span className="brand-title">Java 17 OCP Lab</span>
        </button>

        <div className="header-right">
          <div className="global-progress">
            <label htmlFor="global-progress-bar" className="progress-label">
              Progreso: <strong>{correctCount}/{totalQuestions}</strong> ({pct}%)
            </label>
            <progress id="global-progress-bar" max={totalQuestions} value={correctCount}>
              {pct}%
            </progress>
          </div>

          <button
            type="button"
            className="btn-ghost theme-toggle"
            onClick={onToggleTheme}
            aria-label={isDarkRendered ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            title={isDarkRendered ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
          >
            {isDarkRendered ? '☀️ Claro' : '🌙 Oscuro'}
          </button>
        </div>
      </div>
    </header>
  );
}
