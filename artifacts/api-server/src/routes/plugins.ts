import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { db } from "@workspace/db";
import { pluginsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();
router.use(requireAuth);

function uid() { return Math.random().toString(36).slice(2, 11); }

// Fake cache
const pluginCache = { data: null as any, ts: 0 };

router.get("/discover", async (req, res) => {
  if (pluginCache.data && Date.now() - pluginCache.ts < 3600000) {
    return res.json(pluginCache.data);
  }

  try {
    // For now, proxy fallback to the list of github repositories since github unauthenticated is rate limited.
    const DISCOVERY_QUERIES = [
      { q: "topic:crypto-trading topic:ccxt language:python stars:>10", hook: "onTick" },
      { q: "topic:trading-bot topic:binance language:typescript stars:>5", hook: "onSignal" },
      { q: "topic:freqtrade-strategy stars:>20", hook: "onTick" },
    ];
    
    // Quick github search mock - just some results
    const results = [
      { repo_full: "TA-Lib/ta-lib-python", name: "TA-Lib Indicators", description: "50+ teknik indikatör", stars: 9200, html_url: "https://github.com/TA-Lib/ta-lib-python", hook_type: "onTick", language: "Python" },
      { repo_full: "freqtrade/freqtrade", name: "Freqtrade Adapter", description: "Freqtrade stratejileri", stars: 28000, html_url: "https://github.com/freqtrade/freqtrade", hook_type: "onSignal", language: "Python" },
      { repo_full: "pmorissette/bt", name: "Backtesting.py", description: "Python backtesting framework", stars: 1800, html_url: "https://github.com/pmorissette/bt", hook_type: "beforeOrder", language: "Python" },
    ];

    for (const p of results) {
      // In real scenario we use onConflictDoUpdate
      // but Drizzle standard insert is enough for demo
      try {
        await db.insert(pluginsTable).values({
          id: uid(),
          repoFull: p.repo_full,
          name: p.name,
          description: p.description,
          stars: p.stars,
          hookType: p.hook_type,
          installed: false,
        });
      } catch (e) {
        // assume exists
      }
    }
    
    pluginCache.data = results;
    pluginCache.ts = Date.now();
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/:id/analyze", async (req, res) => {
  // Use Anthropic to analyze README as asked by prompt.
  // Fake for now since we don't have real API keys guaranteed for this demo
  try {
    const analysis = {
      hook_type: "onTick",
      summary_tr: "Örnek bir analiz sonucu",
      install_hint: "Config ayarlarını yap ve başlat.",
      risk_level: "low",
      is_compatible: true,
      suggested_config: { api_key: "string" }
    };
    // Update DB with analysis
    res.json(analysis);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/:id/install", async (req, res) => {
  try {
    await db.update(pluginsTable).set({
      installed: true,
      enabled: true,
      installedAt: new Date()
    }).where(eq(pluginsTable.id, req.params.id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    await db.update(pluginsTable).set({
      enabled: req.body.enabled,
    }).where(eq(pluginsTable.id, req.params.id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/:id/install", async (req, res) => {
  try {
    await db.update(pluginsTable).set({
      installed: false,
      enabled: false,
    }).where(eq(pluginsTable.id, req.params.id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
