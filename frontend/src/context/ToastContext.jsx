import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICON_BY_TYPE = {
  error: AlertCircle,
  warning: AlertTriangle,
  success: CheckCircle2,
  info: Info,
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, type = 'info', duration = 5000, action = null }) => {
      if (!message && !title) return null;

      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      setToasts((prev) => {
        // Deduplicate identical active toast messages
        const duplicate = prev.find((t) => t.message === message && t.type === type);
        if (duplicate) return prev;
        // Keep at most 4 stacked toasts
        const next = prev.length >= 4 ? prev.slice(1) : prev;
        return [...next, { id, title, message, type, action }];
      });

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismissToast]
  );

  const showError = useCallback(
    (message, options = {}) => showToast({ type: 'error', title: options.title || 'Error', message, ...options }),
    [showToast]
  );

  const showWarning = useCallback(
    (message, options = {}) => showToast({ type: 'warning', title: options.title || 'Warning', message, ...options }),
    [showToast]
  );

  const showSuccess = useCallback(
    (message, options = {}) => showToast({ type: 'success', title: options.title || 'Success', message, duration: 3500, ...options }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, showError, showWarning, showSuccess, dismissToast }}>
      {children}

      {toasts.length > 0 && (
        <div className="toast-stack" role="region" aria-label="Notifications" aria-live="polite">
          {toasts.map((toast) => {
            const Icon = ICON_BY_TYPE[toast.type] || Info;
            return (
              <div key={toast.id} className={`toast-card toast-${toast.type}`} role="alert">
                <Icon size={18} className="toast-icon" />
                <div className="toast-body">
                  {toast.title && <div className="toast-title">{toast.title}</div>}
                  <div className="toast-message">{toast.message}</div>
                  {toast.action && (
                    <button
                      type="button"
                      className="toast-action-btn"
                      onClick={() => {
                        toast.action.onClick();
                        dismissToast(toast.id);
                      }}
                    >
                      {toast.action.label}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="toast-close-btn"
                  aria-label="Dismiss notification"
                >
                  <X size={15} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
