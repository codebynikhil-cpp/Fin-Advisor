import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip } from "recharts";

interface ShapFactor {
  factor: string;
  impact: number;
  color: string;
}

interface ShapChartProps {
  factors: ShapFactor[];
}

const ShapChart = ({ factors }: ShapChartProps) => {
  const sorted = [...factors].sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-heading text-lg font-semibold text-slate-900 mb-1">Score Explainability</h3>
      <p className="text-xs text-slate-500 mb-4">What's driving your affordability score</p>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={sorted} layout="vertical" margin={{ left: 10, right: 20 }}>
            <XAxis type="number" tick={{ fill: "hsl(220, 9%, 46%)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="factor" tick={{ fill: "hsl(222, 47%, 11%)", fontSize: 11 }} width={120} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: "white", border: "1px solid hsl(220, 13%, 91%)", borderRadius: "8px", color: "hsl(222, 47%, 11%)" }}
              formatter={(value: number) => `${value > 0 ? "+" : ""}${value.toFixed(1)} pts`}
            />
            <Bar dataKey="impact" radius={[0, 4, 4, 0]}>
              {sorted.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ShapChart;
