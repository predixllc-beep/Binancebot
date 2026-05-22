import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

const MOCK_AGENTS = [
  { id:"1", name:"SpotAnalyst", provider:"anthropic", model:"claude-3-5-sonnet", role:"Spot piyasa analizi", active:true, exchange_ids:["exc-1"], agent_type:"llm", market_types:["spot"] },
];

router.get("/", (req, res) => {
  res.json(MOCK_AGENTS);
});

router.post("/:id/invoke", async (req, res) => {
  const { message } = req.body;
  // Fallback llm response format
  // We simulate Claude response since we aren't enforcing Real LLM keys here
  const match = (message || "").match(/\b([A-Z0-9]{2,10}(?:-?USDT)?)\b/i);
  let sym = match ? match[1].toUpperCase() : "BTCUSDT";
  if (!sym.endsWith("USDT")) sym += "USDT";

  res.json({ reply: `[Real Backend LLM Mock] ${sym} için analiz: RSI aşırı satımda, MACD pozitife dönüyor. Güçlü bir alım fırsatı.`});
});

export default router;
