import { useStore } from "./store";

export type MarketType = "spot" | "futures" | "perp" | "margin";

export function connectServerWS(onEvent: (ev: unknown) => void): () => void {
  let wsUrl = import.meta.env.VITE_WS_URL;
  if (!wsUrl && typeof window !== "undefined") {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    wsUrl = `${proto}//${window.location.host}`;
  }
  if (!wsUrl) {
    wsUrl = "ws://localhost:3000";
  }
  const fullUrl = wsUrl + "/ws";
  let ws: WebSocket;
  let closed = false;
  
  function connect() {
    if (closed) return;
    const { setClientWsConnected, addClientWsError } = useStore.getState();
    try {
      ws = new WebSocket(fullUrl);
      
      ws.onopen = () => {
        setClientWsConnected(true);
        addClientWsError("connect", `WebSocket bağlantısı başarıyla sağlandı: ${fullUrl}`);
      };

      ws.onmessage = (e) => {
        try { onEvent(JSON.parse(e.data)); } catch {}
      };

      ws.onerror = (err) => {
        addClientWsError("error", "Giriş/çıkış veya el sıkışma hatası. Sunucu meşgul veya engellenmiş olabilir.");
      };

      ws.onclose = () => {
        setClientWsConnected(false);
        if (!closed) {
          addClientWsError("close", "Bağlantı kesildi. 3 saniye içinde otomatik yeniden denenecek.");
          setTimeout(connect, 3000);
        }
      };
    } catch (e: any) {
      setClientWsConnected(false);
      addClientWsError("error", `Hata oluştu: ${e?.message || e}`);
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
    if (ev && (ev.t || ev.type)) {
      ev.t = ev.t || ev.type;
      applyEvent(ev);
    }
  });

  return cleanup;
}
