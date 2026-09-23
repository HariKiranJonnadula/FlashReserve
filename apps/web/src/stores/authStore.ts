import { create } from 'zustand';
import api from '../services/api';
import { supabase } from '../services/supabase';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  isLoading: boolean;
  login: (email: string, password?: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => void;
  setGuestMode: (isGuest: boolean) => void;
  fetchProfile: () => Promise<void>;
  switchDemoUser: (userKey: 'userA' | 'userB' | 'admin') => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('flashreserve_token'),
  isAuthenticated: !!localStorage.getItem('flashreserve_token'),
  isGuest: !!localStorage.getItem('flashreserve_guest'),
  isLoading: false,

  fetchProfile: async () => {
    const token = localStorage.getItem('flashreserve_token');
    if (!token) return;
    try {
      set({ isLoading: true });
      const res = await api.get('/auth/me');
      set({ user: res.data, isAuthenticated: true, isLoading: false });
    } catch {
      localStorage.removeItem('flashreserve_token');
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  },

  setGuestMode: (isGuest: boolean) => {
    if (isGuest) {
      localStorage.setItem('flashreserve_guest', 'true');
    } else {
      localStorage.removeItem('flashreserve_guest');
    }
    set({ isGuest });
  },

  login: async (email: string, password = 'Password123!') => {
    set({ isLoading: true });
    try {
      // 1. Attempt Supabase Auth login
      try {
        const { data: supaData } = await supabase.auth.signInWithPassword({
          email: email.toLowerCase().trim(),
          password,
        });
        if (supaData?.session) {
          console.log('✅ Supabase Auth session active:', supaData.user?.id);
        }
      } catch (supaErr) {
        console.warn('Supabase login notice:', supaErr);
      }

      // 2. Login to FlashReserve API
      const res = await api.post('/auth/login', { email, password });
      const { user, token } = res.data;
      localStorage.setItem('flashreserve_token', token);
      localStorage.removeItem('flashreserve_guest');
      set({ user, token, isAuthenticated: true, isGuest: false, isLoading: false });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  register: async (email: string, password: string, fullName: string) => {
    set({ isLoading: true });
    try {
      // 1. Register user in Supabase Auth
      try {
        const { data: supaData, error: supaError } = await supabase.auth.signUp({
          email: email.toLowerCase().trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
          },
        });
        if (supaError) {
          console.warn('Supabase Auth notice:', supaError.message);
        } else if (supaData?.user) {
          console.log('✅ User successfully created in Supabase Auth:', supaData.user.id);
        }
      } catch (supaErr) {
        console.warn('Supabase signup attempt exception:', supaErr);
      }

      // 2. Register user in FlashReserve Database
      const res = await api.post('/auth/register', { email, password, fullName });
      const { user, token } = res.data;
      localStorage.setItem('flashreserve_token', token);
      localStorage.removeItem('flashreserve_guest');
      set({ user, token, isAuthenticated: true, isGuest: false, isLoading: false });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: () => {
    try {
      supabase.auth.signOut().catch(() => {});
    } catch {}
    localStorage.removeItem('flashreserve_token');
    localStorage.removeItem('flashreserve_guest');
    set({ user: null, token: null, isAuthenticated: false, isGuest: false });
  },

  switchDemoUser: async (userKey: 'userA' | 'userB' | 'admin') => {
    const credentials = {
      userA: { email: 'user1@flashreserve.com', password: 'Password123!' },
      userB: { email: 'user2@flashreserve.com', password: 'Password123!' },
      admin: { email: 'admin@flashreserve.com', password: 'AdminPass123!' },
    };

    const target = credentials[userKey];
    if (target) {
      await get().login(target.email, target.password);
    }
  },
}));
