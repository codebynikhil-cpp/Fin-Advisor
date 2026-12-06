import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ExternalLink, Home, LogOut, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CategorySelector } from "@/components/recommendation/CategorySelector";
import { DynamicForm, type DynamicFormState } from "@/components/recommendation/DynamicForm";
import { PlanCard } from "@/components/recommendation/PlanCard";
import { RecommendationLoadingExperience } from "@/components/recommendation/RecommendationLoadingExperience";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import {
  fetchRecommendations,
  type RecommendCategory,
  type RecommendResponse,
  type RecommendUserProfile,
} from "@/lib/api";
import { loadRecommendSession, saveRecommendSession } from "@/lib/recommendationSession";
import { resolvePlanWebsite } from "@/lib/resolvePlanWebsite";

const defaultForm = (): DynamicFormState => ({
  age: "32",
  income: "",
  budget: "12000",
  hasDisease: false,
  creditScore: "",
  vehicleType: "",
  loanAmount: "",
  propertyValue: "",
});

const Recommendations = () => {
  const { signOut } = useAuth();
  const [category, setCategory] = useState<RecommendCategory>("health");
  const [form, setForm] = useState<DynamicFormState>(defaultForm);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RecommendResponse | null>(null);

  useEffect(() => {
    const cached = loadRecommendSession();
    if (cached) {
      setResult(cached);
      setCategory(cached.category);
    }

    try {
      const raw = localStorage.getItem("finadvisor_onboarding");
      if (!raw) return;
      const o = JSON.parse(raw) as { income?: number; desiredAmount?: number };
      setForm((f) => {
        const next = { ...f };
        if (typeof o.income === "number" && o.income > 0) {
          next.income = String(o.income);
          next.budget = String(Math.max(5000, Math.round(o.income * 0.15)));
        }
        if (typeof o.desiredAmount === "number" && o.desiredAmount > 0) {
          next.loanAmount = String(o.desiredAmount);
        }
        if (!next.creditScore) next.creditScore = "720";
        return next;
      });
    } catch {
      
    }
  }, []);

  const buildUserProfile = useCallback((): RecommendUserProfile => {
    const age = Number(form.age);
    const income = Number(form.income);
    const cs = form.creditScore.trim();
    const credit_score =
      cs !== "" && !Number.isNaN(Number(cs)) ? Number(cs) : undefined;

    const withOptionalCibil = { age, income, ...(credit_score != null && { credit_score }) };

    if (category === "health") {
      return { ...withOptionalCibil, budget: Number(form.budget), has_disease: form.hasDisease };
    }
    if (category === "vehicle") {
      return {
        ...withOptionalCibil,
        budget: Number(form.budget),
        vehicle_type: form.vehicleType || undefined,
      };
    }
    if (category === "travel" || category === "life") {
      return { ...withOptionalCibil, budget: Number(form.budget), has_disease: form.hasDisease };
    }
    if (category === "personal") {
      return {
        age,
        income,
        credit_score: Number(form.creditScore),
        loanAmount: Number(form.loanAmount),
      };
    }
    return {
      ...withOptionalCibil,
      loanAmount: Number(form.loanAmount),
      propertyValue: Number(form.propertyValue),
    };
  }, [category, form]);

  const handleRecommend = useCallback(async () => {
    setLoading(true);
    setResult(null);
    const minWait = new Promise((r) => setTimeout(r, 1000));
    try {
      const userProfile = buildUserProfile();
      const [data] = await Promise.all([
        fetchRecommendations({ userProfile, category }),
        minWait,
      ]);
      saveRecommendSession(data);
      setResult(data);
      toast.success("Recommendations ready");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load recommendations");
    } finally {
      setLoading(false);
    }
  }, [buildUserProfile, category]);

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out");
  };

  const onCategoryChange = (c: RecommendCategory) => {
    setCategory(c);
    setResult(null);
  };

  const bestId = result?.bestPlan?.id;

  const showEmpty = result && (!result.plans || result.plans.length === 0);

  const aiBlock = useMemo(() => {
    if (!result?.bestPlan) return null;
    const topOutbound = resolvePlanWebsite(result.bestPlan);
    return (
      <Card className="border-border/80">
        <CardHeader>
          <CardTitle className="text-lg">AI narrative</CardTitle>
          <CardDescription>Summary for your top match and shortlist</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="leading-relaxed text-foreground">{result.explanation}</p>
          {result.comparisonSummary ? (
            <p className="text-muted-foreground">{result.comparisonSummary}</p>
          ) : null}
          <div className="pt-1">
            <Button variant="outline" size="sm" className="text-xs" asChild>
              <a href={topOutbound.href} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                {topOutbound.label} (top pick)
              </a>
            </Button>
          </div>
          {(result.prosCons.pros.length > 0 || result.prosCons.cons.length > 0) && (
            <>
              <Separator />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Pros</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    {result.prosCons.pros.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Cons</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    {result.prosCons.cons.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    );
  }, [result]);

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
              <Link to="/"><Home className="h-4 w-4" /></Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 py-8">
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
          transition={{ duration: 0.4 }}
        >
          <h1 className="font-heading text-3xl font-bold text-foreground flex flex-wrap items-center gap-2">
            <Sparkles className="h-8 w-8 text-primary shrink-0" />
            AI Recommendations
          </h1>
          <p className="mt-1 max-w-2xl text-muted-foreground">
          </p>
        </motion.div>

        <motion.div
          className="mt-8 space-y-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.08, duration: 0.35 }}
        >
          <CategorySelector value={category} onChange={onCategoryChange} />
          <DynamicForm
            category={category}
            values={form}
            onChange={setForm}
            onSubmit={() => void handleRecommend()}
            loading={loading}
          />
        </motion.div>

        {loading && <RecommendationLoadingExperience />}

        <AnimatePresence mode="wait">
          {!loading && result && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mt-12 space-y-10"
            >
              {showEmpty ? (
                <Card className="border-amber-500/40">
                  <CardHeader>
                    <CardTitle>No matching plans</CardTitle>
                    <CardDescription>{result.explanation}</CardDescription>
                  </CardHeader>
                </Card>
              ) : (
                <>
                  {result.disclaimer && (
                    <p className="text-center text-xs text-muted-foreground max-w-3xl mx-auto">
                      {result.disclaimer}
                    </p>
                  )}
                  {aiBlock}

                  <div>
                    <h2 className="font-heading text-xl font-semibold text-foreground">
                      All matching plans ({result.plans.length})
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Sorted by match score. The top pick uses a highlighted frame.
                    </p>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {result.plans.map((p, i) => (
                        <PlanCard
                          key={p.id}
                          plan={p}
                          index={i}
                          isTopPick={Boolean(bestId && p.id === bestId)}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Recommendations;
