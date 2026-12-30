import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { setAuthToken, setUnauthorizedHandler } from '../api/client';
import * as api from '../api/unishare';

const STORAGE_KEY = '@unishare/session';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(async () => {
    setToken(null);
    setUser(null);
    setAuthToken(null);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });

    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);

        if (!raw) return;

        const session = JSON.parse(raw);

        if (!session?.token) return;

        setToken(session.token);
        setUser(session.user ?? null);
        setAuthToken(session.token);

        try {
          const data = await api.me();

          if (!mounted) return;

          setUser(data.user);
          await AsyncStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ token: session.token, user: data.user }),
          );
        } catch (error) {
          if (!mounted) return;

          if (error?.status === 401 || error?.status === 0) {
            await clearSession();
          }
        }
      } catch {
        if (mounted) await clearSession();
      } finally {
        if (mounted) setLoading(false);
      }
    }

    restoreSession();

    return () => {
      mounted = false;
    };
  }, [clearSession]);

  const persistSession = useCallback(async (data) => {
    setToken(data.token);
    setUser(data.user);
    setAuthToken(data.token);
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ token: data.token, user: data.user }),
    );
  }, []);

  const signIn = useCallback(
    async (email, password) => {
      const data = await api.login(email.trim(), password);
      await persistSession(data);
      return data.user;
    },
    [persistSession],
  );

  const signUp = useCallback(
    async (payload) => {
      const data = await api.register(payload);
      await persistSession(data);
      return data.user;
    },
    [persistSession],
  );

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // The local session must be cleared even if the server is unreachable.
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const data = await api.me();
    setUser(data.user);
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ token, user: data.user }),
    );
    return data.user;
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      signIn,
      signUp,
      signOut,
      refreshUser,
    }),
    [token, user, loading, signIn, signUp, signOut, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
