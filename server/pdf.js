import { Router } from "express";
import multer from "multer";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { requireAuth } from "./auth.js";
import { config } from "./config.js";
import { asyncRoute } from "./asyncRoute.js";

function isPdfMime(file) {
  const mime = String(file.mimetype || "").toLowerCase();
  const name = String(file.originalname || "").toLowerCase();
  if (mime === "application/pdf" || mime === "application/x-pdf") {
    return true;
  }
  if ((mime === "" || mime === "application/octet-stream") && name.endsWith(".pdf")) {
    return true;
  }
  return false;
}

const SUMMARY_PROMPT = `You are helping users understand documents in a personal finance app.

Read the attached PDF and provide a structured analysis in the following format:

SUMMARY:
Provide a clear summary covering what the document is (type and purpose), key facts, figures, dates, parties mentioned, and any action items or implications relevant to personal finance. Use plain language without markdown formatting.

KEYWORDS:
List 5-10 important keywords from the document, separated by commas.

MAIN TOPICS:
List 3-5 main topics or themes covered in the document.

KEY DATA TABLE:
Extract any important numerical data, dates, amounts, or key information into a simple table format with two columns: Item and Value. For example:
Document Type | Bank Statement
Date | January 2024
Total Amount | 50000
Account Number | XXXX1234

FINANCIAL ANALYSIS:
Based on the document content, provide a simple analysis of what aspects are good vs bad for financial planning.

GOOD FOR YOU:
- List 2-3 specific positive aspects in bullet points
- Each bullet point should be a clear benefit or advantage
- Start each point with a dash (-)

BAD FOR YOU:
- List 2-3 specific negative aspects in bullet points  
- Each bullet point should be a clear risk or disadvantage
- Start each point with a dash (-)

IMPORTANT FORMATTING RULES:
- Write in plain, simple language that any normal person can understand.
- Do NOT use any markdown formatting like **, *, #, except for bullet points with dash (-)
- Use plain text only.
- If the PDF is not readable or is empty, say so briefly.`;

function parseStructuredSummary(text) {
  const result = {
    summary: "",
    keywords: [],
    mainTopics: [],
    tableData: [],
    goodForYou: "",
    badForYou: ""
  };

  // Extract sections using regex
  const summaryMatch = text.match(/SUMMARY:([\s\S]*?)(?=KEYWORDS:|MAIN TOPICS:|KEY DATA TABLE:|FINANCIAL ANALYSIS:|$)/i);
  const keywordsMatch = text.match(/KEYWORDS:([\s\S]*?)(?=MAIN TOPICS:|KEY DATA TABLE:|FINANCIAL ANALYSIS:|$)/i);
  const topicsMatch = text.match(/MAIN TOPICS:([\s\S]*?)(?=KEY DATA TABLE:|FINANCIAL ANALYSIS:|$)/i);
  const tableMatch = text.match(/KEY DATA TABLE:([\s\S]*?)(?=FINANCIAL ANALYSIS:|$)/i);
  const analysisMatch = text.match(/FINANCIAL ANALYSIS:([\s\S]*?)$/i);

  if (summaryMatch) {
    result.summary = stripMarkdown(summaryMatch[1]).trim();
  }

  if (keywordsMatch) {
    const keywordsText = stripMarkdown(keywordsMatch[1]).trim();
    result.keywords = keywordsText
      .split(/[,\n]/)
      .map(k => k.trim())
      .filter(k => k.length > 0);
  }

  if (topicsMatch) {
    const topicsText = stripMarkdown(topicsMatch[1]).trim();
    result.mainTopics = topicsText
      .split(/\n/)
      .map(t => t.replace(/^[-\d.\s]*/, '').trim())
      .filter(t => t.length > 0);
  }

  if (tableMatch) {
    const tableText = stripMarkdown(tableMatch[1]).trim();
    const lines = tableText.split('\n');
    for (const line of lines) {
      const parts = line.split('|').map(p => p.trim()).filter(p => p.length > 0);
      if (parts.length >= 2) {
        result.tableData.push({ item: parts[0], value: parts.slice(1).join(' | ') });
      }
    }
  }

  if (analysisMatch) {
    const analysisText = stripMarkdown(analysisMatch[1]).trim();
    const goodMatch = analysisText.match(/GOOD FOR YOU:([\s\S]*?)(?=BAD FOR YOU:|$)/i);
    const badMatch = analysisText.match(/BAD FOR YOU:([\s\S]*?)$/i);
    
    if (goodMatch) {
      result.goodForYou = goodMatch[1].trim();
    }
    if (badMatch) {
      result.badForYou = badMatch[1].trim();
    }
  }

  // Fallback: if no structure detected, treat entire text as summary
  if (!result.summary && !result.keywords.length) {
    result.summary = stripMarkdown(text);
  }

  return result;
}

