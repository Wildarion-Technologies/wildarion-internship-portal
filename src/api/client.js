import { staticApi } from "./staticFallback.js";

const DEFAULT_TIMEOUT_MS = 15000;
const IS_GITHUB_PAGES = typeof window !== "undefined" && window.location.hostname.endsWith("github.io");
const API_BASE = import.meta.env.VITE_API_BASE || (IS_GITHUB_PAGES ? "https://wildarion-backend.onrender.com" : "");

async function request(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs || DEFAULT_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${url}`, {
      credentials: "include",
      ...options,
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
  login(username, password) {
    return request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
  },
  logout() {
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
  }
};
