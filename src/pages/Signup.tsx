import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";


const API_BASE_URL = import.meta.env.DEV
  ? ""
  : (import.meta.env.VITE_API_BASE_URL || "https://finadvisor-ormd.onrender.com");

const Signup = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !email || !password) {
      toast.error("Please fill in all fields.");
      return;
    }

    setIsSubmitting(true);
    const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        email,
        password,
      }),
    });
    setIsSubmitting(false);

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      toast.error(errorBody.error || "Sign up failed");
      return;
    }

    const data = await response.json().catch(() => ({}));
    if (data?.message) {
      toast.success(String(data.message));
    } else {
      toast.success("Account created. Please check your email for verification.");
    }
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-hero items-center justify-center p-12">
        <div className="max-w-md">
          <Link to="/" className="flex items-center gap-2 mb-12">
            <div className="h-8 w-8 rounded-lg bg-gradient-lime" />
            <span className="font-heading text-xl font-bold text-foreground">FinAdvisor</span>
          </Link>
          <h2 className="font-heading text-4xl font-bold text-foreground leading-tight">
            Take control of
            <br />
            <span className="text-gradient-lime">your loan journey.</span>
          </h2>
          <p className="mt-4 text-muted-foreground">
            Join thousands making smarter financial decisions with AI-powered insights.
          </p>
        </div>
      </div>

      <div className="flex w-full lg:w-1/2 items-center justify-center p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="lg:hidden mb-8">
            <Link to="/" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-lime" />
              <span className="font-heading text-xl font-bold text-foreground">FinAdvisor</span>
            </Link>
          </div>

          <h1 className="font-heading text-3xl font-bold text-foreground">Create account</h1>
          <p className="mt-2 text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="text-primary font-medium hover:underline">Sign in</Link>
          </p>

          <div className="my-6 h-px bg-border" />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="text" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className="pl-10 py-6 bg-secondary border-border text-foreground placeholder:text-muted-foreground" />
            </div>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 py-6 bg-secondary border-border text-foreground placeholder:text-muted-foreground" />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 pr-10 py-6 bg-secondary border-border text-foreground placeholder:text-muted-foreground" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <Button type="submit" className="w-full bg-gradient-lime py-6 text-base font-semibold text-primary-foreground hover:opacity-90">
              {isSubmitting ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <p className="mt-4 text-xs text-muted-foreground text-center">
            By signing up, you agree to our Terms of Service and Privacy Policy.
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Signup;
