import { Router } from "express";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import { db } from "@workspace/db";
import { strategiesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();
router.use(requireAuth);

function uid() { return Math.random().toString(36).slice(2, 11); }

const fallback = [
  { id:"1", name:"BTC Scalper", kind:"scalping", enabled:1, allocation:20, provider:"anthropic", model:"claude-3-5-sonnet-20241022", exchangeId:"3", paramsJson:JSON.stringify({timeframe:"1m",stop_loss_pct:1.5,take_profit_pct:3,risk_per_trade_pct:1,max_positions:3}), code:"" },
  { id:"2", name:"ETH Momentum", kind:"momentum", enabled:1, allocation:15, provider:"google", model:"gemini-2.5-pro", exchangeId:"2", paramsJson:JSON.stringify({timeframe:"15m",stop_loss_pct:2,take_profit_pct:5,risk_per_trade_pct:0.8,lookback:20}), code:"" },
];

export let strategiesCache = [...fallback];

export async function syncStrategiesFromDb() {
  try {
    const rows = await db.select().from(strategiesTable);
    if (rows && rows.length > 0) {
      strategiesCache = rows.map(r => ({
        id: r.id,
        name: r.name,
        kind: r.kind,
        enabled: r.enabled ?? 0,
        allocation: r.allocation ?? 0,
        provider: r.provider ?? "google",
        model: r.model ?? "gemini-2.5-pro",
        exchangeId: r.exchangeId ?? "1",
        paramsJson: r.paramsJson ?? "{}",
        code: r.code ?? "",
      }));
    }
  } catch {
    // Fallback to initial seeds
  }
}

function toApi(s: { id: string; name: string; kind: string; enabled: number; allocation: number; provider: string; model: string; exchangeId: string; paramsJson: string; code: string | null }) {
  return { ...s, code: s.code ?? "", params: JSON.parse(s.paramsJson ?? "{}"), enabled: Boolean(s.enabled), exchange_id: s.exchangeId };
}

router.get("/", async (_req, res) => {
  res.json(strategiesCache.map(toApi));
});

router.post("/", requireAdmin, async (req, res) => {
  const { name, kind, enabled, allocation, provider, model, exchange_id, params, code } = req.body;
  try {
    const row = {
      id: uid(),
      name: String(name || "Yeni Strateji"),
      kind: String(kind || "scalping"),
      enabled: enabled ? 1 : 0,
      allocation: Number(allocation ?? 10),
      provider: String(provider || "google"),
      model: String(model || "gemini-2.5-pro"),
      exchangeId: String(exchange_id || "1"),
      paramsJson: JSON.stringify(params ?? {}),
      code: code ?? "",
    };
    
    strategiesCache.push(row);

    // Run async database insert
    db.insert(strategiesTable).values({
      id: row.id,
      name: row.name,
      kind: row.kind,
      enabled: row.enabled,
      allocation: row.allocation,
      provider: row.provider,
      model: row.model,
      exchangeId: row.exchangeId,
      paramsJson: row.paramsJson,
      code: row.code,
    }).catch(() => {});

    res.status(201).json(toApi(row));
  } catch (err) { res.status(400).json({ error: String(err) }); }
});

router.patch("/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const { name, kind, enabled, allocation, provider, model, exchange_id, params, code } = req.body;
  try {
    const idx = strategiesCache.findIndex(s => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Strateji bulunamadı" });
      return;
    }

    const original = strategiesCache[idx];
    if (name !== undefined)        original.name       = name;
    if (kind !== undefined)        original.kind       = kind;
    if (enabled !== undefined)     original.enabled    = enabled ? 1 : 0;
    if (allocation !== undefined)  original.allocation = allocation;
    if (provider !== undefined)    original.provider   = provider;
    if (model !== undefined)       original.model      = model;
    if (exchange_id !== undefined) original.exchangeId = exchange_id;
    if (params !== undefined)      original.paramsJson = JSON.stringify(params);
    if (code !== undefined)        original.code       = code;

    // Run async update
    db.update(strategiesTable).set({
      name: original.name,
      kind: original.kind,
      enabled: original.enabled,
      allocation: original.allocation,
      provider: original.provider,
      model: original.model,
      exchangeId: original.exchangeId,
      paramsJson: original.paramsJson,
      code: original.code,
      updatedAt: new Date(),
    }).where(eq(strategiesTable.id, id)).catch(() => {});

    res.json(toApi(original));
  } catch (err) { res.status(400).json({ error: String(err) }); }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  try {
    strategiesCache = strategiesCache.filter(s => s.id !== id);
    db.delete(strategiesTable).where(eq(strategiesTable.id, id)).catch(() => {});
    res.json({ ok: true });
  } catch (err) { res.status(400).json({ error: String(err) }); }
});

export default router;
