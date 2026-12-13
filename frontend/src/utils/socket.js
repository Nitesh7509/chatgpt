/* global __PROD_SOCKET_URL__ */
import { io } from 'socket.io-client';

export const SOCKET_BASE_URL =
  (
    import.meta.env.VITE_SOCKET_URL ||
    import.meta.env.VITE_API_URL ||
    (typeof __PROD_SOCKET_URL__ !== 'undefined' ? __PROD_SOCKET_URL__ : '')
  ).replace(/\/+$/, '') || '/';

let socketInstance = null;

export const getSocket = () => {
  if (!socketInstance) {
    // Uses production backend URL when deployed, or '/' for same-origin Vite dev proxy
    socketInstance = io(SOCKET_BASE_URL, {
      withCredentials: true,
      autoConnect: false,
      reconnectionAttempts: 5,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 6000,
      timeout: 15000,
      transports: ['websocket', 'polling'],
    });
  }
  return socketInstance;
};

export const connectSocket = () => {
  const socket = getSocket();
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
};

export const reconnectSocket = () => {
  if (socketInstance) {
    if (socketInstance.connected) {
      socketInstance.disconnect();
    }
    socketInstance.connect();
    return socketInstance;
  }
  return connectSocket();
};

export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
  }
};

export const resetSocket = () => {
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
};

export const getFriendlySocketError = (err) => {
  const raw = (err?.message || String(err || '')).toLowerCase();

  if (
    raw.includes('token') ||
    raw.includes('authentication') ||
    raw.includes('unauthorized') ||
    raw.includes('user not found')
  ) {
    return {
      message: 'Authentication failed or session expired. Please sign in again.',
      isAuthError: true,
    };
  }

  if (raw.includes('timeout')) {
    return {
      message: 'Real-time connection timed out. Check if the backend server is responding.',
      isAuthError: false,
    };
  }

  if (raw.includes('websocket') || raw.includes('xhr poll') || raw.includes('transport') || raw.includes('econnrefused')) {
    return {
      message: 'Cannot reach the chat server. Ensure the backend server is running.',
      isAuthError: false,
    };
  }

  return {
    message: err?.message || 'Unable to establish a real-time connection.',
    isAuthError: false,
  };
};
