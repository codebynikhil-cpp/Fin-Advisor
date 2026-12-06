import { motion } from "framer-motion";
import { Check } from "lucide-react";

const steps = [
  {
    label: "Sign Up",
    title: "Create your account.",
    items: [
      "Sign up in seconds with Google or email",
      "No credit card required",
      "Your data stays private and encrypted",
    ],
  },
  {
    label: "Answer Questions",
    title: "Tell us about your finances.",
    items: [
      "Quick 5-minute onboarding wizard",
      "Income, expenses, existing loans",
      "Your financial goals and priorities",
    ],
  },
  {
    label: "Get Insights",
    title: "See your full picture.",
    items: [
      "Affordability score & risk analysis",
      "Personalized loan recommendations",
      "AI advisor for any questions",
    ],
  },
];

const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-24 bg-secondary/20">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-6"
        >
          <p className="text-primary text-sm font-medium mb-3">Simple & Fast</p>
          <h2 className="font-heading text-4xl font-bold md:text-5xl">
            Get your loan clarity in{" "}
            <span className="text-gradient-lime">3 easy steps.</span>
          </h2>
        </motion.div>

        {}
        <div className="mt-16 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          {["Step 1", "Step 2", "Step 3"].map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <div className="rounded-full border border-border px-4 py-1.5 text-sm font-medium text-muted-foreground">
                {step}
              </div>
              {i < 2 && <div className="hidden sm:block w-24 h-px bg-border" />}
            </div>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="glass-card rounded-xl p-8"
            >
              <h3 className="font-heading text-xl font-bold text-foreground mb-6">{step.title}</h3>
              <ul className="space-y-4">
                {step.items.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span className="text-sm text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
