import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { login as loginRequest, resendVerification, setStoredAuthToken } from "@/lib/api";

const Login = () => {
  const navigate = useNavigate();
  const { setAuthUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const data = await loginRequest(email, password);
      setStoredAuthToken(data.token);
      setAuthUser(data.user);
    } catch (error) {
      setIsSubmitting(false);
      const message = error instanceof Error ? error.message : "Sign in failed";

      if (message.toLowerCase().includes("verify your email")) {
        try {
          const resend = await resendVerification(email);
          toast.error(`${message} ${resend.message || "A new verification email has been sent."}`);
          return;
        } catch (resendError) {
          const resendMessage = resendError instanceof Error ? resendError.message : "Could not resend verification email";
          toast.error(`${message} ${resendMessage}`);
          return;
        }
      }

      toast.error(message);
      return;
    }

    setIsSubmitting(false);

    toast.success("Welcome back!");
    navigate("/onboarding");
  };

  return (
    <div className="min-h-screen bg-background flex">
      {}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-hero items-center justify-center p-12">
        <div className="max-w-md">
          <Link to="/" className="flex items-center gap-2 mb-12">
            <div className="h-8 w-8 rounded-lg bg-gradient-lime" />
            <span className="font-heading text-xl font-bold text-foreground">FinAdvisor</span>
          </Link>
          <h2 className="font-heading text-4xl font-bold text-foreground leading-tight">
            Welcome back.
            <br />
            <span className="text-gradient-lime">Your finances await.</span>
          </h2>
          <p className="mt-4 text-muted-foreground">
            Pick up right where you left off with your personalized dashboard.
          </p>
        </div>
      </div>

      {}
      <div className="flex w-full lg:w-1/2 items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden mb-8">
            <Link to="/" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-lime" />
              <span className="font-heading text-xl font-bold text-foreground">FinAdvisor</span>
            </Link>
          </div>

          <h1 className="font-heading text-3xl font-bold text-foreground">Sign in</h1>
          <p className="mt-2 text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/signup" className="text-primary font-medium hover:underline">Sign up</Link>
          </p>

          <div className="my-6 h-px bg-border" />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 py-6 bg-secondary border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 pr-10 py-6 bg-secondary border-border text-foreground placeholder:text-muted-foreground"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="flex justify-end">
              <a href="#" className="text-sm text-primary hover:underline">Forgot password?</a>
            </div>
            <Button type="submit" className="w-full bg-gradient-lime py-6 text-base font-semibold text-primary-foreground hover:opacity-90">
              {isSubmitting ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
