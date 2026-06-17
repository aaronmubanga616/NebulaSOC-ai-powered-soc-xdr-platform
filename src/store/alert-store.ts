import { create } from "zustand";
import { SecurityAlert } from "@/src/types/alert";

interface AlertState {
  alerts: SecurityAlert[];
  setAlerts: (alerts: SecurityAlert[]) => void;
  addAlert: (alert: SecurityAlert) => void;
  clearAlerts: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  alerts: [],
  setAlerts: (alerts) => set({ alerts: alerts.slice(0, 100) }),
  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts.filter((item) => item.id !== alert.id)].slice(0, 100),
    })),
  clearAlerts: () => set({ alerts: [] }),
}));
