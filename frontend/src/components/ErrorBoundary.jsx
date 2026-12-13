import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Unhandled UI Error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetApp = () => {
    try {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('tested_ai_')) {
          localStorage.removeItem(key);
        }
      });
    } catch (e) {
      console.error('Failed clearing local storage during recovery:', e);
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-screen">
          <div className="error-boundary-card">
            <div className="error-boundary-icon">
              <AlertTriangle size={28} />
            </div>
            <h1 className="error-boundary-title">Something went wrong</h1>
            <p className="error-boundary-desc">
              The interface encountered an unexpected error. Your conversations on the server are safe.
            </p>
            {this.state.error?.message && (
              <pre className="error-boundary-details">{this.state.error.message}</pre>
            )}
            <div className="error-boundary-actions">
              <button type="button" onClick={this.handleReload} className="error-boundary-primary-btn">
                <RotateCcw size={16} />
                <span>Reload Application</span>
              </button>
              <button type="button" onClick={this.handleResetApp} className="error-boundary-secondary-btn">
                <Trash2 size={16} />
                <span>Reset Local Cache & Reload</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
