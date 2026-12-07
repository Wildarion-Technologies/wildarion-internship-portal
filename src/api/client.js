import { staticApi } from "./staticFallback.js";

const DEFAULT_TIMEOUT_MS = 15000;
const IS_GITHUB_PAGES = typeof window !== "undefined" && window.location.hostname.endsWith("github.io");
const API_BASE = import.meta.env.VITE_API_BASE || (IS_GITHUB_PAGES ? "https://wildarion-backend.onrender.com" : "");
const TOKEN_KEY = "wld_auth_token_v1";

function getAuthToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function setAuthToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage restrictions
  }
}

async function request(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs || DEFAULT_TIMEOUT_MS);

  const token = getAuthToken();
  const headers = { ...(options.headers || {}) };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${API_BASE}${url}`, {
      credentials: "include",
      ...options,
      headers,
      signal: controller.signal
    });

    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const data = isJson ? await res.json() : null;

    if (!res.ok) {
      throw new Error(data?.error || `Request failed (${res.status}).`);
    }
    return data;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Network request timed out. Please check your connection and try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  getPublicDomains() {
    return request("/api/public/domains");
  },
  getMe() {
    return request("/api/auth/me");
  },
  async login(username, password) {
    const data = await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    if (data?.token) setAuthToken(data.token);
    return data;
  },
  async logout() {
    setAuthToken("");
    return request("/api/auth/logout", { method: "POST" });
  },
  getDashboard() {
    return request("/api/intern/dashboard");
  },
  submitWeeklyProject(projectId, payload) {
    return request(`/api/intern/projects/${encodeURIComponent(projectId)}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },
  uploadProjectFile(file) {
    const formData = new FormData();
    formData.append("projectFile", file);
    return request("/api/intern/project/upload", {
      method: "POST",
      body: formData,
      timeoutMs: 45000
    });
  },
  claimCertificate() {
    return request("/api/intern/certificate/claim", { method: "POST" });
  },
  deliverCertificate(channel) {
    return request("/api/intern/certificate/deliver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel })
    });
  },
  getAdminOverview() {
    return request("/api/admin/overview");
  },
  createUser(payload) {
    return request("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },
  updateUserCredentials(id, payload) {
    return request(`/api/admin/users/${encodeURIComponent(id)}/credentials`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },
  deleteUser(id) {
    return request(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
  },
  getAdminProjects(trackNumber = "") {
    const q = trackNumber ? `?trackNumber=${encodeURIComponent(trackNumber)}` : "";
    return request(`/api/admin/projects${q}`);
  },
  createProject(payload) {
    return request("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },
  updateProject(id, payload) {
    return request(`/api/admin/projects/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },
  deleteProject(id) {
    return request(`/api/admin/projects/${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
  },
  issueCertificate(userId) {
    return request(`/api/admin/certificates/${encodeURIComponent(userId)}/issue`, {
      method: "POST"
    });
  },
  uploadAdminCertificate(userId, file) {
    const formData = new FormData();
    formData.append("certificateFile", file);
    return request(`/api/admin/certificates/${encodeURIComponent(userId)}/upload`, {
      method: "POST",
      body: formData,
      timeoutMs: 45000
    });
  },
  async downloadCertificate() {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE}/api/intern/certificate/download`, {
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!res.ok) {
      let msg = `Download failed (${res.status}).`;
      try {
        const j = await res.json();
        if (j?.error) msg = j.error;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    const blob = await res.blob();
    const disp = res.headers.get("content-disposition") || "";
    const match = disp.match(/filename="([^"]+)"/);
    return { blob, filename: match?.[1] || "Wildarion-Certificate.png" };
  }
};
