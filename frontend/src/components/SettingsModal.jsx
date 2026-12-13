import React, { useState } from 'react';
import { X, Moon, Sun, Volume2, VolumeX, Server, Database, Trash2, CheckCircle2 } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import { clearUserStorage } from '../utils/storage';
import { getApiDisplayUrl } from '../utils/api';

export const SettingsModal = ({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
}) => {
  const { user } = useAuth();
  const { socketStatus, clearMessages } = useChat();
  const [clearedNotice, setClearedNotice] = useState(false);

  if (!isOpen) return null;

  const handleClearAllHistory = () => {
    if (window.confirm('Are you sure you want to delete all cached conversation history?')) {
      clearUserStorage(user?.id);
      clearMessages();
      setClearedNotice(true);
      setTimeout(() => {
        setClearedNotice(false);
        window.location.reload();
      }, 1000);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="settings-modal-card">
        {/* Header */}
        <div className="modal-header">
          <h2 className="modal-title">Settings & Configuration</h2>
          <button onClick={onClose} className="modal-close-btn" title="Close">
            <X size={18} />
          </button>
        </div>

        <div className="settings-body">
          {/* Theme setting */}
          <div className="setting-row">
            <div className="setting-info">
              <span className="setting-label">Interface Appearance</span>
              <span className="setting-desc">Switch between Obsidian Dark and Clean Light</span>
            </div>
            <button
              onClick={onToggleTheme}
              className="setting-toggle-action"
            >
              {theme === 'dark' ? (
                <>
                  <Moon size={16} />
                  <span>Dark Mode</span>
                </>
              ) : (
                <>
                  <Sun size={16} />
                  <span>Light Mode</span>
                </>
              )}
            </button>
          </div>

          {/* Sound Notification */}
          <div className="setting-row">
            <div className="setting-info">
              <span className="setting-label">Sound Effects</span>
              <span className="setting-desc">Play chime when AI finishes generating response</span>
            </div>
            <button
              onClick={onToggleSound}
              className={`setting-toggle-action ${soundEnabled ? 'active-toggle' : ''}`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 size={16} className="text-emerald-400" />
                  <span>Enabled</span>
                </>
              ) : (
                <>
                  <VolumeX size={16} />
                  <span>Muted</span>
                </>
              )}
            </button>
          </div>

          {/* System & Architecture Info */}
          <div className="settings-section-divider">System & Architecture</div>

          <div className="system-status-box">
            <div className="status-row">
              <div className="flex items-center gap-2">
                <Server size={16} className="text-cyan-400" />
                <span className="text-sm font-medium">Backend Server</span>
              </div>
              <span className="text-xs font-mono text-zinc-400">{getApiDisplayUrl()}</span>
            </div>

            <div className="status-row">
              <div className="flex items-center gap-2">
                <div
                  className={`status-dot ${
                    socketStatus === 'connected' ? 'status-connected' : 'status-disconnected'
                  }`}
                />
                <span className="text-sm font-medium">Socket.IO Handshake</span>
              </div>
              <span
                className={`text-xs font-semibold uppercase ${
                  socketStatus === 'connected' ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {socketStatus}
              </span>
            </div>

            <div className="status-row">
              <div className="flex items-center gap-2">
                <Database size={16} className="text-purple-400" />
                <span className="text-sm font-medium">Active Memory DB</span>
              </div>
              <span className="text-xs text-zinc-400">Pinecone & MongoDB</span>
            </div>
          </div>

          {/* Danger zone */}
          <div className="settings-section-divider text-red-400">Data Management</div>

          <div className="setting-row">
            <div className="setting-info">
              <span className="setting-label">Clear All Local Conversations</span>
              <span className="setting-desc">
                Permanently wipes all cached chats and message history on this browser
              </span>
            </div>
            <button
              onClick={handleClearAllHistory}
              className="danger-btn"
            >
              <Trash2 size={15} />
              <span>Clear History</span>
            </button>
          </div>

          {clearedNotice && (
            <div className="clear-success-banner">
              <CheckCircle2 size={16} className="text-emerald-400" />
              <span>Conversation cache cleared successfully. Refreshing...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
