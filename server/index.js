import express from "express";
import cors from "cors";
import { MongoServerError } from "mongodb";
import { randomBytes, scryptSync } from "node:crypto";
import { config } from "./config.js";
import { getDb, closeDb, MongoNotConfiguredError } from "./db.js";
import { requireAuth } from "./auth.js";
import { asyncRoute } from "./asyncRoute.js";
import pdfRouter from "./pdf.js";
import chatRouter from "./chat.js";
import recommendRoutes from "./recommendation/recommendRoutes.js";

const app = express();
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const VERIFICATION_TOKEN_TTL_MS = 1000 * 60 * 10;

function getVerifySuccessRedirectUrl() {
  return `${config.frontendUrl}/email-verified`;
}

function getVerifyFailureRedirectUrl() {
  return `${config.frontendUrl}/verification-failed`;
}

function getVerificationLink(token) {
  if (!config.backendUrl) {
    throw new Error("BACKEND_URL is not configured");
  }
  return `${config.backendUrl}/api/auth/verify/${token}`;
}

function buildVerificationEmailHtml({ name, verificationLink }) {
  const safeName = String(name || "there");
  return `
    <div style="font-family: Arial, sans-serif; background: #f4f7fb; padding: 24px;">
      <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 24px; border: 1px solid #e8edf5;">
        <h2 style="margin: 0 0 12px; color: #12223a;">Verify your email</h2>
        <p style="margin: 0 0 16px; color: #334155; line-height: 1.6;">Hi ${safeName}, thanks for signing up to FinAdvisor. Please verify your email to activate your account.</p>
        <a href="${verificationLink}" style="display: inline-block; padding: 12px 20px; background: #0f766e; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600;">Verify Email</a>
        <p style="margin: 16px 0 0; color: #64748b; font-size: 13px; line-height: 1.5;">This link expires in 10 minutes.</p>
      </div>
    </div>
  `;
}

