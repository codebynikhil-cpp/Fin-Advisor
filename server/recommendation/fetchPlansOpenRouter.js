import { openRouterChatCompletion } from "./openRouterClient.js";




const SCHEMA_HINT = `Return a single JSON object: {"plans": Plan[]} only. No markdown.

Plan objects MUST match the category shape exactly (all numbers as JSON numbers, booleans as booleans).

health: {
  "id": string (unique slug),
  "name": string,
  "category": "health",
  "premium": number (annual INR),
  "coverage": number (sum insured INR),
  "tenure": string,
  "eligibility_conditions": string,
  "max_age": number,
  "special_features": string[],
  "waiting_period": number (days),
  "pre_existing_cover": boolean,
  "product_url": string (https URL to that insurer's official product, quote, or buy page — real domain only)
}

vehicle: {
  "id", "name", "category":"vehicle",
  "premium": number (annual INR),
  "coverage": number (IDV INR),
  "tenure", "eligibility_conditions", "max_age", "special_features",
  "vehicle_type": "car"|"bike"|"commercial"|"all",
  "depreciation_rate": number (percent),
  "product_url": string (https URL to official motor insurance product or quote page)
}

personal: {
  "id", "name", "category":"personal",
  "interest_rate": number (percent p.a.),
  "loan_amount": number (max principal INR),
  "tenure", "eligibility_conditions", "max_age", "special_features",
  "credit_score_required": number,
  "income_min": number (monthly INR),
  "product_url": string (https URL to lender's official personal loan page)
}

home: {
  "id", "name", "category":"home",
  "interest_rate": number (percent p.a.),
  "loan_amount": number (max loan INR),
  "property_value_limit": number (max loan supported INR for this product),
  "tenure", "eligibility_conditions", "max_age", "special_features",
  "product_url": string (https URL to lender's official home loan page)
}

travel: {
  "id", "name", "category":"travel",
  "premium": number (trip premium INR, indicative),
  "coverage": number (medical cover abroad INR),
  "tenure", "eligibility_conditions", "max_age", "special_features",
  "waiting_period": number (days),
  "pre_existing_cover": boolean,
  "product_url": string (https URL to official travel insurance product page)
}

life: {
  "id", "name", "category":"life",
  "premium": number (annual INR for term plan),
  "coverage": number (sum assured INR),
  "tenure", "eligibility_conditions", "max_age", "special_features",
  "waiting_period": number (days, use 0 if not applicable),
  "pre_existing_cover": boolean (use false if N/A),
  "product_url": string (https URL to insurer term life product page)
}

Every plan MUST include product_url as a valid https:// link to the issuer's real site. Do not invent domains; use well-known Indian insurers/banks only.

Produce 8–12 DISTINCT real-world-style products appropriate for India (use current realistic indicative premiums/rates from your knowledge; note they are indicative). Do not use placeholder patterns like 11111 or identical values for every plan.`;





function buildUserContext(category, userProfile) {
  const base = {
    age: userProfile.age,
    income_monthly: userProfile.income,
    budget_monthly: userProfile.budget,
  };
  if (category === "health" || category === "travel") {
    return { ...base, has_disease: Boolean(userProfile.has_disease) };
  }
  if (category === "life") {
    return {
      ...base,
      has_disease: Boolean(userProfile.has_disease),
      credit_score: userProfile.credit_score,
    };
  }
  if (category === "vehicle") {
    return { ...base, vehicle_type: userProfile.vehicle_type || "any" };
  }
  if (category === "personal") {
    return {
      ...base,
      credit_score: userProfile.credit_score,
      desired_loan: userProfile.loanAmount,
    };
  }
  return {
    ...base,
    loan_amount: userProfile.loanAmount,
    property_value: userProfile.propertyValue,
  };
}





function extractProductUrl(o) {
  const raw = o.product_url ?? o.productUrl;
  if (typeof raw !== "string") return {};
  const trimmed = raw.trim();
  if (!trimmed.startsWith("https://")) return {};
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") return {};
    if (trimmed.length > 2048) return {};
    return { productUrl: url.href };
  } catch {
    return {};
  }
}






