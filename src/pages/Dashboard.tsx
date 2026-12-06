import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { LogOut, Home, Sparkles, FileText, Loader2, Target, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseOnboardingData, useFinancialCalcs, calcEmi } from "@/lib/financial-calc";
import AffordabilityGauge from "@/components/dashboard/AffordabilityGauge";
import RiskGauge from "@/components/dashboard/RiskGauge";
import BudgetPieChart from "@/components/dashboard/BudgetPieChart";
import ShapChart from "@/components/dashboard/ShapChart";
import WhatIfSimulator from "@/components/dashboard/WhatIfSimulator";
import LoanComparison from "@/components/dashboard/LoanComparison";
import GoalConflictDetector from "@/components/dashboard/GoalConflictDetector";
import RecoveryTimeline from "@/components/dashboard/RecoveryTimeline";
import ChatBubble from "@/components/dashboard/ChatBubble";
import MetricCard from "@/components/dashboard/MetricCard";
import { fetchOnboarding, isPdfLikeFile, summarizePdf } from "@/lib/api";
import EditProfileMenu from "@/components/dashboard/EditProfileMenu";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

const Dashboard = () => {
  const { signOut } = useAuth();
  const [baseData, setBaseData] = useState(parseOnboardingData());
  const [hasServerOnboarding, setHasServerOnboarding] = useState(false);
  const [salaryMultiplier, setSalaryMultiplier] = useState(1);
  const [pdfData, setPdfData] = useState<{ summary: string; keywords: string[]; mainTopics: string[]; tableData: { item: string; value: string }[]; goodForYou: string; badForYou: string } | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [bankAnalysisRunning, setBankAnalysisRunning] = useState(false);

  const refreshOnboardingFromServer = useCallback(async () => {
    try {
      const { onboarding } = await fetchOnboarding();
      if (onboarding) {
        localStorage.setItem("finadvisor_onboarding", JSON.stringify(onboarding));
        setBaseData(parseOnboardingData());
        setHasServerOnboarding(true);
      }
    } catch {
      
    }
  }, []);

  useEffect(() => {
    const loadOnboarding = async () => {
      try {
        const { onboarding } = await fetchOnboarding();

        if (!onboarding) {
          return;
        }

        setHasServerOnboarding(true);
        localStorage.setItem("finadvisor_onboarding", JSON.stringify(onboarding));
        setBaseData(parseOnboardingData());
      } catch {
        
      }
    };

    
    const checkBankAnalysis = () => {
      const analysisState = localStorage.getItem('bankAnalysisState');
      if (analysisState) {
        const state = JSON.parse(analysisState);
        if (state.isRunning) {
          setBankAnalysisRunning(true);
        }
      }
    };

    
    const pollAnalysis = setInterval(() => {
      const analysisState = localStorage.getItem('bankAnalysisState');
      if (!analysisState && bankAnalysisRunning) {
        setBankAnalysisRunning(false);
        const results = localStorage.getItem('bankAnalysisResults');
        if (results) {
          toast.success("Bank statement analysis completed! View your results in the Bank Statement Analysis tab.");
        }
        clearInterval(pollAnalysis);
      }
    }, 2000);

    loadOnboarding();
    checkBankAnalysis();

    return () => clearInterval(pollAnalysis);
  }, [bankAnalysisRunning]);

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out");
  };

  const handlePdfButtonClick = () => {
    pdfInputRef.current?.click();
  };

  const handlePdfSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) {
      return;
    }
    if (!isPdfLikeFile(file)) {
      toast.error("Please choose a PDF file (.pdf)");
      return;
    }
    setPdfLoading(true);
    setPdfData(null);
    try {
      const data = await summarizePdf(file);
      setPdfData(data);
      toast.success("Summary ready");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not summarize PDF");
    } finally {
      setPdfLoading(false);
    }
  };

  const adjustedData = useMemo(() => ({
    ...baseData,
    income: Math.round(baseData.income * salaryMultiplier),
  }), [baseData, salaryMultiplier]);

  const calcs = useFinancialCalcs(adjustedData);

  return (
    <div className="min-h-screen bg-background">
      {}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-xl">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <span className="font-heading text-xl sm:text-2xl font-bold text-slate-900">FinAdvisor</span>
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="outline" size="sm" asChild className="border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-emerald-900">
              <Link to="/goal-planning" className="inline-flex items-center gap-1.5">
                <Target className="h-4 w-4 shrink-0" />
                <span className="text-xs sm:text-sm font-medium">Goal planning</span>
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild className="border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-emerald-900">
              <Link to="/bank-statements" className="inline-flex items-center gap-1.5 max-w-[11rem] sm:max-w-none">
                <Landmark className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="text-xs sm:text-sm font-medium truncate sm:whitespace-normal">
                  Bank Statement Analysis
                </span>
                {bankAnalysisRunning && (
                  <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" title="Analysis running in background" />
                )}
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild className="border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-emerald-900">
              <Link to="/recommendations" className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="text-xs sm:text-sm font-medium">AI Recommendations</span>
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild className="text-slate-600 hover:text-slate-900">
              <Link to="/"><Home className="h-4 w-4" /></Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-slate-600 hover:text-slate-900">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 bg-slate-50/50 min-h-[calc(100vh-4rem)]">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="font-heading text-3xl font-bold text-slate-900">Your Financial Dashboard</h1>
              <p className="mt-1 text-slate-500">Real-time analysis based on your financial profile.</p>
            </div>
            <EditProfileMenu
              baseSnapshot={baseData}
              hasServerOnboarding={hasServerOnboarding}
              onOnboardingUpdated={refreshOnboardingFromServer}
            />
          </div>
        </motion.div>

        <Card className="mb-8 border-slate-200 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="font-heading text-lg text-slate-900 flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-600" />
              Document Summary
            </CardTitle>
            <CardDescription className="text-slate-500">Upload a PDF (statements, agreements, notices) to extract and summarize the content.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={handlePdfSelected}
            />
            <Button type="button" variant="outline" disabled={pdfLoading} onClick={handlePdfButtonClick} className="border-slate-200 hover:bg-slate-50 text-slate-700">
              {pdfLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-600" />
                  Analyzing…
                </>
              ) : (
                <>
                  <FileText className="mr-2 h-4 w-4 text-emerald-600" />
                  Upload PDF
                </>
              )}
            </Button>
            {pdfData ? (
              <div className="space-y-6">
                {}
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-2">Summary</h4>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-700">
                    {pdfData.summary}
                  </div>
                </div>

                {}
                {pdfData.keywords.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 mb-2">Keywords</h4>
                    <div className="flex flex-wrap gap-2">
                      {pdfData.keywords.map((keyword, i) => (
                        <span key={i} className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 text-xs text-emerald-700">
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {}
                {pdfData.mainTopics.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 mb-2">Main Topics</h4>
                    <ul className="space-y-1">
                      {pdfData.mainTopics.map((topic, i) => (
                        <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                          <span className="text-emerald-600 mt-0.5">•</span>
                          {topic}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {}
                {pdfData.tableData.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 mb-2">Key Information</h4>
                    <div className="rounded-lg border border-slate-200 overflow-hidden">
                      <table className="w-full text-sm">
                        <tbody>
                          {pdfData.tableData.map((row, i) => (
                            <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                              <td className="py-2 px-3 font-medium text-slate-700 border-b border-slate-100 w-1/3">{row.item}</td>
                              <td className="py-2 px-3 text-slate-600 border-b border-slate-100">{row.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {}
                {(pdfData.goodForYou || pdfData.badForYou) && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 mb-3">Financial Analysis</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {pdfData.goodForYou && (
                        <div className="rounded-lg border border-green-200 bg-green-50/50 p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-2 h-2 rounded-full bg-green-500"></div>
                            <h5 className="text-sm font-semibold text-green-800">Good For You</h5>
                          </div>
                          <div className="text-sm text-green-700 leading-relaxed whitespace-pre-line">
                            {pdfData.goodForYou}
                          </div>
                        </div>
                      )}
                      {pdfData.badForYou && (
                        <div className="rounded-lg border border-red-200 bg-red-50/50 p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-2 h-2 rounded-full bg-red-500"></div>
                            <h5 className="text-sm font-semibold text-red-800">Bad For You</h5>
                          </div>
                          <div className="text-sm text-red-700 leading-relaxed whitespace-pre-line">
                            {pdfData.badForYou}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>

        {}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard label="FOIR" value={`${calcs.foir.toFixed(1)}%`} description="Fixed Obligation to Income Ratio" status={calcs.foir < 40 ? "good" : calcs.foir < 55 ? "warn" : "bad"} />
          <MetricCard label="Max Safe Loan" value={`₹${(calcs.maxSafeLoan / 100000).toFixed(1)}L`} description="Based on 40% income rule" />
          <MetricCard label="Safe EMI Range" value={`₹${calcs.safeEmiRange.min.toLocaleString()} - ₹${calcs.safeEmiRange.max.toLocaleString()}`} description="Monthly EMI you can afford" />
          <MetricCard label="Monthly Income" value={`₹${adjustedData.income.toLocaleString()}`} description={salaryMultiplier < 1 ? `Simulated ${Math.round(salaryMultiplier * 100)}%` : "Current"} />
        </div>

        {}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <AffordabilityGauge score={calcs.affordabilityScore} />
          <RiskGauge score={calcs.affordabilityScore} riskLevel={calcs.riskLevel} />
          <BudgetPieChart data={adjustedData} />
          <ShapChart factors={calcs.shapFactors} />
          <WhatIfSimulator value={salaryMultiplier} onChange={setSalaryMultiplier} data={adjustedData} calcs={calcs} />
          <LoanComparison data={adjustedData} />
          <GoalConflictDetector data={adjustedData} calcs={calcs} />
          <RecoveryTimeline data={adjustedData} />
        </div>
      </main>

      <ChatBubble />
    </div>
  );
};

export default Dashboard;
