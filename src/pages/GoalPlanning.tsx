import { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Home, LogOut, Target, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { parseOnboardingData } from "@/lib/financial-calc";
import {
  computeGoalPlan,
  GOAL_PRESETS,
  type GoalPlanningResult,
} from "@/lib/goal-planning";

const CALC_MIN_MS = 1100;

const GoalPlanning = () => {
  const { signOut } = useAuth();
  const [goalPreset, setGoalPreset] = useState<string>("house");
  const [customGoalText, setCustomGoalText] = useState("");
  const [targetAmount, setTargetAmount] = useState("2500000");
  const [years, setYears] = useState("5");
  const [currentSavings, setCurrentSavings] = useState("200000");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [monthlyExpenses, setMonthlyExpenses] = useState("");
  const [monthlyExistingEmi, setMonthlyExistingEmi] = useState("");

  const [calculating, setCalculating] = useState(false);
  const [result, setResult] = useState<GoalPlanningResult | null>(null);
  const [resultMeta, setResultMeta] = useState<{
    title: string;
    years: string;
    targetAmount: number;
  } | null>(null);

  const resultSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const d = parseOnboardingData();
    setMonthlyIncome(String(d.income));
    setMonthlyExpenses(String(d.expenses));
    setMonthlyExistingEmi(String(d.existingEmi));
  }, []);

  const displayGoalTitle =
    goalPreset === "custom"
      ? customGoalText.trim() || "Custom goal"
      : GOAL_PRESETS.find((p) => p.id === goalPreset)?.label ?? "Your goal";

  const runCalculate = useCallback(async () => {
    if (goalPreset === "custom" && !customGoalText.trim()) {
      toast.error("Write a short description of your custom goal.");
      return;
    }
    const t = Number(targetAmount);
    if (!Number.isFinite(t) || t <= 0) {
      toast.error("Enter a valid target amount.");
      return;
    }
    const y = Number(years);
    if (!Number.isFinite(y) || y <= 0) {
      toast.error("Enter how many years until you need the money.");
      return;
    }

    setCalculating(true);
    setResult(null);
    setResultMeta(null);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    const started = Date.now();
    const computed = computeGoalPlan({
      targetAmount: t,
      years: y,
      currentSavings: Number(currentSavings) || 0,
      monthlyIncome: Number(monthlyIncome) || 0,
      monthlyExpenses: Number(monthlyExpenses) || 0,
      monthlyExistingEmi: Number(monthlyExistingEmi) || 0,
    });

    const elapsed = Date.now() - started;
    if (elapsed < CALC_MIN_MS) {
      await new Promise((r) => setTimeout(r, CALC_MIN_MS - elapsed));
    }

    setResult(computed);
    setResultMeta({
      title: displayGoalTitle,
      years: String(years),
      targetAmount: t,
    });
    setCalculating(false);
  }, [
    goalPreset,
    customGoalText,
    targetAmount,
    years,
    currentSavings,
    monthlyIncome,
    monthlyExpenses,
    monthlyExistingEmi,
    displayGoalTitle,
  ]);

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-gradient-lime" />
            <span className="font-heading text-lg font-bold text-foreground">FinAdvisor</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/dashboard">Dashboard</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/">
                <Home className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-5xl px-4 py-8">
        <Link
          to="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-start gap-3"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Target className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="font-heading text-3xl font-bold text-foreground">Goal-based planning</h1>
            <p className="mt-1 text-muted-foreground">
              Enter your numbers, then run the calculator — we show how much to save each month and whether
              your current spending leaves room for it.
            </p>
          </div>
        </motion.div>

        <div className="flex flex-col gap-0">
          <Card className="border-border/80 w-full shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl">Your goal</CardTitle>
              <CardDescription className="max-w-3xl">
                Example: “Buy a house in 5 years” — set the amount you need and when you need it.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 sm:space-y-6">
              <div className="space-y-2">
                <Label>Goal type</Label>
                <Select value={goalPreset} onValueChange={setGoalPreset}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GOAL_PRESETS.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {GOAL_PRESETS.find((p) => p.id === goalPreset)?.hint}
                </p>
              </div>

              {goalPreset === "custom" && (
                <div className="space-y-2">
                  <Label htmlFor="gp-custom">Describe your goal</Label>
                  <Textarea
                    id="gp-custom"
                    placeholder='e.g. "Save for a master’s degree abroad in 4 years"'
                    value={customGoalText}
                    onChange={(e) => setCustomGoalText(e.target.value)}
                    rows={3}
                    className="resize-y min-h-[80px]"
                  />
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="gp-target">Target amount (₹)</Label>
                  <Input
                    id="gp-target"
                    type="number"
                    min={0}
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gp-years">Years to goal</Label>
                  <Input
                    id="gp-years"
                    type="number"
                    min={0.25}
                    step={0.5}
                    value={years}
                    onChange={(e) => setYears(e.target.value)}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                  <Label htmlFor="gp-current">Already saved toward this (₹)</Label>
                  <Input
                    id="gp-current"
                    type="number"
                    min={0}
                    value={currentSavings}
                    onChange={(e) => setCurrentSavings(e.target.value)}
                  />
                </div>
              </div>

              <div className="border-t border-border pt-5">
                <p className="mb-3 text-sm font-medium text-foreground">Cash flow (from profile — edit if needed)</p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="gp-inc">Monthly income (₹)</Label>
                    <Input
                      id="gp-inc"
                      type="number"
                      min={0}
                      value={monthlyIncome}
                      onChange={(e) => setMonthlyIncome(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gp-exp">Monthly expenses (₹)</Label>
                    <Input
                      id="gp-exp"
                      type="number"
                      min={0}
                      value={monthlyExpenses}
                      onChange={(e) => setMonthlyExpenses(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gp-emi">Existing EMIs (₹)</Label>
                    <Input
                      id="gp-emi"
                      type="number"
                      min={0}
                      value={monthlyExistingEmi}
                      onChange={(e) => setMonthlyExistingEmi(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-center py-8">
            <Button
              type="button"
              className="min-w-[200px] bg-gradient-lime px-10 font-semibold text-primary-foreground hover:opacity-90"
              size="lg"
              disabled={calculating}
              onClick={() => void runCalculate()}
            >
              {calculating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  Calculating…
                </>
              ) : (
                "Calculate plan"
              )}
            </Button>
          </div>

          <div
            ref={resultSectionRef}
            id="goal-plan-result"
            className="scroll-mt-24"
            aria-live="polite"
          >
            <Card className="relative w-full overflow-hidden border-border/80 shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl">Result</CardTitle>
                <CardDescription>
                  {resultMeta?.title ?? "Run the calculator to see your plan"}
                </CardDescription>
              </CardHeader>
              <CardContent className="min-h-[280px] space-y-4">
                <AnimatePresence mode="wait">
                  {calculating ? (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col items-center justify-center gap-6 py-10"
                    >
                    <div className="relative flex h-20 w-20 items-center justify-center">
                      <motion.div
                        className="absolute inset-0 rounded-full border-2 border-primary/20 border-t-primary"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 0.85, repeat: Infinity, ease: "linear" }}
                      />
                      <Target className="relative h-8 w-8 text-primary" />
                    </div>
                    <div className="space-y-2 text-center">
                      <p className="text-sm font-medium text-foreground">Crunching your numbers</p>
                      <motion.div
                        className="mx-auto h-1.5 max-w-[160px] overflow-hidden rounded-full bg-muted"
                        initial={false}
                      >
                        <motion.div
                          className="h-full rounded-full bg-gradient-lime"
                          initial={{ x: "-100%" }}
                          animate={{ x: "100%" }}
                          transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
                          style={{ width: "45%" }}
                        />
                      </motion.div>
                      <p className="text-xs text-muted-foreground">Matching savings to your budget…</p>
                    </div>
                  </motion.div>
                ) : result && resultMeta ? (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-4"
                  >
                    {result.alreadyUnderwater ? (
                      <div className="flex gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
                        <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
                        <div className="text-sm">
                          <p className="font-semibold text-destructive">Cash flow already negative</p>
                          <p className="mt-1 text-muted-foreground">
                            Expenses plus EMIs exceed income (₹{result.disposableMonthly.toLocaleString("en-IN")}{" "}
                            left per month). No room for new savings until you reduce spending or increase income.
                          </p>
                        </div>
                      </div>
                    ) : result.targetMetWithoutNewSavings ? (
                      <div className="flex gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                        <div className="text-sm">
                          <p className="font-semibold text-emerald-800 dark:text-emerald-200">
                            On track without extra monthly saves
                          </p>
                          <p className="mt-1 text-muted-foreground">
                            What you’ve already saved is projected to grow to about ₹
                            {result.futureValueOfCurrentSavings.toLocaleString("en-IN")} in {resultMeta.years}{" "}
                            years — enough for your ₹{resultMeta.targetAmount.toLocaleString("en-IN")} target.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Save each month
                          </p>
                          <p className="mt-1 font-heading text-3xl font-bold text-foreground">
                            ₹{result.requiredMonthlySave.toLocaleString("en-IN")}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            ≈ {result.saveAsPercentOfIncome}% of stated income · {result.months} months to go
                          </p>
                        </div>

                        <div className="rounded-lg bg-muted/50 p-3 text-sm">
                          <p className="text-muted-foreground">Free cash after spending & EMIs</p>
                          <p className="text-lg font-semibold text-foreground">
                            ₹{result.disposableMonthly.toLocaleString("en-IN")}/mo
                          </p>
                        </div>

                        {result.feasible ? (
                          <div className="flex gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                            <p className="text-sm text-foreground">
                              This fits your current budget: you have enough slack each month if you allocate it
                              consistently.
                            </p>
                          </div>
                        ) : (
                          <div className="flex gap-3 rounded-lg border border-amber-500/50 bg-amber-500/5 p-4">
                            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                            <div className="text-sm">
                              <p className="font-semibold text-amber-900 dark:text-amber-100">
                                Goal is tight or impossible on today’s numbers
                              </p>
                              <p className="mt-1 text-muted-foreground">
                                You’d need ₹{result.requiredMonthlySave.toLocaleString("en-IN")}/mo but only about ₹
                                {result.disposableMonthly.toLocaleString("en-IN")}/mo is available — short by ₹
                                {result.monthlyShortfall.toLocaleString("en-IN")}/mo. Try a longer timeline, a
                                smaller target, lower expenses, extra income, or a higher starting balance.
                              </p>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    <p className="text-xs text-muted-foreground">
                      Illustrative only — not investment advice. Growth on savings is estimated; taxes and fees are
                      not modeled.
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground"
                  >
                    <Target className="h-10 w-10 opacity-30" />
                    <p>Fill in your goal and cash flow, then tap</p>
                    <p className="font-medium text-foreground">Calculate plan</p>
                  </motion.div>
                )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default GoalPlanning;
