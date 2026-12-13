import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ChatArea } from './components/ChatArea';
import { AuthModal } from './components/AuthModal';
import { SettingsModal } from './components/SettingsModal';
import { useChat } from './context/ChatContext';
import { useToast } from './context/ToastContext';
import { getStoredSettings, saveStoredSettings } from './utils/storage';

export default function App() {
  const { activeChat, messages, createNewChat } = useChat();
  const { showError, showSuccess } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(() => {
    return window.innerWidth > 768;
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState('login');
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  // Settings
  const [settings, setSettings] = useState(() => getStoredSettings());
  const theme = settings.theme || 'dark';
  const soundEnabled = settings.soundEnabled ?? false;

  // Sync theme with <html> class
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Window resize listener for responsive sidebar
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 768) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Global Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl/Cmd + N -> New Chat
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        createNewChat();
      }
      // Ctrl/Cmd + B or / -> Toggle Sidebar
      if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === '/')) {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [createNewChat]);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    const updated = { ...settings, theme: newTheme };
    setSettings(updated);
    saveStoredSettings(updated);
  };

  const toggleSound = () => {
    const updated = { ...settings, soundEnabled: !soundEnabled };
    setSettings(updated);
    saveStoredSettings(updated);
  };

  // Export conversation to Markdown
  const handleExportChat = useCallback(() => {
    if (!messages || messages.length === 0) return;

    try {
      const chatTitle = activeChat ? activeChat.title : 'Brain Bot Conversation';
      let markdown = `# ${chatTitle}\n\n`;
      markdown += `*Exported from Brain Bot on ${new Date().toLocaleString()}*\n\n---\n\n`;

      messages.forEach((m) => {
        const sender = m.role === 'model' ? '🤖 Brain Bot' : '👤 You';
        markdown += `### ${sender}\n\n${m.content}\n\n---\n\n`;
      });

      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${chatTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.md`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSuccess('Conversation exported as Markdown.', { title: 'Export Complete' });
    } catch (err) {
      console.error('Export failed:', err);
      showError('Failed to export conversation. Please try again.', { title: 'Export Failed' });
    }
  }, [messages, activeChat, showError, showSuccess]);

  return (
    <div className={`app-root theme-${theme}`}>
      {/* Sidebar Navigation */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((prev) => !prev)}
        onOpenAuth={() => {
          setAuthInitialMode('login');
          setAuthModalOpen(true);
        }}
        onOpenSettings={() => setSettingsModalOpen(true)}
      />

      {/* Main Chat Workspace */}
      <main className="app-main-workspace">
        <Header
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenSettings={() => setSettingsModalOpen(true)}
          onExport={handleExportChat}
        />

        <ChatArea
          onOpenAuth={() => {
            setAuthInitialMode('login');
            setAuthModalOpen(true);
          }}
        />
      </main>

      {/* Auth Modal (Login / Register) */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authInitialMode}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
      />
    </div>
  );
}
