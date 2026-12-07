import { Router } from "express";
import rateLimit from "express-rate-limit";
import { CONFIG } from "../config.js";
import { getDb } from "../db.js";
import {
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  extractAuthToken,
  toSafeUser,
  VALIDATORS,
  sanitizeString
} from "../security.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Please wait 15 minutes and try again." }
});

router.post("/login", loginLimiter, async (req, res) => {
  try {
    const username = sanitizeString(req.body?.username, 64);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!VALIDATORS.username(username) || !VALIDATORS.password(password)) {
      return res.status(400).json({ error: "Invalid username or password format." });
    }

    const db = await getDb();
    const user = db.users.find(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() &&
        verifyPassword(password, u.salt, u.passwordHash)
    );
    if (!user) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    const token = signSessionToken({ id: user.id, role: user.role });
    res.cookie(CONFIG.SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: CONFIG.IS_PROD ? "none" : "lax",
      secure: CONFIG.IS_PROD,
      maxAge: CONFIG.SESSION_TTL_MS,
      path: "/"
    });

    res.json({ user: toSafeUser(user), token });
  } catch {
    res.status(500).json({ error: "Login service temporarily unavailable." });
  }
});

router.post("/logout", (req, res) => {
  res.clearCookie(CONFIG.SESSION_COOKIE, { path: "/" });
  res.json({ ok: true });
});

router.get("/me", async (req, res) => {
  try {
    const token = extractAuthToken(req);
    const session = verifySessionToken(token);
    if (!session) {
      return res.status(200).json({ user: null });
    }
    const db = await getDb();
    const user = db.users.find((u) => u.id === session.id);
    if (!user) {
      res.clearCookie(CONFIG.SESSION_COOKIE, { path: "/" });
      return res.status(200).json({ user: null });
    }
    res.json({ user: toSafeUser(user), token });
  } catch {
    res.status(200).json({ user: null });
  }
});

export default router;
