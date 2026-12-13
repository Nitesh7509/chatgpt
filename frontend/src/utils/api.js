// API client for Brain Bot Backend
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const parsedTimeout = Number(import.meta.env.VITE_API_TIMEOUT);
const DEFAULT_TIMEOUT_MS = Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 15000;

export const getApiDisplayUrl = () => {
  if (API_BASE_URL) return API_BASE_URL;
  if (typeof window !== 'undefined') return `${window.location.origin} (proxy)`;
  return 'http://localhost:3000';
};

const buildApiUrl = (endpoint) => {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${normalizedEndpoint}`;
};

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN_ERROR', data = null, isNetworkError = false, isTimeout = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
    this.isNetworkError = isNetworkError;
    this.isTimeout = isTimeout;
    this.isAuthError = status === 401 || status === 403;
  }
}

function getFriendlyStatusMessage(status, serverMessage) {
  if (serverMessage && typeof serverMessage === 'string' && serverMessage.trim()) {
    return serverMessage.trim();
  }

  switch (status) {
    case 400:
      return 'Invalid request. Please check your input and try again.';
    case 401:
      return 'Your session has expired or you are not signed in. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource was not found.';
    case 409:
      return 'This resource already exists.';
    case 429:
      return 'Too many requests. Please wait a moment before trying again.';
    case 502:
    case 503:
    case 504:
      return `Backend server at ${API_BASE_URL || 'http://localhost:3000'} is unreachable. Please verify it is running.`;
    default:
      return status >= 500
        ? 'An unexpected server error occurred. Please try again later.'
        : `Request failed (${status})`;
  }
}

export async function apiRequest(endpoint, options = {}) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError('You appear to be offline. Please check your internet connection.', {
      code: 'OFFLINE',
      isNetworkError: true,
    });
  }

  const url = buildApiUrl(endpoint);
  const { timeout = DEFAULT_TIMEOUT_MS, signal: externalSignal, headers, ...restOptions } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new ApiError('Request was cancelled.', { code: 'ABORTED' });
    }
    externalSignal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  const config = {
    ...restOptions,
    signal: controller.signal,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    // Required to send and receive HTTP-only cookies across requests
    credentials: 'include',
  };

  const unreachableMsg = `Unable to connect to backend server (${API_BASE_URL || 'http://localhost:3000'}). Please verify the backend is running.`;

  try {
    const response = await fetch(url, config);
    const contentType = response.headers.get('content-type') || '';
    let data = null;

    if (contentType.includes('application/json')) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    } else {
      const text = await response.text().catch(() => '');
      // Vite proxy often returns plain text/HTML 500 when backend ECONNREFUSED occurs
      if (response.status >= 500 && (!text || text.includes('ECONNREFUSED') || text.includes('proxy'))) {
        throw new ApiError(unreachableMsg, {
          status: response.status,
          code: 'BACKEND_UNREACHABLE',
          isNetworkError: true,
        });
      }
      data = text ? { message: text.slice(0, 200) } : null;
    }

    if (!response.ok) {
      const rawMsg = data?.message || data?.error;
      const errorMsg = getFriendlyStatusMessage(response.status, rawMsg);
      throw new ApiError(errorMsg, {
        status: response.status,
        code: response.status === 401 ? 'UNAUTHORIZED' : `HTTP_${response.status}`,
        data,
      });
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err.name === 'AbortError') {
      throw new ApiError('Request timed out. The server took too long to respond.', {
        code: 'TIMEOUT',
        isTimeout: true,
        isNetworkError: true,
      });
    }
    if (err.name === 'TypeError') {
      throw new ApiError(unreachableMsg, {
        code: 'NETWORK_ERROR',
        isNetworkError: true,
      });
    }
    throw new ApiError(err.message || 'An unexpected error occurred.', { code: 'UNKNOWN_ERROR' });
  } finally {
    clearTimeout(timeoutId);
  }
}

// User Auth APIs
export const registerUser = ({ name, email, password }) => {
  return apiRequest('/user/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
};

export const loginUser = ({ email, password }) => {
  return apiRequest('/user/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
};

export const fetchUserProfile = () => {
  return apiRequest('/user/profile', {
    method: 'GET',
    timeout: Math.min(DEFAULT_TIMEOUT_MS, 8000),
  });
};

export const logoutUser = () => {
  return apiRequest('/user/logout', {
    method: 'POST',
  });
};

// Chat APIs
export const createChatOnServer = (title) => {
  return apiRequest('/chat', {
    method: 'POST',
    body: JSON.stringify({ title: title || 'New Conversation' }),
  });
};
