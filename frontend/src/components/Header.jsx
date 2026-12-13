import React from 'react';
import {
  Menu,
  Sun,
  Moon,
  Download,
  Trash2,
} from 'lucide-react';
import { useChat } from '../context/ChatContext';

export const Header = ({
  onToggleSidebar,
  theme,
  onToggleTheme,
  onExport,
}) => {
  const { activeChat, messages, clearMessages } = useChat();

  return (
    <header className="app-header">
      <div className="header-left">
        <button
          onClick={onToggleSidebar}
          className="header-icon-btn menu-btn"
          title="Toggle Sidebar"
        >
          <Menu size={20} />
        </button>

        <div className="header-chat-info">
          <h1 className="header-chat-title">
            {activeChat ? activeChat.title : 'New Conversation'}
          </h1>
          <div className="header-meta-badge">
            <span className="meta-dot" />
            <span className="meta-text">BrainBot AI • Pinecone Memory</span>
          </div>
        </div>
      </div>

      <div className="header-right">
        {messages.length > 0 && (
          <>
            {/* Export conversation */}
            <button
              onClick={onExport}
              className="header-icon-btn"
              title="Export Conversation"
            >
              <Download size={18} />
            </button>

            {/* Clear conversation */}
            <button
              onClick={() => {
                if (window.confirm('Clear all messages in this conversation?')) {
                  clearMessages();
                }
              }}
              className="header-icon-btn clear-btn"
              title="Clear Messages"
            >
              <Trash2 size={18} />
            </button>
          </>
        )}

        {/* Theme Toggle */}
        <button
          onClick={onToggleTheme}
          className="header-icon-btn theme-toggle-btn"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  );
};
