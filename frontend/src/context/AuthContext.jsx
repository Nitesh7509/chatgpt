import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { loginUser, registerUser, fetchUserProfile, logoutUser } from '../utils/api';
import { connectSocket, resetSocket } from '../utils/socket';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

const STORAGE_USER_KEY = 'tested_ai_current_user';

export const AuthProvider = ({ children }) => {
  const { showWarning } = useToast();

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Sync user state with localStorage
  const updateUserData = useCallback((userData) => {
    setUser(userData);
    userRef.current = userData;
    try {
      if (userData) {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userData));
      } else {
        localStorage.removeItem(STORAGE_USER_KEY);
      }
    } catch (e) {
      console.error('Failed to persist user session:', e);
    }
  }, []);

  // Check existing session on mount
  const checkAuth = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    const cachedUser = userRef.current;

    try {
      const data = await fetchUserProfile();
      if (data?.user) {
        const currentUser = {
          id: data.user.id || data.user._id,
          name: data.user.name || cachedUser?.name || 'Explorer',
          email: data.user.email || cachedUser?.email || '',
        };
        updateUserData(currentUser);
        connectSocket();
      }
    } catch (err) {
      console.log('Session verification:', err.message);

      if (err?.isAuthError) {
        // Session expired or invalid cookie: clear real user, keep demo mode intact
        if (cachedUser && !cachedUser.isDemo) {
          updateUserData(null);
          resetSocket();
          setAuthError('Your session has expired. Please sign in again.');
          showWarning('Your session expired. Please sign in again.', { title: 'Session Expired' });
        }
      } else if (err?.isNetworkError && cachedUser && !cachedUser.isDemo) {
        // Preserve cached user during transient network/server restarts
        setAuthError(err.message);
        showWarning(err.message, { title: 'Server Unreachable' });
      }
    } finally {
      setLoading(false);
    }
  }, [updateUserData, showWarning]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const handleSessionExpired = useCallback(
    (customMessage) => {
      const current = userRef.current;
      if (current && !current.isDemo) {
        updateUserData(null);
        resetSocket();
      }
      const msg = customMessage || 'Your session has expired. Please sign in again.';
      setAuthError(msg);
      showWarning(msg, { title: 'Authentication Required' });
    },
    [updateUserData, showWarning]
  );

  const login = async (email, password) => {
    setAuthError(null);
    try {
      const response = await loginUser({ email, password });
      const loggedUser = {
        id: response.user?._id || response.user?.id,
        name: response.user?.name || email.split('@')[0],
        email: response.user?.email || email,
      };
      updateUserData(loggedUser);
      connectSocket();
      return loggedUser;
    } catch (err) {
      const msg = err.message || 'Login failed';
      setAuthError(msg);
      throw err;
    }
  };

  const register = async (name, email, password) => {
    setAuthError(null);
    try {
      const response = await registerUser({ name, email, password });
      const rawUser = response.users || response.user;
      const registeredUser = {
        id: rawUser?._id || rawUser?.id,
        name: rawUser?.name || name,
        email: rawUser?.email || email,
      };
      updateUserData(registeredUser);
      connectSocket();
      return registeredUser;
    } catch (err) {
      const msg = err.message || 'Registration failed';
      setAuthError(msg);
      throw err;
    }
  };

  const logout = async () => {
    const wasRealUser = userRef.current && !userRef.current.isDemo;
    setAuthError(null);
    updateUserData(null);
    resetSocket();
    // Clear cookie client side as fallback (for non-httpOnly cookies)
    document.cookie = 'token=; Max-Age=0; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';

    if (wasRealUser) {
      try {
        await logoutUser();
      } catch (err) {
        console.warn('Server logout failed:', err.message);
        showWarning('Signed out locally, but could not clear the server session cookie.');
      }
    }
  };

  const startDemoMode = () => {
    setAuthError(null);
    resetSocket();
    const demoUser = {
      id: 'demo_' + Date.now(),
      name: 'Guest Explorer',
      email: 'guest@brainbot.ai',
      isDemo: true,
    };
    updateUserData(demoUser);
  };

  const value = {
    user,
    isAuthenticated: !!user,
    loading,
    authError,
    setAuthError,
    login,
    register,
    logout,
    startDemoMode,
    refreshProfile: checkAuth,
    handleSessionExpired,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
