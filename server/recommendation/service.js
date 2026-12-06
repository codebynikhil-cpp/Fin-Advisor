import { filterPlans, isValidCategory } from "./filters.js";
import {
  assignCatalogBadges,
  assignSmartLabels,
  calculateScore,
  scoreToRatingOutOf5,
} from "./scoring.js";
import { buildAiNarrative } from "./llmExplain.js";
import { fetchPlansFromOpenRouter } from "./fetchPlansOpenRouter.js";








export function validateRecommendRequest(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid JSON body" };
  }
  const { userProfile, category } = body;
  if (!isValidCategory(category)) {
    return {
      ok: false,
      error: "category must be health, vehicle, travel, life, personal, or home",
    };
  }
  if (!userProfile || typeof userProfile !== "object") {
    return { ok: false, error: "userProfile is required" };
  }
  const age = Number(userProfile.age);
  const income = Number(userProfile.income);
  if (!Number.isFinite(age) || age < 18 || age > 100) {
    return { ok: false, error: "userProfile.age must be a number between 18 and 100" };
  }
  if (!Number.isFinite(income) || income <= 0) {
    return { ok: false, error: "userProfile.income must be a positive number (monthly)" };
  }

  let budget = Number(userProfile.budget);
  if (category === "personal" || category === "home") {
    if (!Number.isFinite(budget) || budget <= 0) {
      budget = Math.round(income * (category === "home" ? 0.4 : 0.35));
    }
  } else if (!Number.isFinite(budget) || budget <= 0) {
    return {
      ok: false,
      error: "userProfile.budget must be a positive number (monthly premium affordability)",
    };
  }

  
  const profile = { age, income, budget };

  if (userProfile.has_disease != null) {
    profile.has_disease = Boolean(userProfile.has_disease);
  }
  if (userProfile.credit_score != null && userProfile.credit_score !== "") {
    profile.credit_score = Number(userProfile.credit_score);
  }
  if (userProfile.vehicle_type != null && String(userProfile.vehicle_type).trim() !== "") {
    profile.vehicle_type = String(userProfile.vehicle_type).toLowerCase();
  }
  if (userProfile.loanAmount != null && userProfile.loanAmount !== "") {
    profile.loanAmount = Number(userProfile.loanAmount);
  }
  if (userProfile.propertyValue != null && userProfile.propertyValue !== "") {
    profile.propertyValue = Number(userProfile.propertyValue);
  }

  if (category === "personal") {
    if (!Number.isFinite(profile.credit_score)) {
      return { ok: false, error: "userProfile.credit_score is required for personal loans" };
    }
    if (!Number.isFinite(profile.loanAmount) || profile.loanAmount <= 0) {
      return { ok: false, error: "userProfile.loanAmount is required for personal loans" };
    }
  }

  if (category === "home") {
    if (!Number.isFinite(profile.loanAmount) || profile.loanAmount <= 0) {
      return { ok: false, error: "userProfile.loanAmount is required for home loans" };
    }
    if (!Number.isFinite(profile.propertyValue) || profile.propertyValue <= 0) {
      return { ok: false, error: "userProfile.propertyValue is required for home loans" };
    }
    if (profile.loanAmount > profile.propertyValue * 0.95) {
      return { ok: false, error: "Loan amount should not exceed ~95% of property value" };
    }
  }

  return { ok: true, userProfile: profile, category };
}











export async function runRecommendation(userProfile, category, llm) {
  if (!llm.openrouterApiKey) {
    const err = new Error("OPENROUTER_API_KEY is not configured on the server");
    err.code = "NO_OPENROUTER";
    throw err;
  }

  const rawPlans = await fetchPlansFromOpenRouter({
    category,
    userProfile,
    apiKey: llm.openrouterApiKey,
    model: llm.openrouterModel,
    httpReferer: llm.openrouterHttpReferer,
    appTitle: llm.openrouterAppTitle,
  });

  const filtered = filterPlans(category, userProfile, rawPlans);
  const scored = filtered.map((plan) => {
    const { score, breakdown } = calculateScore(plan, userProfile);
    return { plan, score, breakdown };
  });
  scored.sort((a, b) => b.score - a.score);

  const minScore = scored.length ? scored[scored.length - 1].score : 0;
  const maxScore = scored.length ? scored[0].score : 0;

  const smartLabeled = assignSmartLabels(scored);
  const topThreeSerialized = smartLabeled.slice(0, 3).map((row) => ({
    ...row.plan,
    score: Math.round(row.score * 10) / 10,
    scoreBreakdown: row.breakdown,
    smartLabels: row.smartLabels,
  }));

  const provisionalBest = topThreeSerialized[0] ?? null;

  const narrative = await buildAiNarrative(
    { userProfile, category, topPlans: topThreeSerialized, bestPlan: provisionalBest },
    llm,
  );

  const validIds = new Set(scored.map((s) => s.plan.id));
  let recommendedId = provisionalBest?.id ?? null;
  if (narrative.bestPlan?.id && validIds.has(narrative.bestPlan.id)) {
    recommendedId = narrative.bestPlan.id;
  }

  const withBadges = assignCatalogBadges(smartLabeled, recommendedId);

  const plans = withBadges.map((row) => {
    const { value: ratingOutOf5 } = scoreToRatingOutOf5(row.score, minScore, maxScore);
    return {
      ...row.plan,
      score: Math.round(row.score * 10) / 10,
      scoreBreakdown: row.breakdown,
      smartLabels: row.smartLabels,
      badges: row.catalogBadges,
      ratingOutOf5: Math.round(ratingOutOf5 * 10) / 10,
    };
  });

  const topPlans = plans.slice(0, 3);
  const bestPlan = recommendedId ? plans.find((p) => p.id === recommendedId) ?? null : null;

  return {
    plans,
    topPlans,
    bestPlan,
    explanation: narrative.explanation,
    prosCons: narrative.prosCons,
    comparisonSummary: narrative.comparisonSummary,
    category,
    disclaimer:
      "Offers are generated from AI using indicative market-style figures. Always confirm premiums, rates, and eligibility with the issuer before acting.",
  };
}
