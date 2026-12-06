import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { FinancialData, calcEmi } from "@/lib/financial-calc";

interface RecoveryTimelineProps {
  data: FinancialData;
}

const RecoveryTimeline = ({ data }: RecoveryTimelineProps) => {
  const rate = data.loanType === "Home Loan" ? 0.085 : data.loanType === "Car Loan" ? 0.09 : 0.12;
  const emi = calcEmi(data.desiredAmount, rate, data.tenure);
  const disposableBefore = data.income - data.expenses - data.existingEmi;
  const disposableAfter = disposableBefore - emi;
  const months = data.tenure * 12;

  const timelineData = [];
  for (let m = 0; m <= Math.min(months, 60); m += 6) {
    const paidOff = m / months;
    const freedEmi = paidOff >= 1 ? emi : 0;
    const savings = disposableAfter + freedEmi;
    timelineData.push({
      month: `M${m}`,
      savings: Math.max(0, savings),
      preLoan: disposableBefore,
    });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-heading text-lg font-semibold text-slate-900 mb-1">Recovery Timeline</h3>
      <p className="text-xs text-slate-500 mb-4">Projected monthly savings over the loan period</p>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={timelineData}>
            <XAxis dataKey="month" tick={{ fill: "hsl(220, 9%, 46%)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "hsl(220, 9%, 46%)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: "white", border: "1px solid hsl(220, 13%, 91%)", borderRadius: "8px", color: "hsl(222, 47%, 11%)" }} formatter={(v: number) => `₹${v.toLocaleString()}`} />
            <Line type="monotone" dataKey="preLoan" stroke="hsl(220, 9%, 46%)" strokeDasharray="5 5" strokeWidth={2} dot={false} name="Pre-loan savings" />
            <Line type="monotone" dataKey="savings" stroke="hsl(160, 84%, 39%)" strokeWidth={2} dot={false} name="With loan" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default RecoveryTimeline;
