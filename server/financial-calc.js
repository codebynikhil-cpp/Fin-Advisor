

export function calcFOIR(data) {
  return ((data.existingEmi) / data.income) * 100;
}

export function calcAffordabilityScore(data) {
  const foir = calcFOIR(data);
  const disposableRatio = (data.income - data.expenses - data.existingEmi) / data.income;
  const foirScore = Math.max(0, 100 - foir * 2);
  const disposableScore = Math.min(100, disposableRatio * 200);
  const loanToIncomeRatio = data.desiredAmount / (data.income * 12 * data.tenure);
  const ltiScore = Math.max(0, 100 - loanToIncomeRatio * 50);
  const score = Math.round(foirScore * 0.35 + disposableScore * 0.35 + ltiScore * 0.3);
  return Math.max(0, Math.min(100, score));
}

export function calcMaxSafeLoan(data) {
  const maxEmi = data.income * 0.4 - data.existingEmi;
  if (maxEmi <= 0) return 0;
  const rate = getInterestRate(data.loanType) / 12;
  const months = data.tenure * 12;
  const principal = maxEmi * ((Math.pow(1 + rate, months) - 1) / (rate * Math.pow(1 + rate, months)));
  return Math.round(principal);
}

export function calcSafeEmiRange(data) {
  const disposable = data.income - data.expenses - data.existingEmi;
  return {
    min: Math.round(disposable * 0.2),
    max: Math.round(disposable * 0.6),
  };
}

export function getRiskLevel(score) {
  if (score >= 70) return "low";
  if (score >= 40) return "medium";
  return "high";
}

export function getInterestRate(loanType) {
  const rates = {
    "Home Loan": 0.085,
    "Personal Loan": 0.12,
    "Car Loan": 0.09,
    "Education Loan": 0.10,
    "Business Loan": 0.14,
  };
  return rates[loanType] || 0.12;
}
