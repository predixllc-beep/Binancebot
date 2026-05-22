import { useStore } from "./store";

export type MarketType = "spot" | "futures" | "perp" | "margin";

export function connectServerWS(onEvent: (ev: unknown) => void): () => void {
  const wsUrl = (import.meta.env.VITE_WS_URL ?? "ws://localhost:8080") + "/ws";
  let ws: WebSocket;
  let closed = false;
  
  function connect() {
    if (closed) return;
    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (e) => {
        try { onEvent(JSON.parse(e.data)); } catch {}
      };
      ws.onclose = () => { if (!closed) setTimeout(connect, 3000); };
    } catch {
      if (!closed) setTimeout(connect, 3000);
    }
  }
  
  connect();
  return () => { closed = true; ws?.close(); };
}

export function startMockFeed(): () => void {
  const { applyEvent } = useStore.getState();
  
  // Connect to real server WS
  const cleanup = connectServerWS((ev: any) => {
    if (ev && ev.t) {
      applyEvent(ev);
    }
  });

  return cleanup;
}
