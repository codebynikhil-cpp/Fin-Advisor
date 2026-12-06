import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FinancialData, calcEmi } from "@/lib/financial-calc";

interface LoanComparisonProps {
  data: FinancialData;
}

const loans = [
  { type: "Home Loan", rate: 0.085 },
  { type: "Personal Loan", rate: 0.12 },
  { type: "Car Loan", rate: 0.09 },
  { type: "Education Loan", rate: 0.10 },
  { type: "Business Loan", rate: 0.14 },
];

const LoanComparison = ({ data }: LoanComparisonProps) => {
  const maxEmiSafe = data.income * 0.4 - data.existingEmi;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
      <h3 className="font-heading text-lg font-semibold text-slate-900 mb-1">Loan Comparison</h3>
      <p className="text-xs text-slate-500 mb-4">Compare EMI across loan types for ₹{(data.desiredAmount / 100000).toFixed(1)}L over {data.tenure} years</p>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-slate-200 hover:bg-slate-50/50">
              <TableHead className="text-slate-500 font-medium">Loan Type</TableHead>
              <TableHead className="text-slate-500 font-medium">Interest Rate</TableHead>
              <TableHead className="text-slate-500 font-medium">Monthly EMI</TableHead>
              <TableHead className="text-slate-500 font-medium">Total Interest</TableHead>
              <TableHead className="text-slate-500 font-medium">Affordable?</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loans.map((loan) => {
              const emi = calcEmi(data.desiredAmount, loan.rate, data.tenure);
              const totalInterest = emi * data.tenure * 12 - data.desiredAmount;
              const affordable = emi <= maxEmiSafe;
              return (
                <TableRow key={loan.type} className="border-slate-200 hover:bg-slate-50/50">
                  <TableCell className="font-medium text-slate-900">{loan.type}</TableCell>
                  <TableCell className="text-slate-600">{(loan.rate * 100).toFixed(1)}%</TableCell>
                  <TableCell className="text-slate-900">₹{emi.toLocaleString()}</TableCell>
                  <TableCell className="text-slate-600">₹{Math.round(totalInterest).toLocaleString()}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${affordable ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                      {affordable ? "✓ Yes" : "✗ No"}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default LoanComparison;
