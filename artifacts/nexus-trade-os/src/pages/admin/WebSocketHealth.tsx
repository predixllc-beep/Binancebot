import { useState, useEffect } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import { 
  ArrowLeft, RefreshCw, Radio, Users, Clock, Database, CheckCircle2, AlertTriangle, Info, ShieldCheck,
  Wifi, WifiOff, Trash2, Terminal, AlertOctagon
} from "lucide-react";

interface WSHealthData {
  uptimeMs: number;
  clientCount: number;
  okxConnected: boolean;
  okxConnectedState: number;
  okxSubscriptions: { channel: string; instId: string }[];
  lastUpdate: number;
  simulatedFeeds: { ex: string; sym: string; channels: string[] }[];
}

export default function WebSocketHealth() {
  const [data, setData] = useState<WSHealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  
  // Client connection states from global store
  const clientWsConnected = useStore((s) => s.clientWsConnected);
  const clientWsErrors = useStore((s) => s.clientWsErrors);
  const clearClientWsErrors = useStore((s) => s.clearClientWsErrors);

  // Filter state for error tracking logs
  const [logFilter, setLogFilter] = useState<"all" | "error" | "close" | "connect">("all");

  const fetchHealthStats = async () => {
    setLoading(true);
    try {
      const res = await api.getWsHealth();
      setData(res);
      setError(null);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealthStats();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchHealthStats();
    }, 4000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const getUptimeString = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h > 0 ? h + " sa " : ""}${m > 0 ? m + " dk " : ""}${s} sn`;
  };

  // Filter client-side connection log items
  const filteredLogs = clientWsErrors.filter((log) => {
    if (logFilter === "all") return true;
    return log.type === logFilter;
  });

  return (
    <div id="ws-health-view" className="space-y-4 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="p-2 border border-line bg-bg-elev rounded-xl hover:bg-bg-soft transition text-text-dim hover:text-text">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-text flex items-center gap-2">
              <Radio size={18} className="text-up animate-pulse" />
              WebSocket Sağlık Durumu &amp; Hata Takibi
            </h1>
            <p className="text-xs text-text-dim font-medium">
              Sistem anlık veri yayın kanalları, istemci bağlantıları ve canlı hata izleme paneli
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-text-dim cursor-pointer p-2 border border-line bg-bg-elev rounded-xl mr-1 select-none">
            <input 
              type="checkbox" 
              checked={autoRefresh} 
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-line bg-bg text-up focus:ring-up focus:ring-offset-bg h-3.5 w-3.5"
            />
            Otomatik Güncelle (4s)
          </label>
          <button 
            onClick={fetchHealthStats} 
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-bg-elev hover:bg-bg-soft border border-line text-xs font-semibold text-text transition disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Yenile
          </button>
        </div>
      </div>

      {/* Disconnection Warning Notification */}
      {!clientWsConnected && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 text-amber-200 rounded-2xl flex items-start gap-3.5 animate-pulse shadow-glow">
          <AlertOctagon size={20} className="shrink-0 text-amber-500 mt-0.5" />
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-amber-400">Canlı Bağlantı Koptu (İstemci Çevrimdışı)</h4>
            <p className="text-[11px] leading-relaxed mt-1 text-text-dim">
              Tarayıcınız ile merkezi API sunucusu arasındaki canlı WebSocket bağlantısı şu an aktif değil. Fiyat yayınları, anlık emir takip bildirimleri ve yapay zeka ajan karar zincirleri akışı bağlantı tekrar kurulana kadar dondurulmuştur. Sistem arka planda otomatik bağlanmayı deniyor.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-red-500/10 border border-red-500/20 text-red-200 rounded-2xl flex items-start gap-3">
          <AlertTriangle size={16} className="shrink-0 mt-0.5 text-red-500" />
          <div>
            <h4 className="font-bold text-xs text-red-400">API Sunucu Bağlantı Hatası</h4>
            <p className="text-[11px] mt-0.5 text-text-dim">{error}. API Sunucusu veya WebSocket Hub servisinin ayakta olduğundan emin olun.</p>
          </div>
        </div>
      )}

      {/* Main Grid Card Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Client App Connection Status (New Error-Tracking integration) */}
        <div className="bg-bg-elev border border-line rounded-2xl p-4 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-dim flex items-center gap-1.5">
              {clientWsConnected ? <Wifi size={14} className="text-up" /> : <WifiOff size={14} className="text-down" />}
              Tarayıcı Bağlantısı
            </span>
            <span className={`inline-flex items-center px-1.5 py-0.5 text-[9px] font-bold uppercase rounded ${
              clientWsConnected ? "bg-green-500/20 text-up border border-green-500/40" : "bg-red-500/20 text-down border border-red-500/40 animate-pulse"
            }`}>
              {clientWsConnected ? "CONNECTED" : "DISCONNECTED"}
            </span>
          </div>
          <div className="mt-4">
            <div className={`text-2xl font-bold ${clientWsConnected ? "text-text" : "text-down text-opacity-80 animate-pulse"}`}>
              {clientWsConnected ? "Bağlantı Aktif" : "Kesinti Mevcut"}
            </div>
            <div className="text-xs text-text-dim mt-1">İstemci-sunucu canlı kanalı</div>
          </div>
          <div className="mt-4 pt-3 border-t border-line/60 grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-text-dim block">Kritik Hatalar</span>
              <span className={`font-semibold text-xs ${clientWsErrors.filter(e => e.type === "error").length > 0 ? "text-down" : "text-text"}`}>
                {clientWsErrors.filter(e => e.type === "error").length} Hata
              </span>
            </div>
            <div>
              <span className="text-text-dim block">Kopma Sıklığı</span>
              <span className="font-semibold text-text text-xs">
                {clientWsErrors.filter(e => e.type === "close").length} Defa
              </span>
            </div>
          </div>
        </div>

        {/* Hub Stats */}
        <div className="bg-bg-elev border border-line rounded-2xl p-4 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-dim flex items-center gap-1.5">
              <Database size={14} className="text-blue-500" />
              Merkezi WS Hub Ünitesi
            </span>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-up opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-up"></span>
            </span>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-text">/ws</div>
            <div className="text-xs text-text-dim mt-1">İstemci bağlantı portali</div>
          </div>
          <div className="mt-4 pt-3 border-t border-line/60 grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-text-dim block">Durum</span>
              <span className="font-semibold text-up text-xs">Aktif Akış</span>
            </div>
            <div>
              <span className="text-text-dim block">API Protokolü</span>
              <span className="font-semibold text-text text-xs">Express + WS</span>
            </div>
          </div>
        </div>

        {/* Live Clients */}
        <div className="bg-bg-elev border border-line rounded-2xl p-4 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-dim flex items-center gap-1.5">
              <Users size={14} className="text-teal-500" />
              Aktif Arayüz Bağlantıları
            </span>
            <span className="text-[10px] px-1.5 py-0.5 bg-bg rounded-lg border border-line font-medium text-text-dim">
              Live
            </span>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-text flex items-baseline gap-1.5">
              {data ? data.clientCount : "—"}
              <span className="text-xs font-normal text-text-dim">istemci (sekme)</span>
            </div>
            <div className="text-xs text-text-dim mt-1">Sistemden anlık veri alan tarayıcılar</div>
          </div>
          <div className="mt-4 pt-3 border-t border-line/60 grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-text-dim block">Trafik Yönü</span>
              <span className="font-semibold text-text text-xs">Unidirectional Rx</span>
            </div>
            <div>
              <span className="text-text-dim block">Yük Durumu</span>
              <span className="font-semibold text-up text-xs">Düşük Gecikme</span>
            </div>
          </div>
        </div>

        {/* Server Uptime */}
        <div className="bg-bg-elev border border-line rounded-2xl p-4 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-dim flex items-center gap-1.5">
              <Clock size={14} className="text-amber-500" />
              Sunucu Çalışma Süresi
            </span>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-text">
              {data ? getUptimeString(data.uptimeMs) : "—"}
            </div>
            <div className="text-xs text-text-dim mt-1">Yönetim servisi ayakta kalma süresi</div>
          </div>
          <div className="mt-4 pt-3 border-t border-line/60 grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-text-dim block">Karakter</span>
              <span className="font-semibold text-text text-xs">Single-Process</span>
            </div>
            <div>
              <span className="text-text-dim block">Son Senkron</span>
              <span className="font-semibold text-text text-xs font-mono">
                {data ? new Date(data.lastUpdate).toLocaleTimeString() : "—"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* NEW: Error Tracking & Lifecycle Action Log Area */}
      <div className="bg-bg-elev border border-line rounded-3xl p-5 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-line pb-4">
          <div className="space-y-1">
            <h3 className="font-bold text-sm text-text flex items-center gap-2">
              <Terminal size={15} className="text-purple-500" />
              İstemci Canlı Bağlantı Günlükleri &amp; Hata Takipçisi
            </h3>
            <p className="text-[11px] text-text-dim">
              Tarayıcı tarafından toplanan donanım, WebSocket el sıkışması, canlandırma (heartbeat) ve kopma kayıtları
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] uppercase font-bold text-text-dim mr-2 select-none">Filtrele:</span>
            {(["all", "error", "close", "connect"] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setLogFilter(filter)}
                className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg border transition ${
                  logFilter === filter 
                    ? "bg-text text-bg border-text" 
                    : "bg-bg-soft text-text-dim border-line hover:text-text hover:bg-bg-elev"
                }`}
              >
                {filter === "all" && "HEPSİ"}
                {filter === "error" && "KRİTİK HATA"}
                {filter === "close" && "KOPMA"}
                {filter === "connect" && "BAĞLANMA LİSTESİ"}
              </button>
            ))}
            <button
              onClick={clearClientWsErrors}
              disabled={clientWsErrors.length === 0}
              className="ml-2 p-1.5 rounded-lg border border-line text-text-dim hover:text-down hover:bg-red-500/10 transition disabled:opacity-30"
              title="Hata Günlüklerini Temizle"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-bg-soft border border-dashed border-line">
            <span className="block text-xs font-medium text-text-dim">
              Listelenecek herhangi bir WebSocket olayı ya da kayıt kaydı bulunmuyor.
            </span>
          </div>
        ) : (
          <div className="bg-bg font-mono text-[11px] leading-relaxed rounded-2xl border border-line max-h-72 overflow-y-auto divide-y divide-line/30">
            {filteredLogs.map((log) => (
              <div key={log.id} className="p-3 flex items-start gap-3 hover:bg-bg-soft/50 transition">
                <span className="text-text-dim select-none shrink-0 font-semibold">
                  [{new Date(log.ts).toLocaleTimeString()}]
                </span>
                
                <span className={`px-1.5 py-0.2 rounded font-bold uppercase shrink-0 text-[9px] border ${
                  log.type === "error" 
                    ? "bg-red-500/10 text-down border-red-500/20" 
                    : log.type === "close" 
                    ? "bg-amber-500/10 text-amber-500 border-amber-500/20" 
                    : "bg-green-500/10 text-up border-green-500/20"
                }`}>
                  {log.type === "error" && "HATA"}
                  {log.type === "close" && "KOPMA"}
                  {log.type === "connect" && "BAĞLANDI"}
                </span>

                <span className="text-text flex-grow select-text break-all">
                  {log.message}
                </span>

                <span className="text-[10px] text-text-dim font-sans">
                  {new Date(log.ts).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upstream & Subscriptions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Upstream Source Block */}
        <div className="bg-bg-elev border border-line rounded-3xl p-4 shadow-card space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <h3 className="font-bold text-sm text-text">OKX Canlık Akış Bağlantısı</h3>
              <p className="text-[10px] text-text-dim mt-0.5">Global ana veri kaynağı (public feed)</p>
            </div>
            {data && data.okxConnected ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-up bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                <CheckCircle2 size={12} />
                Aktif ve Bağlı
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-down bg-red-50 px-2 py-0.5 rounded-full border border-red-200 animate-pulse">
                <AlertTriangle size={12} />
                Çevrimdışı / Reconnecting
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pb-2 text-[11px]">
            <div className="bg-bg-soft rounded-xl p-2.5 border border-line">
              <span className="text-text-dim block border-orange-500 font-semibold mb-0.5">Akış URI</span>
              <span className="font-semibold text-text select-all block break-all font-mono text-[10px]">
                wss://ws.okx.com:8443/ws/v5/public
              </span>
            </div>
            <div className="bg-bg-soft rounded-xl p-2.5 border border-line">
              <span className="text-text-dim block font-semibold mb-0.5">Aktif Abonelik Tipi</span>
              <span className="font-semibold text-text text-xs block">
                tickers, books5 (Derinlik)
              </span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] font-bold text-text-dim mb-1.5 px-1">
              <span>Aktif İşlem Çiftleri ({data ? data.okxSubscriptions.length / 2 : 0} Çift)</span>
              <span>Kanal Türü</span>
            </div>
            <div className="bg-bg-soft border border-line rounded-2xl max-h-56 overflow-y-auto divide-y divide-line/40">
              {data && data.okxSubscriptions.map((sub, idx) => (
                <div key={idx} className="flex justify-between items-center p-2 text-xs hover:bg-bg/40 transition">
                  <span className="font-mono font-medium text-text flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                    {sub.instId}
                  </span>
                  <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md ${
                    sub.channel === "tickers" 
                      ? "bg-purple-50 text-purple-700 border border-purple-100" 
                      : "bg-teal-50 text-teal-700 border border-teal-100"
                  }`}>
                    {sub.channel}
                  </span>
                </div>
              ))}
              {(!data || data.okxSubscriptions.length === 0) && (
                <div className="p-8 text-center text-xs text-text-dim">
                  Aktif abonelik kanalı bulunmamaktadır. OKX Upstream çevrimdışı.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Automated & Simulated Feeds (Binance, Bybit) */}
        <div className="bg-bg-elev border border-line rounded-3xl p-4 shadow-card space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <h3 className="font-bold text-sm text-text">Binance / Bybit Simülasyon Yayını</h3>
              <p className="text-[10px] text-text-dim mt-0.5">Binance odaklı paper trade için optimize edilmiş akışlar</p>
            </div>
            <span className="flex items-center gap-1 text-xs font-semibold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
              <ShieldCheck size={12} />
              Otomasyon Hazır
            </span>
          </div>

          <div className="p-3 bg-bg-soft border border-line rounded-2xl flex items-start gap-2.5 text-xs text-text-dim">
            <Info size={15} className="text-indigo-500 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Binance Entegrasyon Notu:</strong> Sistem Binance üzerinden trade yaparken API anahtarlarınızın doğrulanması bittikten sonra borsa CCXT Pro websocket bağlantısına otomatik geçer. API key eksik olduğunda sistem duyarsız kalmaz, paper modda anlık fiyat takibini bu yayın üzerinden sürdürür.
            </p>
          </div>

          <div>
            <div className="flex justify-between text-[11px] font-bold text-text-dim mb-1.5 px-1">
              <span>Borsa / Sembol</span>
              <span>Simüle Edilen Kanallar</span>
            </div>
            <div className="bg-bg-soft border border-line rounded-2xl max-h-56 overflow-y-auto divide-y divide-line/40">
              {data && data.simulatedFeeds.map((feed, idx) => (
                <div key={idx} className="flex justify-between items-center p-2 text-xs hover:bg-bg/40 transition">
                  <div className="flex items-center gap-2">
                    <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                      feed.ex === "binance" 
                        ? "bg-amber-100 text-amber-800 border border-amber-200" 
                        : "bg-blue-100 text-blue-800 border border-blue-200"
                    }`}>
                      {feed.ex}
                    </span>
                    <span className="font-mono font-semibold text-text">{feed.sym}</span>
                  </div>
                  <div className="flex gap-1">
                    {feed.channels.map((chan, sIdx) => (
                      <span key={sIdx} className="text-[9px] font-mono bg-bg text-text-dim px-1.5 py-0.2 rounded border border-line">
                        {chan}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {(!data || data.simulatedFeeds.length === 0) && (
                <div className="p-8 text-center text-xs text-text-dim">
                  Simülasyon akışları kapalı.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