function stripMarkdown(text) {
  return text
    .replace(/^\s*#{1,6}\s+/gm, "")       // headings
    .replace(/\*\*\*(.+?)\*\*\*/gs, "$1") 
    .replace(/\*\*(.+?)\*\*/gs, "$1")     
    .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/gs, "$1") 
    .replace(/___(.+?)___/gs, "$1")       
    .replace(/__(.+?)__/gs, "$1")         
    .replace(/(?<!_)_(?!_)(.+?)(?<!_)_(?!_)/gs, "$1") 
    .replace(/~~(.+?)~~/gs, "$1")         
    .replace(/`(.+?)`/gs, "$1")           
    .replace(/^\s*[-*]{3,}\s*$/gm, "")    // horizontal rules (---, ***)
    .replace(/^\s*\*\s+/gm, "- ")         // unordered list * → -
    .replace(/^\s*•\s*/gm, "- ")          // bullet char → -
    .replace(/\*\*/g, "")                 // remove any stray ** (bold markers)
    .replace(/\*(?!\s)/g, "")             // remove stray * not followed by space (list items)
    .replace(/\n{3,}/g, "\n\n")           
    .trim();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 16 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (isPdfMime(file)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"));
    }
  },
});

const BANK_STATEMENT_PROMPT = `You are a financial analyst for Indian bank statements (INR). The user uploaded one or more PDF statements—read ALL together.

Rules:
- Use transaction narrations, payee names, and standard bank labels (UPI, NEFT, POS, ATM, EMI, etc.).
- Money leaving the account for spending = expense. Classify debits into categories using keywords (e.g. ATM/CASH WDL → ATM; Amazon/Flipkart/POS SHOPPING/MERCHANT → shopping; Swiggy/Zomato/RESTAURANT → food; electricity/water/broadband/recharge → utilities).
- If Dr/Cr columns look inconsistent with narration, trust the narration and amount direction that matches typical bank layout; still output your best numeric estimates.
- For each category, compute approximate total OUTFLOW per month, averaged or median across the months you can see (state how many in monthsEvidence).

You MUST output VALID JSON ONLY (no markdown, no code fences, no text before or after).

Required JSON shape (all rupee fields = non-negative integers):
{
  "estimatedMonthlyIncome": 0,
  "estimatedMonthlyExpenses": 0,
  "estimatedExistingEmiPerMonth": 0,
  "monthlyShoppingINR": 0,
  "monthlyATMWithdrawalsINR": 0,
  "monthlyFoodAndDiningINR": 0,
  "monthlyUtilitiesAndBillsINR": 0,
  "monthlyUPIAndDigitalINR": 0,
  "monthlyFuelAndTravelINR": 0,
  "monthlyHealthcareINR": 0,
  "monthlyEntertainmentINR": 0,
  "monthlyTransfersAndOthersINR": 0,
  "categoryBreakdown": [
    {"category":"string","amountPerMonth":0,"basis":"one short phrase: what you summed (e.g. POS + UPI merchants tagged shopping)"}
  ],
  "recurringPayments": [
    {"name":"string","approxMonthlyINR":0}
  ],
  "notablePatterns": ["short quantitative or factual bullet 1", "bullet 2"],
  "monthsEvidence": "e.g. Estimated from 3 statement months: Jan–Mar 2024",
  "spendingInsights": "2-4 sentences: tie numbers together (shopping vs ATM vs EMIs)—use the figures you computed",
  "disclaimer": "one sentence on limitations"
}

categoryBreakdown: include at least Shopping, ATM/cash withdrawals, Food & dining, Utilities/bills, UPI/digital, EMI/loans (if not already in estimatedExistingEmiPerMonth), and Other where relevant. amountPerMonth must match your reasoning (can match the specific monthly*INR fields where applicable).
notablePatterns: prefer numbers (e.g. "ATM cash: ~₹X/month avg") not vague prose.`;

