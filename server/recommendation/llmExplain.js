




import { openRouterChatCompletion } from "./openRouterClient.js";










export async function buildAiNarrative(ctx, llm) {
  const fallback = buildFallbackNarrative(ctx);
  if (!llm?.openrouterApiKey) {
    return fallback;
  }

  try {
    const payload = {
      userProfile: ctx.userProfile,
      category: ctx.category,
      topPlans: ctx.topPlans.map((p) => ({
        id: p.id,
        name: p.name,
        score: p.score,
        smartLabels: p.smartLabels,
        premium: p.premium,
        coverage: p.coverage,
        interest_rate: p.interest_rate,
        loan_amount: p.loan_amount,
        property_value_limit: p.property_value_limit,
        tenure: p.tenure,
        special_features: p.special_features,
      })),
    };

    const system =
      "You are an AI financial advisor for loans and insurance in India. " +
      "Given a user profile, category, and top scored plans, pick the single best plan id, " +
      "write a short plain-language explanation (2–4 sentences), list pros and cons for that plan, " +
      "and a one-paragraph comparison of the top options. " +
      "Respond with JSON only: {\"bestPlanId\":\"...\",\"explanation\":\"...\",\"pros\":[\"...\"],\"cons\":[\"...\"],\"comparisonSummary\":\"...\"}.";

    const content = await openRouterChatCompletion({
      apiKey: llm.openrouterApiKey,
      model: llm.openrouterModel || "openai/gpt-4o-mini",
      httpReferer: llm.openrouterHttpReferer,
      appTitle: llm.openrouterAppTitle,
      responseFormat: { type: "json_object" },
      temperature: 0.35,
      messages: [
        { role: "system", content: system },
        { role: "user", content: JSON.stringify(payload) },
      ],
    });

    const parsed = JSON.parse(content);
    const bestId = parsed.bestPlanId;
    const bestPlan =
      ctx.topPlans.find((p) => p.id === bestId) ?? ctx.bestPlan ?? ctx.topPlans[0] ?? null;

    return {
      bestPlan,
      explanation: String(parsed.explanation || fallback.explanation),
      prosCons: {
        pros: Array.isArray(parsed.pros) ? parsed.pros.map(String) : fallback.prosCons.pros,
        cons: Array.isArray(parsed.cons) ? parsed.cons.map(String) : fallback.prosCons.cons,
      },
      comparisonSummary: String(parsed.comparisonSummary || fallback.comparisonSummary),
    };
  } catch (e) {
    console.warn("OpenRouter narrative failed:", e);
    return fallback;
  }
}




function buildFallbackNarrative(ctx) {
  const best = ctx.bestPlan ?? ctx.topPlans[0];
  if (!best) {
    return {
      bestPlan: null,
      explanation:
        "No plans matched your profile and filters. Try relaxing inputs (e.g. loan amount, vehicle type, or credit profile).",
      prosCons: { pros: [], cons: [] },
      comparisonSummary: "",
    };
  }

  const catLabel =
    ctx.category === "health" || ctx.category === "travel" || ctx.category === "life"
      ? "premium and coverage"
      : ctx.category === "vehicle"
        ? "premium and IDV"
        : "interest rate and eligible amount";

  const explanation = `Based on your profile, "${best.name}" ranks highest after affordability, benefit value, and category-specific rules. It balances ${catLabel} with the constraints you provided.`;

  const pros = [
    ...(best.smartLabels || []).map((l) => `Label: ${l}`),
    ...(best.special_features || []).slice(0, 2).map((f) => `Feature: ${f}`),
  ].slice(0, 4);

  const cons = [
    (ctx.category === "health" ||
      ctx.category === "travel" ||
      ctx.category === "life") &&
    best.waiting_period != null
      ? `Waiting period: ${best.waiting_period} days`
      : null,
    ctx.category === "personal" || ctx.category === "home"
      ? `Rate: ${best.interest_rate}% p.a. — confirm with lender`
      : null,
  ].filter(Boolean);

  const names = ctx.topPlans.map((p) => p.name).join(", ");
  const comparisonSummary = ctx.topPlans.length
    ? `Top matches: ${names}. Scores reflect budget fit, benefits, and category rules; verify details with the provider before buying or borrowing.`
    : "";

  return {
    bestPlan: best,
    explanation,
    prosCons: { pros, cons },
    comparisonSummary,
  };
}
