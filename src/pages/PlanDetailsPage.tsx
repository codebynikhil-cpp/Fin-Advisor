import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ExternalLink, Home, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { StarRating } from "@/components/recommendation/StarRating";
import { useAuth } from "@/context/AuthContext";
import { getPlanFromSession } from "@/lib/recommendationSession";
import { toast } from "sonner";
import type { RecommendedPlan } from "@/lib/api";
import { resolvePlanWebsite } from "@/lib/resolvePlanWebsite";

function formatCurrency(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

function DetailRows({ plan }: { plan: RecommendedPlan }) {
  const rows: { label: string; value: string }[] = [
    { label: "Tenure", value: plan.tenure },
    { label: "Max entry age", value: String(plan.max_age) },
    { label: "Eligibility", value: plan.eligibility_conditions },
    { label: "Engine score", value: String(plan.score) },
  ];

  if (plan.category === "health" || plan.category === "travel") {
    rows.push(
      { label: "Annual premium", value: formatCurrency(plan.premium ?? 0) },
      { label: "Coverage", value: formatCurrency(plan.coverage ?? 0) },
      { label: "Waiting period", value: `${plan.waiting_period ?? "—"} days` },
      {
        label: "Pre-existing cover",
        value: plan.pre_existing_cover ? "Yes" : "No",
      },
    );
  } else if (plan.category === "life") {
    rows.push(
      { label: "Annual premium", value: formatCurrency(plan.premium ?? 0) },
      { label: "Sum assured", value: formatCurrency(plan.coverage ?? 0) },
      { label: "Waiting period", value: `${plan.waiting_period ?? "—"} days` },
      {
        label: "Pre-existing cover",
        value: plan.pre_existing_cover ? "Yes" : "No",
      },
    );
  } else if (plan.category === "vehicle") {
    rows.push(
      { label: "Annual premium", value: formatCurrency(plan.premium ?? 0) },
      { label: "IDV / coverage", value: formatCurrency(plan.coverage ?? 0) },
      { label: "Vehicle type", value: plan.vehicle_type ?? "—" },
      { label: "Depreciation rate", value: `${plan.depreciation_rate ?? "—"}%` },
    );
  } else if (plan.category === "personal") {
    rows.push(
      { label: "Interest rate", value: `${plan.interest_rate ?? "—"}% p.a.` },
      { label: "Max loan", value: formatCurrency(plan.loan_amount ?? 0) },
      { label: "Min monthly income", value: formatCurrency(plan.income_min ?? 0) },
      { label: "Credit score required", value: `${plan.credit_score_required ?? "—"}+` },
    );
  } else {
    rows.push(
      { label: "Interest rate", value: `${plan.interest_rate ?? "—"}% p.a.` },
      { label: "Max loan", value: formatCurrency(plan.loan_amount ?? 0) },
      { label: "Loan cap (product)", value: formatCurrency(plan.property_value_limit ?? 0) },
    );
  }

  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {rows.map((r) => (
        <div key={r.label}>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{r.label}</dt>
          <dd className="mt-0.5 text-sm text-foreground">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const PlanDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const { plan, session } = useMemo(() => {
    if (!id) return { plan: null, session: null };
    return getPlanFromSession(id);
  }, [id]);

  const isAiPlan = session?.bestPlan?.id === plan?.id;

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out");
  };

  if (!plan) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-background/80 backdrop-blur-xl">
          <div className="container mx-auto flex h-14 items-center justify-between px-4">
            <Link to="/" className="font-heading font-bold">FinAdvisor</Link>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/recommendations">Back</Link>
            </Button>
          </div>
        </header>
        <main className="container mx-auto max-w-lg px-4 py-16 text-center">
          <h1 className="font-heading text-2xl font-bold">Plan not found</h1>
          <p className="mt-2 text-muted-foreground">
            Run a recommendation search first, then open a plan from the results.
          </p>
          <Button className="mt-6" asChild>
            <Link to="/recommendations">Go to recommendations</Link>
          </Button>
        </main>
      </div>
    );
  }

  const outbound = resolvePlanWebsite(plan);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-gradient-lime" />
            <span className="font-heading text-lg font-bold">FinAdvisor</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/recommendations">Results</Link>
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

      <motion.main
        className="container mx-auto max-w-3xl px-4 py-8"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <button
          type="button"
          onClick={() => navigate("/recommendations")}
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {plan.category.replace(/^\w/, (c) => c.toUpperCase())}
            </p>
            <h1 className="font-heading mt-1 text-3xl font-bold text-foreground">{plan.name}</h1>
          </div>
          <StarRating value={plan.ratingOutOf5 ?? 3} className="sm:pt-1" />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {plan.badges?.map((b) => (
            <Badge key={b} variant="secondary">
              {b}
            </Badge>
          ))}
          {plan.smartLabels?.map((b) => (
            <Badge key={b} variant="outline">
              {b}
            </Badge>
          ))}
        </div>

        <div className="mt-6 space-y-1">
          <Button size="sm" className="bg-gradient-lime text-primary-foreground hover:opacity-90" asChild>
            <a href={outbound.href} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-4 w-4" aria-hidden />
              {outbound.label}
            </a>
          </Button>
          {outbound.linkKind === "browse" ? (
            <p className="text-xs text-muted-foreground">
              Opens a comparison site — confirm the exact product with the insurer.
            </p>
          ) : null}
        </div>

        <Card className="mt-8 border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg">Key highlights</CardTitle>
            <CardDescription>What stands out for this product</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
              {plan.special_features?.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-lg">Full details</CardTitle>
          </CardHeader>
          <CardContent>
            <DetailRows plan={plan} />
          </CardContent>
        </Card>

        {(session?.explanation || session?.comparisonSummary) && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">Advisor note</CardTitle>
              <CardDescription>From the latest recommendation run</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              {session.explanation ? <p>{session.explanation}</p> : null}
              {session.comparisonSummary ? <p>{session.comparisonSummary}</p> : null}
            </CardContent>
          </Card>
        )}

        {isAiPlan && session && (session.prosCons.pros.length > 0 || session.prosCons.cons.length > 0) ? (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">AI pros & cons</CardTitle>
              <CardDescription>Tied to the top recommended plan from your session</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Pros</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sm">
                    {session.prosCons.pros.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Cons</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sm">
                    {session.prosCons.cons.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <Separator className="my-10" />

        <p className="text-center text-xs text-muted-foreground">
          {session?.disclaimer
            ?? "Figures are model-generated and indicative. Confirm premiums, rates, and eligibility with the issuer before buying or borrowing."}
        </p>
      </motion.main>
    </div>
  );
};

export default PlanDetailsPage;
