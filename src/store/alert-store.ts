import { create } from "zustand";
import { SecurityAlert } from "@/src/types/alert";

interface AlertState {
  alerts: SecurityAlert[];
  addAlert: (alert: SecurityAlert) => void;
  clearAlerts: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  alerts: [],

  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts].slice(0, 50),
    })),

  clearAlerts: () =>
    set({
      alerts: [],
    }),
}));
