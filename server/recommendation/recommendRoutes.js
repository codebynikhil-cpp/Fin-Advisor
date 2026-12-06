import { Router } from "express";
import { config } from "../config.js";
import { runRecommendation, validateRecommendRequest } from "./service.js";

const router = Router();

router.post("/api/recommend", async (req, res) => {
  const validated = validateRecommendRequest(req.body);
  if (!validated.ok) {
    return res.status(400).json({ error: validated.error });
  }

  try {
    const result = await runRecommendation(validated.userProfile, validated.category, {
      openrouterApiKey: config.openrouterApiKey,
      openrouterModel: config.openrouterModel,
      openrouterHttpReferer: config.openrouterHttpReferer,
      openrouterAppTitle: config.openrouterAppTitle,
    });
    return res.json(result);
  } catch (e) {
    if (e.code === "NO_OPENROUTER") {
      return res.status(503).json({
        error:
          "Recommendations require OPENROUTER_API_KEY in server environment. Add your key to .env and restart the API.",
      });
    }
    console.error(e);
    const msg = e instanceof Error ? e.message : "Recommendation engine failed";
    return res.status(502).json({ error: msg });
  }
});

export default router;
