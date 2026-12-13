import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { createChatOnServer, getApiDisplayUrl } from '../utils/api';
import {
  getSocket,
  connectSocket,
  reconnectSocket,
  getFriendlySocketError,
} from '../utils/socket';
import {
  getStoredChats,
  saveStoredChats,
  getStoredMessages,
  saveStoredMessages,
} from '../utils/storage';

const ChatContext = createContext(null);
const AI_RESPONSE_TIMEOUT_MS = 45000;

export const ChatProvider = ({ children }) => {
  const { user, isAuthenticated, handleSessionExpired } = useAuth();
  const { showError, showWarning, showSuccess } = useToast();
  const userId = user?.id || 'guest';

  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [socketStatus, setSocketStatus] = useState('disconnected');
  const [socketError, setSocketError] = useState(null);
  const [isSocketAuthError, setIsSocketAuthError] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const pendingRequestRef = useRef(null);
  const activeChatIdRef = useRef(activeChatId);
  useEffect(() => {
    activeChatIdRef.current = activeChatId;
  }, [activeChatId]);

  const clearPendingTimeout = useCallback(() => {
    if (pendingRequestRef.current?.timeoutId) {
      clearTimeout(pendingRequestRef.current.timeoutId);
    }
    pendingRequestRef.current = null;
  }, []);

  // Sound effect
  const playNotificationSound = useCallback(() => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.25);
    } catch {
      // Audio autoplay policy or unsupported
    }
  }, []);

  const appendErrorMessage = useCallback((chatId, errorText, retryPrompt = null) => {
    const errorMessage = {
      id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'model',
      content: `⚠️ **Error:** ${errorText}`,
      isError: true,
      retryPrompt,
      createdAt: new Date().toISOString(),
      chatId,
    };

    setMessages((prev) => {
      const updated = [...prev, errorMessage];
      if (chatId) {
        saveStoredMessages(chatId, updated);
      }
      return updated;
    });
  }, []);

  // Monitor browser online / offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showSuccess('Internet connection restored.', { title: 'Back Online' });
      if (isAuthenticated && !user?.isDemo) {
        setSocketStatus('reconnecting');
        reconnectSocket();
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      setSocketStatus('disconnected');
      setSocketError('You are offline. Check your internet connection.');
      showWarning('You are currently offline. Messages cannot be sent to the AI.', {
        title: 'Network Offline',
      });

      if (pendingRequestRef.current) {
        const { chatId, prompt } = pendingRequestRef.current;
        clearPendingTimeout();
        setIsGenerating(false);
        appendErrorMessage(
          chatId,
          'Internet connection lost before the AI finished responding.',
          prompt
        );
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [isAuthenticated, user?.isDemo, showSuccess, showWarning, clearPendingTimeout, appendErrorMessage]);

  // 1. Load chats from local storage when user changes
  useEffect(() => {
    const loadedChats = getStoredChats(userId);
    setChats(loadedChats);

    if (loadedChats.length > 0) {
      setActiveChatId(loadedChats[0].id);
    } else {
      setActiveChatId(null);
      setMessages([]);
    }
  }, [userId]);

  // 2. Load messages whenever activeChatId changes
  useEffect(() => {
    if (activeChatId) {
      const loadedMessages = getStoredMessages(activeChatId);
      setMessages(loadedMessages);
    } else {
      setMessages([]);
    }
  }, [activeChatId]);

  // 3. Connect and manage Socket.IO
  useEffect(() => {
    if (!isAuthenticated || user?.isDemo) {
      clearPendingTimeout();
      setIsGenerating(false);
      setSocketStatus('disconnected');
      setSocketError(null);
      setIsSocketAuthError(false);
      return;
    }

    setSocketStatus('connecting');
    const socket = connectSocket();

    const onConnect = () => {
      console.log('⚡ Socket connected to backend');
      setSocketStatus('connected');
      setSocketError(null);
      setIsSocketAuthError(false);
    };

    const onDisconnect = (reason) => {
      console.log('⚡ Socket disconnected:', reason);
      setSocketStatus('disconnected');

      // Server explicitly dropped connection or auth failed mid-session
      if (reason === 'io server disconnect' && pendingRequestRef.current) {
        const { chatId, prompt } = pendingRequestRef.current;
        clearPendingTimeout();
        setIsGenerating(false);
        appendErrorMessage(
          chatId,
          'Connection to the server was closed before the response completed.',
          prompt
        );
      }
    };

    const onConnectError = (err) => {
      console.warn('⚡ Socket connection error:', err.message);
      const friendly = getFriendlySocketError(err);
      setSocketStatus('error');
      setSocketError(friendly.message);
      setIsSocketAuthError(friendly.isAuthError);

      if (pendingRequestRef.current) {
        const { chatId, prompt } = pendingRequestRef.current;
        clearPendingTimeout();
        setIsGenerating(false);
        appendErrorMessage(chatId, friendly.message, prompt);
      }

      if (friendly.isAuthError) {
        handleSessionExpired(friendly.message);
      }
    };

    const onReconnectAttempt = () => {
      setSocketStatus('reconnecting');
    };

    const onReconnectFailed = () => {
      const msg = 'Unable to reconnect to the server after multiple attempts.';
      setSocketStatus('error');
      setSocketError(msg);
      showError(msg, { title: 'Connection Failed' });

      if (pendingRequestRef.current) {
        const { chatId, prompt } = pendingRequestRef.current;
        clearPendingTimeout();
        setIsGenerating(false);
        appendErrorMessage(chatId, msg, prompt);
      }
    };

    // Server emits "ai-response" (and fallback "ai-respose")
    const handleAiResponse = (payload) => {
      if (!payload || typeof payload.content !== 'string') {
        const chatId = payload?.chat || pendingRequestRef.current?.chatId || activeChatIdRef.current;
        const prompt = pendingRequestRef.current?.prompt || null;
        clearPendingTimeout();
        setIsGenerating(false);
        appendErrorMessage(chatId, 'Received an empty or malformed response from AI.', prompt);
        return;
      }

      const incomingChatId = payload.chat || pendingRequestRef.current?.chatId || activeChatIdRef.current;
      clearPendingTimeout();

      const modelMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'model',
        content: payload.content,
        createdAt: new Date().toISOString(),
        chatId: incomingChatId,
      };

      setMessages((prev) => {
        const updated = [...prev, modelMessage];
        if (incomingChatId) {
          saveStoredMessages(incomingChatId, updated);
        }
        return updated;
      });

      setIsGenerating(false);
      playNotificationSound();
    };

    // Server emits "ai-error"
    const handleAiError = (payload) => {
      console.error('⚡ Received AI Error:', payload);
      const incomingChatId = payload?.chat || pendingRequestRef.current?.chatId || activeChatIdRef.current;
      const prompt = pendingRequestRef.current?.prompt || null;
      const errorText = payload?.message || 'AI generation failed. Please try again.';

      clearPendingTimeout();
      setIsGenerating(false);
      appendErrorMessage(incomingChatId, errorText, prompt);
      showError(errorText, { title: 'AI Generation Failed' });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.io.on('reconnect_attempt', onReconnectAttempt);
    socket.io.on('reconnect_failed', onReconnectFailed);
    socket.on('ai-response', handleAiResponse);
    socket.on('ai-respose', handleAiResponse);
    socket.on('ai-error', handleAiError);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      socket.io.off('reconnect_failed', onReconnectFailed);
      socket.off('ai-response', handleAiResponse);
      socket.off('ai-respose', handleAiResponse);
      socket.off('ai-error', handleAiError);
    };
  }, [
    isAuthenticated,
    user?.isDemo,
    playNotificationSound,
    clearPendingTimeout,
    appendErrorMessage,
    handleSessionExpired,
    showError,
  ]);

  // Manual retry for socket connection
  const retrySocketConnection = useCallback(() => {
    if (!isOnline) {
      showWarning('You are currently offline. Connect to the internet first.');
      return;
    }
    setSocketError(null);
    setIsSocketAuthError(false);
    setSocketStatus('reconnecting');
    reconnectSocket();
  }, [isOnline, showWarning]);

  // Stop waiting for an in-flight AI response
  const stopGenerating = useCallback(() => {
    if (!isGenerating) return;
    const chatId = pendingRequestRef.current?.chatId || activeChatIdRef.current;
    const prompt = pendingRequestRef.current?.prompt || null;
    clearPendingTimeout();
    setIsGenerating(false);
    appendErrorMessage(chatId, 'Response generation was cancelled.', prompt);
  }, [isGenerating, clearPendingTimeout, appendErrorMessage]);

  // Create a new Chat thread
  const createNewChat = async (customTitle) => {
    const title = customTitle || 'New Conversation';
    let newChatId = 'chat_' + Date.now();

    if (isAuthenticated && !user?.isDemo) {
      try {
        const response = await createChatOnServer(title);
        if (response?.chats?.id || response?.chats?._id) {
          newChatId = response.chats.id || response.chats._id;
        } else {
          throw new Error('Server did not return a valid chat ID.');
        }
      } catch (err) {
        console.error('Failed to create chat on server:', err.message);
        if (err?.isAuthError) {
          handleSessionExpired(err.message);
        } else {
          showError(err.message || 'Could not create a new chat on the server.', {
            title: 'Chat Creation Failed',
          });
        }
        return null;
      }
    }

    const newChat = {
      id: newChatId,
      title,
      createdAt: new Date().toISOString(),
      lastactive: new Date().toISOString(),
    };

    const updatedChats = [newChat, ...chats];
    setChats(updatedChats);
    saveStoredChats(userId, updatedChats);
    setActiveChatId(newChat.id);
    setMessages([]);
    return newChat;
  };

  // Switch chat
  const selectChat = (chatId) => {
    setActiveChatId(chatId);
  };

  // Delete chat
  const deleteChat = (chatId, e) => {
    if (e) e.stopPropagation();
    const updatedChats = chats.filter((c) => c.id !== chatId);
    setChats(updatedChats);
    saveStoredChats(userId, updatedChats);

    try {
      localStorage.removeItem(`tested_ai_messages_${chatId}`);
    } catch (err) {
      console.error('Failed removing cached messages:', err);
    }

    if (activeChatId === chatId) {
      if (updatedChats.length > 0) {
        setActiveChatId(updatedChats[0].id);
      } else {
        setActiveChatId(null);
        setMessages([]);
      }
    }
  };

  // Rename chat
  const renameChat = (chatId, newTitle, e) => {
    if (e) e.stopPropagation();
    if (!newTitle.trim()) return;

    const updatedChats = chats.map((c) =>
      c.id === chatId ? { ...c, title: newTitle.trim(), lastactive: new Date().toISOString() } : c
    );
    setChats(updatedChats);
    saveStoredChats(userId, updatedChats);
  };

  // Send message (optionally replacing an error message when retrying)
  const sendMessage = async (content, { replaceErrorId = null } = {}) => {
    const trimmedContent = typeof content === 'string' ? content.trim() : '';
    if (!trimmedContent || isGenerating) return;

    if (!isOnline && isAuthenticated && !user?.isDemo) {
      showError('You are offline. Reconnect to the internet to send messages.', {
        title: 'Network Offline',
      });
      return;
    }

    let currentChatId = activeChatId;

    // Auto-create chat if none exists
    if (!currentChatId) {
      const autoTitle =
        trimmedContent.split(' ').slice(0, 6).join(' ') + (trimmedContent.split(' ').length > 6 ? '...' : '');
      const createdChat = await createNewChat(autoTitle);
      if (!createdChat) return; // Aborted because server chat creation failed
      currentChatId = createdChat.id;
    } else {
      const activeObj = chats.find((c) => c.id === currentChatId);
      if (activeObj && activeObj.title === 'New Conversation') {
        const autoTitle =
          trimmedContent.split(' ').slice(0, 6).join(' ') + (trimmedContent.split(' ').length > 6 ? '...' : '');
        renameChat(currentChatId, autoTitle);
      }
    }

    let baseMessages = messages;
    if (replaceErrorId) {
      baseMessages = baseMessages.filter((m) => m.id !== replaceErrorId);
    }

    // Avoid duplicating the user message when retrying the immediately preceding prompt
    const lastMessage = baseMessages[baseMessages.length - 1];
    const isSameUserPrompt =
      replaceErrorId && lastMessage?.role === 'user' && lastMessage?.content === trimmedContent;

    const newMessages = isSameUserPrompt
      ? baseMessages
      : [
          ...baseMessages,
          {
            id: 'msg_u_' + Date.now(),
            role: 'user',
            content: trimmedContent,
            createdAt: new Date().toISOString(),
            chatId: currentChatId,
          },
        ];

    setMessages(newMessages);
    saveStoredMessages(currentChatId, newMessages);
    setIsGenerating(true);

    // If socket is available and connected
    const socket = getSocket();
    if (socket && socket.connected) {
      clearPendingTimeout();
      const timeoutId = setTimeout(() => {
        if (pendingRequestRef.current?.chatId === currentChatId) {
          clearPendingTimeout();
          setIsGenerating(false);
          const timeoutMsg = 'The AI took too long to respond (timed out after 45s). Please try again.';
          appendErrorMessage(currentChatId, timeoutMsg, trimmedContent);
          showWarning(timeoutMsg, { title: 'Request Timed Out' });
        }
      }, AI_RESPONSE_TIMEOUT_MS);

      pendingRequestRef.current = {
        chatId: currentChatId,
        prompt: trimmedContent,
        timeoutId,
      };

      socket.emit('ai-message', {
        chat: currentChatId,
        content: trimmedContent,
      });
    } else if (user?.isDemo || !isAuthenticated) {
      // Interactive simulated response for Demo/Preview mode
      setTimeout(() => {
        const simulatedReplies = [
          `Hello! I received your query: **"${trimmedContent}"**.\n\n*Note: You are currently running in **Guest/Demo UI mode**.* To receive live responses from BrainBot AI and query your Pinecone vector memory, sign in with your account or connect to the backend server.\n\nHere is an example code snippet:\n\`\`\`javascript\n// Real-time Socket.IO emitter\nsocket.emit("ai-message", {\n  chat: "${currentChatId}",\n  content: "${trimmedContent}"\n});\n\`\`\``,
          `I am Brain Bot. You asked: **"${trimmedContent}"**.\n\nEverything in the frontend UI is connected to your Socket.IO and REST API endpoints. Log in to stream real BrainBot AI responses directly into this thread!`,
        ];
        const reply = simulatedReplies[Math.floor(Math.random() * simulatedReplies.length)];

        const modelMessage = {
          id: 'msg_m_' + Date.now(),
          role: 'model',
          content: reply,
          createdAt: new Date().toISOString(),
          chatId: currentChatId,
        };

        setMessages((prev) => {
          const updated = [...prev, modelMessage];
          saveStoredMessages(currentChatId, updated);
          return updated;
        });
        setIsGenerating(false);
        playNotificationSound();
      }, 1200);
    } else {
      // Backend exists but socket disconnected
      setTimeout(() => {
        const disconnectedReason =
          socketError ||
          `Cannot reach Socket.IO server at ${getApiDisplayUrl()}. Please ensure your backend is running and you are signed in.`;
        appendErrorMessage(currentChatId, disconnectedReason, trimmedContent);
        setIsGenerating(false);
        showError('Unable to send message: chat server is disconnected.', {
          title: 'Socket Disconnected',
          action: { label: 'Reconnect', onClick: retrySocketConnection },
        });
      }, 400);
    }
  };

  // Clear messages in current chat
  const clearMessages = () => {
    if (activeChatId) {
      clearPendingTimeout();
      setIsGenerating(false);
      setMessages([]);
      saveStoredMessages(activeChatId, []);
    }
  };

  const activeChat = chats.find((c) => c.id === activeChatId) || null;

  const value = {
    chats,
    activeChat,
    activeChatId,
    messages,
    isGenerating,
    socketStatus,
    socketError,
    isSocketAuthError,
    isOnline,
    createNewChat,
    selectChat,
    deleteChat,
    renameChat,
    sendMessage,
    stopGenerating,
    retrySocketConnection,
    clearMessages,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
