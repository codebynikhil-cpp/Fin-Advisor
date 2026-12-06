import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { RecommendCategory } from "@/lib/api";

export type DynamicFormState = {
  age: string;
  income: string;
  budget: string;
  hasDisease: boolean;
  creditScore: string;
  vehicleType: string;
  loanAmount: string;
  propertyValue: string;
};

type DynamicFormProps = {
  category: RecommendCategory;
  values: DynamicFormState;
  onChange: (next: DynamicFormState) => void;
  onSubmit: () => void;
  loading: boolean;
};

export function DynamicForm({ category, values, onChange, onSubmit, loading }: DynamicFormProps) {
  const set = (patch: Partial<DynamicFormState>) => onChange({ ...values, ...patch });

  const descriptions: Record<RecommendCategory, string> = {
    health: "Age, income, and budget help score affordability. CIBIL is optional. Pre-existing cover filters applicable plans.",
    vehicle: "Budget anchors premium fit. CIBIL is optional. Optionally narrow by vehicle type.",
    travel: "Trip-style cover: budget and age drive scoring. Add CIBIL if you want it reflected in the narrative.",
    life: "Term-style plans: budget vs sum assured. CIBIL optional; used for context in AI copy.",
    personal: "Income, CIBIL, and loan amount filter bank offers. CIBIL is required.",
    home: "Loan vs property value for LTV checks. CIBIL optional for context.",
  };

  const needsPremiumBudget =
    category === "health" ||
    category === "vehicle" ||
    category === "travel" ||
    category === "life";

  const needsPreExistingCover =
    category === "health" || category === "travel" || category === "life";

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader>
        <CardTitle>Your details</CardTitle>
        <CardDescription>{descriptions[category]}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="df-age">Age</Label>
            <Input
              id="df-age"
              type="number"
              min={18}
              max={100}
              value={values.age}
              onChange={(e) => set({ age: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="df-income">Monthly income (₹)</Label>
            <Input
              id="df-income"
              type="number"
              min={1}
              value={values.income}
              onChange={(e) => set({ income: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2 sm:col-span-2 sm:max-w-md">
            <Label htmlFor="df-cibil">CIBIL / credit score</Label>
            <Input
              id="df-cibil"
              type="number"
              min={300}
              max={900}
              placeholder="e.g. 720"
              value={values.creditScore}
              onChange={(e) => set({ creditScore: e.target.value })}
              required={category === "personal"}
            />
            <p className="text-xs text-muted-foreground">
              Required for personal loans. Optional elsewhere — we pass it to the advisor for richer suggestions.
            </p>
          </div>

          {needsPremiumBudget && (
            <div className="space-y-2 sm:col-span-2 sm:max-w-md">
              <Label htmlFor="df-budget">Monthly budget for premium (₹)</Label>
              <Input
                id="df-budget"
                type="number"
                min={1}
                value={values.budget}
                onChange={(e) => set({ budget: e.target.value })}
                required
              />
            </div>
          )}

          {needsPreExistingCover && (
            <div className="flex items-center space-x-2 sm:col-span-2">
              <Checkbox
                id="df-disease"
                checked={values.hasDisease}
                onCheckedChange={(v) => set({ hasDisease: v === true })}
              />
              <Label htmlFor="df-disease" className="text-sm font-normal cursor-pointer">
                I need pre-existing condition cover
              </Label>
            </div>
          )}

          {category === "vehicle" && (
            <div className="space-y-2 sm:col-span-2 sm:max-w-md">
              <Label>Vehicle type</Label>
              <Select
                value={values.vehicleType || "any"}
                onValueChange={(v) => set({ vehicleType: v === "any" ? "" : v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Any" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  <SelectItem value="car">Car</SelectItem>
                  <SelectItem value="bike">Bike</SelectItem>
                  <SelectItem value="commercial">Commercial</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {category === "personal" && (
            <div className="space-y-2 sm:col-span-2 sm:max-w-md">
              <Label htmlFor="df-loan-p">Desired loan amount (₹)</Label>
              <Input
                id="df-loan-p"
                type="number"
                min={1}
                value={values.loanAmount}
                onChange={(e) => set({ loanAmount: e.target.value })}
                required
              />
            </div>
          )}

          {category === "home" && (
            <>
              <div className="space-y-2">
                <Label htmlFor="df-loan-h">Loan amount (₹)</Label>
                <Input
                  id="df-loan-h"
                  type="number"
                  min={1}
                  value={values.loanAmount}
                  onChange={(e) => set({ loanAmount: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="df-prop">Property value (₹)</Label>
                <Input
                  id="df-prop"
                  type="number"
                  min={1}
                  value={values.propertyValue}
                  onChange={(e) => set({ propertyValue: e.target.value })}
                  required
                />
              </div>
            </>
          )}

          <div className="sm:col-span-2 pt-2">
            <Button
              type="submit"
              className="bg-gradient-lime font-semibold text-primary-foreground"
              disabled={loading}
            >
              {loading ? "Analyzing…" : "Get recommendations"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
