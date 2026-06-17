import { create } from "zustand";
import { loginRequest } from "@/src/lib/api";
import { getErrorMessage } from "@/src/lib/error-message";

interface AuthState {
  token: string | null;
  authenticated: boolean;
  user: Record<string, string> | null;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  authenticated: false,
  user: null,
  error: null,

  login: async (email, password) => {
    try {
      const result = await loginRequest(email, password);
      localStorage.setItem("token", result.access_token);
      localStorage.setItem("user", JSON.stringify(result.user));
      set({ token: result.access_token, user: result.user, authenticated: true, error: null });
      return true;
    } catch (error: unknown) {
      const message = getErrorMessage(error);

      set({
        error: message,
        authenticated: false,
        token: null,
      });

      return false;
    }
  },

  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    set({ token: null, user: null, authenticated: false, error: null });
  },
}));
