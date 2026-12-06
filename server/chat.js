import { Router } from "express";
import { requireAuth } from "./auth.js";
import { config } from "./config.js";
import { getDb } from "./db.js";
import { asyncRoute } from "./asyncRoute.js";

const router = Router();

router.post("/", requireAuth, asyncRoute(async (req, res) => {
  if (!config.openrouterApiKey) {
    return res.status(503).json({
      error: "Chat is not configured. Set OPENROUTER_API_KEY on the server.",
    });
  }

  const { message } = req.body;
  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Message is required" });
  }

  let userData = null;
  try {
    const db = await getDb();
    if (req.user?._id) {
      userData = await db.collection("users").findOne(
        { _id: req.user._id },
        { projection: { onboarding: 1, _id: 0 } },
      );
    }
  } catch (e) {
    console.error("Failed to fetch user data for chat:", e);
  }

  
  let dashboardContext = "";
  if (userData?.onboarding) {
    const { calcFOIR, calcAffordabilityScore, calcMaxSafeLoan, calcSafeEmiRange, getRiskLevel, getInterestRate } = await import("./financial-calc.js");
    const data = {
      income: userData.onboarding.income,
      expenses: userData.onboarding.expenses,
      existingEmi: userData.onboarding.existingEmi,
      loanType: userData.onboarding.loanType,
      desiredAmount: userData.onboarding.desiredAmount,
      tenure: parseInt(userData.onboarding.tenure) || 5,
    };

    const foir = calcFOIR(data);
    const affordabilityScore = calcAffordabilityScore(data);
    const maxSafeLoan = calcMaxSafeLoan(data);
    const safeEmiRange = calcSafeEmiRange(data);
    const riskLevel = getRiskLevel(affordabilityScore);

    dashboardContext = `\n\nUSER'S COMPLETE FINANCIAL DASHBOARD:\n` +
      `Basic Info:\n` +
      `- Monthly income: ₹${data.income}\n` +
      `- Monthly expenses: ₹${data.expenses}\n` +
      `- Existing EMIs: ₹${data.existingEmi}\n` +
      `- Loan type seeking: ${data.loanType}\n` +
      `- Desired amount: ₹${data.desiredAmount}\n` +
      `- Preferred tenure: ${data.tenure} years\n\n` +
      `Key Metrics:\n` +
      `- FOIR (Fixed Obligation to Income Ratio): ${foir.toFixed(1)}% (ideal < 40%)\n` +
      `- Affordability Score: ${affordabilityScore}/100 (higher is better)\n` +
      `- Risk Level: ${riskLevel} (low/medium/high)\n` +
      `- Max Safe Loan: ₹${maxSafeLoan} (maximum they can afford)\n` +
      `- Safe EMI Range: ₹${safeEmiRange.min} - ₹${safeEmiRange.max}\n` +
      `- Monthly Disposable Income: ₹${data.income - data.expenses - data.existingEmi}`;
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.openrouterApiKey}`,
        "HTTP-Referer": config.openrouterHttpReferer,
        "X-Title": config.openrouterAppTitle,
      },
      body: JSON.stringify({
        model: config.openrouterModel,
        messages: [
          {
            role: "system",
            content: `You are a helpful financial advisor assistant. Provide clear, concise advice about loans, eligibility, and personal finance. Avoid giving personalized legal or tax advice.${dashboardContext}`,
          },
          { role: "user", content: message },
        ],
        temperature: 0.7,
        max_tokens: 300,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("OpenRouter error:", text);
      return res.status(500).json({ error: "Chat service unavailable" });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) {
      return res.status(500).json({ error: "No reply from chat service" });
    }

    res.json({ reply });
  } catch (e) {
    console.error("Chat endpoint error:", e);
    res.status(500).json({ error: "Failed to process chat request" });
  }
}));

export default router;
