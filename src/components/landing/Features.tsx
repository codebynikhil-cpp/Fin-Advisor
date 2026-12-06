import { motion } from "framer-motion";
import {
  Calculator, PieChart, Shield, MessageCircle,
  SlidersHorizontal, Target, TrendingDown, BarChart3,
} from "lucide-react";

const features = [
  {
    icon: Calculator,
    title: "Affordability Score",
    description: "Get a personalized score out of 100 based on your income, expenses, and obligations.",
  },
  {
    icon: BarChart3,
    title: "FOIR Calculator",
    description: "Fixed Obligation to Income Ratio analysis to determine your repayment capacity.",
  },
  {
    icon: Shield,
    title: "Risk Gauge",
    description: "Visual Red/Yellow/Green risk indicator with SHAP explainability for transparency.",
  },
  {
    icon: PieChart,
    title: "Budget Breakdown",
    description: "Interactive pie chart showing your monthly budget allocation and loan impact.",
  },
  {
    icon: SlidersHorizontal,
    title: "What-If Simulator",
    description: "Slide to simulate salary drops and see real-time impact on your loan affordability.",
  },
  {
    icon: Target,
    title: "Goal Conflict Detector",
    description: "Identifies conflicts between your financial goals and proposed loan commitments.",
  },
  {
    icon: TrendingDown,
    title: "Recovery Timeline",
    description: "Visualize how long it takes to recover financially after taking a loan.",
  },
  {
    icon: MessageCircle,
    title: "AI Chat Advisor",
    description: "Ask questions about loans, eligibility, and strategy — powered by AI.",
  },
];

const Features = () => {
  return (
    <section id="features" className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="font-heading text-4xl font-bold md:text-5xl">
            Get to know <span className="text-gradient-lime">FinAdvisor</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Everything you need to make smart borrowing decisions — from eligibility checks to AI-powered advice.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="group glass-card rounded-xl p-6 transition-all hover:border-primary/30"
            >
              <feature.icon className="h-8 w-8 text-primary mb-4" />
              <h3 className="font-heading text-lg font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
              <span className="mt-4 inline-flex items-center text-sm text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Learn more →
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
