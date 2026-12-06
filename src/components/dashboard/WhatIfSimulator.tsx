import { Slider } from "@/components/ui/slider";
import { FinancialData } from "@/lib/financial-calc";

interface WhatIfSimulatorProps {
  value: number;
  onChange: (val: number) => void;
  data: FinancialData;
  calcs: { affordabilityScore: number; foir: number };
}

const WhatIfSimulator = ({ value, onChange, data, calcs }: WhatIfSimulatorProps) => {
  const pct = Math.round(value * 100);
  const dropPct = 100 - pct;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-heading text-lg font-semibold text-slate-900 mb-1">What-If Simulator</h3>
      <p className="text-xs text-slate-500 mb-6">Simulate a salary drop and see the impact in real-time</p>

      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-slate-600">Salary adjustment</span>
          <span className="text-sm font-medium text-slate-900">
            {dropPct > 0 ? `${dropPct}% drop` : "Current salary"}
          </span>
        </div>
        <Slider
          value={[value * 100]}
          onValueChange={([v]) => onChange(v / 100)}
          min={30}
          max={100}
          step={5}
          className="w-full"
        />
        <div className="flex justify-between mt-1 text-xs text-slate-500">
          <span>70% drop</span>
          <span>No change</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg bg-slate-50 border border-slate-100 p-3 text-center">
          <p className="text-xs text-slate-500">Income</p>
          <p className="font-heading text-lg font-bold text-slate-900">₹{data.income.toLocaleString()}</p>
        </div>
        <div className="rounded-lg bg-slate-50 border border-slate-100 p-3 text-center">
          <p className="text-xs text-slate-500">Score</p>
          <p className={`font-heading text-lg font-bold ${calcs.affordabilityScore >= 70 ? "text-emerald-600" : calcs.affordabilityScore >= 40 ? "text-amber-600" : "text-rose-600"}`}>
            {calcs.affordabilityScore}
          </p>
        </div>
        <div className="rounded-lg bg-slate-50 border border-slate-100 p-3 text-center">
          <p className="text-xs text-slate-500">FOIR</p>
          <p className={`font-heading text-lg font-bold ${calcs.foir < 40 ? "text-emerald-600" : calcs.foir < 55 ? "text-amber-600" : "text-rose-600"}`}>
            {calcs.foir.toFixed(0)}%
          </p>
        </div>
      </div>
    </div>
  );
};

export default WhatIfSimulator;
