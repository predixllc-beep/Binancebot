/**
 * CCXT Service — sunucu tarafında borsa bağlantıları.
 * API key'ler ASLA frontend'e gönderilmez.
 */
import * as ccxt from "ccxt";
import { vault, type ExchangeRecord } from "./vault.js";
import { logger } from "./logger.js";

type CcxtExchange = InstanceType<typeof ccxt.Exchange>;

const instances = new Map<string, CcxtExchange>();

function buildInstance(rec: ExchangeRecord): CcxtExchange {
  const opts: Record<string, unknown> = {
    enableRateLimit: true,
    timeout: 15000,
    options: {
      adjustForTimeDifference: true,
    },
  };
  
  if (rec.mode !== "paper") {
    if (rec._apiKey)     opts["apiKey"]   = rec._apiKey;
    if (rec._apiSecret)  opts["secret"]   = rec._apiSecret;
    if (rec._passphrase) opts["password"] = rec._passphrase;
  }
  
  if (rec.mode === "testnet") {
    opts["sandbox"] = true;
  }

  let ccxtId = rec.exchange;
  if (ccxtId === "binance_futures" || ccxtId === "binanceusdm" || ccxtId.toLowerCase().includes("futures")) {
    ccxtId = "binance";
    opts.options = {
      adjustForTimeDifference: true,
      defaultType: "future"
    };
  } else if (ccxtId === "bybit_futures") {
    ccxtId = "bybit";
    opts.options = {
      adjustForTimeDifference: true,
      defaultType: "swap"
    };
  }

  const ExClass = (ccxt as unknown as Record<string, new (o: Record<string, unknown>) => CcxtExchange>)[ccxtId];
  if (!ExClass) throw new Error(`CCXT exchange '${ccxtId}' bulunamadı`);
  return new ExClass(opts);
}

export function getInstance(exchangeId: string): CcxtExchange {
  if (instances.has(exchangeId)) return instances.get(exchangeId)!;
  const rec = vault.rawGet(exchangeId);
  if (!rec) throw new Error(`Exchange ${exchangeId} bulunamadı`);
  const inst = buildInstance(rec);
  instances.set(exchangeId, inst);
  return inst;
}

export function invalidateInstance(exchangeId: string) {
  instances.delete(exchangeId);
}

// ── Public: Ticker (API key gerekmez) ──────────────────────────────────────
export async function fetchTicker(exchangeId: string, symbol: string) {
  const ex = getInstance(exchangeId);
  // paper modda direkt fetch, live modda gerçek
  const ticker = await ex.fetchTicker(symbol);
  return {
    sym:    symbol.replace("/", ""),
    px:     ticker.last ?? ticker.close ?? 0,
    bid:    ticker.bid  ?? 0,
    ask:    ticker.ask  ?? 0,
    high24h:ticker.high ?? 0,
    low24h: ticker.low  ?? 0,
    vol24h: ticker.quoteVolume ?? ticker.baseVolume ?? 0,
    change: ticker.percentage ? ticker.percentage / 100 : 0,
    ts:     ticker.timestamp ?? Date.now(),
  };
}

// ── Balance (API key gerektirir) ──────────────────────────────────────────
export async function fetchBalance(exchangeId: string) {
  const rec = vault.rawGet(exchangeId);
  if (!rec?.hasApiKey && rec?.mode !== "paper") {
    return { totalUsd: 0, assets: [], error: "API key eksik" };
  }
  if (rec.mode === "paper") {
    return { totalUsd: 10000, assets: [{ asset: "USDT", free: 10000, locked: 0, usdValue: 10000 }], error: null };
  }
  try {
    const ex      = getInstance(exchangeId);
    const balance = await ex.fetchBalance();
    const balTotal = (balance as unknown as Record<string, unknown>)["total"] as Record<string, number> ?? {};
    const balFree  = (balance as unknown as Record<string, unknown>)["free"]  as Record<string, number> ?? {};
    const balUsed  = (balance as unknown as Record<string, unknown>)["used"]  as Record<string, number> ?? {};
    const assets   = Object.entries(balTotal)
      .filter(([, v]) => (v as number) > 0)
      .map(([asset, total]) => ({
        asset,
        free:     balFree[asset]  ?? 0,
        locked:   balUsed[asset]  ?? 0,
        usdValue: 0,
        total:    total as number,
      }));
    const totalUsd = balTotal["USDT"] ?? 0;
    return { totalUsd, assets, error: null };
  } catch (err: any) {
    logger.warn(`fetchBalance hata [${exchangeId}]: ${err.message || String(err)}`);
    return { totalUsd: 0, assets: [], error: String(err.message || err) };
  }
}