function parseBankStatementJson(text) {
  let t = String(text || "").trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) {
    t = fence[1].trim();
  }
  const data = JSON.parse(t);
  const n = (x) => {
    const v = Math.round(Number(x));
    return Number.isFinite(v) && v >= 0 ? v : 0;
  };

  const breakdownRaw = Array.isArray(data.categoryBreakdown) ? data.categoryBreakdown : [];
  const categoryBreakdown = breakdownRaw
    .map((row) => ({
      category: String(row?.category || "").trim() || "Other",
      amountPerMonth: n(row?.amountPerMonth),
      basis: String(row?.basis || "").trim(),
    }))
    .filter((row) => row.category.length > 0);

  const recurringRaw = Array.isArray(data.recurringPayments) ? data.recurringPayments : [];
  const recurringPayments = recurringRaw
    .map((row) => ({
      name: String(row?.name || "").trim() || "Payment",
      approxMonthlyINR: n(row?.approxMonthlyINR),
    }))
    .filter((row) => row.name.length > 0);

  const patternsRaw = Array.isArray(data.notablePatterns) ? data.notablePatterns : [];
  const notablePatterns = patternsRaw
    .map((p) => String(p || "").trim())
    .filter((p) => p.length > 0);

  return {
    estimatedMonthlyIncome: n(data.estimatedMonthlyIncome),
    estimatedMonthlyExpenses: n(data.estimatedMonthlyExpenses),
    estimatedExistingEmiPerMonth: n(data.estimatedExistingEmiPerMonth),
    monthlyShoppingINR: n(data.monthlyShoppingINR),
    monthlyATMWithdrawalsINR: n(data.monthlyATMWithdrawalsINR),
    monthlyFoodAndDiningINR: n(data.monthlyFoodAndDiningINR),
    monthlyUtilitiesAndBillsINR: n(data.monthlyUtilitiesAndBillsINR),
    monthlyUPIAndDigitalINR: n(data.monthlyUPIAndDigitalINR),
    monthlyFuelAndTravelINR: n(data.monthlyFuelAndTravelINR),
    monthlyHealthcareINR: n(data.monthlyHealthcareINR),
    monthlyEntertainmentINR: n(data.monthlyEntertainmentINR),
    monthlyTransfersAndOthersINR: n(data.monthlyTransfersAndOthersINR),
    categoryBreakdown,
    recurringPayments,
    notablePatterns,
    monthsEvidence: String(data.monthsEvidence || "").trim(),
    spendingInsights: String(data.spendingInsights || "").trim(),
    disclaimer: String(data.disclaimer || "").trim(),
  };
}

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    ok: true,
    pdfSummarize: "POST /api/pdf/summarize",
    bankStatements: "POST /api/pdf/bank-statements",
    geminiConfigured: Boolean(config.geminiApiKey),
  });
});

