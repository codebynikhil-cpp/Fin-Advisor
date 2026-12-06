


function defaultTenureMonths(category) {
  if (category === "personal") return 36;
  if (category === "home") return 240;
  if (category === "life") return 240;
  return 12;
}

function usesPremiumModel(category) {
  return category === "health" || category === "vehicle" || category === "travel" || category === "life";
}





export function parseTenureMonths(tenure, category) {
  const s = String(tenure);
  const nums = s.match(/\d+/g)?.map(Number) ?? [];
  if (nums.length === 0) return defaultTenureMonths(category);
  if (/up to/i.test(s)) return nums[nums.length - 1];
  if (s.includes("–") || (s.includes("-") && nums.length >= 2)) {
    return Math.round((nums[0] + nums[1]) / 2);
  }
  return nums[nums.length - 1];
}






function loanEmi(principal, annualRatePercent, months) {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePercent / 100 / 12;
  if (r === 0) return principal / months;
  const pow = (1 + r) ** months;
  return (principal * r * pow) / (pow - 1);
}




function planMonthlyOutflow(plan, user) {
  if (usesPremiumModel(plan.category)) {
    return plan.premium / 12;
  }
  const principal = Math.min(
    Number(user.loanAmount) || Number(user.budget) * 60,
    plan.loan_amount,
  );
  const months = parseTenureMonths(plan.tenure, plan.category);
  return loanEmi(principal, plan.interest_rate, months);
}





export function calculateScore(plan, user) {
  const budget = Number(user.budget) || 0;
  const category = plan.category;
  const months = parseTenureMonths(plan.tenure, category);
  const preferred = defaultTenureMonths(category);
  let score = 0;
  
  const breakdown = {};

  const monthly = planMonthlyOutflow(plan, user);
  if (monthly > 0 && monthly <= budget * (usesPremiumModel(category) ? 0.28 : 0.45)) {
    score += 30;
    breakdown.affordability = 30;
  } else {
    score -= 20;
    breakdown.affordability = -20;
  }

  const benefitBase = usesPremiumModel(plan.category) ? plan.coverage : plan.loan_amount;
  const benefitPts = Math.min(25, (Math.log1p(benefitBase) / Math.log1p(5_000_000)) * 25);
  score += benefitPts;
  breakdown.benefit = benefitPts;

  const tenureFit = Math.max(0, 15 - (Math.abs(months - preferred) / Math.max(preferred, 1)) * 15);
  score += tenureFit;
  breakdown.tenure = tenureFit;

  switch (plan.category) {
    case "health":
    case "travel":
    case "life": {
      const wait = plan.waiting_period;
      const waitPts = Math.min(18, ((120 - Math.min(wait, 120)) / 120) * 18);
      score += waitPts;
      breakdown.waiting = waitPts;
      if (plan.pre_existing_cover) {
        score += 25;
        breakdown.preExisting = 25;
      }
      break;
    }
    case "vehicle": {
      const premInv = Math.min(12, (8000 / Math.max(plan.premium, 500)) * 4);
      const depInv = Math.min(12, ((30 - plan.depreciation_rate) / 30) * 12);
      score += premInv + depInv;
      breakdown.vehiclePremium = premInv;
      breakdown.depreciation = depInv;
      break;
    }
    case "personal": {
      const ratePts = Math.min(22, ((20 - plan.interest_rate) / 20) * 22);
      score += ratePts;
      breakdown.interest = ratePts;
      const creditEase = Math.min(15, ((800 - plan.credit_score_required) / 800) * 15);
      score += creditEase;
      breakdown.creditEase = creditEase;
      break;
    }
    case "home": {
      const ratePts = Math.min(25, ((12 - plan.interest_rate) / 12) * 25);
      score += ratePts;
      breakdown.interest = ratePts;
      const userLoan = Number(user.loanAmount) || Number(user.budget) * 60;
      const headroom = plan.property_value_limit - userLoan;
      const loanSupport = Math.min(20, Math.max(0, (headroom / Math.max(plan.property_value_limit, 1)) * 20));
      score += loanSupport;
      breakdown.loanSupport = loanSupport;
      const pv = Number(user.propertyValue);
      if (Number.isFinite(pv) && pv > 0 && userLoan > 0) {
        const ltv = userLoan / pv;
        if (ltv <= 0.75) {
          score += 6;
          breakdown.ltv = 6;
        } else if (ltv <= 0.85) {
          score += 3;
          breakdown.ltv = 3;
        }
      }
      break;
    }
    default:
      break;
  }

  return { score, breakdown };
}




export function assignSmartLabels(ranked) {
  if (ranked.length === 0) return [];

  const costMetric = (p) => (usesPremiumModel(p.category) ? p.premium : p.interest_rate);

  const benefitMetric = (p) => (usesPremiumModel(p.category) ? p.coverage : p.loan_amount);

  const minCost = Math.min(...ranked.map((r) => costMetric(r.plan)));
  const maxBen = Math.max(...ranked.map((r) => benefitMetric(r.plan)));

  const fast = (p) =>
    /instant|fast approval|digital/i.test(p.eligibility_conditions) ||
    p.special_features.some((f) => /fast|instant|digital/i.test(f));

  return ranked.map((row, i) => {
    
    const labels = [];
    if (i === 0) labels.push("Best Overall");
    if (costMetric(row.plan) === minCost) labels.push("Lowest Cost");
    if (benefitMetric(row.plan) === maxBen) labels.push("High Coverage");
    if (fast(row.plan)) labels.push("Fast Approval");
    return { ...row, smartLabels: [...new Set(labels)] };
  });
}






export function scoreToRatingOutOf5(score, minScore, maxScore) {
  const span = maxScore - minScore;
  const t = span <= 0 ? 1 : (score - minScore) / span;
  const clamped = Math.max(0, Math.min(1, t));
  const value = Math.round((1 + clamped * 4) * 10) / 10;
  return { value: value, max: 5 };
}





export function assignCatalogBadges(ranked, recommendedPlanId) {
  if (ranked.length === 0) return [];

  const costMetric = (p) => (usesPremiumModel(p.category) ? p.premium : p.interest_rate);

  const minCost = Math.min(...ranked.map((r) => costMetric(r.plan)));

  return ranked.map((row, index) => {
    
    const badges = [];
    if (recommendedPlanId && row.plan.id === recommendedPlanId) badges.push("Recommended");
    if (index === 0) badges.push("Best");
    if (costMetric(row.plan) === minCost) badges.push("Budget");
    return { ...row, catalogBadges: [...new Set(badges)] };
  });
}
