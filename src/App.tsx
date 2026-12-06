import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import Login from "./pages/Login.tsx";
import Signup from "./pages/Signup.tsx";
import Onboarding from "./pages/Onboarding.tsx";
import Dashboard from "./pages/Dashboard.tsx";
import Recommendations from "./pages/Recommendations.tsx";
import PlanDetailsPage from "./pages/PlanDetailsPage.tsx";
import BankStatementAnalysis from "./pages/BankStatementAnalysis.tsx";
import GoalPlanning from "./pages/GoalPlanning.tsx";
import NotFound from "./pages/NotFound.tsx";
import ProtectedRoute from "@/components/ProtectedRoute";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/onboarding"
            element={(
              <ProtectedRoute>
                <Onboarding />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/dashboard"
            element={(
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/recommendations"
            element={(
              <ProtectedRoute>
                <Recommendations />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/goal-planning"
            element={(
              <ProtectedRoute>
                <GoalPlanning />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/bank-statements"
            element={(
              <ProtectedRoute>
                <BankStatementAnalysis />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/plan/:id"
            element={(
              <ProtectedRoute>
                <PlanDetailsPage />
              </ProtectedRoute>
            )}
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
