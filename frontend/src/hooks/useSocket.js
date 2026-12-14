import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

function resolveSocketUrl() {
  const raw = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || '';
  return String(raw)
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/, '');
}

const SOCKET_URL = resolveSocketUrl();

export function useSocket({
  onConnect,
  onNewSensor,
  onUpdatedSensor,
  onDeletedSensor,
  onEmergencyAlert,
  onAlertAcknowledged,
  onAlertDeleted,
}) {
  const [connected, setConnected] = useState(false);
  const callbacksRef = useRef({
    onConnect,
    onNewSensor,
    onUpdatedSensor,
    onDeletedSensor,
    onEmergencyAlert,
    onAlertAcknowledged,
    onAlertDeleted,
  });

  useEffect(() => {
    callbacksRef.current = {
      onConnect,
      onNewSensor,
      onUpdatedSensor,
      onDeletedSensor,
      onEmergencyAlert,
      onAlertAcknowledged,
      onAlertDeleted,
    };
  }, [
    onConnect,
    onNewSensor,
    onUpdatedSensor,
    onDeletedSensor,
    onEmergencyAlert,
    onAlertAcknowledged,
    onAlertDeleted,
  ]);

  useEffect(() => {
    const socket = io(SOCKET_URL || undefined, {
      path: '/socket.io',
      transports: ['polling', 'websocket'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });

    socket.on('connect', () => {
      setConnected(true);
      callbacksRef.current.onConnect?.();
    });
    socket.on('connection:status', (payload) => {
      if (payload?.connected) setConnected(true);
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    socket.on('sensor:new', (record) => callbacksRef.current.onNewSensor?.(record));
    socket.on('sensor:updated', (record) => callbacksRef.current.onUpdatedSensor?.(record));
    socket.on('sensor:deleted', (payload) => callbacksRef.current.onDeletedSensor?.(payload));
    socket.on('emergency:alert', (alerts) => callbacksRef.current.onEmergencyAlert?.(alerts));
    socket.on('alert:acknowledged', (alert) => callbacksRef.current.onAlertAcknowledged?.(alert));
    socket.on('alert:deleted', (payload) => callbacksRef.current.onAlertDeleted?.(payload));

    return () => {
      socket.disconnect();
    };
  }, []);

  return { connected };
}
