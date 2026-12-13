import React, { useState } from 'react';
import { Copy, Check, Sparkles, User, AlertCircle, Clock, RotateCcw } from 'lucide-react';
import { marked } from 'marked';
import { useToast } from '../context/ToastContext';

// Configure marked
marked.setOptions({
  gfm: true,
  breaks: true,
});

export const MessageItem = ({ message, onRetry }) => {
  const [copied, setCopied] = useState(false);
  const { showError } = useToast();
  const isModel = message.role === 'model';
  const isError = message.isError;

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API is unavailable in this context.');
      }
      await navigator.clipboard.writeText(message.content || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
      showError('Could not copy message to clipboard.', { title: 'Clipboard Error' });
    }
  };

  // Format time
  const formatTime = (isoString) => {
    try {
      return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  // Render markdown safely
  const renderMarkdown = (text) => {
    const safeText = typeof text === 'string' ? text : String(text || '');
    try {
      const html = marked.parse(safeText);
      return { __html: html };
    } catch {
      return { __html: safeText };
    }
  };

  return (
    <div className={`message-item-wrapper ${isModel ? 'message-model' : 'message-user'}`}>
      <div className="message-container">
        {/* Avatar */}
        <div className={`message-avatar ${isModel ? 'avatar-ai' : 'avatar-user'}`}>
          {isModel ? (
            isError ? (
              <AlertCircle size={18} className="text-red-400" />
            ) : (
              <Sparkles size={18} />
            )
          ) : (
            <User size={18} />
          )}
        </div>

        {/* Content Box */}
        <div className={`message-content-box ${isError ? 'message-error-box' : ''}`}>
          <div className="message-header">
            <span className="message-sender-name">{isModel ? 'Brain Bot' : 'You'}</span>
            <div className="message-meta">
              {message.createdAt && (
                <span className="message-time">
                  <Clock size={12} className="inline mr-1 opacity-70" />
                  {formatTime(message.createdAt)}
                </span>
              )}
            </div>
          </div>

          <div
            className="message-body markdown-body"
            dangerouslySetInnerHTML={renderMarkdown(message.content)}
          />

          {/* Action Bar */}
          <div className="message-actions">
            <button
              onClick={handleCopy}
              className="action-btn"
              title="Copy message to clipboard"
            >
              {copied ? (
                <>
                  <Check size={14} className="text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={14} />
                  <span>Copy</span>
                </>
              )}
            </button>
            {isError && message.retryPrompt && onRetry && (
              <button
                onClick={() => onRetry(message)}
                className="action-btn retry-btn"
                title="Retry sending your previous prompt"
              >
                <RotateCcw size={13} />
                <span>Retry</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
