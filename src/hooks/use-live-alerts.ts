"use client";

import { useEffect } from "react";
import { useAlertStore } from "@/src/store/alert-store";
import { fetchAlerts, WS_BASE_URL } from "@/src/lib/api";
import type { SecurityAlert } from "@/src/types/alert";

export function useLiveAlerts() {
  const setAlerts = useAlertStore((state) => state.setAlerts);
  const addAlert = useAlertStore((state) => state.addAlert);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    fetchAlerts().then(setAlerts).catch(console.error);

    const connect = () => {
      if (cancelled) return;
      socket = new WebSocket(`${WS_BASE_URL}/ws/alerts`);
      socket.onmessage = (event) => {
        try {
          addAlert(JSON.parse(event.data) as SecurityAlert);
        } catch (error) {
          console.error("Invalid alert payload", error);
        }
      };
      socket.onclose = () => {
        if (!cancelled) reconnectTimer = setTimeout(connect, 2000);
      };
      socket.onerror = () => socket?.close();
    };

    connect();
    return () => {
      cancelled = true;
      socket?.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [addAlert, setAlerts]);
}
