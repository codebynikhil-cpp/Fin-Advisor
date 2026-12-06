import { AlertTriangle, CheckCircle } from "lucide-react";
import { FinancialData, calcEmi } from "@/lib/financial-calc";

interface GoalConflictDetectorProps {
  data: FinancialData;
  calcs: { affordabilityScore: number; safeEmiRange: { max: number } };
}

const GoalConflictDetector = ({ data, calcs }: GoalConflictDetectorProps) => {
  const rate = data.loanType === "Home Loan" ? 0.085 : data.loanType === "Car Loan" ? 0.09 : 0.12;
  const proposedEmi = calcEmi(data.desiredAmount, rate, data.tenure);
  const disposable = data.income - data.expenses - data.existingEmi;
  const savingsAfterEmi = disposable - proposedEmi;

  const conflicts = [];

  if (proposedEmi > calcs.safeEmiRange.max) {
    conflicts.push({ msg: "Proposed EMI exceeds your safe EMI range.", severity: "high" as const });
  }
  if (savingsAfterEmi < data.income * 0.1) {
    conflicts.push({ msg: "Savings will drop below 10% of income — emergency fund at risk.", severity: "high" as const });
  }
  if (calcs.affordabilityScore < 40) {
    conflicts.push({ msg: "Low affordability score — consider a smaller loan or longer tenure.", severity: "medium" as const });
  }
  if (data.existingEmi + proposedEmi > data.income * 0.5) {
    conflicts.push({ msg: "Total EMIs will exceed 50% of income.", severity: "high" as const });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-heading text-lg font-semibold text-slate-900 mb-4">Goal Conflict Detector</h3>
      {conflicts.length === 0 ? (
        <div className="flex items-center gap-3 rounded-lg bg-emerald-50 border border-emerald-100 p-4">
          <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
          <p className="text-sm text-emerald-700">No conflicts detected. Your loan plan looks healthy!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {conflicts.map((c, i) => (
            <div key={i} className={`flex items-start gap-3 rounded-lg border p-4 ${c.severity === "high" ? "bg-rose-50 border-rose-100" : "bg-amber-50 border-amber-100"}`}>
              <AlertTriangle className={`h-5 w-5 shrink-0 mt-0.5 ${c.severity === "high" ? "text-rose-600" : "text-amber-600"}`} />
              <p className={`text-sm ${c.severity === "high" ? "text-rose-700" : "text-amber-700"}`}>{c.msg}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default GoalConflictDetector;
