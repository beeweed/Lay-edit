import { useEffect, useRef, useCallback } from 'react';
import { useStore } from '../store';

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<number>(0);
  const {
    setConnected,
    setWs,
    isConnected,
  } = useStore();

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const url = `${protocol}//${host}/ws`;

    const ws = new WebSocket(url);

    ws.onopen = () => {
      setConnected(true);
      setWs(ws);
      wsRef.current = ws;
      reconnectRef.current = 0;
    };

    ws.onclose = () => {
      setConnected(false);
      setWs(null);
      wsRef.current = null;
      const delay = Math.min(1000 * Math.pow(2, reconnectRef.current), 30000);
      reconnectRef.current++;
      setTimeout(connect, delay);
    };

    ws.onerror = () => {
      ws.close();
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        handleMessage(msg);
      } catch {}
    };

    const heartbeatInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'heartbeat' }));
      }
    }, 15000);

    ws.addEventListener('close', () => {
      clearInterval(heartbeatInterval);
    });
  }, [setConnected, setWs]);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  const send = useCallback((type: string, payload?: any) => {
    const ws = wsRef.current;
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type, payload }));
    }
  }, []);

  return { isConnected, send, connect };
}

function handleMessage(msg: any) {
  const store = useStore.getState();
  switch (msg.type) {
    case 'workspace_created':
      store.addWorkspace(msg.payload);
      store.setActiveWorkspace(msg.payload.id);
      break;
    case 'workspaces':
      store.setWorkspaces(msg.payload);
      break;
    case 'workspace_selected':
      store.setActiveWorkspace(msg.payload.id);
      break;
    case 'workspace_deleted':
      store.removeWorkspace(msg.payload.workspaceId);
      break;
    case 'sandbox_created':
      store.setSandboxId(msg.payload.sandboxId);
      store.setSandboxStatus(msg.payload.status);
      store.setSandboxReady(true);
      break;
    case 'sandbox_status':
      store.setSandboxStatus(msg.payload.status);
      break;
    case 'sandbox_stopped':
      store.setSandboxId(null);
      store.setSandboxStatus('stopped');
      store.setSandboxReady(false);
      break;
    case 'error':
      console.error('Server error:', msg.payload?.message);
      break;
  }
}
