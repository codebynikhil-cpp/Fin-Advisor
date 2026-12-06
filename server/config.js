import dotenv from "dotenv";
import fs from "node:fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));


const envCandidates = [
  path.resolve(__dirname, "../.env"),
  path.resolve(__dirname, ".env"),
  path.resolve(process.cwd(), ".env"),
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: true });
  }
}

function firstTrimmedEnv(...names) {
  for (const name of names) {
    const raw = process.env[name];
    if (typeof raw === "string") {
      const v = raw.trim();
      if (v.length > 0) {
        return v;
      }
    }
  }
  return "";
}

export const config = {
  port: Number(process.env.PORT || 4000),
  frontendUrl: process.env.FRONTEND_URL || "https://fin-advisor-eta.vercel.app",
  backendUrl: process.env.BACKEND_URL || "https://finadvisor-ormd.onrender.com",
  
  mongoUri: firstTrimmedEnv("MONGODB_URI"),
  mongoDbName: process.env.MONGODB_DB_NAME || "finadvisor",
  
  geminiApiKey: firstTrimmedEnv("GEMINI_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY", "GOOGLE_API_KEY"),
  
  geminiModel: process.env.GEMINI_MODEL || "gemini-1.5-flash-8b",
  
  openrouterApiKey: process.env.OPENROUTER_API_KEY || "",
  openrouterModel: process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini",
  openrouterHttpReferer: process.env.OPENROUTER_HTTP_REFERER || process.env.FRONTEND_URL || "https://fin-advisor-eta.vercel.app",
  openrouterAppTitle: process.env.OPENROUTER_APP_TITLE || "FinAdvisor",
  resendApiKey: firstTrimmedEnv("RESEND_API_KEY"),
  resendFromEmail: firstTrimmedEnv("RESEND_FROM_EMAIL") || "onboarding@resend.dev",
};
