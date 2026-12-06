import { useCallback, useRef, useState, useEffect, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, Landmark, Loader2, LogOut, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import {
  analyzeBankStatements,
  fetchOnboarding,
  isPdfLikeFile,
  saveOnboarding,
  type BankStatementAnalysis,
} from "@/lib/api";
import { toast } from "sonner";

const MAX_FILES = 6;
const MIN_RECOMMENDED = 4;

function formatInr(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

const BankStatementAnalysisPage = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [analysis, setAnalysis] = useState<BankStatementAnalysis | null>(null);

  
  useEffect(() => {
    const checkBackgroundAnalysis = () => {
      
      const analysisState = localStorage.getItem('bankAnalysisState');
      if (analysisState) {
        const state = JSON.parse(analysisState);
        if (state.isRunning) {
          setLoading(true);
          toast.info("Bank statement analysis is running in background...");
        }
      }

      
      const savedResults = localStorage.getItem('bankAnalysisResults');
      if (savedResults) {
        const results = JSON.parse(savedResults);
        setAnalysis(results);
        toast.success("Previous analysis results loaded!");
      }
    };

    checkBackgroundAnalysis();
  }, []);

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out");
  };

  const onPickFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const list = input.files;
    if (!list?.length) {
      input.value = "";
      return;
    }
    // Copy FileList before clearing the input — in Edge/Chrome, resetting `value`
    // can invalidate the list and drop the selection.
    const picked = Array.from(list);
    input.value = "";

    const next: File[] = [];
    for (const f of picked) {
      if (!isPdfLikeFile(f)) {
        toast.error(`${f.name} is not a PDF`);
        continue;
      }
      next.push(f);
    }
    if (picked.length > 0 && next.length === 0) {
      toast.error("Could not add files. Choose PDFs (.pdf).");
      return;
    }
    setFiles((prev) => {
      const merged = [...prev, ...next].slice(0, MAX_FILES);
      if (prev.length + next.length > MAX_FILES) {
        toast.message(`Using first ${MAX_FILES} files (max ${MAX_FILES})`);
      }
      return merged;
    });
    setAnalysis(null);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setAnalysis(null);
  };

  const runAnalysis = async () => {
    if (files.length === 0) {
      toast.error("Add at least one PDF statement");
      return;
    }
    setLoading(true);
    setAnalysis(null);
    
    
    const analysisState = {
      isRunning: true,
      files: files.map(f => ({ name: f.name, size: f.size })),
      startTime: Date.now()
    };
    localStorage.setItem('bankAnalysisState', JSON.stringify(analysisState));
    
    toast.info("Analysis started! You can navigate to other pages while it processes in the background.");
    
    try {
      const result = await analyzeBankStatements(files);
      setAnalysis(result);
      
      
      localStorage.removeItem('bankAnalysisState');
      localStorage.setItem('bankAnalysisResults', JSON.stringify(result));
      
      toast.success("Analysis complete! Results are ready to view.");
    } catch (err) {
      localStorage.removeItem('bankAnalysisState');
      toast.error(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const applyToProfile = useCallback(async () => {
    if (!analysis) {
      return;
    }
    setApplying(true);
    try {
      const { onboarding } = await fetchOnboarding();
      if (!onboarding) {
        toast.error("Complete onboarding first, then you can apply these numbers.");
        setApplying(false);
        return;
      }
      const payload = {
        ...onboarding,
        income: analysis.estimatedMonthlyIncome,
        expenses: analysis.estimatedMonthlyExpenses,
        existingEmi: analysis.estimatedExistingEmiPerMonth,
      };
      await saveOnboarding(payload);
      localStorage.setItem("finadvisor_onboarding", JSON.stringify(payload));
      toast.success("Dashboard profile updated from your statements");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setApplying(false);
    }
  }, [analysis, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-xl">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <span className="font-heading text-xl sm:text-2xl font-bold text-slate-900">FinAdvisor</span>
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <Button variant="ghost" size="sm" asChild className="text-slate-600 hover:text-slate-900">
              <Link to="/dashboard">Dashboard</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild className="text-slate-600 hover:text-slate-900">
              <Link to="/recommendations" className="text-xs sm:text-sm">
                AI Recommendations
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild className="text-slate-600 hover:text-slate-900">
              <Link to="/">
                <Home className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-slate-600 hover:text-slate-900">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-2 flex items-center gap-2 text-emerald-600">
            <Landmark className="h-8 w-8 shrink-0" />
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900">Bank Statement Analysis</h1>
          </div>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
            Upload your last{" "}
            <strong className="font-medium text-slate-800">{MIN_RECOMMENDED}–{MAX_FILES} months</strong> of bank
            statements (PDF). Our AI reads real credits, debits, and recurring patterns so estimated income, spending,
            and EMIs reflect your actual behaviour—not only what you typed during onboarding. That makes affordability
            scores and dashboard metrics more accurate.
          </p>
        </motion.div>

        <Card className="mt-8 border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="font-heading text-lg text-slate-900">Upload statements</CardTitle>
            <CardDescription className="text-slate-500">
              PDF only, up to {MAX_FILES} files ({MIN_RECOMMENDED}+ months recommended). Each file up to 16 MB.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,application/pdf,application/x-pdf"
              multiple
              className="hidden"
              onChange={onPickFiles}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-slate-200"
                onClick={() => inputRef.current?.click()}
                disabled={files.length >= MAX_FILES}
              >
                <Upload className="mr-2 h-4 w-4 text-emerald-600" />
                Add PDFs
              </Button>
              <Button
                type="button"
                className="bg-gradient-lime font-semibold text-primary-foreground hover:opacity-90"
                disabled={loading || files.length === 0}
                onClick={runAnalysis}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing…
                  </>
                ) : (
                  "Analyze with AI"
                )}
              </Button>
            </div>

            {files.length > 0 && (
              <ul className="rounded-lg border border-slate-200 divide-y divide-slate-100 bg-white">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="truncate text-slate-700">{f.name}</span>
                    <button
                      type="button"
                      className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      onClick={() => removeFile(i)}
                      aria-label={`Remove ${f.name}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {files.length > 0 && files.length < MIN_RECOMMENDED && (
              <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-md px-3 py-2">
                For more reliable estimates, add at least {MIN_RECOMMENDED} monthly statements if you have them.
              </p>
            )}
          </CardContent>
        </Card>

        {analysis && (
          <Card className="mt-6 border-emerald-100 shadow-sm bg-emerald-50/20">
            <CardHeader>
              <CardTitle className="font-heading text-lg text-slate-900">Estimated from your statements</CardTitle>
              <CardDescription className="text-slate-600">{analysis.monthsEvidence}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Monthly income</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900">
                    {formatInr(analysis.estimatedMonthlyIncome)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Monthly expenses (total)</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900">
                    {formatInr(analysis.estimatedMonthlyExpenses)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Est. EMIs / month</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900">
                    {formatInr(analysis.estimatedExistingEmiPerMonth)}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-2">Spending breakdown (avg. per month)</h3>
                <p className="text-xs text-slate-500 mb-3">
                  Estimated from your debits by category (shopping, ATM, bills, etc.). Amounts are in INR.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border-2 border-emerald-100 bg-white p-4 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Shopping</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">{formatInr(analysis.monthlyShoppingINR)}</p>
                    <p className="mt-1 text-xs text-slate-500">E‑commerce, POS, retail merchants</p>
                  </div>
                  <div className="rounded-lg border-2 border-emerald-100 bg-white p-4 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">ATM / cash</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">{formatInr(analysis.monthlyATMWithdrawalsINR)}</p>
                    <p className="mt-1 text-xs text-slate-500">ATM withdrawals &amp; similar cash outflows</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
                  {[
                    { label: "Food & dining", v: analysis.monthlyFoodAndDiningINR },
                    { label: "Utilities & bills", v: analysis.monthlyUtilitiesAndBillsINR },
                    { label: "UPI / digital", v: analysis.monthlyUPIAndDigitalINR },
                    { label: "Fuel & travel", v: analysis.monthlyFuelAndTravelINR },
                    { label: "Healthcare", v: analysis.monthlyHealthcareINR },
                    { label: "Entertainment", v: analysis.monthlyEntertainmentINR },
                    { label: "Transfers & other", v: analysis.monthlyTransfersAndOthersINR },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="rounded-md border border-slate-200 bg-white px-3 py-2"
                    >
                      <p className="text-[11px] font-medium text-slate-500 leading-tight">{row.label}</p>
                      <p className="font-semibold text-slate-900 tabular-nums">{formatInr(row.v)}</p>
                    </div>
                  ))}
                </div>
              </div>

              {analysis.categoryBreakdown.length > 0 ? (
                <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                  <div className="border-b border-slate-100 bg-slate-50 px-4 py-2">
                    <h3 className="text-sm font-semibold text-slate-900">Category detail (from statements)</h3>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {analysis.categoryBreakdown.map((row, idx) => (
                      <div key={`${row.category}-${idx}`} className="px-4 py-3 text-sm">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-medium text-slate-900">{row.category}</span>
                          <span className="font-semibold text-slate-900 tabular-nums">{formatInr(row.amountPerMonth)}</span>
                        </div>
                        {row.basis ? (
                          <p className="mt-1 text-xs text-slate-500 leading-relaxed">{row.basis}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {analysis.recurringPayments.length > 0 ? (
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <h3 className="text-sm font-semibold text-slate-900 mb-2">Recurring debits (approx. / month)</h3>
                  <ul className="space-y-2 text-sm">
                    {analysis.recurringPayments.map((r, idx) => (
                      <li key={`${r.name}-${idx}`} className="flex justify-between gap-2 border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                        <span className="text-slate-700">{r.name}</span>
                        <span className="font-medium text-slate-900 tabular-nums shrink-0">{formatInr(r.approxMonthlyINR)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {analysis.notablePatterns.length > 0 ? (
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <h3 className="text-sm font-semibold text-slate-900 mb-2">Key numbers</h3>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                    {analysis.notablePatterns.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {analysis.spendingInsights ? (
                <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700 leading-relaxed">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Summary</p>
                  {analysis.spendingInsights}
                </div>
              ) : null}
              {analysis.disclaimer ? (
                <p className="text-xs text-slate-500">{analysis.disclaimer}</p>
              ) : null}
              <Button
                type="button"
                className="w-full sm:w-auto bg-gradient-lime font-semibold text-primary-foreground hover:opacity-90"
                disabled={applying}
                onClick={applyToProfile}
              >
                {applying ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Apply to financial profile & dashboard"
                )}
              </Button>
              <p className="text-xs text-slate-500">
                Updates only <strong className="font-medium text-slate-700">income</strong>,{" "}
                <strong className="font-medium text-slate-700">expenses</strong>, and{" "}
                <strong className="font-medium text-slate-700">existing EMIs</strong>. Loan type, amount, and tenure
                stay as you set them in onboarding.
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default BankStatementAnalysisPage;
