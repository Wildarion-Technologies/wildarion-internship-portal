import crypto from "crypto";
import path from "path";
import { Router } from "express";
import multer from "multer";
import { CONFIG } from "../config.js";
import { getDb, saveDb, updateDb } from "../db.js";
import {
  hashPassword,
  requireAdmin,
  requireAuth,
  sanitizeString,
  toSafeUser,
  VALIDATORS
} from "../security.js";

const router = Router();
router.use(requireAuth(getDb));
router.use(requireAdmin);

const certUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (![".png", ".jpg", ".jpeg", ".webp", ".pdf"].includes(ext)) {
      return cb(new Error("Unsupported certificate format. Use PNG, JPG, WEBP, or PDF."));
    }
    cb(null, true);
  }
});

router.get("/overview", async (_req, res) => {
  try {
    const db = await getDb();
    const projectMap = new Map(db.projects.map((p) => [p.id, p]));

    const interns = db.users
      .filter((u) => u.role === "user")
      .map((u) => {
        let assigned = (u.assignedProjectIds || []).map((id) => projectMap.get(id)).filter(Boolean);
        if (assigned.length === 0) {
          assigned = db.projects.filter((p) => p.domainId === u.domainId && p.assignedDefault).slice(0, 4);
        }
        const submittedCount = assigned.filter(
          (p) => u.projectSubmissions?.[p.id]?.githubUrl && u.projectSubmissions?.[p.id]?.pagesUrl
        ).length;

        return {
          ...toSafeUser(u),
          assignedProjects: assigned.map((p) => ({
            ...p,
            submission: u.projectSubmissions?.[p.id] || null
          })),
          progress: {
            submitted: submittedCount,
            total: assigned.length
          }
        };
      });

    res.json({
      domains: db.domains,
      interns,
      projectsCount: db.projects.length,
      deliveryLogs: db.deliveryLogs.slice(-30).reverse(),
      certUnlockDate: CONFIG.CERT_UNLOCK_DATE
    });
  } catch {
    res.status(500).json({ error: "Failed to load admin overview." });
  }
});

router.post("/users", async (req, res) => {
  try {
    const username = sanitizeString(req.body?.username, 32);
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const fullName = sanitizeString(req.body?.fullName, 80);
    const internCode = sanitizeString(req.body?.internCode, 32) || `WLD-INT-${Math.floor(100 + Math.random() * 900)}`;
    const email = sanitizeString(req.body?.email, 120);
    const phone = sanitizeString(req.body?.phone, 24);
    const domainId = sanitizeString(req.body?.domainId, 32);
    const trackNumber = Math.max(1, Math.min(6, Number(req.body?.trackNumber) || 1));

    if (!VALIDATORS.username(username) || !VALIDATORS.password(password) || !VALIDATORS.domainId(domainId) || !fullName) {
      return res.status(400).json({ error: "Provide valid username (3-32 chars), password (6+ chars), full name, and domain." });
    }

    const result = await updateDb((db) => {
      if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        return { status: 409, error: "Username already exists." };
      }
      const { salt, hash } = hashPassword(password);
      const assignedProjectIds = db.projects
        .filter((p) => p.trackNumber === trackNumber && p.assignedDefault)
        .sort((a, b) => a.weekNumber - b.weekNumber)
        .map((p) => p.id);

      const user = {
        id: `usr_${crypto.randomUUID().slice(0, 8)}`,
        internCode,
        username,
        fullName,
        email,
        phone,
        role: "user",
        domainId,
        trackNumber,
        assignedProjectIds,
        projectSubmissions: {},
        uploadedFiles: [],
        certificate: {
          approvedByAdmin: false,
          approvedAt: null,
          claimed: false,
          claimedAt: null,
          certificateId: null,
          deliveries: { email: false, whatsapp: false, web: false }
        },
        salt,
        passwordHash: hash,
        createdAt: new Date().toISOString()
      };
      db.users.push(user);
      return { status: 201, user: toSafeUser(user) };
    });

    if (result.status !== 201) {
      return res.status(result.status).json({ error: result.error });
    }
    res.status(201).json({ ok: true, user: result.user });
  } catch {
    res.status(500).json({ error: "Failed to create intern account." });
  }
});

