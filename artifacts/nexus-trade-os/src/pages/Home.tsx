import { useEffect, useState, useMemo } from "react";
import { useStore } from "@/lib/store";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import {
  TrendingUp, TrendingDown, Activity, Zap,
  ArrowUpRight, ArrowDownRight, Clock, ShieldCheck, List, Sparkles, Sliders
} from "lucide-react";

const WATCHLIST = [
  { key: "binance_futures:BTCUSDT",    label: "BTC/USDT"  },
  { key: "binance_futures:ETHUSDT",    label: "ETH/USDT"  },
  { key: "binance_futures:SOLUSDT",    label: "SOL/USDT"  },
  { key: "binance_futures:BNBUSDT",    label: "BNB/USDT" },
  { key: "binance_futures:XRPUSDT",    label: "XRP/USDT" },
  { key: "binance_futures:LINKUSDT",   label: "LINK/USDT" },
  { key: "binance_futures:AVAXUSDT",   label: "AVAX/USDT" },
  { key: "binance_futures:DOGEUSDT",   label: "DOGE/USDT" },
];

const EX_COLORS: Record<string, string> = {
  okx: "bg-blue-600", binance: "bg-amber-500", bybit: "bg-purple-600",
};

export default function Home() {
  const { pnl, signals, ticks, positions, orders,
          exchangeBalances, setExchangeBalances, token } = useStore();
  const [, navigate] = useLocation();

  const [activeTab, setActiveTab] = useState<"watchlist" | "signals" | "positions">("watchlist");

  useEffect(() => {
    if (!token || (exchangeBalances && exchangeBalances.length > 0)) return;
    api.getExchangeBalances()
      .then((b) => {
        if (Array.isArray(b)) setExchangeBalances(b);
        else setExchangeBalances([]);
      })
      .catch(() => setExchangeBalances([]));
  }, [token]);

  const topSignals    = useMemo(() => signals.filter((s) => s.strength >= 0.85).slice(0, 3), [signals]);
  const recentSignals = useMemo(() => signals.slice(0, 15), [signals]);
  const activePositions = Object.entries(positions);
  const recentOrders    = orders.slice(0, 6);

  const totalBalance = exchangeBalances.reduce((a, b) => a + b.totalUsd, 0);
  const equity       = pnl?.equity ?? 0;
  const realized     = pnl?.realized ?? 0;
  const unrealized   = pnl?.unrealized ?? 0;

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-text">Dashboard</h1>
          <p className="text-xs text-text-dim">Nexus Futures OS · Canlı İşlem Masası</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-up font-semibold bg-green-500/10 px-2 py-0.5 rounded-full border border-green-500/10">
          <span className="w-1.5 h-1.5 rounded-full bg-up animate-pulse" /> Canlı Feed
        </span>
      </div>

      {/* ── Equity + Bakiye Kartı ── */}
      <div className="bg-bg-elev border border-line rounded-2xl p-4 shadow-card">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="text-xs text-text-dim mb-1">Mevcut Toplam Varlık (Equity)</div>
            <div className="text-2xl font-bold font-mono text-text">${equity.toFixed(2)}</div>
            <div className="flex items-center gap-3 mt-1.5 text-xs flex-wrap">
              <span className={`flex items-center gap-1 ${realized >= 0 ? "text-up" : "text-down"}`}>
                {realized >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                {realized >= 0 ? "+" : ""}${realized.toFixed(2)} gerçekleşen
              </span>
              <span className={`flex items-center gap-1 ${unrealized >= 0 ? "text-up" : "text-down"}`}>
                {unrealized >= 0 ? "+" : ""}${unrealized.toFixed(2)} açık PnL
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-text-dim mb-0.5">Toplam Borsa Bakiyeleri</div>
            <div className="text-lg font-bold font-mono text-text">
              ${totalBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <button onClick={() => navigate("/pnl")} className="text-xs text-accent font-semibold hover:underline mt-0.5 inline-block">Detaylı P&L Analizi →</button>
          </div>
        </div>

        {/* Equity progress */}
        <div className="mt-3.5 h-1.5 bg-bg-soft rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-accent to-up rounded-full transition-all"
            style={{ width: `${Math.min(100, (equity / Math.max(totalBalance, 1)) * 100)}%` }} />
        </div>

        {/* Per-exchange balances */}
        {exchangeBalances && exchangeBalances.length > 0 ? (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {exchangeBalances.map((b) => (
              <div key={b.exchangeId}
                className="shrink-0 flex items-center gap-2 bg-bg-soft/75 rounded-xl px-2.5 py-1 text-xs border border-line cursor-pointer hover:bg-line transition"
                onClick={() => navigate("/pnl")}>
                <div className={`w-4.5 h-4.5 rounded-md grid place-items-center text-[8px] font-bold text-white uppercase ${EX_COLORS[b.exchange] ?? "bg-text-dim"}`}>
                  {b.exchange.slice(0, 2)}
                </div>
                <div>
                  <div className="text-[9px] text-text-dim capitalize">{b.exchange}/{b.label}</div>
                  {b.error ? (
                    <div className="text-[9px] text-red-500 font-medium truncate max-w-[80px]" title={b.error}>Erişim Hatası</div>
                  ) : (
                    <div className="text-[11px] font-mono font-bold text-text">${b.totalUsd.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-2 text-[10px] text-text-dim bg-bg-soft/50 rounded-xl p-2 flex items-center gap-2">
            <Sliders size={11} /> Borsa hesabınız bağlandığında ayrıntılı bakiyeler burada listelenir.
          </div>
        )}
      </div>

      {/* ── Üst Sıra Önemli Sinyaller (MiroFish Pro) ── */}
      {topSignals && topSignals.length > 0 && (
        <div className="bg-amber-500/5 border border-amber-500/15 rounded-2xl p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <Zap size={13} className="text-amber-500 animate-pulse" />
            <span className="text-xs font-bold text-amber-500">MiroFish Sıcak Sinyaller (Kritik Bölge)</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {topSignals.map((s) => (
              <div key={s.id} onClick={() => navigate(`/trade?ex=${s.ex}&sym=${s.sym}`)}
                className="flex items-center justify-between bg-bg-elev rounded-xl px-3 py-2 cursor-pointer hover:shadow-sm transition border border-line">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${s.side === "buy" ? "bg-green-500/10 text-up" : "bg-red-500/10 text-down"}`}>
                    {s.side === "buy" ? "LONG" : "SHORT"}
                  </span>
                  <span className="font-mono text-sm font-semibold text-text">{s.sym}</span>
                  <span className="text-[10px] text-text-dim truncate hidden md:inline">{s.reason}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-accent">%{(s.strength * 100).toFixed(0)}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-bg-soft text-text-dim text-[9px]">{s.ex}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── MODÜLER TAB PANELİ (SADECE TEK EKRANDA HER ŞEY) ── */}
      <div className="bg-bg-elev border border-line rounded-2xl shadow-card overflow-hidden">
        {/* Tab Headers */}
        <div className="flex border-b border-line bg-bg-soft/50">
          <button
            onClick={() => setActiveTab("watchlist")}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition ${
              activeTab === "watchlist"
                ? "border-accent text-accent bg-bg-elev"
                : "border-transparent text-text-dim hover:text-text hover:bg-bg-soft/20"
            }`}
          >
            <List size={14} />
            Watchlist
          </button>
          <button
            onClick={() => setActiveTab("signals")}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition ${
              activeTab === "signals"
                ? "border-accent text-accent bg-bg-elev"
                : "border-transparent text-text-dim hover:text-text hover:bg-bg-soft/20"
            }`}
          >
            <Sparkles size={14} className="text-accent" />
            MiroFish Sinyalleri {signals.length > 0 && <span className="text-[9px] px-1.5 py-0.2 bg-accent text-white rounded-full">{signals.length}</span>}
          </button>
          <button
            onClick={() => setActiveTab("positions")}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition ${
              activeTab === "positions"
                ? "border-accent text-accent bg-bg-elev"
                : "border-transparent text-text-dim hover:text-text hover:bg-bg-soft/20"
            }`}
          >
            <ShieldCheck size={14} />
            Pozisyonlar & Emirler
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-1">
          {/* TAB 1: WATCHLIST */}
          {activeTab === "watchlist" && (
            <div className="divide-y divide-line">
              {WATCHLIST.map(({ key, label }) => {
                const tick = ticks[key];
                if (!tick) return null;
                const up  = (tick.change ?? 0) >= 0;
                const sig = signals.find((s) => key === `${s.ex}:${s.sym}`);
                return (
                  <div key={key} onClick={() => navigate(`/trade?ex=${key.split(":")[0]}&sym=${key.split(":")[1]}`)}
                    className="flex items-center justify-between px-3 py-2.5 hover:bg-bg-soft cursor-pointer transition rounded-xl">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-bg-soft border border-line grid place-items-center text-[10px] font-bold text-text-dim">
                        {label.slice(0, 2)}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-text">{label}</div>
                        <div className="text-[9px] text-text-dim uppercase">{key.split(":")[0]}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {sig && (
                        <span className={`text-[9.5px] px-1.5 py-0.5 rounded font-extrabold ${sig.side === "buy" ? "bg-green-500/10 text-up" : "bg-red-500/10 text-down"}`}>
                          {sig.side === "buy" ? "LONG" : "SHORT"}
                        </span>
                      )}
                      {tick.rsi !== undefined && (
                        <span className={`text-[9.5px] font-mono shrink-0 ${tick.rsi > 65 ? "text-down font-bold" : tick.rsi < 35 ? "text-up font-bold" : "text-text-dim"}`}>
                          RSI {tick.rsi.toFixed(0)}
                        </span>
                      )}
                      <div className="text-right shrink-0 min-w-16">
                        <div className="text-xs font-mono font-bold text-text">
                          {tick.px < 1 ? tick.px.toFixed(4) : tick.px.toFixed(2)}
                        </div>
                        <div className={`text-[9.5px] flex items-center gap-0.5 justify-end ${up ? "text-up" : "text-down"}`}>
                          {up ? <ArrowUpRight size={9} /> : <ArrowDownRight size={9} />}
                          {up ? "+" : ""}{((tick.change ?? 0) * 100).toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: MIROFISH SIGNALS */}
          {activeTab === "signals" && (
            <div className="divide-y divide-line max-h-96 overflow-auto">
              {(!recentSignals || recentSignals.length === 0) && (
                <div className="px-4 py-8 text-center text-text-dim text-xs flex flex-col items-center justify-center gap-2">
                  <Activity size={18} className="animate-pulse text-accent" />
                  Sinyal toplanıyor... Fiyat değişimi gerçekleştikçe MiroFish indikatörü borsa akışını analiz edip sinyal üretecektir.
                </div>
              )}
              {recentSignals.map((s) => (
                <div key={s.id} className="px-3 py-2 flex items-center justify-between hover:bg-bg-soft/40 transition rounded-xl">
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-text">{s.sym}</span>
                      <span className="text-[9px] font-medium text-text-dim uppercase bg-bg-soft px-1.5 py-0.2 rounded">{s.ex}</span>
                      {s.strength >= 0.85 && (
                        <span className="text-[8.5px] px-1 py-0.2 rounded bg-amber-500 text-white font-extrabold animate-pulse">KRİTİK</span>
                      )}
                    </div>
                    {s.reason && <div className="text-[10px] text-text-dim mt-0.5 line-clamp-1">{s.reason}</div>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-8 h-1 bg-bg-soft rounded-full overflow-hidden hidden sm:block">
                      <div className={`h-full rounded-full ${s.strength >= 0.85 ? "bg-amber-400" : s.side === "buy" ? "bg-up" : "bg-down"}`}
                        style={{ width: `${s.strength * 100}%` }} />
                    </div>
                    <span className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded ${s.side === "buy" ? "bg-green-500/15 text-up" : "bg-red-500/15 text-down"}`}>
                      {s.side === "buy" ? "LONG" : "SHORT"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: POSITIONS & ORDERS */}
          {activeTab === "positions" && (
            <div className="divide-y divide-line space-y-4 p-1">
              {/* Positions Panel */}
              <div>
                <div className="px-3 py-1.5 text-[10px] font-bold text-text-dim uppercase flex items-center justify-between">
                  <span>Açık Futures Pozisyonları</span>
                  <span>{activePositions?.length || 0} Pozisyon</span>
                </div>
                <div className="divide-y divide-line bg-gradient-to-b from-bg-soft/20 to-transparent rounded-xl border border-line overflow-hidden">
                  {(!activePositions || activePositions.length === 0) ? (
                    <div className="px-3 py-5 text-center text-text-dim text-xs">Aktif futures pozisyonu yok</div>
                  ) : (
                    activePositions.map(([key, pos]) => (
                      <div key={key} className="px-3 py-2 flex items-center justify-between hover:bg-bg-soft/30 transition">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-text">{pos.sym}</span>
                            <span className={`text-[9px] px-1 py-0.2 rounded font-extrabold ${pos.side === "long" ? "bg-green-500/10 text-up" : "bg-red-500/10 text-down"}`}>
                              {pos.side.toUpperCase()}
                            </span>
                          </div>
                          <div className="text-[10px] text-text-dim mt-0.5">{pos.qty} Miktar · Entry: ${pos.entry.toFixed(2)} · {pos.ex}</div>
                        </div>
                        <div className="text-right">
                          <div className={`text-xs font-mono font-bold ${pos.pnl >= 0 ? "text-up" : "text-down"}`}>
                            {pos.pnl >= 0 ? "+" : ""}${pos.pnl.toFixed(2)}
                          </div>
                          <div className="text-[10px] text-text-dim">Mark: ${pos.mark.toFixed(2)}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Orders Panel */}
              <div>
                <div className="px-3 py-1.5 text-[10px] font-bold text-text-dim uppercase flex items-center justify-between">
                  <span>Son Emirlerin Durumu</span>
                  <button onClick={() => navigate("/trade")} className="text-[10px] text-accent hover:underline">Tümünü Yönet →</button>
                </div>
                <div className="divide-y divide-line bg-gradient-to-b from-bg-soft/20 to-transparent rounded-xl border border-line overflow-hidden">
                  {(!recentOrders || recentOrders.length === 0) ? (
                    <div className="px-3 py-5 text-center text-text-dim text-xs">Yakın zamanda iletilmiş emir bulunamadı.</div>
                  ) : (
                    recentOrders.map((o) => (
                      <div key={o.id} className="px-3 py-2 flex items-center justify-between hover:bg-bg-soft/30 transition text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] font-extrabold px-1 py-0.2 rounded ${o.side === "buy" ? "bg-green-500/10 text-up" : "bg-red-500/10 text-down"}`}>
                            {o.side === "buy" ? "BUY" : "SELL"}
                          </span>
                          <span className="font-mono font-bold text-text">{o.sym}</span>
                          <span className="text-[10px] text-text-dim uppercase shrink-0">{o.ex} · {o.qty}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-xs font-semibold text-text">${o.px.toFixed(2)}</span>
                          <span className={`text-[9.5px] px-1.5 py-0.5 rounded font-bold uppercase ${o.status === "filled" ? "bg-green-500/10 text-up" : "bg-bg-soft text-text-dim"}`}>
                            {o.status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
