// Storage helper for caching chat conversations and messages locally
const STORAGE_PREFIX = 'tested_ai_';

export const getStoredChats = (userId) => {
  try {
    const key = `${STORAGE_PREFIX}chats_${userId || 'guest'}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to read chats from storage', e);
    return [];
  }
};

export const saveStoredChats = (userId, chats) => {
  try {
    const key = `${STORAGE_PREFIX}chats_${userId || 'guest'}`;
    localStorage.setItem(key, JSON.stringify(chats));
  } catch (e) {
    console.error('Failed to save chats to storage', e);
  }
};

export const getStoredMessages = (chatId) => {
  try {
    const key = `${STORAGE_PREFIX}messages_${chatId}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to read messages from storage', e);
    return [];
  }
};

export const saveStoredMessages = (chatId, messages) => {
  try {
    const key = `${STORAGE_PREFIX}messages_${chatId}`;
    localStorage.setItem(key, JSON.stringify(messages));
  } catch (e) {
    console.error('Failed to save messages to storage', e);
  }
};

export const getStoredSettings = () => {
  try {
    const data = localStorage.getItem(`${STORAGE_PREFIX}settings`);
    return data
      ? JSON.parse(data)
      : {
          theme: 'dark',
          soundEnabled: false,
          autoScroll: true,
          streamEffect: true,
        };
  } catch {
    return {
      theme: 'dark',
      soundEnabled: false,
      autoScroll: true,
      streamEffect: true,
    };
  }
};

export const saveStoredSettings = (settings) => {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}settings`, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings', e);
  }
};

export const clearUserStorage = (userId) => {
  try {
    const chatKey = `${STORAGE_PREFIX}chats_${userId || 'guest'}`;
    const chats = getStoredChats(userId);
    chats.forEach((c) => {
      localStorage.removeItem(`${STORAGE_PREFIX}messages_${c.id}`);
    });
    localStorage.removeItem(chatKey);
  } catch (e) {
    console.error('Failed to clear storage', e);
  }
};

