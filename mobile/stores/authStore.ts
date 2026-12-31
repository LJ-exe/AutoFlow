import { create } from 'zustand';
import { authApi, tokenStorage, User } from '../services/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    const { data } = await authApi.login(email, password);
    await tokenStorage.set(data.token);
    set({ user: data.user, token: data.token, isAuthenticated: true });
  },

  logout: async () => {
    await tokenStorage.remove();
    set({ user: null, token: null, isAuthenticated: false });
  },

  loadUser: async () => {
    try {
      const token = await tokenStorage.get();
      if (!token) { set({ isLoading: false }); return; }
      set({ token });
      const { data } = await authApi.getProfile();
      set({ user: data, isAuthenticated: true, isLoading: false });
    } catch {
      await tokenStorage.remove();
      set({ isLoading: false, isAuthenticated: false });
    }
  },

  setUser: (user) => set({ user }),
}));

export function useRole() {
  return useAuthStore(s => s.user?.role ?? null);
}

export function useIsAdmin() {
  return useAuthStore(s => s.user?.role === 'ADMIN');
}
