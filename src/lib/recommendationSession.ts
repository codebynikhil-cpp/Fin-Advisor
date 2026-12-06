import type { RecommendResponse, RecommendedPlan } from "@/lib/api";

const KEY = "finadvisor_recommend_session";

export function saveRecommendSession(data: RecommendResponse) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    
  }
}

export function loadRecommendSession(): RecommendResponse | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as RecommendResponse;
  } catch {
    return null;
  }
}

export function getPlanFromSession(planId: string): {
  plan: RecommendedPlan | null;
  session: RecommendResponse | null;
} {
  const session = loadRecommendSession();
  if (!session?.plans?.length) return { plan: null, session: null };
  const plan = session.plans.find((p) => p.id === planId) ?? null;
  return { plan, session };
}
