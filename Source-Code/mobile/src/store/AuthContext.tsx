import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { api } from '../services/api';
import { isSupabaseConfigured, supabase } from '../services/supabase';
import { offlineStore } from '../db/sqliteStore';
import { UserProfile, UserRole } from '../types/models';

const SESSION_KEY = 'wmt_auth_session_v1';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  isOnline: boolean;
  pendingSyncCount: number;
  refreshPendingCount: () => Promise<void>;
  syncNow: () => Promise<{ applied: number; conflicts: number }>;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    password: string;
    full_name: string;
    workshop_name?: string;
    role: UserRole;
    phone?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  const refreshPendingCount = useCallback(async () => {
    const q = await offlineStore.getPendingSyncQueue();
    setPendingSyncCount(q.length);
  }, []);

  const syncNow = useCallback(async () => {
    const pending = await offlineStore.getPendingSyncQueue();
    if (pending.length === 0) return { applied: 0, conflicts: 0 };
    const result = await api.syncBatch(pending);
    await offlineStore.removeSyncItems(result.applied_ids);
    await refreshPendingCount();
    return {
      applied: result.applied_ids.length,
      conflicts: result.conflicts.length,
    };
  }, [refreshPendingCount]);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsOnline(online);
      if (online && token) {
        syncNow().catch(() => {});
      }
    });
    return () => unsub();
  }, [token, syncNow]);

  useEffect(() => {
    (async () => {
      try {
        await offlineStore.init();
        await refreshPendingCount();

        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session?.access_token) {
            api.setToken(data.session.access_token);
            setToken(data.session.access_token);
            const me = await api.getMe();
            setUser(me);
          }
        } else {
          const saved = await AsyncStorage.getItem(SESSION_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            api.setToken(parsed.token);
            setToken(parsed.token);
            setUser(parsed.user);
          }
        }
      } catch {
        // Session expired or offline
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshPendingCount]);

  const login = async (email: string, password: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.session) throw new Error(error?.message || 'Login failed');
      api.setToken(data.session.access_token);
      setToken(data.session.access_token);
      const me = await api.getMe();
      setUser(me);
      return;
    }

    const res = await api.loginDemo(email, password);
    api.setToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    await AsyncStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ token: res.access_token, user: res.user })
    );
  };

  const register = async (payload: {
    email: string;
    password: string;
    full_name: string;
    workshop_name?: string;
    role: UserRole;
    phone?: string;
  }) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            full_name: payload.full_name,
            role: payload.role,
            workshop_name: payload.workshop_name,
          },
        },
      });
      if (error || !data.session) {
        throw new Error(error?.message || 'Registration failed');
      }
      api.setToken(data.session.access_token);
      setToken(data.session.access_token);
      const me = await api.getMe();
      setUser(me);
      return;
    }

    const res = await api.registerDemo(payload);
    api.setToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    await AsyncStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ token: res.access_token, user: res.user })
    );
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    await AsyncStorage.removeItem(SESSION_KEY);
    api.setToken(null);
    setToken(null);
    setUser(null);
  };

  const refreshProfile = async () => {
    const me = await api.getMe();
    setUser(me);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isOnline,
        pendingSyncCount,
        refreshPendingCount,
        syncNow,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
