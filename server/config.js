import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

dotenv.config({ path: path.join(ROOT_DIR, ".env") });

const IS_SERVERLESS = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);

export const CONFIG = Object.freeze({
  PORT: Number(process.env.PORT) || 4000,
  NODE_ENV: process.env.NODE_ENV || "development",
  IS_PROD: process.env.NODE_ENV === "production",
  SESSION_SECRET: process.env.SESSION_SECRET || "wildarion_fallback_dev_secret_do_not_use_in_prod",
  SESSION_COOKIE: "wld_session",
  SESSION_TTL_MS: 1000 * 60 * 60 * 12, // 12 hours
  INTERNSHIP_START: "2026-11-06T00:00:00+05:30",
  INTERNSHIP_END: "2027-01-01T23:59:59+05:30",
  CERT_UNLOCK_DATE: process.env.CERT_UNLOCK_DATE || "2027-01-01T00:00:00+05:30",
  DB_PATH: IS_SERVERLESS ? "/tmp/wildarion-db.json" : path.join(__dirname, "data", "db.json"),
  UPLOAD_DIR: IS_SERVERLESS ? "/tmp/wildarion-uploads" : path.join(__dirname, "uploads"),
  DIST_DIR: path.join(ROOT_DIR, "dist"),
  MAX_UPLOAD_BYTES: 10 * 1024 * 1024, // 10 MB
  ALLOWED_UPLOAD_EXTS: new Set([
    ".zip", ".pdf", ".png", ".jpg", ".jpeg", ".webp",
    ".txt", ".md", ".json", ".js", ".ts", ".py", ".html", ".css"
  ]),
  MAIL_CONFIGURED: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
  WHATSAPP_CONFIGURED: Boolean(process.env.WHATSAPP_API_URL && process.env.WHATSAPP_API_TOKEN)
});
