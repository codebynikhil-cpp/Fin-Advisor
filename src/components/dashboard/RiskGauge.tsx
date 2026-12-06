import { motion } from "framer-motion";

interface RiskGaugeProps {
  score: number;
  riskLevel: "low" | "medium" | "high";
}

const RiskGauge = ({ score, riskLevel }: RiskGaugeProps) => {
  const config = {
    low: { color: "hsl(160, 84%, 39%)", label: "Low Risk", emoji: "🟢" },
    medium: { color: "hsl(38, 92%, 50%)", label: "Medium Risk", emoji: "🟡" },
    high: { color: "hsl(0, 84%, 60%)", label: "High Risk", emoji: "🔴" },
  };

  const { color, label, emoji } = config[riskLevel];
  const needleAngle = -90 + (score / 100) * 180;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-heading text-lg font-semibold text-slate-900 mb-4">Risk Assessment</h3>
      <div className="flex items-center justify-center">
        <div className="relative w-48 h-28 overflow-hidden">
          <svg viewBox="0 0 200 110" className="w-full h-full">
            {}
            <path d="M 20 100 A 80 80 0 0 1 66.7 33.3" fill="none" stroke="hsl(0, 84%, 60%)" strokeWidth="14" strokeLinecap="round" />
            <path d="M 70 30 A 80 80 0 0 1 130 30" fill="none" stroke="hsl(38, 92%, 50%)" strokeWidth="14" strokeLinecap="round" />
            <path d="M 133.3 33.3 A 80 80 0 0 1 180 100" fill="none" stroke="hsl(160, 84%, 39%)" strokeWidth="14" strokeLinecap="round" />
            {}
            <motion.line
              x1="100" y1="100" x2="100" y2="35"
              stroke={color} strokeWidth="3" strokeLinecap="round"
              initial={{ rotate: -90 }}
              animate={{ rotate: needleAngle }}
              transition={{ duration: 1, ease: "easeOut" }}
              style={{ transformOrigin: "100px 100px" }}
            />
            <circle cx="100" cy="100" r="6" fill={color} />
          </svg>
        </div>
      </div>
      <div className="text-center mt-2">
        <span className="text-2xl">{emoji}</span>
        <p className="text-lg font-heading font-bold mt-1" style={{ color }}>{label}</p>
        <p className="text-xs text-slate-500 mt-1">Based on your affordability score of {score}/100</p>
      </div>
    </div>
  );
};

export default RiskGauge;
