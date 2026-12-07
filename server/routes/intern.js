import path from "path";
import crypto from "crypto";
import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { CONFIG } from "../config.js";
import { getDb, updateDb } from "../db.js";
import { requireAuth, sanitizeString, toSafeUser, VALIDATORS } from "../security.js";

const router = Router();
router.use(requireAuth(getDb));

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Upload rate limit reached. Please try again shortly." }
});

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, CONFIG.UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: CONFIG.MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!CONFIG.ALLOWED_UPLOAD_EXTS.has(ext)) {
      return cb(new Error("Unsupported file type. Allowed: zip, pdf, png, jpg, webp, txt, md, json, js, ts, py, html, css."));
    }
    cb(null, true);
  }
});

function isCertificateUnlocked() {
  const unlockTs = new Date(CONFIG.CERT_UNLOCK_DATE).getTime();
  return Number.isFinite(unlockTs) && Date.now() >= unlockTs;
}

function getAssignedProjectsForUser(db, user) {
  const ids = Array.isArray(user.assignedProjectIds) ? user.assignedProjectIds : [];
  const map = new Map(db.projects.map((p) => [p.id, p]));
  let list = ids.map((id) => map.get(id)).filter(Boolean);
  if (list.length === 0) {
    list = db.projects.filter((p) => p.domainId === user.domainId && p.assignedDefault).slice(0, 4);
  }
  return list.sort((a, b) => a.weekNumber - b.weekNumber);
}

router.get("/dashboard", async (req, res) => {
  try {
    const db = await getDb();
    const user = req.authUser;
    const domain = db.domains.find((d) => d.id === user.domainId) || db.domains[0];
    const assignedProjects = getAssignedProjectsForUser(db, user).map((p) => {
      const sub = user.projectSubmissions?.[p.id] || null;
      return {
        ...p,
        submitted: Boolean(sub && sub.githubUrl && sub.pagesUrl),
        submission: sub
      };
    });

    const submittedCount = assignedProjects.filter((p) => p.submitted).length;
    const totalCount = assignedProjects.length;

    res.json({
      user: toSafeUser(user),
      domain,
      weeklyProjects: assignedProjects,
      progress: {
        submitted: submittedCount,
        total: totalCount,
        percent: totalCount ? Math.round((submittedCount / totalCount) * 100) : 0
      },
      schedule: {
        certUnlocked: Boolean(user.certificate?.approvedByAdmin && user.certificate?.claimed)
      }
    });
  } catch {
    res.status(500).json({ error: "Failed to load dashboard data." });
  }
});

router.post("/projects/:projectId/submit", async (req, res) => {
  try {
    const projectId = sanitizeString(req.params.projectId, 64);
    const githubUrl = sanitizeString(req.body?.githubUrl, 300);
    const pagesUrl = sanitizeString(req.body?.pagesUrl, 300);
    const notes = sanitizeString(req.body?.notes, 500);

    if (!VALIDATORS.githubUrl(githubUrl)) {
      return res.status(400).json({
        error: "Please enter a valid GitHub repository URL (e.g. https://github.com/username/project)."
      });
    }
    if (!VALIDATORS.liveUrl(pagesUrl)) {
      return res.status(400).json({
        error: "Please enter a valid GitHub Pages / live URL (e.g. https://username.github.io/project)."
      });
    }

    const result = await updateDb((db) => {
      const user = db.users.find((u) => u.id === req.authUser.id);
      if (!user) return { status: 404, error: "User not found." };

      const assigned = getAssignedProjectsForUser(db, user);
      const target = assigned.find((p) => p.id === projectId);
      if (!target) {
        return { status: 404, error: "Weekly project not found in your assigned track." };
      }

      user.projectSubmissions = user.projectSubmissions || {};
      user.projectSubmissions[projectId] = {
        githubUrl,
        pagesUrl,
        notes,
        submittedAt: new Date().toISOString()
      };

      const submittedCount = assigned.filter(
        (p) => user.projectSubmissions[p.id]?.githubUrl && user.projectSubmissions[p.id]?.pagesUrl
      ).length;

      return {
        status: 200,
        user: toSafeUser(user),
        submitted: submittedCount,
        total: assigned.length
      };
    });

    if (result.status !== 200) {
      return res.status(result.status).json({ error: result.error });
    }

    res.json({
      ok: true,
      user: result.user,
      submitted: result.submitted,
      total: result.total
    });
  } catch {
    res.status(500).json({ error: "Could not submit weekly project." });
  }
});

router.post("/project/upload", uploadLimiter, (req, res) => {
  upload.single("projectFile")(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || "File upload failed." });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Please select a project file to upload." });
    }

    try {
      const safeOriginalName = sanitizeString(path.basename(req.file.originalname || "project"), 120);
      const fileRecord = {
        id: crypto.randomUUID(),
        originalName: safeOriginalName,
        storedName: req.file.filename,
        size: req.file.size,
        uploadedAt: new Date().toISOString()
      };

      const updated = await updateDb((db) => {
        const user = db.users.find((u) => u.id === req.authUser.id);
        if (!user) return null;
        user.uploadedFiles = user.uploadedFiles || [];
        user.uploadedFiles.push(fileRecord);
        return toSafeUser(user);
      });

      res.json({ ok: true, file: fileRecord, user: updated });
    } catch {
      res.status(500).json({ error: "Could not save uploaded file metadata." });
    }
  });
});

