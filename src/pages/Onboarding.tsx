import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { fetchOnboarding, saveOnboarding } from "@/lib/api";

const steps = [
  {
    title: "What's your monthly income?",
    subtitle: "This helps us calculate your affordability.",
    field: "income",
    type: "number" as const,
    placeholder: "e.g. 75000",
    prefix: "₹",
  },
  {
    title: "What are your monthly expenses?",
    subtitle: "Include rent, utilities, groceries, etc.",
    field: "expenses",
    type: "number" as const,
    placeholder: "e.g. 30000",
    prefix: "₹",
  },
  {
    title: "Any existing EMIs?",
    subtitle: "Total of all current loan EMIs per month.",
    field: "existingEmi",
    type: "number" as const,
    placeholder: "e.g. 10000",
    prefix: "₹",
  },
  {
    title: "What type of loan are you considering?",
    subtitle: "This helps us tailor our analysis.",
    field: "loanType",
    type: "select" as const,
    options: ["Home Loan", "Personal Loan", "Car Loan", "Education Loan", "Business Loan"],
  },
  {
    title: "How much do you want to borrow?",
    subtitle: "An approximate amount is fine.",
    field: "desiredAmount",
    type: "number" as const,
    placeholder: "e.g. 2500000",
    prefix: "₹",
  },
  {
    title: "Preferred loan tenure?",
    subtitle: "In years.",
    field: "tenure",
    type: "select" as const,
    options: ["1 year", "3 years", "5 years", "10 years", "15 years", "20 years", "30 years"],
  },
];

const Onboarding = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEditMode = searchParams.get("edit") === "1";
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checkingExisting, setCheckingExisting] = useState(true);

  useEffect(() => {
    const checkExistingOnboarding = async () => {
      try {
        const { onboarding } = await fetchOnboarding();
        if (onboarding) {
          localStorage.setItem("finadvisor_onboarding", JSON.stringify(onboarding));

          if (isEditMode) {
            setAnswers({
              income: String(onboarding.income ?? ""),
              expenses: String(onboarding.expenses ?? ""),
              existingEmi: String(onboarding.existingEmi ?? ""),
              loanType: String(onboarding.loanType ?? ""),
              desiredAmount: String(onboarding.desiredAmount ?? ""),
              tenure: String(onboarding.tenure ?? ""),
            });
          } else {
            navigate("/dashboard", { replace: true });
            return;
          }
        }
      } catch {
        
      }

      setCheckingExisting(false);
    };

    checkExistingOnboarding();
  }, [isEditMode, navigate]);

  const progress = ((current + 1) / steps.length) * 100;
  const step = steps[current];

  const handleNext = async () => {
    if (current < steps.length - 1) {
      setCurrent(current + 1);
    } else {
      const payload = {
        income: Number(answers.income),
        expenses: Number(answers.expenses),
        existingEmi: Number(answers.existingEmi),
        loanType: answers.loanType,
        desiredAmount: Number(answers.desiredAmount),
        tenure: answers.tenure,
      };

      localStorage.setItem("finadvisor_onboarding", JSON.stringify(payload));

      try {
        await saveOnboarding(payload);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not save onboarding";
        toast.error(message);
      }

      navigate("/dashboard");
    }
  };

  const handleBack = () => {
    if (current > 0) setCurrent(current - 1);
  };

  const setValue = (val: string) => {
    setAnswers({ ...answers, [step.field]: val });
  };

  const currentValue = answers[step.field] || "";

  if (checkingExisting) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {}
      <div className="h-1 bg-secondary">
        <motion.div
          className="h-full bg-gradient-lime"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-lg">
          <div className="mb-4 text-sm text-muted-foreground">
            Step {current + 1} of {steps.length}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={current}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.3 }}
            >
              <h1 className="font-heading text-3xl font-bold text-foreground">{step.title}</h1>
              <p className="mt-2 text-muted-foreground">{step.subtitle}</p>

              <div className="mt-8">
                {step.type === "number" && (
                  <div className="relative">
                    {step.prefix && (
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                        {step.prefix}
                      </span>
                    )}
                    <Input
                      type="number"
                      placeholder={step.placeholder}
                      value={currentValue}
                      onChange={(e) => setValue(e.target.value)}
                      className={`py-6 text-lg bg-secondary border-border text-foreground ${step.prefix ? "pl-10" : ""}`}
                    />
                  </div>
                )}
                {step.type === "select" && (
                  <Select value={currentValue} onValueChange={setValue}>
                    <SelectTrigger className="py-6 text-lg bg-secondary border-border text-foreground">
                      <SelectValue placeholder="Select an option" />
                    </SelectTrigger>
                    <SelectContent>
                      {step.options?.map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-12 flex items-center justify-between">
            <Button variant="ghost" onClick={handleBack} disabled={current === 0} className="text-muted-foreground">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
            <Button onClick={handleNext} disabled={!currentValue} className="bg-gradient-lime text-primary-foreground font-semibold hover:opacity-90">
              {current === steps.length - 1 ? (
                <>
                  View Dashboard <CheckCircle className="ml-2 h-4 w-4" />
                </>
              ) : (
                <>
                  Next <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
