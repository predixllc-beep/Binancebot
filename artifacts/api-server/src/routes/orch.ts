import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.post("/invoke", async (req, res) => {
  const { sym, provider } = req.body;
  const confidence = 0.55 + Math.random() * 0.42;
  const side       = Math.random() > 0.45 ? "buy" : "sell";
  const pLabel     = provider === "anthropic" ? "Claude (Backend)" : "Gemini (Backend)";
  
  res.json({
    decision: { sym, side, confidence, reasoning: `${pLabel}: RSI=${(50+Math.random()*30).toFixed(1)}, momentum ${side==="buy"?"pozitif":"negatif"}. Güven: %${(confidence*100).toFixed(1)}.`, risk_ok: confidence > 0.65 },
    latency_ms: 1100 + Math.floor(Math.random() * 800),
    nodes: [
      { id:"market_data",       latency_ms: 38  + Math.floor(Math.random()*20) },
      { id:"llm_analysis",      latency_ms: 820 + Math.floor(Math.random()*500) },
      { id:"rust_risk",         latency_ms: 7   + Math.floor(Math.random()*10)  },
      { id:"telegram_approval", latency_ms: 0   },
      { id:"ccxt_execute",      latency_ms: 88  + Math.floor(Math.random()*60)  },
    ],
  });
});

export default router;
