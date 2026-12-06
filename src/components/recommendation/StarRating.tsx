import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

type StarRatingProps = {
  value: number;
  max?: number;
  className?: string;
  showLabel?: boolean;
};

export function StarRating({ value, max = 5, className, showLabel = true }: StarRatingProps) {
  const clamped = Math.max(1, Math.min(max, value));
  const full = Math.floor(clamped);
  const hasHalf = clamped - full >= 0.35 && clamped < max;

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <div className="flex items-center gap-0.5" aria-label={`${clamped.toFixed(1)} out of ${max} stars`}>
        {Array.from({ length: max }, (_, i) => {
          const filled = i < full || (i === full && hasHalf);
          return (
            <Star
              key={i}
              className={cn(
                "h-4 w-4 shrink-0",
                filled ? "fill-amber-400 text-amber-400" : "fill-transparent text-muted-foreground/40",
              )}
            />
          );
        })}
      </div>
      {showLabel && (
        <span className="text-sm font-medium tabular-nums text-foreground">
          {clamped.toFixed(1)}/{max}
        </span>
      )}
    </div>
  );
}