router.post("/certificate/claim", async (req, res) => {
  try {
    const result = await updateDb((db) => {
      const user = db.users.find((u) => u.id === req.authUser.id);
      if (!user) return { status: 404, error: "User not found." };

      const assigned = getAssignedProjectsForUser(db, user);
      const submittedCount = assigned.filter(
        (p) => user.projectSubmissions?.[p.id]?.githubUrl && user.projectSubmissions?.[p.id]?.pagesUrl
      ).length;

      if (submittedCount < assigned.length) {
        return {
          status: 400,
          error: `Submit all ${assigned.length} weekly project GitHub + Pages links first (${submittedCount}/${assigned.length} submitted).`
        };
      }

      if (!user.certificate?.approvedByAdmin) {
        return {
          status: 403,
          error: "All 4 projects submitted! Waiting for Admin approval to unlock your certificate."
        };
      }

      if (!user.certificate?.claimed) {
        const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
        user.certificate = {
          ...user.certificate,
          claimed: true,
          claimedAt: new Date().toISOString(),
          certificateId: user.certificate?.certificateId || `WLD-2027-${suffix}`,
          deliveries: { email: true, whatsapp: true, web: true }
        };
        db.deliveryLogs.push({
          id: crypto.randomUUID(),
          userId: user.id,
          certificateId: user.certificate.certificateId,
          channels: ["website", "email", "whatsapp"],
          timestamp: new Date().toISOString()
        });
      }

      return { status: 200, user: toSafeUser(user) };
    });

    if (result.status !== 200) {
      return res.status(result.status).json({ error: result.error });
    }

    res.json({
      ok: true,
      user: result.user,
      certUnlocked: isCertificateUnlocked(),
      certUnlockDate: CONFIG.CERT_UNLOCK_DATE
    });
  } catch {
    res.status(500).json({ error: "Failed to claim certificate." });
  }
});

router.post("/certificate/deliver", async (req, res) => {
  try {
    const channel = sanitizeString(req.body?.channel, 20);
    if (!["email", "whatsapp", "web"].includes(channel)) {
      return res.status(400).json({ error: "Invalid delivery channel." });
    }

    const result = await updateDb((db) => {
      const user = db.users.find((u) => u.id === req.authUser.id);
      if (!user || !user.certificate?.claimed) {
        return { status: 400, error: "Claim your approved certificate first." };
      }
      user.certificate.deliveries = user.certificate.deliveries || { email: false, whatsapp: false, web: false };
      user.certificate.deliveries[channel] = true;
      db.deliveryLogs.push({
        id: crypto.randomUUID(),
        userId: user.id,
        certificateId: user.certificate.certificateId,
        channels: [channel],
        timestamp: new Date().toISOString()
      });
      return { status: 200, user: toSafeUser(user) };
    });

    if (result.status !== 200) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json({ ok: true, channel, user: result.user });
  } catch {
    res.status(500).json({ error: "Could not queue certificate delivery." });
  }
});

router.get("/certificate/download", async (req, res) => {
  try {
    const user = req.authUser;
    if (!user.certificate?.approvedByAdmin || !user.certificate?.claimed) {
      return res.status(403).json({ error: "Certificate must be approved by Admin and claimed first." });
    }

    const custom = user.certificate?.uploadedCert;
    if (custom?.dataUrl && custom.dataUrl.includes(",")) {
      const base64 = custom.dataUrl.split(",")[1];
      const buffer = Buffer.from(base64, "base64");
      res.setHeader("Content-Type", custom.mimeType || "application/octet-stream");
      res.setHeader("Content-Disposition", `attachment; filename="${custom.originalName || `${user.internCode}-Certificate.png`}"`);
      return res.send(buffer);
    }

    const db = await getDb();
    const domain = db.domains.find((d) => d.id === user.domainId);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="840" viewBox="0 0 1200 840">
      <rect width="1200" height="840" fill="#f7f5f2"/>
      <rect x="36" y="36" width="1128" height="768" fill="none" stroke="#d0001b" stroke-width="4"/>
      <text x="80" y="130" font-family="Georgia, serif" font-size="22" fill="#d0001b" letter-spacing="4">WILDARION TECHNOLOGIES</text>
      <text x="80" y="220" font-family="Georgia, serif" font-size="54" fill="#141414">Certificate of Internship Completion</text>
      <text x="80" y="310" font-family="Arial, sans-serif" font-size="22" fill="#555">This certifies that</text>
      <text x="80" y="385" font-family="Georgia, serif" font-size="48" fill="#d0001b">${user.fullName}</text>
      <text x="80" y="455" font-family="Arial, sans-serif" font-size="22" fill="#222">Intern ID: ${user.internCode}  •  Domain: ${domain?.name || user.domainId}</text>
      <text x="80" y="510" font-family="Arial, sans-serif" font-size="20" fill="#444">Successfully completed all 4 weekly website projects and GitHub Pages deployments.</text>
      <text x="80" y="720" font-family="monospace" font-size="18" fill="#555">Certificate ID: ${user.certificate.certificateId}  •  Verified by Wildarion</text>
    </svg>`;

    res.setHeader("Content-Type", "image/svg+xml");
    res.setHeader("Content-Disposition", `attachment; filename="${user.internCode}-Wildarion-Certificate.svg"`);
    res.send(svg);
  } catch {
    res.status(500).json({ error: "Failed to generate certificate." });
  }
});

export default router;
