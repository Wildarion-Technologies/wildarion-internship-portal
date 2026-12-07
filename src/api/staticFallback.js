// Lightweight client-side store used ONLY when hosted on static-only hosts (e.g. GitHub Pages)
const STORE_KEY = "wld_static_store_v1";
const SESSION_KEY = "wld_static_session_v1";

const SEED_USERS = [
  { id: "usr_admin_1", internCode: "WLD-ADMIN-01", username: "wildarion_admin", password: "Wld@Admin#2026!", fullName: "Wildarion Program Director", role: "admin", domainId: "fullstack", trackNumber: 0 },
  { id: "usr_intern_1", internCode: "WLA2612SR", username: "WLA2612SR", password: "Sivakumar@119$", fullName: "SIVAKUMAR V", role: "user", domainId: "ui-ux", trackNumber: 6 },
  { id: "usr_intern_2", internCode: "WLA2613SN", username: "WLA2613SN", password: "Sarvesh@118$", fullName: "SARVESH MARAN M", role: "user", domainId: "ui-ux", trackNumber: 1 },
  { id: "usr_intern_3", internCode: "WLA2614SM", username: "WLA2614SM", password: "Sanjay@116$", fullName: "SANJAYRAM CK", role: "user", domainId: "mobile", trackNumber: 5 },
  { id: "usr_intern_4", internCode: "WLA2616NR", username: "WLA2616NR", password: "Navin@115$", fullName: "S. NAVIN KUMAR", role: "user", domainId: "ui-ux", trackNumber: 1 },
  { id: "usr_intern_5", internCode: "WLA2611AA", username: "WLA2611AA", password: "Arul@115$", fullName: "ARUL LINTA A", role: "user", domainId: "mobile", trackNumber: 1 },
  { id: "usr_intern_6", internCode: "WLA2615AA", username: "WLA2615AA", password: "Aasikka@113$", fullName: "AASIKKA S", role: "user", domainId: "fullstack", trackNumber: 3 },
  { id: "usr_intern_7", internCode: "WLA2617SH", username: "WLA2617SH", password: "Sarvesh@112$", fullName: "SARVESH S", role: "user", domainId: "fullstack", trackNumber: 2 },
  { id: "usr_intern_8", internCode: "WLA2617SH", username: "WLA2617SH", password: "Prabu@112$", fullName: "PRABHU SARAVANAN", role: "user", domainId: "fullstack", trackNumber: 3 },
  { id: "usr_intern_9", internCode: "WLA2619KK", username: "WLA2619KK", password: "Kavusik@120$", fullName: "B.KAVUSIK", role: "user", domainId: "ui-ux", trackNumber: 5 },
  { id: "usr_intern_10", internCode: "WLA2620SP", username: "WLA2620SP", password: "Saran@122$", fullName: "SARANDEEP M", role: "user", domainId: "ui-ux", trackNumber: 6 }
];

const DOMAINS = [
  { id: "fullstack", code: "01", name: "Full-Stack Web Development", shortName: "Full-Stack", summary: "Design responsive websites, personal portfolios, interactive resume apps, and full-stack web deliverables." },
  { id: "ai-cv", code: "02", name: "AI & Computer Vision", shortName: "AI & Vision", summary: "Build clean web interfaces for AI/CV tools, interactive portfolio showcases, and resume-ready ML demos." },
  { id: "mobile", code: "03", name: "Mobile App Development", shortName: "Mobile Apps", summary: "Craft mobile-first web apps, responsive portfolios, and resume-ready cross-platform product showcases." },
  { id: "ui-ux", code: "04", name: "UI/UX & Motion Design", shortName: "UI/UX & Motion", summary: "Design expressive editorial websites, personal portfolios, resume builders, and motion-rich web experiences." }
];

