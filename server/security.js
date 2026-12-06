import crypto from "crypto";
import { CONFIG } from "./config.js";

/**
 * Hash a plaintext password using scrypt with a random 16-byte salt.
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

/**
 * Verify a plaintext password against stored salt and hash in constant time.
 */
export function verifyPassword(password, salt, storedHash) {
  if (typeof password !== "string" || typeof salt !== "string" || typeof storedHash !== "string") {
    return false;
  }
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Create an HMAC-SHA256 signed session token.
 */
export function signSessionToken(payload) {
  const data = {
    id: payload.id,
    role: payload.role,
    iat: Date.now(),
    exp: Date.now() + CONFIG.SESSION_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", CONFIG.SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

/**
 * Verify and decode an HMAC-SHA256 signed session token.
 */
export function verifySessionToken(token) {
  if (typeof token !== "string" || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", CONFIG.SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.id !== "string" || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export const VALIDATORS = {
  username: (v) => typeof v === "string" && /^[a-zA-Z0-9_.-]{3,32}$/.test(v.trim()),
  password: (v) => typeof v === "string" && v.length >= 6 && v.length <= 128,
  githubUrl: (v) =>
    typeof v === "string" &&
    /^https:\/\/(www\.)?github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+(\/.*)?$/.test(v.trim()),
  liveUrl: (v) =>
    typeof v === "string" &&
    /^https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(v.trim()),
  nonEmptyText: (v, max = 5000) => typeof v === "string" && v.trim().length > 0 && v.length <= max,
  domainId: (v) => ["fullstack", "ai-cv", "mobile", "ui-ux"].includes(v)
};

/**
 * Strip control characters and trim user text safely.
 */
export function sanitizeString(value, maxLen = 2000) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

/**
 * Return a safe public projection of a user record (never leaks passwordHash/salt).
 */
export function toSafeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    internCode: user.internCode,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    domainId: user.domainId,
    trackNumber: user.trackNumber || 1,
    assignedProjectIds: Array.isArray(user.assignedProjectIds) ? user.assignedProjectIds : [],
    projectSubmissions: user.projectSubmissions || {},
    uploadedFiles: Array.isArray(user.uploadedFiles) ? user.uploadedFiles : [],
    certificate: user.certificate || {
      approvedByAdmin: false,
      approvedAt: null,
      claimed: false,
      claimedAt: null,
      certificateId: null,
      deliveries: { email: false, whatsapp: false, web: false }
    },
    createdAt: user.createdAt
  };
}

export function extractAuthToken(req) {
  const authHeader = req.headers?.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return req.cookies?.[CONFIG.SESSION_COOKIE];
}

/**
 * Express middleware: require a valid authenticated session.
 */
export function requireAuth(getDb) {
  return async (req, res, next) => {
    try {
      const token = extractAuthToken(req);
      const session = verifySessionToken(token);
      if (!session) {
        return res.status(401).json({ error: "Authentication required." });
      }
      const db = await getDb();
      const user = db.users.find((u) => u.id === session.id);
      if (!user) {
        return res.status(401).json({ error: "Session is no longer valid." });
      }
      req.authUser = user;
      next();
    } catch {
      res.status(500).json({ error: "Unable to verify session." });
    }
  };
}

/**
 * Express middleware: require admin role.
 */
export function requireAdmin(req, res, next) {
  if (!req.authUser || req.authUser.role !== "admin") {
    return res.status(403).json({ error: "Admin access required." });
  }
  next();
}
