import { useMemo } from "react";

export interface FinancialData {
  income: number;
  expenses: number;
  existingEmi: number;
  loanType: string;
  desiredAmount: number;
  tenure: number; 
}

export function parseOnboardingData(): FinancialData {
  try {
    const raw = localStorage.getItem("finadvisor_onboarding");
    if (!raw) return getDefaultData();
    const parsed = JSON.parse(raw);
    const tenureStr = parsed.tenure || "5 years";
    const tenureYears = parseInt(tenureStr) || 5;
    return {
      income: Number(parsed.income) || 75000,
      expenses: Number(parsed.expenses) || 30000,
      existingEmi: Number(parsed.existingEmi) || 10000,
      loanType: parsed.loanType || "Personal Loan",
      desiredAmount: Number(parsed.desiredAmount) || 500000,
      tenure: tenureYears,
    };
  } catch {
    return getDefaultData();
  }
}

function getDefaultData(): FinancialData {
  return { income: 75000, expenses: 30000, existingEmi: 10000, loanType: "Personal Loan", desiredAmount: 500000, tenure: 5 };
}

export function calcFOIR(data: FinancialData): number {
  return ((data.existingEmi) / data.income) * 100;
}

export function calcAffordabilityScore(data: FinancialData): number {
  const foir = calcFOIR(data);
  const disposableRatio = (data.income - data.expenses - data.existingEmi) / data.income;
  const foirScore = Math.max(0, 100 - foir * 2);
  const disposableScore = Math.min(100, disposableRatio * 200);
  const loanToIncomeRatio = data.desiredAmount / (data.income * 12 * data.tenure);
  const ltiScore = Math.max(0, 100 - loanToIncomeRatio * 50);
  const score = Math.round(foirScore * 0.35 + disposableScore * 0.35 + ltiScore * 0.3);
  return Math.max(0, Math.min(100, score));
}

export function calcMaxSafeLoan(data: FinancialData): number {
  const maxEmi = data.income * 0.4 - data.existingEmi;
  if (maxEmi <= 0) return 0;
  const rate = getInterestRate(data.loanType) / 12;
  const months = data.tenure * 12;
  const principal = maxEmi * ((Math.pow(1 + rate, months) - 1) / (rate * Math.pow(1 + rate, months)));
  return Math.round(principal);
}

export function calcSafeEmiRange(data: FinancialData): { min: number; max: number } {
  const disposable = data.income - data.expenses - data.existingEmi;
  return {
    min: Math.round(disposable * 0.2),
    max: Math.round(disposable * 0.6),
  };
}

export function calcEmi(principal: number, rateAnnual: number, tenureYears: number): number {
  const r = rateAnnual / 12;
  const n = tenureYears * 12;
  if (r === 0) return principal / n;
  return Math.round((principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
}

export function getRiskLevel(score: number): "low" | "medium" | "high" {
  if (score >= 70) return "low";
  if (score >= 40) return "medium";
  return "high";
}

function getInterestRate(loanType: string): number {
  const rates: Record<string, number> = {
    "Home Loan": 0.085,
    "Personal Loan": 0.12,
    "Car Loan": 0.09,
    "Education Loan": 0.10,
    "Business Loan": 0.14,
  };
  return rates[loanType] || 0.12;
}

export function getShapFactors(data: FinancialData) {
  const foir = calcFOIR(data);
  const disposableRatio = (data.income - data.expenses - data.existingEmi) / data.income;
  const ltiRatio = data.desiredAmount / (data.income * 12 * data.tenure);

  return [
    { factor: "FOIR (Existing EMIs)", impact: foir > 40 ? -(foir - 40) * 0.5 : (40 - foir) * 0.5, color: foir > 40 ? "hsl(0, 72%, 51%)" : "hsl(142, 76%, 36%)" },
    { factor: "Disposable Income", impact: disposableRatio * 30, color: "hsl(142, 76%, 36%)" },
    { factor: "Loan-to-Income", impact: ltiRatio > 0.5 ? -ltiRatio * 20 : (0.5 - ltiRatio) * 20, color: ltiRatio > 0.5 ? "hsl(0, 72%, 51%)" : "hsl(142, 76%, 36%)" },
    { factor: "Monthly Expenses", impact: (data.expenses / data.income) > 0.5 ? -10 : 10, color: (data.expenses / data.income) > 0.5 ? "hsl(38, 92%, 50%)" : "hsl(142, 76%, 36%)" },
  ];
}

export function useFinancialCalcs(data: FinancialData) {
  return useMemo(() => ({
    foir: calcFOIR(data),
    affordabilityScore: calcAffordabilityScore(data),
    maxSafeLoan: calcMaxSafeLoan(data),
    safeEmiRange: calcSafeEmiRange(data),
    riskLevel: getRiskLevel(calcAffordabilityScore(data)),
    shapFactors: getShapFactors(data),
  }), [data]);
}
