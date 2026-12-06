import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Shield, TrendingUp, Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";

const Hero = () => {
  return (
    <section className="relative min-h-screen bg-gradient-hero pt-16 overflow-hidden">
      {}
      <div className="absolute inset-0 bg-[linear-gradient(hsl(24_30%_75%/0.3)_1px,transparent_1px),linear-gradient(90deg,hsl(24_30%_75%/0.3)_1px,transparent_1px)] bg-[size:60px_60px]" />

      <div className="container relative mx-auto flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="max-w-4xl font-heading text-5xl font-bold leading-tight tracking-tight md:text-7xl"
        >
          Your money.{" "}
          <span className="text-gradient-lime">Your rules.</span>
          <br />
          Know before you borrow.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl"
        >
          AI-powered loan eligibility, risk analysis, affordability scoring, and personalized advice — all in one place.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-10 flex flex-col items-center gap-4 sm:flex-row"
        >
          <Button asChild size="lg" className="bg-gradient-lime px-8 text-base font-semibold text-primary-foreground hover:opacity-90 animate-pulse-glow">
            <Link to="/signup">
              Get Started for Free
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild className="border-border text-base text-foreground hover:bg-secondary">
            <a href="#features">Explore Features</a>
          </Button>
        </motion.div>

        {}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-20 grid grid-cols-1 gap-8 sm:grid-cols-3"
        >
          {[
            { icon: Calculator, label: "Loan Calculations", value: "50K+" },
            { icon: TrendingUp, label: "Avg. Savings Found", value: "₹2.4L" },
            { icon: Shield, label: "Risk Alerts Raised", value: "12K+" },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col items-center gap-2">
              <stat.icon className="h-5 w-5 text-primary" />
              <span className="font-heading text-3xl font-bold text-foreground">{stat.value}</span>
              <span className="text-sm text-muted-foreground">{stat.label}</span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