function normalizePlan(raw, category, index) {
  if (!raw || typeof raw !== "object") return null;
  const o =  (raw);
  const id = String(o.id || `plan-${index + 1}`).replace(/\s+/g, "-").slice(0, 64);
  const name = String(o.name || `Offer ${index + 1}`).slice(0, 120);
  const tenure = String(o.tenure || "1 year").slice(0, 80);
  const eligibility_conditions = String(o.eligibility_conditions || "Subject to issuer approval").slice(0, 500);
  const max_age = Math.min(85, Math.max(18, Number(o.max_age) || 60));
  const special_features = Array.isArray(o.special_features)
    ? o.special_features.map((x) => String(x)).filter(Boolean).slice(0, 12)
    : [];

  if (category === "health") {
    return {
      id,
      name,
      category: "health",
      premium: Math.max(500, Number(o.premium) || 5000),
      coverage: Math.max(50000, Number(o.coverage) || 300000),
      tenure,
      eligibility_conditions,
      max_age,
      special_features,
      waiting_period: Math.max(0, Math.min(365, Number(o.waiting_period) || 30)),
      pre_existing_cover: Boolean(o.pre_existing_cover),
      ...extractProductUrl(o),
    };
  }

  if (category === "travel") {
    return {
      id,
      name,
      category: "travel",
      premium: Math.max(200, Number(o.premium) || 800),
      coverage: Math.max(50000, Number(o.coverage) || 250000),
      tenure,
      eligibility_conditions,
      max_age,
      special_features,
      waiting_period: Math.max(0, Math.min(365, Number(o.waiting_period) || 0)),
      pre_existing_cover: Boolean(o.pre_existing_cover),
      ...extractProductUrl(o),
    };
  }

  if (category === "life") {
    return {
      id,
      name,
      category: "life",
      premium: Math.max(1000, Number(o.premium) || 6000),
      coverage: Math.max(500000, Number(o.coverage) || 1000000),
      tenure,
      eligibility_conditions,
      max_age,
      special_features,
      waiting_period: Math.max(0, Math.min(365, Number(o.waiting_period) || 0)),
      pre_existing_cover: Boolean(o.pre_existing_cover),
      ...extractProductUrl(o),
    };
  }

  if (category === "vehicle") {
    let vt = String(o.vehicle_type || "all").toLowerCase();
    if (!["car", "bike", "commercial", "all"].includes(vt)) vt = "all";
    return {
      id,
      name,
      category: "vehicle",
      premium: Math.max(300, Number(o.premium) || 3000),
      coverage: Math.max(20000, Number(o.coverage) || 200000),
      tenure,
      eligibility_conditions,
      max_age,
      special_features,
      vehicle_type: vt,
      depreciation_rate: Math.min(40, Math.max(5, Number(o.depreciation_rate) || 15)),
      ...extractProductUrl(o),
    };
  }

  if (category === "personal") {
    return {
      id,
      name,
      category: "personal",
      interest_rate: Math.min(30, Math.max(8, Number(o.interest_rate) || 14)),
      loan_amount: Math.max(50000, Number(o.loan_amount) || 500000),
      tenure,
      eligibility_conditions,
      max_age,
      special_features,
      credit_score_required: Math.min(850, Math.max(300, Number(o.credit_score_required) || 700)),
      income_min: Math.max(10000, Number(o.income_min) || 25000),
      ...extractProductUrl(o),
    };
  }

  if (category === "home") {
    return {
      id,
      name,
      category: "home",
      interest_rate: Math.min(15, Math.max(6, Number(o.interest_rate) || 8.5)),
      loan_amount: Math.max(100000, Number(o.loan_amount) || 3000000),
      property_value_limit: Math.max(
        100000,
        Number(o.property_value_limit) || Number(o.loan_amount) || 5000000,
      ),
      tenure,
      eligibility_conditions,
      max_age,
      special_features,
      ...extractProductUrl(o),
    };
  }

  return null;
}












export async function fetchPlansFromOpenRouter(opts) {
  const { category, userProfile, apiKey, model, httpReferer, appTitle } = opts;

  const userJson = JSON.stringify(buildUserContext(category, userProfile), null, 2);

  const system = `You are a research assistant for Indian retail finance. Generate a diverse catalog of ${category} products tailored to the user context. ${SCHEMA_HINT}`;

  const userMsg = `Category: ${category}\nUser profile (JSON):\n${userJson}\n\nRespond with {"plans":[...]} only.`;

  const content = await openRouterChatCompletion({
    apiKey,
    model,
    httpReferer,
    appTitle,
    responseFormat: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: userMsg },
    ],
  });

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("Model returned non-JSON plan data");
  }

  const arr = parsed.plans;
  if (!Array.isArray(arr) || arr.length === 0) {
    throw new Error("Model returned no plans");
  }

  const normalized = arr
    .map((p, i) => normalizePlan(p, category, i))
    .filter(Boolean);

  if (normalized.length === 0) {
    throw new Error("Could not normalize any plans from model output");
  }

  return normalized;
}
