import { motion } from "framer-motion";

interface AffordabilityGaugeProps {
  score: number;
}

const AffordabilityGauge = ({ score }: AffordabilityGaugeProps) => {
  const color = score >= 70 ? "hsl(160, 84%, 39%)" : score >= 40 ? "hsl(38, 92%, 50%)" : "hsl(0, 84%, 60%)";
  const label = score >= 70 ? "Excellent" : score >= 40 ? "Moderate" : "At Risk";
  const circumference = 2 * Math.PI * 70;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-heading text-lg font-semibold text-slate-900 mb-4">Affordability Score</h3>
      <div className="flex items-center justify-center">
        <div className="relative">
          <svg width="180" height="180" viewBox="0 0 180 180">
            <circle cx="90" cy="90" r="70" fill="none" stroke="hsl(220, 13%, 91%)" strokeWidth="12" />
            <motion.circle
              cx="90" cy="90" r="70" fill="none" stroke={color} strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 1.2, ease: "easeOut" }}
              transform="rotate(-90 90 90)"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-heading text-4xl font-bold text-slate-900">{score}</span>
            <span className="text-sm text-slate-500">/100</span>
          </div>
        </div>
      </div>
      <p className="text-center mt-4 text-sm font-medium" style={{ color }}>{label}</p>
    </div>
  );
};

export default AffordabilityGauge;
