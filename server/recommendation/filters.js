const CATEGORIES = new Set(["health", "vehicle", "travel", "life", "personal", "home"]);





export function isValidCategory(category) {
  return typeof category === "string" && CATEGORIES.has(category);
}






export function filterPlans(category, user, plans) {
  if (!Array.isArray(plans)) return [];

  const age = Number(user.age);
  const income = Number(user.income);
  const creditScore = user.credit_score != null ? Number(user.credit_score) : undefined;
  const hasDisease = Boolean(user.has_disease);
  const vehicleType = user.vehicle_type ? String(user.vehicle_type).toLowerCase() : "";
  const loanAmount =
    user.loanAmount != null && user.loanAmount !== ""
      ? Number(user.loanAmount)
      : Number(user.budget) * 60;

  return plans.filter((plan) => {
    if (!plan || typeof plan !== "object") return false;
    switch (category) {
      case "health":
      case "travel":
      case "life":
        if (age > plan.max_age) return false;
        if (hasDisease && !plan.pre_existing_cover) return false;
        return true;
      case "vehicle":
        if (vehicleType && plan.vehicle_type !== "all" && plan.vehicle_type !== vehicleType) {
          return false;
        }
        return true;
      case "personal": {
        if (income < plan.income_min) return false;
        if (creditScore == null || Number.isNaN(creditScore)) return false;
        if (creditScore < plan.credit_score_required) return false;
        const want = user.loanAmount != null && user.loanAmount !== "" ? Number(user.loanAmount) : NaN;
        if (Number.isFinite(want) && want > plan.loan_amount) return false;
        return true;
      }
      case "home":
        if (Number.isNaN(loanAmount) || loanAmount <= 0) return false;
        if (loanAmount > plan.property_value_limit) return false;
        return true;
      default:
        return false;
    }
  });
}
