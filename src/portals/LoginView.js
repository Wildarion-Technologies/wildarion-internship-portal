import { api } from "../api/client.js";

export function renderLoginView(container, { mode = "portal", onBackToShowcase, onLoginSuccess, onOpenLegal, notify }) {
  const isAdminMode = mode === "admin";
  container.innerHTML = `
    <header class="portal-topbar">
      <button type="button" class="btn-ghost btn-sm" id="back-showcase-btn">← Back to 3D Showcase</button>
      <div style="display:flex;gap:0.75rem;align-items:center;">
        <button type="button" class="nav-link" data-legal="terms">Terms</button>
        <button type="button" class="nav-link" data-legal="cookies">Cookies</button>
      </div>
    </header>
    <main class="portal-container" style="max-width:520px;padding-top:4rem;">
      <div class="card">
        <p class="ending-kicker" style="text-align:left;">${isAdminMode ? "WILDARION ADMIN CONSOLE" : "WILDARION INTERNSHIP PORTAL"}</p>
        <h1 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0 0 0.5rem;">${isAdminMode ? "Admin Sign In" : "Sign In"}</h1>
        <p style="color:var(--ink-muted);margin:0 0 1.5rem;font-size:0.92rem;">
          ${isAdminMode ? "Sign in with your Wildarion Admin credentials to manage interns, 72 projects, and certificate approvals." : "Enter your assigned Wildarion username and password to access your 4 weekly projects or admin console."}
        </p>
        <form id="login-form" novalidate>
          <div class="field">
            <label for="login-username">Username</label>
            <input class="input" id="login-username" name="username" type="text" autocomplete="username" required placeholder="e.g. aarav.sharma" />
          </div>
          <div class="field">
            <label for="login-password">Password</label>
            <input class="input" id="login-password" name="password" type="password" autocomplete="current-password" required placeholder="Enter your password" />
          </div>
          <p id="login-error" style="color:var(--red);font-size:0.86rem;min-height:1.2rem;margin:0 0 0.75rem;"></p>
          <button type="submit" class="btn-primary" id="login-submit-btn" style="width:100%;">Sign In to Portal →</button>
        </form>
        <p style="color:var(--ink-muted);font-size:0.78rem;margin:1.25rem 0 0;line-height:1.5;">
          By signing in, you agree to the
          <button type="button" class="inline-link" data-legal="terms">Terms &amp; Conditions</button>
          and
          <button type="button" class="inline-link" data-legal="cookies">Cookies Policy</button>.
        </p>
      </div>
    </main>
  `;

  container.querySelector("#back-showcase-btn").addEventListener("click", onBackToShowcase);
  container.querySelectorAll("[data-legal]").forEach((btn) => {
    btn.addEventListener("click", () => onOpenLegal(btn.dataset.legal));
  });

  const form = container.querySelector("#login-form");
  const errorEl = container.querySelector("#login-error");
  const submitBtn = container.querySelector("#login-submit-btn");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorEl.textContent = "";
    const username = form.username.value.trim();
    const password = form.password.value;
    if (!username || !password) {
      errorEl.textContent = "Please enter both username and password.";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Verifying...";
    try {
      const { user } = await api.login(username, password);
      notify(`Welcome back, ${user.fullName}`);
      onLoginSuccess(user);
    } catch (err) {
      errorEl.textContent = err.message || "Sign in failed.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Sign In to Portal →";
    }
  });
}