router.patch("/users/:id/credentials", async (req, res) => {
  try {
    const userId = sanitizeString(req.params.id, 64);
    const newUsername = req.body?.username !== undefined ? sanitizeString(req.body.username, 32) : undefined;
    const newPassword = req.body?.password !== undefined ? String(req.body.password) : undefined;
    const newDomainId = req.body?.domainId !== undefined ? sanitizeString(req.body.domainId, 32) : undefined;

    if (newUsername !== undefined && !VALIDATORS.username(newUsername)) {
      return res.status(400).json({ error: "Username must be 3-32 alphanumeric, dot, underscore, or hyphen characters." });
    }
    if (newPassword !== undefined && newPassword !== "" && !VALIDATORS.password(newPassword)) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    if (newDomainId !== undefined && !VALIDATORS.domainId(newDomainId)) {
      return res.status(400).json({ error: "Invalid domain selected." });
    }

    const result = await updateDb((db) => {
      const user = db.users.find((u) => u.id === userId && u.role === "user");
      if (!user) return { status: 404, error: "Intern not found." };

      if (newUsername && newUsername.toLowerCase() !== user.username.toLowerCase()) {
        if (db.users.some((u) => u.id !== userId && u.username.toLowerCase() === newUsername.toLowerCase())) {
          return { status: 409, error: "Username is already taken." };
        }
        user.username = newUsername;
      }

      if (newPassword) {
        const { salt, hash } = hashPassword(newPassword);
        user.salt = salt;
        user.passwordHash = hash;
      }

      if (newDomainId) {
        user.domainId = newDomainId;
      }

      return { status: 200, user: toSafeUser(user) };
    });

    if (result.status !== 200) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json({ ok: true, user: result.user });
  } catch {
    res.status(500).json({ error: "Failed to update credentials." });
  }
});

router.delete("/users/:id", async (req, res) => {
  try {
    const userId = sanitizeString(req.params.id, 64);
    const deleted = await updateDb((db) => {
      const idx = db.users.findIndex((u) => u.id === userId && u.role === "user");
      if (idx === -1) return false;
      db.users.splice(idx, 1);
      return true;
    });
    if (!deleted) return res.status(404).json({ error: "Intern not found." });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to remove intern." });
  }
});

router.get("/projects", async (req, res) => {
  try {
    const db = await getDb();
    const track = Number(req.query?.trackNumber);
    const items = track ? db.projects.filter((p) => p.trackNumber === track) : db.projects;
    res.json({ projects: items });
  } catch {
    res.status(500).json({ error: "Failed to fetch projects." });
  }
});

router.post("/projects", async (req, res) => {
  try {
    const domainId = sanitizeString(req.body?.domainId, 32);
    const trackNumber = Math.max(1, Math.min(6, Number(req.body?.trackNumber) || 1));
    const weekNumber = Math.max(1, Math.min(4, Number(req.body?.weekNumber) || 1));
    const category = sanitizeString(req.body?.category, 60) || "Resume Project";
    const title = sanitizeString(req.body?.title, 160);
    const target = sanitizeString(req.body?.target, 1000);
    const deliverable = sanitizeString(req.body?.deliverable, 300) || "GitHub Repo + GitHub Pages Link";

    if (!VALIDATORS.domainId(domainId) || !title || !target) {
      return res.status(400).json({ error: "Domain, title, and target are required." });
    }

    const created = await updateDb((db) => {
      const p = {
        id: `prj-custom-${crypto.randomUUID().slice(0, 6)}`,
        trackNumber,
        domainId,
        weekNumber,
        assignedDefault: false,
        category,
        title,
        target,
        deliverable
      };
      db.projects.push(p);
      return p;
    });

    res.status(201).json({ ok: true, project: created });
  } catch {
    res.status(500).json({ error: "Failed to add project." });
  }
});

