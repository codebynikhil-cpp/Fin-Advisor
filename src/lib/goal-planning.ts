





export const GOAL_PLAN_DEFAULT_ANNUAL_RETURN = 7;

export type GoalPlanningInput = {
  targetAmount: number;
  years: number;
  currentSavings: number;
  
  annualReturnPercent?: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyExistingEmi: number;
};

export type GoalPlanningResult = {
  months: number;
  
  futureValueOfCurrentSavings: number;
  
  requiredMonthlySave: number;
  
  disposableMonthly: number;
  
  monthlyShortfall: number;
  feasible: boolean;
  
  alreadyUnderwater: boolean;
  
  targetMetWithoutNewSavings: boolean;
  
  saveAsPercentOfIncome: number;
};

function clampPositive(n: number, fallback: number) {
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return n;
}





export function computeGoalPlan(input: GoalPlanningInput): GoalPlanningResult {
  const targetAmount = Math.max(0, Number(input.targetAmount) || 0);
  const years = clampPositive(Number(input.years) || 0, 1);
  const currentSavings = Math.max(0, Number(input.currentSavings) || 0);
  const annualPct = Math.max(
    0,
    Math.min(
      30,
      Number(input.annualReturnPercent ?? GOAL_PLAN_DEFAULT_ANNUAL_RETURN) ||
        GOAL_PLAN_DEFAULT_ANNUAL_RETURN,
    ),
  );
  const monthlyIncome = Math.max(0, Number(input.monthlyIncome) || 0);
  const monthlyExpenses = Math.max(0, Number(input.monthlyExpenses) || 0);
  const monthlyExistingEmi = Math.max(0, Number(input.monthlyExistingEmi) || 0);

  const months = Math.max(1, Math.round(years * 12));
  const disposableMonthly = monthlyIncome - monthlyExpenses - monthlyExistingEmi;
  const alreadyUnderwater = disposableMonthly < 0;

  const r = annualPct / 100 / 12;
  let futureValueOfCurrentSavings: number;
  let requiredMonthlySave: number;

  if (months <= 0) {
    futureValueOfCurrentSavings = currentSavings;
    requiredMonthlySave = Math.max(0, targetAmount - currentSavings);
  } else if (r === 0) {
    futureValueOfCurrentSavings = currentSavings;
    const gap = targetAmount - currentSavings;
    requiredMonthlySave = gap > 0 ? gap / months : 0;
  } else {
    const acc = (1 + r) ** months;
    futureValueOfCurrentSavings = currentSavings * acc;
    const gap = targetAmount - futureValueOfCurrentSavings;
    if (gap <= 0) {
      requiredMonthlySave = 0;
    } else {
      requiredMonthlySave = (gap * r) / (acc - 1);
    }
  }

  const targetMetWithoutNewSavings =
    requiredMonthlySave <= 0 && futureValueOfCurrentSavings >= targetAmount - 1e-6;

  requiredMonthlySave = Math.max(0, Math.round(requiredMonthlySave));
  futureValueOfCurrentSavings = Math.round(futureValueOfCurrentSavings);

  const monthlyShortfall =
    requiredMonthlySave > disposableMonthly ? requiredMonthlySave - disposableMonthly : 0;
  const feasible = !alreadyUnderwater && monthlyShortfall <= 0;

  const saveAsPercentOfIncome =
    monthlyIncome > 0 ? Math.round((requiredMonthlySave / monthlyIncome) * 1000) / 10 : 0;

  return {
    months,
    futureValueOfCurrentSavings,
    requiredMonthlySave,
    disposableMonthly: Math.round(disposableMonthly),
    monthlyShortfall: Math.round(monthlyShortfall),
    feasible,
    alreadyUnderwater,
    targetMetWithoutNewSavings,
    saveAsPercentOfIncome,
  };
}

export const GOAL_PRESETS = [
  { id: "house", label: "Buy a home", hint: "Down payment + closing costs" },
  { id: "car", label: "Buy a car", hint: "Purchase price or down payment" },
  { id: "emergency", label: "Emergency fund", hint: "Usually 6× monthly expenses" },
  { id: "education", label: "Education", hint: "Course fees + living costs" },
  { id: "wedding", label: "Wedding / event", hint: "Total you want set aside" },
  { id: "travel", label: "Major trip / sabbatical", hint: "Trip + buffer" },
  { id: "custom", label: "Custom goal", hint: "Name your goal below (e.g. “Startup fund in 3 years”)" },
] as const;
