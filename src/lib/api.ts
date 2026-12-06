
const API_BASE_URL = import.meta.env.DEV
  ? ""
  : (import.meta.env.VITE_API_BASE_URL || "https://finadvisor-ormd.onrender.com");
const AUTH_TOKEN_KEY = "finadvisor_auth_token";

export interface AuthUser {
  email: string;
  name: string;
}

export function getStoredAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setStoredAuthToken(token: string) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearStoredAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

async function apiRequest(path: string, init?: RequestInit) {
  const token = getStoredAuthToken();

  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init?.headers || {}),
    },
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error || "Request failed");
  }

  return response.json();
}

export async function login(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error || "Sign in failed");
  }

  return response.json();
}

export async function resendVerification(email: string): Promise<{ success: boolean; message?: string }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/resend-verification`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(body.error || "Could not resend verification email");
  }

  return {
    success: true,
    message: body.message,
  };
}

export async function getCurrentUser(): Promise<AuthUser> {
  const data = await apiRequest("/api/auth/me", { method: "GET" });
  return data.user;
}

export async function logout() {
  return apiRequest("/api/auth/logout", { method: "POST" });
}

export interface OnboardingPayload {
  income: number;
  expenses: number;
  existingEmi: number;
  loanType: string;
  desiredAmount: number;
  tenure: string;
}

export async function saveOnboarding(payload: OnboardingPayload) {
  return apiRequest("/api/onboarding", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function fetchOnboarding() {
  return apiRequest("/api/onboarding", { method: "GET" });
}

export type OnboardingEditField =
  | "income"
  | "expenses"
  | "existingEmi"
  | "loanType"
  | "desiredAmount"
  | "tenure";

export async function patchOnboardingField(
  field: OnboardingEditField,
  value: string | number,
): Promise<OnboardingPayload> {
  const data = (await apiRequest("/api/onboarding", {
    method: "PATCH",
    body: JSON.stringify({ field, value }),
  })) as { onboarding: OnboardingPayload };
  return data.onboarding;
}

export async function chatWithAdvisor(message: string): Promise<string> {
  const data = (await apiRequest("/api/chat", {
    method: "POST",
    body: JSON.stringify({ message }),
  })) as { reply?: unknown; response?: unknown; message?: unknown };

  if (typeof data.reply === "string") {
    return data.reply;
  }
  if (typeof data.response === "string") {
    return data.response;
  }
  if (typeof data.message === "string") {
    return data.message;
  }

  throw new Error("Invalid chat response from server");
}

const PDF_TYPES = new Set(["application/pdf", "application/x-pdf"]);

export function isPdfLikeFile(file: File): boolean {
  const name = file.name.toLowerCase();
  const t = (file.type || "").toLowerCase();
  if (PDF_TYPES.has(t)) {
    return true;
  }
  // Windows / Edge often use empty type, octet-stream, or odd MIMEs for downloaded PDFs.
  if (name.endsWith(".pdf")) {
    if (t === "" || t === "application/octet-stream" || t === "binary/octet-stream") {
      return true;
    }
    if (t.includes("pdf")) {
      return true;
    }
  }
  return false;
}

export async function summarizePdf(file: File): Promise<{ summary: string; keywords: string[]; mainTopics: string[]; tableData: { item: string; value: string }[]; goodForYou: string; badForYou: string }> {
  const token = getStoredAuthToken();

  if (!token) {
    throw new Error("Not authenticated");
  }

  if (!isPdfLikeFile(file)) {
    throw new Error("Only PDF files are allowed");
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/pdf/summarize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const raw = await response.text();
    let message: string | undefined;
    try {
      const body = JSON.parse(raw) as { error?: unknown };
      if (typeof body.error === "string") {
        message = body.error;
      }
    } catch {
      
    }
    throw new Error(
      message ||
      (raw.trim() ? `${raw.trim().slice(0, 200)} (${response.status})` : `Request failed (${response.status}). Is the API running?`),
    );
  }

  return (await response.json()) as { summary: string; keywords: string[]; mainTopics: string[]; tableData: { item: string; value: string }[]; goodForYou: string; badForYou: string };
}

export interface BankStatementCategoryRow {
  category: string;
  amountPerMonth: number;
  basis: string;
}

export interface BankStatementRecurringPayment {
  name: string;
  approxMonthlyINR: number;
}

export interface BankStatementAnalysis {
  estimatedMonthlyIncome: number;
  estimatedMonthlyExpenses: number;
  estimatedExistingEmiPerMonth: number;
  
  monthlyShoppingINR: number;
  
  monthlyATMWithdrawalsINR: number;
  monthlyFoodAndDiningINR: number;
  monthlyUtilitiesAndBillsINR: number;
  monthlyUPIAndDigitalINR: number;
  monthlyFuelAndTravelINR: number;
  monthlyHealthcareINR: number;
  monthlyEntertainmentINR: number;
  monthlyTransfersAndOthersINR: number;
  categoryBreakdown: BankStatementCategoryRow[];
  recurringPayments: BankStatementRecurringPayment[];
  notablePatterns: string[];
  monthsEvidence: string;
  spendingInsights: string;
  disclaimer: string;
}

export async function analyzeBankStatements(files: File[]): Promise<BankStatementAnalysis> {
  const token = getStoredAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }
  for (const file of files) {
    if (!isPdfLikeFile(file)) {
      throw new Error("Only PDF files are allowed");
    }
  }
  if (files.length < 1 || files.length > 6) {
    throw new Error("Upload between 1 and 6 statement PDFs");
  }

  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }

  const response = await fetch(`${API_BASE_URL}/api/pdf/bank-statements`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const raw = await response.text();
    let message: string | undefined;
    try {
      const body = JSON.parse(raw) as { error?: unknown };
      if (typeof body.error === "string") {
        message = body.error;
      }
    } catch {
      
    }
    throw new Error(
      message ||
        (raw.trim() ? `${raw.trim().slice(0, 200)} (${response.status})` : `Request failed (${response.status}). Is the API running?`),
    );
  }

  const data = (await response.json()) as { analysis: Partial<BankStatementAnalysis> };
  return normalizeBankStatementAnalysis(data.analysis);
}

function normalizeBankStatementAnalysis(a: Partial<BankStatementAnalysis> | null | undefined): BankStatementAnalysis {
  const n = (x: unknown) => {
    const v = Math.round(Number(x));
    return Number.isFinite(v) && v >= 0 ? v : 0;
  };
  return {
    estimatedMonthlyIncome: n(a?.estimatedMonthlyIncome),
    estimatedMonthlyExpenses: n(a?.estimatedMonthlyExpenses),
    estimatedExistingEmiPerMonth: n(a?.estimatedExistingEmiPerMonth),
    monthlyShoppingINR: n(a?.monthlyShoppingINR),
    monthlyATMWithdrawalsINR: n(a?.monthlyATMWithdrawalsINR),
    monthlyFoodAndDiningINR: n(a?.monthlyFoodAndDiningINR),
    monthlyUtilitiesAndBillsINR: n(a?.monthlyUtilitiesAndBillsINR),
    monthlyUPIAndDigitalINR: n(a?.monthlyUPIAndDigitalINR),
    monthlyFuelAndTravelINR: n(a?.monthlyFuelAndTravelINR),
    monthlyHealthcareINR: n(a?.monthlyHealthcareINR),
    monthlyEntertainmentINR: n(a?.monthlyEntertainmentINR),
    monthlyTransfersAndOthersINR: n(a?.monthlyTransfersAndOthersINR),
    categoryBreakdown: Array.isArray(a?.categoryBreakdown)
      ? a.categoryBreakdown
          .map((row) => ({
            category: String((row as BankStatementCategoryRow)?.category || "").trim() || "Other",
            amountPerMonth: n((row as BankStatementCategoryRow)?.amountPerMonth),
            basis: String((row as BankStatementCategoryRow)?.basis || "").trim(),
          }))
          .filter((row) => row.category.length > 0)
      : [],
    recurringPayments: Array.isArray(a?.recurringPayments)
      ? a.recurringPayments
          .map((row) => ({
            name: String((row as BankStatementRecurringPayment)?.name || "").trim() || "Payment",
            approxMonthlyINR: n((row as BankStatementRecurringPayment)?.approxMonthlyINR),
          }))
          .filter((row) => row.name.length > 0)
      : [],
    notablePatterns: Array.isArray(a?.notablePatterns)
      ? a.notablePatterns.map((p) => String(p || "").trim()).filter(Boolean)
      : [],
    monthsEvidence: String(a?.monthsEvidence || "").trim(),
    spendingInsights: String(a?.spendingInsights || "").trim(),
    disclaimer: String(a?.disclaimer || "").trim(),
  };
}

export type RecommendCategory = "health" | "vehicle" | "travel" | "life" | "personal" | "home";

export interface RecommendUserProfile {
  age: number;
  income: number;
  
  budget?: number;
  has_disease?: boolean;
  
  credit_score?: number;
  vehicle_type?: string;
  loanAmount?: number;
  propertyValue?: number;
}

export interface RecommendedPlan {
  id: string;
  name: string;
  category: RecommendCategory;
  tenure: string;
  eligibility_conditions: string;
  max_age: number;
  special_features: string[];
  score: number;
  scoreBreakdown: Record<string, number>;
  smartLabels: string[];
  
  badges: string[];
  
  ratingOutOf5: number;
  premium?: number;
  coverage?: number;
  waiting_period?: number;
  pre_existing_cover?: boolean;
  vehicle_type?: string;
  depreciation_rate?: number;
  interest_rate?: number;
  loan_amount?: number;
  credit_score_required?: number;
  income_min?: number;
  property_value_limit?: number;
  
  productUrl?: string;
}

export interface RecommendResponse {
  
  plans: RecommendedPlan[];
  
  topPlans: RecommendedPlan[];
  bestPlan: RecommendedPlan | null;
  explanation: string;
  prosCons: { pros: string[]; cons: string[] };
  comparisonSummary: string;
  category: RecommendCategory;
  
  disclaimer?: string;
}

export async function fetchRecommendations(body: {
  userProfile: RecommendUserProfile;
  category: RecommendCategory;
}): Promise<RecommendResponse> {
  const response = await fetch(`${API_BASE_URL}/api/recommend`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error((errorBody as { error?: string }).error || "Recommendation request failed");
  }

  return response.json();
}
