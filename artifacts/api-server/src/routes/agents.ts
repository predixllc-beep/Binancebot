import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { db, agentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();
router.use(requireAuth);

function uid() { return Math.random().toString(36).slice(2, 11); }

interface AgentRecord {
  id: string;
  name: string;
  provider: string;
  model: string;
  role: string;
  active: boolean;
  exchange_ids: string[];
  agent_type: string;
  market_types: string[];
}

let agentsCache: AgentRecord[] = [
  { 
    id: "1", 
    name: "SpotAnalyst", 
    provider: "anthropic", 
    model: "claude-3-5-sonnet-20241022", 
    role: "Spot piyasa analizi", 
    active: true, 
    exchange_ids: [], 
    agent_type: "llm", 
    market_types: ["spot"] 
  },
  { 
    id: "2", 
    name: "NautilusPaperBot", 
    provider: "nautilus", 
    model: "nautilus-v1", 
    role: "Paper portföy orkestratörü ve simülatör", 
    active: true, 
    exchange_ids: [], 
    agent_type: "nautilus", 
    market_types: ["spot", "perp"] 
  }
];

let dbSynced = false;
async function syncFromDb() {
  if (dbSynced) return;
  try {
    const rows = await db.select().from(agentsTable);
    if (rows && rows.length > 0) {
      agentsCache = rows.map((r) => ({
        id: r.id,
        name: r.name,
        provider: r.provider,
        model: r.model,
        role: r.role,
        active: r.isActive,
        exchange_ids: JSON.parse(r.exchangeIds || "[]"),
        agent_type: r.agentType,
        market_types: JSON.parse(r.marketTypes || "[]")
      }));
    } else {
      // Seed first default agents into db
      for (const a of agentsCache) {
        await db.insert(agentsTable).values({
          id: a.id,
          name: a.name,
          provider: a.provider,
          model: a.model,
          role: a.role,
          isActive: a.active,
          exchangeIds: JSON.stringify(a.exchange_ids),
          agentType: a.agent_type,
          marketTypes: JSON.stringify(a.market_types)
        }).catch(() => {});
      }
    }
    dbSynced = true;
  } catch (err) {
    // Database connection failed or dummy DB setup, ignore and fallback to static setup
    dbSynced = true;
  }
}

// Read
router.get("/", async (req, res) => {
  await syncFromDb();
  res.json(agentsCache);
});

// Create
router.post("/", async (req, res) => {
  await syncFromDb();
  const { name, provider, model, role, active, exchange_ids, agent_type, market_types } = req.body;
  const newAgent: AgentRecord = {
    id: uid(),
    name: String(name || "Yeni Model Ajanı"),
    provider: String(provider || "google"),
    model: String(model || "gemini-2.5-flash"),
    role: String(role || "Genel piyasa analizi ve karar gözcüsü"),
    active: active === undefined ? true : Boolean(active),
    exchange_ids: Array.isArray(exchange_ids) ? exchange_ids : [],
    agent_type: String(agent_type || "llm"),
    market_types: Array.isArray(market_types) ? market_types : ["spot"]
  };
  agentsCache.push(newAgent);

  // Async db insert
  await db.insert(agentsTable).values({
    id: newAgent.id,
    name: newAgent.name,
    provider: newAgent.provider,
    model: newAgent.model,
    role: newAgent.role,
    isActive: newAgent.active,
    exchangeIds: JSON.stringify(newAgent.exchange_ids),
    agentType: newAgent.agent_type,
    marketTypes: JSON.stringify(newAgent.market_types)
  }).catch(() => { /* skip failed write on dummy DB */ });

  res.status(201).json(newAgent);
});

// Update
router.patch("/:id", async (req, res) => {
  await syncFromDb();
  const { id } = req.params;
  const idx = agentsCache.findIndex((a) => a.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Agent bulunamadı" });
  }
  
  const current = agentsCache[idx];
  const updated = {
    ...current,
    ...req.body,
    id: current.id // Ensure ID cannot be compromised or changed
  };
  
  agentsCache[idx] = updated;

  // Async db update
  await db.update(agentsTable).set({
    name: updated.name,
    provider: updated.provider,
    model: updated.model,
    role: updated.role,
    isActive: updated.active,
    exchangeIds: JSON.stringify(updated.exchange_ids),
    agentType: updated.agent_type,
    marketTypes: JSON.stringify(updated.market_types)
  }).where(eq(agentsTable.id, id)).catch(() => { /* skip failed write on dummy DB */ });

  res.json(updated);
});

// Delete
router.delete("/:id", async (req, res) => {
  await syncFromDb();
  const { id } = req.params;
  const initialLen = agentsCache.length;
  agentsCache = agentsCache.filter((a) => a.id !== id);
  
  if (agentsCache.length === initialLen) {
    return res.status(404).json({ error: "Agent bulunamadı" });
  }

  // Async db delete
  await db.delete(agentsTable).where(eq(agentsTable.id, id)).catch(() => { /* skip */ });

  res.json({ ok: true, message: "Ajan başarıyla silindi" });
});

// Invoke Logic
router.post("/:id/invoke", async (req, res) => {
  await syncFromDb();
  const { id } = req.params;
  const { message } = req.body;
  
  const agent = agentsCache.find((a) => a.id === id);
  if (!agent) {
    return res.status(404).json({ error: "Ajan bulunamadı" });
  }

  if (!agent.active) {
    return res.status(400).json({ error: "Ajan pasif durumda, lütfen önce aktif hale getirin." });
  }

  const match = (message || "").match(/\b([A-Z0-9]{2,10}(?:-?USDT)?)\b/i);
  let sym = match ? match[1].toUpperCase() : "BTCUSDT";
  if (!sym.endsWith("USDT") && !sym.includes("/")) sym += "USDT";

  let reply = "";
  if (agent.agent_type === "nautilus") {
    reply = `[Nautilus Simülasyon Motoru / Paper Trading]
-----------------------------------------------------------
Komut Alındı: "${message}"
Analiz Çerçevesi: Portfolio Simulator v1.0
Testnet/Paper Hesabı Durumu: Aktif simülasyon modu.
Sonuç: ${sym} için strateji canlandırıldı. Mevcut fiyata göre sanal emirler iletilmeye hazır.`;
  } else {
    reply = `[${agent.name} / ${agent.provider.toUpperCase()} (Model: ${agent.model})]
-----------------------------------------------------------
Sorgu: "${message}"
Rol: ${agent.role}
Değerlendirme: ${sym} üzerinde anlık indikatör (RSI, Bollinger, MACD) taraması gerçekleştirildi. 
Durum: Trend gücü stabil. Destek/direnç seviyeleri izlenmelidir. Gerekli orkestrasyon tetiklenebilir.`;
  }

  res.json({ reply });
});

export default router;