function buildProjects() {
  const focuses = ["SaaS & Engineering", "AI & Smart Tools", "Mobile-First & PWA", "Editorial & Motion", "E-Commerce & FinTech", "Interactive Brand & Studio"];
  const domainIds = ["fullstack", "ai-cv", "mobile", "ui-ux", "fullstack", "ui-ux"];
  const list = [];
  for (let t = 1; t <= 6; t++) {
    const focus = focuses[t - 1];
    const domainId = domainIds[t - 1];
    const defs = [
      [1, "Portfolio Website", `Week 01: Personal Portfolio Website (${focus})`, `Design and code your personal portfolio website in your project folder, push to GitHub, and deploy live on GitHub Pages.`],
      [2, "Resume Building", `Week 02: Interactive Resume & CV Website (${focus})`, `Build a clean, print-ready & interactive web resume tailored to ${focus} roles with live section navigation.`],
      [3, "Resume Project 01", `Week 03: ${focus} — Case Study & Dashboard UI`, `Create an easy, resume-worthy ${focus} web application with clean responsive alignment and interactive state.`],
      [4, "Resume Project 02", `Week 04: ${focus} — Capstone Web Experience`, `Build your signature ${focus} capstone website to feature at the top of your resume and portfolio.`]
    ];
    for (const [week, category, title, target] of defs) {
      list.push({
        id: `prj-t${t}-w${week}`,
        trackNumber: t,
        domainId,
        weekNumber: week,
        assignedDefault: true,
        category,
        title,
        target,
        requirements: [
          `Create a dedicated project folder (week-0${week}-project) with index.html, style.css, and script.js.`,
          target,
          "Ensure clean responsive mobile alignment (<= 700px) and accessible navigation.",
          "Push your code to a public GitHub repository and enable GitHub Pages.",
          "Submit both your GitHub Repository URL and GitHub Pages Live URL below."
        ],
        deliverable: "GitHub Pages Live URL + GitHub Repository"
      });
    }
  }
  return list;
}

function getStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  const projects = buildProjects();
  const users = SEED_USERS.map((u) => ({
    ...u,
    assignedProjectIds: u.role === "user" ? projects.filter((p) => p.trackNumber === u.trackNumber).map((p) => p.id) : [],
    projectSubmissions: {},
    uploadedFiles: [],
    certificate: { approvedByAdmin: false, claimed: false, certificateId: null, deliveries: { email: false, whatsapp: false, web: false } }
  }));
  const init = { domains: DOMAINS, projects, users, deliveryLogs: [] };
  localStorage.setItem(STORE_KEY, JSON.stringify(init));
  return init;
}

function saveStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

function currentUser(store) {
  const id = localStorage.getItem(SESSION_KEY);
  return store.users.find((u) => u.id === id) || null;
}

