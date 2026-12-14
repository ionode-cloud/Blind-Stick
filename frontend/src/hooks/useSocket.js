import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

export function useSocket({
  onNewSensor,
  onUpdatedSensor,
  onDeletedSensor,
  onEmergencyAlert,
  onAlertAcknowledged,
  onAlertDeleted,
}) {
  const [connected, setConnected] = useState(false);
  const callbacksRef = useRef({
    onNewSensor,
    onUpdatedSensor,
    onDeletedSensor,
    onEmergencyAlert,
    onAlertAcknowledged,
    onAlertDeleted,
  });

  useEffect(() => {
    callbacksRef.current = {
      onNewSensor,
      onUpdatedSensor,
      onDeletedSensor,
      onEmergencyAlert,
      onAlertAcknowledged,
      onAlertDeleted,
    };
  }, [
    onNewSensor,
    onUpdatedSensor,
    onDeletedSensor,
    onEmergencyAlert,
    onAlertAcknowledged,
    onAlertDeleted,
  ]);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });

    socket.on('connect', () => setConnected(true));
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
