import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado al renderizar la aplicación.',
    };
  }

  handleResetToMenu = () => {
    window.location.hash = '#menu';
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="app-main">
          <div className="error-fallback-card" role="alert">
            <h1>Ocurrió un problema inesperado</h1>
            <p>{this.state.message}</p>
            <div className="action-row-nav">
              <button type="button" className="btn-primary" onClick={this.handleResetToMenu}>
                ← Volver al Menú Principal
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => window.location.reload()}
              >
                Recargar página
              </button>
            </div>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
