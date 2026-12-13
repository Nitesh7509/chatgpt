import React, { useState, useMemo } from 'react';
import {
  Plus,
  MessageSquare,
  Trash2,
  Edit2,
  Search,
  Settings,
  LogOut,
  LogIn,
  Check,
  X,
  Sparkles,
  ChevronLeft,
  RefreshCw,
} from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';

export const Sidebar = ({
  isOpen,
  onToggle,
  onOpenAuth,
  onOpenSettings,
}) => {
  const {
    chats,
    activeChatId,
    selectChat,
    createNewChat,
    deleteChat,
    renameChat,
    socketStatus,
    retrySocketConnection,
  } = useChat();

  const { user, isAuthenticated, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [editingChatId, setEditingChatId] = useState(null);
  const [editTitle, setEditTitle] = useState('');

  // Filter chats by search
  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chats;
    return chats.filter((c) =>
      c.title.toLowerCase().includes(searchQuery.toLowerCase().trim())
    );
  }, [chats, searchQuery]);

  // Group chats by date
  const groupedChats = useMemo(() => {
    const groups = {
      Today: [],
      Yesterday: [],
      'Previous 7 Days': [],
      Older: [],
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const oneDay = 24 * 60 * 60 * 1000;

    filteredChats.forEach((chat) => {
      const chatTime = new Date(chat.lastactive || chat.createdAt || 0).getTime();
      const diff = today - chatTime;

      if (diff <= 0) {
        groups.Today.push(chat);
      } else if (diff <= oneDay) {
        groups.Yesterday.push(chat);
      } else if (diff <= 7 * oneDay) {
        groups['Previous 7 Days'].push(chat);
      } else {
        groups.Older.push(chat);
      }
    });

    return groups;
  }, [filteredChats]);

  const handleStartRename = (chat, e) => {
    e.stopPropagation();
    setEditingChatId(chat.id);
    setEditTitle(chat.title);
  };

  const handleSaveRename = (chatId, e) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      renameChat(chatId, editTitle.trim());
    }
    setEditingChatId(null);
  };

  const handleCancelRename = (e) => {
    e.stopPropagation();
    setEditingChatId(null);
  };

  const canRetrySocket =
    isAuthenticated && !user?.isDemo && (socketStatus === 'error' || socketStatus === 'disconnected');

  const statusLabel =
    socketStatus === 'connected'
      ? 'Socket Connected'
      : socketStatus === 'connecting'
      ? 'Connecting...'
      : socketStatus === 'reconnecting'
      ? 'Reconnecting...'
      : socketStatus === 'error'
      ? 'Socket Error'
      : isAuthenticated && !user?.isDemo
      ? 'Disconnected'
      : 'Offline / Standby';

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        className={`sidebar-backdrop ${isOpen ? 'backdrop-active' : ''}`}
        onClick={onToggle}
      />

      <aside className={`app-sidebar ${isOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
        {/* Sidebar Header */}
        <div className="sidebar-header">
          <div className="brand-logo">
            <div className="logo-icon-wrap">
              <Sparkles size={20} className="logo-sparkle" />
            </div>
            <div className="brand-text">
              <span className="brand-title">Brain Bot</span>
              <span className="brand-badge">BrainBot AI</span>
            </div>
          </div>

          <button
            onClick={onToggle}
            className="sidebar-toggle-btn"
            title={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <ChevronLeft size={18} />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="sidebar-action-wrap">
          <button
            onClick={() => createNewChat()}
            className="new-chat-btn"
            title="Start a new chat thread"
          >
            <Plus size={18} />
            <span>New Chat</span>
            <kbd className="shortcut-kbd">⌘N</kbd>
          </button>
        </div>

        {/* Search input */}
        <div className="sidebar-search-wrap">
          <div className="search-input-box">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-field"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="search-clear-btn"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Conversation List */}
        <div className="sidebar-chat-list">
          {filteredChats.length === 0 ? (
            <div className="empty-chats-state">
              <MessageSquare size={28} className="opacity-30 mb-2" />
              <p className="empty-title">
                {searchQuery ? 'No matching chats' : 'No conversations yet'}
              </p>
              <p className="empty-sub">
                {searchQuery ? 'Try a different keyword' : 'Start a new conversation above'}
              </p>
            </div>
          ) : (
            Object.entries(groupedChats).map(
              ([groupName, groupChats]) =>
                groupChats.length > 0 && (
                  <div key={groupName} className="chat-group">
                    <div className="group-label">{groupName}</div>
                    <div className="group-items">
                      {groupChats.map((chat) => {
                        const isActive = chat.id === activeChatId;
                        const isEditing = editingChatId === chat.id;

                        return (
                          <div
                            key={chat.id}
                            onClick={() => selectChat(chat.id)}
                            className={`chat-item ${isActive ? 'chat-item-active' : ''}`}
                          >
                            <MessageSquare size={16} className="chat-item-icon" />

                            {isEditing ? (
                              <div className="chat-rename-form" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="text"
                                  value={editTitle}
                                  onChange={(e) => setEditTitle(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveRename(chat.id, e);
                                    if (e.key === 'Escape') handleCancelRename(e);
                                  }}
                                  autoFocus
                                  className="chat-rename-input"
                                />
                                <button
                                  onClick={(e) => handleSaveRename(chat.id, e)}
                                  className="rename-action-btn check"
                                >
                                  <Check size={14} />
                                </button>
                                <button
                                  onClick={handleCancelRename}
                                  className="rename-action-btn cancel"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ) : (
                              <>
                                <span className="chat-item-title" title={chat.title}>
                                  {chat.title}
                                </span>

                                <div className="chat-item-hover-actions">
                                  <button
                                    onClick={(e) => handleStartRename(chat, e)}
                                    className="chat-action-btn"
                                    title="Rename chat"
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  <button
                                    onClick={(e) => deleteChat(chat.id, e)}
                                    className="chat-action-btn delete-btn"
                                    title="Delete chat"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )
            )
          )}
        </div>

        {/* Sidebar Footer with User Profile */}
        <div className="sidebar-footer">
          {/* Socket Connection Status Pill */}
          <div className="connection-status-pill">
            <div className="flex items-center gap-2">
              <span
                className={`status-dot ${
                  socketStatus === 'connected'
                    ? 'status-connected'
                    : socketStatus === 'connecting' || socketStatus === 'reconnecting'
                    ? 'status-reconnecting'
                    : socketStatus === 'error'
                    ? 'status-error'
                    : 'status-disconnected'
                }`}
              />
              <span className="status-label">{statusLabel}</span>
            </div>
            {canRetrySocket && (
              <button
                type="button"
                onClick={retrySocketConnection}
                className="status-retry-btn"
                title="Reconnect to server"
              >
                <RefreshCw size={12} />
              </button>
            )}
          </div>

          {isAuthenticated ? (
            <div className="user-profile-card">
              <div className="user-avatar">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="user-info">
                <div className="user-name-line">
                  <span className="user-name">{user?.name || 'Explorer'}</span>
                  {user?.isDemo && <span className="demo-tag">Demo</span>}
                </div>
                <span className="user-email">{user?.email || 'user@example.com'}</span>
              </div>

              <div className="user-card-actions">
                <button
                  onClick={onOpenSettings}
                  className="footer-btn"
                  title="Settings"
                >
                  <Settings size={16} />
                </button>
                <button
                  onClick={logout}
                  className="footer-btn logout-btn"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            </div>
          ) : (
            <div className="guest-action-card">
              <button
                onClick={onOpenAuth}
                className="sidebar-signin-btn"
              >
                <LogIn size={16} />
                <span>Sign In / Register</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
