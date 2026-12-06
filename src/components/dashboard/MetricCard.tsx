import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface MetricCardProps {
  label: string;
  value: string;
  description: string;
  status?: "good" | "warn" | "bad";
}

const MetricCard = ({ label, value, description, status }: MetricCardProps) => {
  const statusConfig = {
    good: { color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-100", icon: TrendingUp },
    warn: { color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-100", icon: Minus },
    bad: { color: "text-rose-600", bg: "bg-rose-50", border: "border-rose-100", icon: TrendingDown },
    neutral: { color: "text-slate-700", bg: "bg-slate-50", border: "border-slate-100", icon: null },
  };

  const config = status ? statusConfig[status] : statusConfig.neutral;
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border ${config.border} ${config.bg} p-5 transition-shadow hover:shadow-md`}
    >
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        {Icon && <Icon className={`h-4 w-4 ${config.color}`} />}
      </div>
      <p className={`mt-2 font-heading text-2xl font-bold ${config.color}`}>{value}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </motion.div>
  );
};

export default MetricCard;
