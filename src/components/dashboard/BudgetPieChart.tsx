import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { FinancialData, calcEmi } from "@/lib/financial-calc";

interface BudgetPieChartProps {
  data: FinancialData;
}

const BudgetPieChart = ({ data }: BudgetPieChartProps) => {
  const rate = data.loanType === "Home Loan" ? 0.085 : data.loanType === "Car Loan" ? 0.09 : 0.12;
  const proposedEmi = calcEmi(data.desiredAmount, rate, data.tenure);
  const savings = Math.max(0, data.income - data.expenses - data.existingEmi - proposedEmi);

  const chartData = [
    { name: "Expenses", value: data.expenses },
    { name: "Existing EMIs", value: data.existingEmi },
    { name: "New Loan EMI", value: proposedEmi },
    { name: "Savings", value: savings },
  ];

  const COLORS = ["hsl(220, 9%, 46%)", "hsl(38, 92%, 50%)", "hsl(160, 84%, 39%)", "hsl(199, 89%, 48%)"];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-heading text-lg font-semibold text-slate-900 mb-4">Monthly Budget Breakdown</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={90}
              dataKey="value"
              paddingAngle={3}
            >
              {chartData.map((_, i) => (
                <Cell key={i} fill={COLORS[i]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: "white", border: "1px solid hsl(220, 13%, 91%)", borderRadius: "8px", color: "hsl(222, 47%, 11%)" }}
              formatter={(value: number) => `₹${value.toLocaleString()}`}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-2">
        {chartData.map((item, i) => (
          <div key={item.name} className="flex items-center gap-2 text-xs">
            <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
            <span className="text-slate-600">{item.name}: ₹{item.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BudgetPieChart;