router.patch("/projects/:id", async (req, res) => {
  try {
    const pId = sanitizeString(req.params.id, 64);
    const title = req.body?.title !== undefined ? sanitizeString(req.body.title, 160) : undefined;
    const target = req.body?.target !== undefined ? sanitizeString(req.body.target, 1000) : undefined;

    const updated = await updateDb((db) => {
      const p = db.projects.find((item) => item.id === pId);
      if (!p) return null;
      if (title) p.title = title;
      if (target) p.target = target;
      return p;
    });

    if (!updated) return res.status(404).json({ error: "Project not found." });
    res.json({ ok: true, project: updated });
  } catch {
    res.status(500).json({ error: "Failed to update project." });
  }
});

router.delete("/projects/:id", async (req, res) => {
  try {
    const pId = sanitizeString(req.params.id, 64);
    const deleted = await updateDb((db) => {
      const idx = db.projects.findIndex((item) => item.id === pId);
      if (idx === -1) return false;
      db.projects.splice(idx, 1);
      return true;
    });
    if (!deleted) return res.status(404).json({ error: "Project not found." });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to delete project." });
  }
});

router.post("/certificates/:userId/issue", async (req, res) => {
  try {
    const userId = sanitizeString(req.params.userId, 64);
    const result = await updateDb((db) => {
      const user = db.users.find((u) => u.id === userId && u.role === "user");
      if (!user) return { status: 404, error: "Intern not found." };
      const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
      user.certificate = {
        approvedByAdmin: true,
        approvedAt: user.certificate?.approvedAt || new Date().toISOString(),
        claimed: true,
        claimedAt: user.certificate?.claimedAt || new Date().toISOString(),
        certificateId: user.certificate?.certificateId || `WLD-2027-${suffix}`,
        deliveries: { email: true, whatsapp: true, web: true }
      };
      db.deliveryLogs.push({
        id: crypto.randomUUID(),
        userId: user.id,
        certificateId: user.certificate.certificateId,
        channels: ["website", "email", "whatsapp"],
        approvedByAdmin: true,
        timestamp: new Date().toISOString()
      });
      return { status: 200, user: toSafeUser(user) };
    });

    if (result.status !== 200) return res.status(result.status).json({ error: result.error });
    res.json({ ok: true, user: result.user });
  } catch {
    res.status(500).json({ error: "Failed to approve certificate." });
  }
});

router.post("/certificates/:userId/upload", (req, res) => {
  certUpload.single("certificateFile")(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || "Certificate upload failed." });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Please select a certificate image or PDF file." });
    }

    try {
      const userId = sanitizeString(req.params.userId, 64);
      const safeName = sanitizeString(path.basename(req.file.originalname || "certificate.png"), 120);
      const mimeType = req.file.mimetype || "image/png";
      const dataUrl = `data:${mimeType};base64,${req.file.buffer.toString("base64")}`;

      const result = await updateDb((db) => {
        const user = db.users.find((u) => u.id === userId && u.role === "user");
        if (!user) return { status: 404, error: "Intern not found." };

        const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
        user.certificate = {
          ...(user.certificate || {}),
          approvedByAdmin: true,
          approvedAt: user.certificate?.approvedAt || new Date().toISOString(),
          claimed: true,
          claimedAt: user.certificate?.claimedAt || new Date().toISOString(),
          certificateId: user.certificate?.certificateId || user.internCode || `WLD-2027-${suffix}`,
          deliveries: { email: true, whatsapp: true, web: true },
          uploadedCert: {
            originalName: safeName,
            mimeType,
            dataUrl,
            uploadedAt: new Date().toISOString()
          }
        };

        db.deliveryLogs.push({
          id: crypto.randomUUID(),
          userId: user.id,
          certificateId: user.certificate.certificateId,
          channels: ["website", "email", "whatsapp"],
          approvedByAdmin: true,
          customCertificate: safeName,
          timestamp: new Date().toISOString()
        });

        return { status: 200, user: toSafeUser(user) };
      });

      if (result.status !== 200) return res.status(result.status).json({ error: result.error });
      res.json({ ok: true, user: result.user });
    } catch {
      res.status(500).json({ error: "Failed to save uploaded certificate." });
    }
  });
});

router.get("/backup", async (_req, res) => {
  try {
    const db = await getDb();
    res.setHeader("Content-Disposition", `attachment; filename="wildarion-backup-${Date.now()}.json"`);
    res.json(db);
  } catch {
    res.status(500).json({ error: "Failed to export backup." });
  }
});

export default router;
