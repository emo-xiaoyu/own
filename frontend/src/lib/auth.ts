import { create } from "zustand";

const TOKEN_KEY = "workbench_token";

function loadToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

interface AuthState {
  token: string | null;
  user: { id: number; username: string } | null;
  setSession: (token: string, user: { id: number; username: string }) => void;
  setUser: (user: { id: number; username: string }) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>((set) => ({
  token: loadToken(),
  user: null,
  setSession: (token, user) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // 忽略隐私模式等存储异常
    }
    set({ token, user });
  },
  setUser: (user) => set({ user }),
  logout: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // 同上
    }
    set({ token: null, user: null });
  },
}));
