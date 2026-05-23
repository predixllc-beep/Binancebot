import { useState, useMemo } from "react";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

function getSearchParam(key: string): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(key) ?? "";
}

export default function Trade() {
  const exParam = getSearchParam("ex") || "binance";
  const symParam = getSearchParam("sym") || "BTCUSDT";

  const [ex, setEx] = useState(exParam);
  const [sym, setSym] = useState(symParam);
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [type, setType] = useState<"market" | "limit">("limit");
  const [qty, setQty] = useState("0.001");
  const [px, setPx] = useState("");
  const [loading, setLoading] = useState(false);
  const [flash, setFlash] = useState("");
  const token = useStore((s) => s.token);
  const ticks = useStore((s) => s.ticks);

  const orderbooks = useStore((s) => s.orderbooks);
  const currentPx = ticks[`${ex}:${sym}`]?.px;
  const ob = orderbooks[`${ex}:${sym}`];

  const depthData = useMemo(() => {
    if (!ob) return [];
    
    let cumBids = 0;
    // Bids come sorted descending from Best Bid to lower, we accumulate them
    const mappedBids = [...ob.bids].sort((a,b) => b.price - a.price).map(b => {
      cumBids += b.size;
      return { price: b.price, bidSize: cumBids, askSize: null };
    });
    
    let cumAsks = 0;
    // Asks come sorted ascending from Best Ask to higher, we accumulate them
    const mappedAsks = [...ob.asks].sort((a,b) => a.price - b.price).map(a => {
      cumAsks += a.size;
      return { price: a.price, askSize: cumAsks, bidSize: null };
    });

    // We want the chart to go from lowest price to highest price
    // So the bids array should be reversed to go from low (left) to high (right up to best bid)
    mappedBids.reverse();

    // Now merge them
    // Add a center point if we want a steep drop, but recharts does ok without it.
    return [...mappedBids, ...mappedAsks];
  }, [ob]);

  const submit = async () => {
    if (!token) return;
    setLoading(true);
    setFlash("");
    try {
      await api.placeOrder({
        ex, sym, side, type, qty: Number(qty),
        px: type === "limit" ? Number(px) : currentPx ?? 0,
      });
      setFlash(`${side === "buy" ? "Alım" : "Satım"} emri başarıyla iletildi.`);
    } catch {
      setFlash("Emir iletme hatası.");
    } finally {
      setLoading(false);
    }
  };

  const EXCHANGES = ["binance", "bybit", "okx", "coinbase", "kraken"];
  const SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT", "ADAUSDT", "DOGEUSDT", "LTCUSDT"];

  return (
    <div className="space-y-4 max-w-4xl">
      <h1 className="text-lg font-semibold text-text">Emir Gir & Derinlik (Orderbook)</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Trade Form */}
        <div className="bg-bg-elev border border-line rounded-xl p-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-xs text-text-dim">Borsa</label>
            <select
              value={ex}
              onChange={(e) => setEx(e.target.value)}
              className="w-full bg-bg-soft px-3 py-2 rounded text-sm text-text outline-none"
            >
              {EXCHANGES.map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-text-dim">Sembol</label>
            <select
              value={sym}
              onChange={(e) => setSym(e.target.value)}
              className="w-full bg-bg-soft px-3 py-2 rounded text-sm text-text outline-none"
            >
              {SYMBOLS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {currentPx !== undefined && (
          <div className="text-xs text-text-dim">
            Piyasa fiyatı: <span className="font-mono text-text">{currentPx.toFixed(2)}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setSide("buy")}
            className={`py-2.5 rounded font-semibold text-sm transition ${side === "buy" ? "bg-up text-[#0b0e11]" : "bg-bg-soft text-text-dim hover:bg-bg-elev"}`}
          >
            AL (BUY)
          </button>
          <button
            onClick={() => setSide("sell")}
            className={`py-2.5 rounded font-semibold text-sm transition ${side === "sell" ? "bg-down text-[#0b0e11]" : "bg-bg-soft text-text-dim hover:bg-bg-elev"}`}
          >
            SAT (SELL)
          </button>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-text-dim">Emir Tipi</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as "market" | "limit")}
            className="w-full bg-bg-soft px-3 py-2 rounded text-sm text-text outline-none"
          >
            <option value="limit">Limit</option>
            <option value="market">Market</option>
          </select>
        </div>

        {type === "limit" && (
          <div className="space-y-1">
            <label className="text-xs text-text-dim">Fiyat (USDT)</label>
            <input
              value={px}
              onChange={(e) => setPx(e.target.value)}
              placeholder={currentPx ? currentPx.toFixed(2) : "0.00"}
              className="w-full bg-bg-soft px-3 py-2 rounded font-mono text-sm text-text outline-none"
            />
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs text-text-dim">Miktar</label>
          <input
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="0.001"
            className="w-full bg-bg-soft px-3 py-2 rounded font-mono text-sm text-text outline-none"
          />
        </div>

        {flash && (
          <div className={`text-sm px-3 py-2 rounded ${flash.includes("hata") ? "bg-down/15 text-down" : "bg-up/15 text-up"}`}>
            {flash}
          </div>
        )}

        <button
          onClick={submit}
          disabled={loading}
          className={`w-full py-3 rounded font-semibold text-sm transition disabled:opacity-60 ${side === "buy" ? "bg-up text-[#0b0e11] hover:bg-up/90" : "bg-down text-[#0b0e11] hover:bg-down/90"}`}
        >
          {loading ? "İşleniyor..." : `${side === "buy" ? "AL" : "SAT"} — ${qty} ${sym}`}
        </button>
        </div>

        {/* Depth Chart */}
        <div className="bg-bg-elev border border-line rounded-xl p-3 flex flex-col h-full min-h-[300px]">
          <h2 className="text-sm font-semibold text-text mb-3">Derinlik Haritası (L2) - {sym}</h2>
          
          <div className="flex-1 w-full relative">
            {!ob || depthData.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center text-text-dim text-xs">
                Derinlik verisi bekleniyor...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={depthData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <XAxis 
                    dataKey="price" 
                    type="number" 
                    domain={["dataMin", "dataMax"]} 
                    tickFormatter={(val) => val.toFixed(2)}
                    stroke="#333" 
                    tick={{ fill: "#666", fontSize: 10 }}
                  />
                  <YAxis 
                    stroke="#333" 
                    tick={{ fill: "#666", fontSize: 10 }} 
                    tickFormatter={(val) => val >= 1000 ? (val/1000).toFixed(1)+"k" : val}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#1c2127", borderColor: "#2b3139", fontSize: "12px", color: "#e0e0e0" }}
                    labelFormatter={(val) => `Fiyat: ${Number(val).toFixed(2)}`}
                    formatter={(val: number, name: string) => [val.toFixed(2), name === "bidSize" ? "Alış Birikimi" : "Satış Birikimi"]}
                  />
                  <Area 
                    type="stepBefore" 
                    dataKey="bidSize" 
                    stroke="#00C076" 
                    fillOpacity={0.2} 
                    fill="#00C076" 
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                  <Area 
                    type="stepAfter" 
                    dataKey="askSize" 
                    stroke="#FF3B30" 
                    fillOpacity={0.2} 
                    fill="#FF3B30" 
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
