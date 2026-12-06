import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "./StarRating";
import type { RecommendedPlan } from "@/lib/api";
import { resolvePlanWebsite } from "@/lib/resolvePlanWebsite";
import { cn } from "@/lib/utils";

function formatCurrency(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

function usesPremiumMetrics(plan: RecommendedPlan) {
  return (
    plan.category === "health" ||
    plan.category === "vehicle" ||
    plan.category === "travel" ||
    plan.category === "life"
  );
}

function primaryMetric(plan: RecommendedPlan): { label: string; value: string } {
  if (usesPremiumMetrics(plan)) {
    return {
      label: "Premium (yr)",
      value: plan.premium != null ? formatCurrency(plan.premium) : "—",
    };
  }
  return {
    label: "Interest rate",
    value: plan.interest_rate != null ? `${plan.interest_rate}% p.a.` : "—",
  };
}

function secondaryMetric(plan: RecommendedPlan): { label: string; value: string } {
  if (usesPremiumMetrics(plan)) {
    return {
      label: plan.category === "life" ? "Sum assured" : "Coverage",
      value: plan.coverage != null ? formatCurrency(plan.coverage) : "—",
    };
  }
  return {
    label: "Max loan",
    value: plan.loan_amount != null ? formatCurrency(plan.loan_amount) : "—",
  };
}

type PlanCardProps = {
  plan: RecommendedPlan;
  isTopPick: boolean;
  index: number;
};

export function PlanCard({ plan, isTopPick, index }: PlanCardProps) {
  const navigate = useNavigate();
  const pm = primaryMetric(plan);
  const sm = secondaryMetric(plan);
  const outbound = resolvePlanWebsite(plan);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index, 14) * 0.03,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.99 }}
      className="h-full"
    >
      <Card
        role="button"
        tabIndex={0}
        onClick={() => navigate(`/plan/${plan.id}`)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            navigate(`/plan/${plan.id}`);
          }
        }}
        className={cn(
          "h-full cursor-pointer border-border/80 transition-shadow duration-300 hover:shadow-lg hover:shadow-primary/10",
          isTopPick && "border-2 border-primary/60 shadow-md shadow-primary/15 ring-1 ring-primary/20",
        )}
      >
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <CardTitle className="text-base font-heading leading-snug">{plan.name}</CardTitle>
            {isTopPick && (
              <Badge className="shrink-0 bg-gradient-lime text-primary-foreground">Top pick</Badge>
            )}
          </div>
          <div className="flex flex-wrap gap-1 pt-1">
            {plan.badges?.map((b) => (
              <Badge key={b} variant="secondary" className="text-[10px] font-medium">
                {b}
              </Badge>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <StarRating value={plan.ratingOutOf5 ?? 3} />
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <p className="text-muted-foreground">{pm.label}</p>
              <p className="font-medium text-foreground">{pm.value}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{sm.label}</p>
              <p className="font-medium text-foreground">{sm.value}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 pt-1">
            <Button variant="outline" size="sm" className="h-8 w-full text-xs font-medium" asChild>
              <a
                href={outbound.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
              >
                <ExternalLink className="mr-1.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                {outbound.label}
              </a>
            </Button>
            {outbound.linkKind === "browse" ? (
              <p className="text-[10px] leading-snug text-muted-foreground">
                No brand detected in the name — opens a comparison hub. Tap card for in-app details.
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">Tap card for full details</p>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