export const staticApi = {
  async getPublicDomains() {
    const s = getStore();
    return { domains: s.domains };
  },
  async getMe() {
    const s = getStore();
    return { user: currentUser(s) };
  },
  async login(username, password) {
    const s = getStore();
    const u = s.users.find((x) => x.username.toLowerCase() === String(username).trim().toLowerCase() && x.password === password);
    if (!u) throw new Error("Invalid username or password.");
    localStorage.setItem(SESSION_KEY, u.id);
    return { user: u };
  },
  async logout() {
    localStorage.removeItem(SESSION_KEY);
    return { ok: true };
  },
  async getDashboard() {
    const s = getStore();
    const u = currentUser(s);
    if (!u) throw new Error("Authentication required.");
    const domain = s.domains.find((d) => d.id === u.domainId) || s.domains[0];
    const weeklyProjects = u.assignedProjectIds.map((id) => {
      const p = s.projects.find((x) => x.id === id);
      const sub = u.projectSubmissions?.[id] || null;
      return { ...p, submitted: Boolean(sub?.githubUrl && sub?.pagesUrl), submission: sub };
    });
    const submitted = weeklyProjects.filter((p) => p.submitted).length;
    return {
      user: u,
      domain,
      weeklyProjects,
      progress: { submitted, total: weeklyProjects.length, percent: Math.round((submitted / Math.max(1, weeklyProjects.length)) * 100) },
      schedule: { certUnlocked: false }
    };
  },
  async submitWeeklyProject(projectId, payload) {
    const s = getStore();
    const u = currentUser(s);
    if (!u) throw new Error("Authentication required.");
    u.projectSubmissions[projectId] = { ...payload, submittedAt: new Date().toISOString() };
    saveStore(s);
    const submitted = u.assignedProjectIds.filter((id) => u.projectSubmissions[id]?.githubUrl && u.projectSubmissions[id]?.pagesUrl).length;
    return { ok: true, user: u, submitted, total: u.assignedProjectIds.length };
  },
  async uploadProjectFile(file) {
    const s = getStore();
    const u = currentUser(s);
    const rec = { id: String(Date.now()), originalName: file.name, size: file.size };
    u.uploadedFiles.push(rec);
    saveStore(s);
    return { ok: true, file: rec, user: u };
  },
  async claimCertificate() {
    const s = getStore();
    const u = currentUser(s);
    if (!u.certificate.approvedByAdmin) throw new Error("Waiting for Admin approval.");
    u.certificate.claimed = true;
    u.certificate.certificateId = u.certificate.certificateId || `WLD-2027-${Math.floor(1000 + Math.random() * 9000)}`;
    saveStore(s);
    return { ok: true, user: u };
  },
  async deliverCertificate(channel) {
    const s = getStore();
    const u = currentUser(s);
    u.certificate.deliveries[channel] = true;
    saveStore(s);
    return { ok: true, user: u };
  },
  async getAdminOverview() {
    const s = getStore();
    const interns = s.users.filter((u) => u.role === "user").map((u) => {
      const assigned = u.assignedProjectIds.map((id) => {
        const p = s.projects.find((x) => x.id === id);
        return { ...p, submission: u.projectSubmissions?.[id] || null };
      });
      const submitted = assigned.filter((p) => p.submission?.githubUrl && p.submission?.pagesUrl).length;
      return { ...u, assignedProjects: assigned, progress: { submitted, total: assigned.length } };
    });
    return { domains: s.domains, interns, projectsCount: 72, deliveryLogs: s.deliveryLogs };
  },
  async createUser(payload) {
    const s = getStore();
    const u = { ...payload, id: `usr_${Date.now()}`, role: "user", trackNumber: Number(payload.trackNumber) || 1, assignedProjectIds: s.projects.filter((p) => p.trackNumber === (Number(payload.trackNumber) || 1)).map((p) => p.id), projectSubmissions: {}, uploadedFiles: [], certificate: { approvedByAdmin: false, claimed: false, certificateId: null, deliveries: { email: false, whatsapp: false, web: false } } };
    s.users.push(u);
    saveStore(s);
    return { ok: true, user: u };
  },
  async updateUserCredentials(id, payload) {
    const s = getStore();
    const u = s.users.find((x) => x.id === id);
    if (!u) throw new Error("Intern not found.");
    if (payload.username) u.username = payload.username;
    if (payload.password) u.password = payload.password;
    if (payload.domainId) u.domainId = payload.domainId;
    saveStore(s);
    return { ok: true, user: u };
  },
  async getAdminProjects(track) {
    const s = getStore();
    return { projects: track ? s.projects.filter((p) => String(p.trackNumber) === String(track)) : s.projects };
  },
  async createProject(payload) {
    const s = getStore();
    const p = { ...payload, id: `prj_${Date.now()}` };
    s.projects.push(p);
    saveStore(s);
    return { ok: true, project: p };
  },
  async updateProject(id, payload) {
    const s = getStore();
    const p = s.projects.find((x) => x.id === id);
    if (p) Object.assign(p, payload);
    saveStore(s);
    return { ok: true, project: p };
  },
  async deleteProject(id) {
    const s = getStore();
    s.projects = s.projects.filter((x) => x.id !== id);
    saveStore(s);
    return { ok: true };
  },
  async issueCertificate(userId) {
    const s = getStore();
    const u = s.users.find((x) => x.id === userId);
    if (!u) throw new Error("Intern not found.");
    u.certificate = { approvedByAdmin: true, claimed: true, certificateId: u.certificate?.certificateId || `WLD-2027-${Math.floor(1000 + Math.random() * 9000)}`, deliveries: { email: true, whatsapp: true, web: true } };
    s.deliveryLogs.unshift({ certificateId: u.certificate.certificateId, channels: ["website", "email", "whatsapp"], timestamp: new Date().toISOString() });
    saveStore(s);
    return { ok: true, user: u };
  }
};
