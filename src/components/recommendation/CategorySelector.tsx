import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type { RecommendCategory } from "@/lib/api";

const OPTIONS: { value: RecommendCategory; label: string }[] = [
  { value: "health", label: "Health Insurance" },
  { value: "vehicle", label: "Vehicle Insurance" },
  { value: "travel", label: "Travel Insurance" },
  { value: "life", label: "Term / Life Insurance" },
  { value: "personal", label: "Personal Loan" },
  { value: "home", label: "Home Loan" },
];

type CategorySelectorProps = {
  value: RecommendCategory;
  onChange: (c: RecommendCategory) => void;
  id?: string;
};

export function CategorySelector({ value, onChange, id = "category-select" }: CategorySelectorProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Category</Label>
      <Select
        value={value}
        onValueChange={(v) => onChange(v as RecommendCategory)}
      >
        <SelectTrigger id={id} className="w-full max-w-md bg-background">
          <SelectValue placeholder="Choose a category" />
        </SelectTrigger>
        <SelectContent>
          {OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