async function sendVerificationEmail({ to, name, token }) {
  if (!config.resendApiKey) {
    throw new Error("RESEND_API_KEY is not configured");
  }

  const verificationLink = getVerificationLink(token);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.resendFromEmail,
      to: [to],
      subject: "Verify your FinAdvisor account",
      html: buildVerificationEmailHtml({ name, verificationLink }),
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Resend email failed: ${response.status} ${body}`);
  }
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (origin === config.frontendUrl) return callback(null, true);
      try {
        const { hostname } = new URL(origin);
        if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1") {
          return callback(null, true);
        }
      } catch {
        
      }
      callback(null, false);
    },
    credentials: true,
  }),
);
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use(recommendRoutes);

app.post(
  "/api/auth/signup",
  asyncRoute(async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password are required" });
  }

  if (String(password).length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const db = await getDb();

  const existingUser = await db.collection("users").findOne({ email: normalizedEmail });
  if (existingUser) {
    if (existingUser.isVerified) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const verificationToken = randomBytes(32).toString("hex");
    const verificationTokenExpiry = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);

    await db.collection("users").updateOne(
      { _id: existingUser._id },
      {
        $set: {
          verificationToken,
          verificationTokenExpiry,
          updatedAt: new Date(),
        },
      },
    );

    try {
      await sendVerificationEmail({
        to: normalizedEmail,
        name: existingUser.name,
        token: verificationToken,
      });
    } catch (err) {
      console.error("Failed to resend verification during signup retry", err);
      return res.status(503).json({
        error: "Account exists but verification email could not be sent. Please try again shortly.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Account already exists and is not verified. A new verification email was sent.",
    });
  }

  const salt = randomBytes(16).toString("hex");
  const passwordHash = scryptSync(String(password), salt, 64).toString("hex");
  const verificationToken = randomBytes(32).toString("hex");
  const verificationTokenExpiry = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);

  await db.collection("users").insertOne({
    email: normalizedEmail,
    name: String(name).trim(),
    passwordHash: `${salt}:${passwordHash}`,
    isVerified: false,
    verificationToken,
    verificationTokenExpiry,
    sessionToken: null,
    sessionExpiresAt: null,
    onboarding: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  try {
    await sendVerificationEmail({
      to: normalizedEmail,
      name: String(name).trim(),
      token: verificationToken,
    });
  } catch (err) {
    console.error("Failed to send verification for new signup", err);
    return res.status(201).json({
      success: true,
      emailVerificationSent: false,
      message: "Account created, but verification email could not be sent. Use resend verification.",
    });
  }

  return res.status(201).json({ success: true, emailVerificationSent: true });
  }),
);

app.post(
  "/api/auth/login",
  asyncRoute(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const db = await getDb();
  const user = await db.collection("users").findOne({ email: normalizedEmail });

  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const [salt, storedHash] = String(user.passwordHash).split(":");
  const incomingHash = scryptSync(String(password), salt, 64).toString("hex");

  if (storedHash !== incomingHash) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  if (!user.isVerified) {
    const verificationToken = randomBytes(32).toString("hex");
    const verificationTokenExpiry = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);

    await db.collection("users").updateOne(
      { _id: user._id },
      {
        $set: {
          verificationToken,
          verificationTokenExpiry,
          updatedAt: new Date(),
        },
      },
    );

    try {
      await sendVerificationEmail({
        to: user.email,
        name: user.name,
        token: verificationToken,
      });
      return res.status(403).json({
        error: "Please verify your email first. A new verification email has been sent.",
      });
    } catch (err) {
      console.error("Failed to send verification during login", err);
      return res.status(403).json({
        error: "Please verify your email first. Verification email could not be sent right now.",
      });
    }
  }

  const sessionToken = randomBytes(32).toString("hex");
  const sessionExpiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.collection("users").updateOne(
    { _id: user._id },
    {
      $set: {
        sessionToken,
        sessionExpiresAt,
        updatedAt: new Date(),
      },
    },
  );

  return res.json({
    token: sessionToken,
    user: {
      email: user.email,
      name: user.name,
    },
  });
  }),
);

app.get(
  "/api/auth/verify/:token",
  asyncRoute(async (req, res) => {
    const token = String(req.params.token || "").trim();
    if (!token) {
      return res.redirect(getVerifyFailureRedirectUrl());
    }

    const db = await getDb();
    const user = await db.collection("users").findOne({ verificationToken: token });

    if (!user || !user.verificationTokenExpiry || new Date(user.verificationTokenExpiry) <= new Date()) {
      return res.redirect(getVerifyFailureRedirectUrl());
    }

    await db.collection("users").updateOne(
      { _id: user._id },
      {
        $set: {
          isVerified: true,
          updatedAt: new Date(),
        },
        $unset: {
          verificationToken: "",
          verificationTokenExpiry: "",
        },
      },
    );

    return res.redirect(getVerifySuccessRedirectUrl());
  }),
);

app.post(
  "/api/auth/resend-verification",
  asyncRoute(async (req, res) => {
    const { email } = req.body || {};
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const db = await getDb();
    const user = await db.collection("users").findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (user.isVerified) {
      return res.status(400).json({ error: "Email already verified" });
    }

    const verificationToken = randomBytes(32).toString("hex");
    const verificationTokenExpiry = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);

    await db.collection("users").updateOne(
      { _id: user._id },
      {
        $set: {
          verificationToken,
          verificationTokenExpiry,
          updatedAt: new Date(),
        },
      },
    );

    try {
      await sendVerificationEmail({
        to: user.email,
        name: user.name,
        token: verificationToken,
      });
    } catch (err) {
      console.error("Failed to resend verification email", err);
      return res.status(503).json({
        error: "Verification email could not be sent right now. Please try again shortly.",
      });
    }

    return res.json({ success: true, message: "Verification email sent" });
  }),
);

app.get(
  "/api/auth/me",
  requireAuth,
  asyncRoute(async (req, res) => {
  return res.json({
    user: {
      email: req.user.email,
      name: req.user.name,
    },
  });
  }),
);

app.post(
  "/api/auth/logout",
  requireAuth,
  asyncRoute(async (req, res) => {
  const db = await getDb();

  await db.collection("users").updateOne(
    { _id: req.user._id },
    {
      $set: {
        sessionToken: null,
        sessionExpiresAt: null,
        updatedAt: new Date(),
      },
    },
  );

  return res.json({ success: true });
  }),
);

app.get(
  "/api/onboarding",
  requireAuth,
  asyncRoute(async (req, res) => {
    res.json({ onboarding: req.user.onboarding || null });
  }),
);

app.put(
  "/api/onboarding",
  requireAuth,
  asyncRoute(async (req, res) => {
  const { income, expenses, existingEmi, loanType, desiredAmount, tenure } = req.body || {};

  if (!income || !expenses || existingEmi === undefined || !loanType || !desiredAmount || !tenure) {
    return res.status(400).json({ error: "Missing onboarding fields" });
  }

  const onboarding = {
    income: Number(income),
    expenses: Number(expenses),
    existingEmi: Number(existingEmi),
    loanType: String(loanType),
    desiredAmount: Number(desiredAmount),
    tenure: String(tenure),
    updatedAt: new Date(),
  };

  const db = await getDb();

  await db.collection("users").updateOne(
    { _id: req.user._id },
    {
      $set: {
        onboarding,
        updatedAt: new Date(),
      },
    },
  );

  return res.json({ onboarding });
  }),
);

app.patch("/api/onboarding", requireAuth, async (req, res) => {
  const { field, value } = req.body || {};
  const current = req.user.onboarding;

  if (!current || typeof current !== "object") {
    return res.status(400).json({ error: "No onboarding data to update. Complete onboarding first." });
  }

  const allowed = new Set([
    "income",
    "expenses",
    "existingEmi",
    "loanType",
    "desiredAmount",
    "tenure",
  ]);

  if (!field || !allowed.has(String(field))) {
    return res.status(400).json({ error: "Invalid or missing field" });
  }

  const next = {
    income: Number(current.income),
    expenses: Number(current.expenses),
    existingEmi: Number(current.existingEmi),
    loanType: String(current.loanType || ""),
    desiredAmount: Number(current.desiredAmount),
    tenure: String(current.tenure || ""),
  };

  if (field === "income") {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) {
      return res.status(400).json({ error: "Income must be a positive number" });
    }
    next.income = n;
  } else if (field === "expenses") {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) {
      return res.status(400).json({ error: "Expenses must be zero or a positive number" });
    }
    next.expenses = n;
  } else if (field === "existingEmi") {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) {
      return res.status(400).json({ error: "Existing EMIs must be zero or a positive number" });
    }
    next.existingEmi = n;
  } else if (field === "loanType") {
    const s = String(value ?? "").trim();
    if (!s) {
      return res.status(400).json({ error: "Loan type is required" });
    }
    next.loanType = s;
  } else if (field === "desiredAmount") {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) {
      return res.status(400).json({ error: "Loan amount must be a positive number" });
    }
    next.desiredAmount = n;
  } else if (field === "tenure") {
    const s = String(value ?? "").trim();
    if (!s) {
      return res.status(400).json({ error: "Tenure is required" });
    }
    next.tenure = s;
  }

  const onboarding = {
    ...next,
    updatedAt: new Date(),
  };

  const db = await getDb();

  await db.collection("users").updateOne(
    { _id: req.user._id },
    {
      $set: {
        onboarding,
        updatedAt: new Date(),
      },
    },
  );

  return res.json({ onboarding });
});

app.use("/api/chat", chatRouter);
app.use("/api/pdf", pdfRouter);

app.use((err, _req, res, _next) => {
  if (err instanceof MongoNotConfiguredError) {
    return res.status(503).json({
      error:
        "Database is not configured. Copy .env.example to .env, set MONGODB_URI to your MongoDB connection string, and restart the server.",
    });
  }
  if (err instanceof MongoServerError && err.code === 11000) {
    return res.status(409).json({ error: "Email already registered" });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const server = app.listen(config.port, () => {
  console.log(`API listening on port ${config.port}`);
  if (!config.mongoUri) {
    console.warn(
      "MONGODB_URI is not set. Auth routes return 503 until you add it to .env (see .env.example).",
    );
  }
  if (!config.geminiApiKey) {
    console.warn(
      "GEMINI_API_KEY is not set (or is empty). PDF summarization will return 503 until you add it to FinAdvisor/.env and restart.",
    );
  }
});

const shutdown = async () => {
  server.close(async () => {
    await closeDb();
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
