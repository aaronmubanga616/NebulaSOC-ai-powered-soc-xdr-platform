import { create } from "zustand";

interface AuthState {
  token: string | null;
  authenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  authenticated: false,

  login: async (email, password) => {
    if (!email || !password) return false;

    const fakeToken = "nebula_fake_jwt";

    if (typeof window !== "undefined") {
      localStorage.setItem("token", fakeToken);
    }

    set({
      token: fakeToken,
      authenticated: true,
    });

    return true;
  },

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
    }

    set({
      token: null,
      authenticated: false,
    });
  },
}));
