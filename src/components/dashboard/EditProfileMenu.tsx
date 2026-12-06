import { useEffect, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FinancialData } from "@/lib/financial-calc";
import { patchOnboardingField, type OnboardingEditField } from "@/lib/api";
import { toast } from "sonner";

const LOAN_TYPES = ["Home Loan", "Personal Loan", "Car Loan", "Education Loan", "Business Loan"] as const;

const TENURE_OPTIONS = ["1 year", "3 years", "5 years", "10 years", "15 years", "20 years", "30 years"] as const;

const MENU_ITEMS: { field: OnboardingEditField; label: string }[] = [
  { field: "income", label: "Monthly income" },
  { field: "expenses", label: "Monthly expenses" },
  { field: "existingEmi", label: "Existing EMIs" },
  { field: "loanType", label: "Type of loan" },
  { field: "desiredAmount", label: "Loan amount" },
  { field: "tenure", label: "Loan tenure" },
];

function tenureYearsToOption(years: number): string {
  const found = TENURE_OPTIONS.find((o) => {
    const m = o.match(/\d+/);
    return m !== null && Number(m[0]) === years;
  });
  return found ?? "5 years";
}

type EditProfileMenuProps = {
  baseSnapshot: FinancialData;
  hasServerOnboarding: boolean;
  onOnboardingUpdated: () => void | Promise<void>;
};

const EditProfileMenu = ({ baseSnapshot, hasServerOnboarding, onOnboardingUpdated }: EditProfileMenuProps) => {
  const [editField, setEditField] = useState<OnboardingEditField | null>(null);
  const [numValue, setNumValue] = useState("");
  const [loanTypeValue, setLoanTypeValue] = useState("");
  const [tenureValue, setTenureValue] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const dialogOpen = editField !== null;

  useEffect(() => {
    if (!editField) {
      return;
    }
    if (editField === "income") {
      setNumValue(String(baseSnapshot.income));
    } else if (editField === "expenses") {
      setNumValue(String(baseSnapshot.expenses));
    } else if (editField === "existingEmi") {
      setNumValue(String(baseSnapshot.existingEmi));
    } else if (editField === "desiredAmount") {
      setNumValue(String(baseSnapshot.desiredAmount));
    } else if (editField === "loanType") {
      setLoanTypeValue(baseSnapshot.loanType || LOAN_TYPES[1]);
    } else if (editField === "tenure") {
      setTenureValue(tenureYearsToOption(baseSnapshot.tenure));
    }
  }, [editField, baseSnapshot]);

  const closeDialog = () => {
    setEditField(null);
    setSubmitting(false);
  };

  const openField = (field: OnboardingEditField) => {
    setEditField(field);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editField) {
      return;
    }

    setSubmitting(true);
    try {
      if (editField === "loanType") {
        await patchOnboardingField("loanType", loanTypeValue);
      } else if (editField === "tenure") {
        await patchOnboardingField("tenure", tenureValue);
      } else {
        const n = Number(numValue);
        if (!Number.isFinite(n)) {
          toast.error("Enter a valid number");
          setSubmitting(false);
          return;
        }
        await patchOnboardingField(editField, n);
      }

      await Promise.resolve(onOnboardingUpdated());
      toast.success("Profile updated");
      closeDialog();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSubmitting(false);
    }
  };

  const currentTitle = MENU_ITEMS.find((m) => m.field === editField)?.label ?? "Update";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="border-slate-200 hover:bg-slate-50 text-slate-700 gap-1"
            disabled={!hasServerOnboarding}
            title={!hasServerOnboarding ? "Complete onboarding first to edit your profile" : undefined}
          >
            Edit Profile
            <ChevronDown className="h-4 w-4 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          {MENU_ITEMS.map((item) => (
            <DropdownMenuItem
              key={item.field}
              onSelect={() => {
                setTimeout(() => openField(item.field), 0);
              }}
            >
              {item.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            closeDialog();
          }
        }}
      >
        <DialogContent className="sm:max-w-md border-slate-200">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="font-heading text-slate-900">{currentTitle}</DialogTitle>
              <DialogDescription>
                Update this value and save. Your dashboard will refresh with the new numbers.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              {(editField === "income" ||
                editField === "expenses" ||
                editField === "existingEmi" ||
                editField === "desiredAmount") && (
                <div className="grid gap-2">
                  <Label htmlFor="edit-onb-num">{currentTitle} (₹)</Label>
                  <Input
                    id="edit-onb-num"
                    type="number"
                    min={0}
                    step={editField === "desiredAmount" ? 1000 : 1}
                    value={numValue}
                    onChange={(e) => setNumValue(e.target.value)}
                    className="border-slate-200"
                  />
                </div>
              )}

              {editField === "loanType" && (
                <div className="grid gap-2">
                  <Label>Type of loan</Label>
                  <Select value={loanTypeValue} onValueChange={setLoanTypeValue}>
                    <SelectTrigger className="border-slate-200">
                      <SelectValue placeholder="Select loan type" />
                    </SelectTrigger>
                    <SelectContent>
                      {LOAN_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {editField === "tenure" && (
                <div className="grid gap-2">
                  <Label>Loan tenure</Label>
                  <Select value={tenureValue} onValueChange={setTenureValue}>
                    <SelectTrigger className="border-slate-200">
                      <SelectValue placeholder="Select tenure" />
                    </SelectTrigger>
                    <SelectContent>
                      {TENURE_OPTIONS.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog} className="border-slate-200">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-gradient-lime font-semibold text-primary-foreground hover:opacity-90"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving
                  </>
                ) : (
                  "Save"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default EditProfileMenu;
