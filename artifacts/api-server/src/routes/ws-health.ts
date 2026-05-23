import { Router, type IRouter } from "express";
import { getWsHubStats } from "../lib/ws-hub.js";

const router: IRouter = Router();

router.get("/ws-health", (_req, res) => {
  try {
    const stats = getWsHubStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
