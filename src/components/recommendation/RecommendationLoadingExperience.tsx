import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Sparkles } from "lucide-react";
import { PlanResultsSkeleton } from "./PlanResultsSkeleton";

const MESSAGES = [
  "Reading your profile…",
  "Contacting OpenRouter for live-style offers…",
  "Scoring affordability & fit…",
  "Preparing your comparison…",
];

const MIN_STEP_MS = 550;

export function RecommendationLoadingExperience() {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setMsgIndex((i) => (i + 1) % MESSAGES.length);
    }, MIN_STEP_MS);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="mt-10 space-y-8">
      <div className="flex flex-col items-center gap-6 text-center">
        <motion.div
          className="relative flex h-24 w-24 items-center justify-center"
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
        >
          <motion.div
            className="absolute inset-0 rounded-full bg-gradient-lime/30 blur-xl"
            animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.85, 0.5] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute inset-1 rounded-full border-2 border-primary/40"
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 ring-2 ring-primary/25"
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <Sparkles className="h-7 w-7 text-primary" />
          </motion.div>
        </motion.div>

        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2 text-sm font-medium text-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Building your recommendations</span>
          </div>
          <div className="h-6 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.p
                key={msgIndex}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35 }}
                className="text-sm text-muted-foreground"
              >
                {MESSAGES[msgIndex]}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        <div className="flex gap-1.5">
          {MESSAGES.map((_, i) => (
            <motion.span
              key={i}
              className="h-1.5 w-6 rounded-full bg-muted"
              animate={{
                backgroundColor: i === msgIndex ? "hsl(var(--primary))" : "hsl(var(--muted))",
                scale: i === msgIndex ? 1.05 : 1,
              }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
        <PlanResultsSkeleton />
      </motion.div>
    </div>
  );
}