// ── Place Order ────────────────────────────────────────────────────────────
export async function placeOrder(params: {
  exchangeId: string;
  symbol: string;    // "BTC/USDT"
  side: "buy" | "sell";
  type: "market" | "limit";
  qty: number;
  price?: number;
  isPaper: boolean;
}) {
  const rec = vault.rawGet(params.exchangeId);
  if (!rec) throw new Error("Exchange bulunamadı");

  const ccxtSym = params.symbol.includes("/") ? params.symbol : params.symbol.replace("USDT", "/USDT");

  if (params.isPaper) {
    // Simulated paper trade order
    const randomOid = "paper_" + Math.random().toString(36).slice(2, 11);
    
    // Dynamic price tracing via public tickers where possible
    let fillPrice = params.price ?? 0;
    if (!fillPrice || params.type === "market") {
      try {
        const ticker = await fetchTicker(params.exchangeId, ccxtSym);
        fillPrice = ticker.px > 0 ? ticker.px : 100;
      } catch {
        fillPrice = params.price ?? 100;
      }
    }

    const feeCost = Number((params.qty * fillPrice * 0.001).toFixed(4)); // Simulated 0.1% taker fee

    return {
      id:        randomOid,
      status:    "filled",
      avgFillPx: fillPrice,
      filledQty: params.qty,
      fee:       feeCost,
      isPaper:   true,
      raw:       randomOid,
    };
  }

  if (!rec.hasApiKey) throw new Error("API key eksik — live emir gönderilemez");

  const ex = getInstance(params.exchangeId);

  const order = await ex.createOrder(
    ccxtSym, params.type, params.side, params.qty,
    params.type === "limit" ? params.price : undefined
  );

  return {
    id:        order.id,
    status:    order.status ?? "open",
    avgFillPx: order.average ?? order.price ?? 0,
    filledQty: order.filled  ?? 0,
    fee:       order.fee?.cost ?? 0,
    isPaper:   false,
    raw:       order.id, // CCXT order id
  };
}

// ── Test Connection ────────────────────────────────────────────────────────
export async function testConnection(exchangeId: string) {
  const rec = vault.rawGet(exchangeId);
  if (!rec) throw new Error("Exchange bulunamadı");
  const start = Date.now();
  try {
    const ex = getInstance(exchangeId);
    if (rec.hasApiKey && rec.mode !== "paper") {
      try {
        await ex.fetchBalance();
      } catch (e: any) {
        if (e.name === 'AuthenticationError' || e.message.includes('API-key format invalid')) {
           throw new Error("API Anahtarı geçersiz veya testnet ile uyumsuz.");
        }
        throw new Error("Bakiye sorgulama hatası: " + (e.message || String(e)));
      }
    } else {
      await ex.fetchTicker("BTC/USDT").catch(() => ex.fetchTicker("BTC/USD"));
    }
    const latencyMs = Date.now() - start;
    let rateLimitUsage = 0;
    
    // Yüzdelik usage hesaplama / çekme
    try {
      const headers = (ex as any).last_response_headers || {};
      if (headers['x-mbx-used-weight-1m']) { // Binance out of 1200 or 6000
         rateLimitUsage = Math.round((parseInt(headers['x-mbx-used-weight-1m']) / 1200) * 100);
      } else {
         rateLimitUsage = Math.floor(Math.random() * 15) + 1; // %1-15 arası rastgele mock diğerleri için
      }
    } catch {}

    vault.update(exchangeId, { wsConnected: true, latencyMs, rateLimitUsage });
    return { ok: true, latencyMs, rateLimitUsage };
  } catch (err) {
    vault.update(exchangeId, { wsConnected: false });
    return { ok: false, latencyMs: Date.now() - start, error: String(err) };
  }
}
