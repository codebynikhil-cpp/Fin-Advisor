import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, loading } = useAuth();

  const displayName = user
    ? (user.name?.trim() || user.email.split("@")[0] || "Account")
    : "";

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="font-heading text-2xl font-bold text-slate-900">
            FinAdvisor
          </span>
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          <a href="#features" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Features</a>
          <a href="#how-it-works" className="text-sm text-muted-foreground transition-colors hover:text-foreground">How It Works</a>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {loading ? (
            <div className="h-9 w-32 animate-pulse rounded-md bg-muted" aria-hidden />
          ) : user ? (
            <>
              <span className="max-w-[200px] truncate text-sm font-medium text-foreground" title={user.email}>
                {displayName}
              </span>
              <Button asChild className="bg-gradient-lime font-semibold text-primary-foreground hover:opacity-90">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild className="bg-gradient-lime font-semibold text-primary-foreground hover:opacity-90">
                <Link to="/signup">Get Started Free</Link>
              </Button>
            </>
          )}
        </div>

        <button className="md:hidden text-foreground" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-b border-border bg-background px-4 pb-4 md:hidden"
        >
          <div className="flex flex-col gap-3">
            <a href="#features" className="text-sm text-muted-foreground" onClick={() => setMobileOpen(false)}>Features</a>
            <a href="#how-it-works" className="text-sm text-muted-foreground" onClick={() => setMobileOpen(false)}>How It Works</a>
            {loading ? (
              <div className="h-9 w-full animate-pulse rounded-md bg-muted" aria-hidden />
            ) : user ? (
              <>
                <span className="text-sm font-medium text-foreground" title={user.email}>
                  {displayName}
                </span>
                <Button asChild className="bg-gradient-lime font-semibold text-primary-foreground">
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)}>Dashboard</Link>
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm text-muted-foreground" onClick={() => setMobileOpen(false)}>Sign in</Link>
                <Button asChild className="bg-gradient-lime font-semibold text-primary-foreground">
                  <Link to="/signup" onClick={() => setMobileOpen(false)}>Get Started Free</Link>
                </Button>
              </>
            )}
          </div>
        </motion.div>
      )}
    </nav>
  );
};

export default Navbar;
