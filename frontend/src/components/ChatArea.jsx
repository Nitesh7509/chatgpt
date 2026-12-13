import React, { useRef, useEffect, useState } from 'react';
import {
  Sparkles,
  Code2,
  Cpu,
  Lightbulb,
  Compass,
  ArrowDown,
  WifiOff,
  AlertTriangle,
  RefreshCw,
  LogIn,
} from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import { MessageItem } from './MessageItem';
import { ChatInput } from './ChatInput';
import heroImg from '../assets/hero.png';

const SUGGESTIONS = [
  {
    icon: <Cpu size={18} className="text-cyan-400" />,
    title: 'Vector Search & Pinecone',
    prompt: 'Explain how vector embeddings and Pinecone enable long-term memory in AI applications.',
  },
  {
    icon: <Code2 size={18} className="text-emerald-400" />,
    title: 'JWT & Cookie Authentication',
    prompt: 'Show me how HTTP-only cookies and JWT authentication work in full-stack Node.js and React apps.',
  },
  {
    icon: <Lightbulb size={18} className="text-amber-400" />,
    title: 'Architectural Design',
    prompt: 'Design a high-concurrency WebSocket architecture for real-time AI streaming to 100k users.',
  },
  {
    icon: <Compass size={18} className="text-purple-400" />,
    title: 'Prompt Engineering',
    prompt: 'What are the top techniques for structured prompt design and deterministic AI reasoning?',
  },
];

export const ChatArea = ({ onOpenAuth }) => {
  const { user, isAuthenticated } = useAuth();
  const {
    messages,
    isGenerating,
    sendMessage,
    stopGenerating,
    socketStatus,
    socketError,
    isSocketAuthError,
    isOnline,
    retrySocketConnection,
  } = useChat();
  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isGenerating]);

  // Handle scroll detection
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isFarFromBottom = scrollHeight - scrollTop - clientHeight > 180;
    setShowScrollBottom(isFarFromBottom);
  };

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSuggestionClick = (prompt) => {
    sendMessage(prompt);
  };

  const handleRetryMessage = (errorMsg) => {
    if (errorMsg?.retryPrompt) {
      sendMessage(errorMsg.retryPrompt, { replaceErrorId: errorMsg.id });
    }
  };

  const showConnectionBanner =
    !isOnline ||
    (isAuthenticated &&
      !user?.isDemo &&
      (socketStatus === 'error' || (socketStatus === 'disconnected' && socketError)));

  return (
    <div className="chat-area-container">
      {/* Connection / Network Error Banner */}
      {showConnectionBanner && (
        <div
          className={`connection-banner ${!isOnline ? 'connection-banner-offline' : 'connection-banner-error'}`}
          role="alert"
        >
          <div className="connection-banner-content">
            {!isOnline ? (
              <WifiOff size={16} className="shrink-0" />
            ) : (
              <AlertTriangle size={16} className="shrink-0" />
            )}
            <span>
              {!isOnline
                ? 'You are offline. Check your internet connection to continue chatting.'
                : socketError || 'Disconnected from real-time AI server.'}
            </span>
          </div>

          {isOnline && (
            <div className="connection-banner-actions">
              {isSocketAuthError && onOpenAuth ? (
                <button type="button" onClick={onOpenAuth} className="connection-retry-btn">
                  <LogIn size={14} />
                  <span>Sign In</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={retrySocketConnection}
                  className="connection-retry-btn"
                >
                  <RefreshCw size={14} />
                  <span>Reconnect</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="chat-messages-scroll-area"
      >
        {messages.length === 0 ? (
          /* Welcome Hero Screen */
          <div className="chat-hero-screen">
            <div className="hero-badge-pill">
              <Sparkles size={14} className="hero-sparkle" />
              <span>Next-Generation Conversational AI</span>
            </div>

            <div className="hero-illustration-wrap">
              <img
                src={heroImg}
                alt="AI Intelligence"
                className="hero-image"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>

            <h2 className="hero-heading">
              What would you like to <span className="gradient-text">explore today?</span>
            </h2>

            <p className="hero-subheading">
              Brain Bot is powered by BrainBot AI and Pinecone Vector Memory. Ask complex technical
              questions, generate architectural blueprints, or brainstorm code.
            </p>

            <div className="hero-suggestions-grid">
              {SUGGESTIONS.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSuggestionClick(item.prompt)}
                  className="suggestion-card"
                >
                  <div className="suggestion-icon-wrap">{item.icon}</div>
                  <div className="suggestion-text">
                    <span className="suggestion-title">{item.title}</span>
                    <span className="suggestion-prompt">{item.prompt}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Message List */
          <div className="chat-message-list">
            {messages.map((msg) => (
              <MessageItem
                key={msg.id}
                message={msg}
                onRetry={handleRetryMessage}
              />
            ))}

            {/* AI Generating Indicator */}
            {isGenerating && (
              <div className="message-item-wrapper message-model">
                <div className="message-container">
                  <div className="message-avatar avatar-ai">
                    <Sparkles size={18} className="animate-spin" />
                  </div>
                  <div className="message-content-box generating-bubble">
                    <div className="thinking-dots">
                      <span className="dot dot-1" />
                      <span className="dot dot-2" />
                      <span className="dot dot-3" />
                    </div>
                    <span className="generating-text">
                      Brain Bot is synthesizing knowledge...
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Floating Scroll to Bottom Button */}
      {showScrollBottom && (
        <button
          onClick={scrollToBottom}
          className="scroll-bottom-floating-btn"
          title="Scroll to latest message"
        >
          <ArrowDown size={18} />
        </button>
      )}

      {/* Input Area */}
      <ChatInput
        onSend={sendMessage}
        onStop={stopGenerating}
        isGenerating={isGenerating}
        disabled={!isOnline && isAuthenticated && !user?.isDemo}
      />
    </div>
  );
};
