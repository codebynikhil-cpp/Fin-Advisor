FinAdvisor
==========

A smart financial assistant that analyzes your profile and helps you make safe,
informed borrowing decisions not just tell you if you CAN borrow, but whether
you SHOULD.


PROBLEM STATEMENT
-----------------
In today's financial landscape, many individuals struggle to assess loan
affordability and eligibility, leading to poor borrowing decisions and long-term
financial stress. FinAdvisor bridges the gap by providing a holistic, AI-powered
analysis of your financial health before you take on any debt.


FEATURES
--------

Financial Input System
  Enter your complete financial profile : monthly salary, fixed expenses,
  existing EMIs, dependents, and financial goals to get a personalized analysis.

EMI Affordability Calculator
  Uses the FOIR (Fixed Obligations to Income Ratio) principle to calculate how
  much EMI you can comfortably pay without financial strain. Most banks consider
  40-50% of net income as the safe ceiling — FinAdvisor computes this dynamically
  for your profile.

Loan Eligibility Estimation
  Works backwards from your safe EMI range, tenure, and interest rate to estimate
  the maximum principal you can borrow responsibly.

Monthly Budget Breakdown
  Visualizes how your salary splits across fixed expenses, existing obligations,
  proposed EMI, and remaining disposable income making the real impact of a
  loan tangible.

Risk Indicator
  Goes beyond the math. Flags behavioral and financial risks like a thin emergency
  fund, high debt-to-income ratio, or over-leveraging before it's too late.

Safe EMI Suggestions
  Recommends EMI ranges that minimize financial stress, not just the maximum the
  math allows.

AI-Powered Recommendations
  Generates personalized loan product suggestions and a narrative financial plan
  tailored to your profile via OpenRouter LLM integration.


TECH STACK
----------
Frontend      : React 18 + TypeScript + Vite
Styling       : Tailwind CSS + shadcn/ui
Backend       : Node.js + Express
Database      : MongoDB
Auth          : Session-based (email/password via MongoDB)
AI Layer      : OpenRouter API (configurable model)
State Mgmt    : TanStack React Query
Forms         : React Hook Form + Zod

DISCLAIMER
----------
FinAdvisor provides financial guidance for informational purposes only. It is not
a substitute for professional financial advice. Always consult a certified
financial advisor before making major borrowing decisions.