router.post(
  "/summarize",
  requireAuth,
  (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ error: "PDF is too large (max 16 MB)" });
        }
        const message = err instanceof Error ? err.message : "Upload failed";
        return res.status(400).json({ error: message });
      }
      if (!req.file?.buffer?.length) {
        return res.status(400).json({ error: "No PDF file uploaded" });
      }
      next();
    });
  },
  asyncRoute(async (req, res) => {
    if (!config.geminiApiKey) {
      return res.status(503).json({
        error: "PDF summarization is not configured. Set GEMINI_API_KEY on the server.",
      });
    }

    try {
      const genAI = new GoogleGenerativeAI(config.geminiApiKey);
      const model = genAI.getGenerativeModel({ model: config.geminiModel });
      const result = await model.generateContent([
        {
          inlineData: {
            mimeType: "application/pdf",
            data: req.file.buffer.toString("base64"),
          },
        },
        { text: SUMMARY_PROMPT },
      ]);

      const raw = result.response.text();
      const structured = parseStructuredSummary(raw);
      return res.json(structured);
    } catch (e) {
      console.error("Gemini PDF summarize error:", e);
      const m = String(e?.message || e);
      let error = "Failed to analyze PDF. Try a smaller file or try again later.";
      if (/API key|API_KEY|401|403|permission/i.test(m)) {
        error = "Gemini rejected the request (check GEMINI_API_KEY and API access).";
      } else if (/404|not found|is not (found|supported)|Unsupported/i.test(m)) {
        error = "Gemini model not available for this key. Set GEMINI_MODEL in .env (e.g. gemini-2.5-flash).";
      }
      return res.status(500).json({ error });
    }
  }),
);

router.post(
  "/bank-statements",
  requireAuth,
  (req, res, next) => {
    upload.array("files", 6)(req, res, (err) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ error: "Each PDF must be 16 MB or smaller" });
        }
        const message = err instanceof Error ? err.message : "Upload failed";
        return res.status(400).json({ error: message });
      }
      const files = req.files;
      if (!Array.isArray(files) || files.length === 0) {
        return res.status(400).json({ error: "Upload at least one bank statement PDF" });
      }
      if (files.length > 6) {
        return res.status(400).json({ error: "Upload at most 6 PDFs (e.g. last 4–6 months)" });
      }
      for (const f of files) {
        if (!f.buffer?.length) {
          return res.status(400).json({ error: "One or more files are empty" });
        }
      }
      next();
    });
  },
  async (req, res) => {
    if (!config.geminiApiKey) {
      return res.status(503).json({
        error: "Bank statement analysis is not configured. Set GEMINI_API_KEY on the server.",
      });
    }

    try {
      const genAI = new GoogleGenerativeAI(config.geminiApiKey);
      const model = genAI.getGenerativeModel({ model: config.geminiModel });
      const files = req.files;
      const parts = [
        ...files.map((f) => ({
          inlineData: {
            mimeType: "application/pdf",
            data: f.buffer.toString("base64"),
          },
        })),
        { text: BANK_STATEMENT_PROMPT },
      ];

      const result = await model.generateContent(parts);
      const raw = result.response.text();
      let analysis;
      try {
        analysis = parseBankStatementJson(raw);
      } catch (parseErr) {
        console.error("Bank statement JSON parse error:", parseErr, raw?.slice?.(0, 500));
        return res.status(500).json({
          error: "Could not read AI response. Try fewer statements or clearer PDFs.",
        });
      }

      return res.json({ analysis });
    } catch (e) {
      console.error("Gemini bank statement error:", e);
      const m = String(e?.message || e);
      let error = "Failed to analyze statements. Try fewer or smaller PDFs, or try again later.";
      if (/API key|API_KEY|401|403|permission/i.test(m)) {
        error = "Gemini rejected the request (check GEMINI_API_KEY and API access).";
      } else if (/404|not found|is not (found|supported)|Unsupported/i.test(m)) {
        error = "Gemini model not available for this key. Set GEMINI_MODEL in .env (e.g. gemini-2.5-flash).";
      }
      return res.status(500).json({ error });
    }
  },
);

export default router;
