import { Link } from "react-router-dom";

const footerLinks = {
  Product: ["Affordability Score", "FOIR Calculator", "Risk Analysis", "AI Advisor", "Loan Comparison"],
  Platform: ["How It Works", "Security", "Pricing", "API Documentation"],
  Company: ["About Us", "Careers", "Blog", "Contact"],
  Legal: ["Privacy Policy", "Terms of Service", "Cookie Policy"],
};

const Footer = () => {
  return (
    <footer className="border-t border-border bg-background py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="h-8 w-8 rounded-lg bg-gradient-lime" />
              <span className="font-heading text-xl font-bold text-foreground">FinAdvisor</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              AI-powered loan advisory platform helping you make smarter financial decisions.
            </p>
          </div>

          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-heading text-sm font-semibold text-foreground mb-4">{category}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 border-t border-border pt-8 text-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} FinAdvisor. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
