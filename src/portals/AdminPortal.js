import { api } from "../api/client.js";

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function renderAdminPortal(container, { onLogout, onBackToShowcase, onOpenLegal, notify }) {
  container.innerHTML = `
    <header class="portal-topbar">
      <div style="display:flex;align-items:center;gap:0.75rem;">
        <span class="brand-dot"></span>
        <strong>WILDARION ADMIN CONSOLE</strong>
      </div>
      <button type="button" class="btn-ghost btn-sm" id="admin-logout-btn">Sign Out</button>
    </header>
    <main class="portal-container"><div class="card">Loading admin console...</div></main>
  `;

  let overview;
  let projects = [];
  let activeTab = "interns";
  let filterTrack = "1";

  async function loadAll() {
    const [ov, pRes] = await Promise.all([api.getAdminOverview(), api.getAdminProjects(filterTrack)]);
    overview = ov;
    projects = pRes.projects;
  }

  try {
    await loadAll();
  } catch (err) {
    container.querySelector("main").innerHTML = `<div class="card"><p style="color:var(--red);">${escapeHtml(err.message)}</p></div>`;
    container.querySelector("#admin-logout-btn")?.addEventListener("click", onLogout);
    return;
  }

  function render() {
    const { domains, interns, projectsCount, deliveryLogs } = overview;

    container.innerHTML = `
      <header class="portal-topbar">
        <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap;">
          <span class="brand-dot"></span>
          <strong>WILDARION ADMIN</strong>
          <span class="pill pill--accent">${interns.length} Team Interns</span>
          <span class="pill">${projectsCount} Project Library</span>
        </div>
        <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
          <button type="button" class="nav-link" id="admin-showcase-btn">3D Showcase</button>
          <button type="button" class="nav-link" data-legal="terms">Terms</button>
          <button type="button" class="nav-link" data-legal="cookies">Cookies</button>
          <button type="button" class="btn-ghost btn-sm" id="admin-logout-btn">Sign Out</button>
        </div>
      </header>

      <main class="portal-container">
        <div class="tabs">
          <button type="button" class="tab-btn ${activeTab === "interns" ? "is-active" : ""}" data-tab="interns">Team Members &amp; Credentials</button>
          <button type="button" class="tab-btn ${activeTab === "projects" ? "is-active" : ""}" data-tab="projects">72-Project Library</button>
          <button type="button" class="tab-btn ${activeTab === "certificates" ? "is-active" : ""}" data-tab="certificates">Approve &amp; Issue Certificates</button>
        </div>
        <div id="admin-tab-body"></div>
      </main>
    `;

    container.querySelector("#admin-logout-btn").addEventListener("click", onLogout);
    container.querySelector("#admin-showcase-btn").addEventListener("click", onBackToShowcase);
    container.querySelectorAll("[data-legal]").forEach((btn) => {
      btn.addEventListener("click", () => onOpenLegal(btn.dataset.legal));
    });
    container.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        render();
      });
    });

    const body = container.querySelector("#admin-tab-body");

    if (activeTab === "interns") {
      body.innerHTML = `
        <div class="card" style="margin-bottom:1.5rem;">
          <h2 style="font-family:var(--font-serif);font-size:1.6rem;font-weight:400;margin:0 0 1rem;">Add Team Intern</h2>
          <form id="add-intern-form" class="grid-3">
            <div class="field"><label>Full Name</label><input class="input" name="fullName" required placeholder="Full Name" /></div>
            <div class="field"><label>Intern ID</label><input class="input" name="internCode" placeholder="WLD-INT-107" /></div>
            <div class="field"><label>Domain</label>
              <select class="select" name="domainId">
                ${domains.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label>Challenge Track (1-6)</label><input class="input" name="trackNumber" type="number" min="1" max="6" value="1" required /></div>
            <div class="field"><label>Username</label><input class="input" name="username" required placeholder="username" /></div>
            <div class="field"><label>Password (6+ chars)</label><input class="input" name="password" type="text" required placeholder="Initial password" /></div>
            <div style="grid-column:1/-1;"><button type="submit" class="btn-primary">Create Intern Account →</button></div>
          </form>
        </div>

        <div class="card table-wrap">
          <h2 style="font-family:var(--font-serif);font-size:1.6rem;font-weight:400;margin:0 0 1rem;">Team Members, Weekly Progress &amp; Credentials</h2>
          <table>
            <thead>
              <tr>
                <th>Intern ID &amp; Name</th>
                <th>Domain</th>
                <th>Weekly Links (4)</th>
                <th>GitHub &amp; Pages Links</th>
                <th>Edit Username / Password</th>
              </tr>
            </thead>
            <tbody>
              ${interns
                .map(
                  (u) => `
                <tr data-user-row="${escapeHtml(u.id)}">
                  <td>
                    <strong>${escapeHtml(u.fullName)}</strong><br/>
                    <span class="pill">${escapeHtml(u.internCode)}</span>
                    <span class="pill">Track 0${u.trackNumber || 1}</span>
                  </td>
                  <td>
                    <select class="select" data-field="domainId" style="min-width:150px;">
                      ${domains
                        .map(
                          (d) =>
                            `<option value="${escapeHtml(d.id)}" ${d.id === u.domainId ? "selected" : ""}>${escapeHtml(d.shortName)}</option>`
                        )
                        .join("")}
                    </select>
                  </td>
                  <td>
                    <strong>${u.progress.submitted} / ${u.progress.total}</strong>
                    <div class="progress-track" style="margin-top:0.35rem;width:100px;">
                      <div class="progress-fill" style="width:${u.progress.total ? Math.round((u.progress.completed || u.progress.submitted) / u.progress.total * 100) : 0}%"></div>
                    </div>
                    <span style="font-size:0.76rem;color:var(--ink-muted);">Files: ${u.uploadedFiles.length}</span>
                  </td>
                  <td style="font-size:0.78rem;line-height:1.55;">
                    ${(u.assignedProjects || [])
                      .map((p) =>
                        p.submission
                          ? `<div>W${p.weekNumber}: <a href="${escapeHtml(p.submission.githubUrl)}" target="_blank" rel="noopener noreferrer" class="inline-link">Repo</a> • <a href="${escapeHtml(p.submission.pagesUrl)}" target="_blank" rel="noopener noreferrer" class="inline-link">Pages ↗</a></div>`
                          : `<div style="color:var(--ink-muted);">W${p.weekNumber}: Pending</div>`
                      )
                      .join("")}
                  </td>
                  <td>
                    <div style="display:flex;gap:0.4rem;flex-wrap:wrap;align-items:center;">
                      <input class="input" data-field="username" value="${escapeHtml(u.username)}" style="width:130px;padding:0.45rem 0.6rem;" aria-label="Username" />
                      <input class="input" data-field="password" type="text" placeholder="New password" style="width:130px;padding:0.45rem 0.6rem;" aria-label="New password" />
                      <button type="button" class="btn-primary btn-sm" data-save-user="${escapeHtml(u.id)}">Save</button>
                      <button type="button" class="btn-ghost btn-sm" data-delete-user="${escapeHtml(u.id)}">Remove</button>
                    </div>
                  </td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;

      body.querySelector("#add-intern-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        try {
          await api.createUser(Object.fromEntries(fd.entries()));
          notify("Intern account created.");
          await loadAll();
          render();
        } catch (err) {
          notify(err.message, true);
        }
      });

      body.querySelectorAll("[data-save-user]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const userId = btn.dataset.saveUser;
          const row = body.querySelector(`[data-user-row="${userId}"]`);
          const username = row.querySelector('[data-field="username"]').value.trim();
          const password = row.querySelector('[data-field="password"]').value;
          const domainId = row.querySelector('[data-field="domainId"]').value;
          try {
            await api.updateUserCredentials(userId, { username, password: password || undefined, domainId });
            notify("Intern credentials updated.");
            await loadAll();
            render();
          } catch (err) {
            notify(err.message, true);
          }
        });
      });

      body.querySelectorAll("[data-delete-user]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            await api.deleteUser(btn.dataset.deleteUser);
            notify("Intern removed.");
            await loadAll();
            render();
          } catch (err) {
            notify(err.message, true);
          }
        });
      });
    } else if (activeTab === "projects") {
      body.innerHTML = `
        <div class="card" style="margin-bottom:1.5rem;">
          <h2 style="font-family:var(--font-serif);font-size:1.6rem;font-weight:400;margin:0 0 1rem;">Add Project to Track Library</h2>
          <form id="add-p-form" class="grid-3">
            <div class="field"><label>Domain</label>
              <select class="select" name="domainId">
                ${domains.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label>Team Track (1-6)</label><input class="input" name="trackNumber" type="number" min="1" max="6" value="${escapeHtml(filterTrack)}" required /></div>
            <div class="field"><label>Week (1-4)</label><input class="input" name="weekNumber" type="number" min="1" max="4" value="1" required /></div>
            <div class="field"><label>Category</label><input class="input" name="category" value="Resume Project" required /></div>
            <div class="field" style="grid-column:span 2;"><label>Project Title</label><input class="input" name="title" required placeholder="e.g. Portfolio Website — Motion Edition" /></div>
            <div class="field" style="grid-column:1/-1;"><label>Target &amp; Instructions</label><textarea class="textarea" name="target" rows="2" required></textarea></div>
            <div style="grid-column:1/-1;"><button type="submit" class="btn-primary">Add Project →</button></div>
          </form>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;margin-bottom:1rem;">
            <h2 style="font-family:var(--font-serif);font-size:1.6rem;font-weight:400;margin:0;">Track 0${escapeHtml(filterTrack)} Projects (${projects.length} shown / ${projectsCount} total)</h2>
            <select class="select" id="p-track-filter" style="width:auto;">
              ${[1, 2, 3, 4, 5, 6].map((t) => `<option value="${t}" ${String(t) === String(filterTrack) ? "selected" : ""}>Track 0${t}</option>`).join("")}
            </select>
          </div>
          <div style="display:flex;flex-direction:column;gap:0.75rem;">
            ${projects
              .map(
                (p) => `
              <div style="border:1px solid var(--border);border-radius:14px;padding:1rem;" data-p-card="${escapeHtml(p.id)}">
                <div style="display:flex;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;margin-bottom:0.5rem;align-items:center;">
                  <span class="pill pill--accent">Week 0${p.weekNumber} • ${escapeHtml(p.category)}</span>
                  <input class="input" data-p-title value="${escapeHtml(p.title)}" style="flex:1;min-width:220px;" />
                  <button type="button" class="btn-primary btn-sm" data-save-p="${escapeHtml(p.id)}">Save</button>
                  <button type="button" class="btn-ghost btn-sm" data-del-p="${escapeHtml(p.id)}">Delete</button>
                </div>
                <textarea class="textarea" data-p-target rows="2">${escapeHtml(p.target)}</textarea>
              </div>`
              )
              .join("")}
          </div>
        </div>
      `;

      body.querySelector("#p-track-filter").addEventListener("change", async (e) => {
        filterTrack = e.target.value;
        await loadAll();
        render();
      });

      body.querySelector("#add-p-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        try {
          await api.createProject(Object.fromEntries(fd.entries()));
          notify("Project added to library.");
          await loadAll();
          render();
        } catch (err) {
          notify(err.message, true);
        }
      });

      body.querySelectorAll("[data-save-p]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.saveP;
          const card = body.querySelector(`[data-p-card="${id}"]`);
          const title = card.querySelector("[data-p-title]").value.trim();
          const target = card.querySelector("[data-p-target]").value.trim();
          try {
            await api.updateProject(id, { title, target });
            notify("Project updated.");
          } catch (err) {
            notify(err.message, true);
          }
        });
      });

      body.querySelectorAll("[data-del-p]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            await api.deleteProject(btn.dataset.delP);
            notify("Project deleted.");
            await loadAll();
            render();
          } catch (err) {
            notify(err.message, true);
          }
        });
      });
    } else if (activeTab === "certificates") {
      body.innerHTML = `
        <div class="card table-wrap" style="margin-bottom:1.5rem;">
          <h2 style="font-family:var(--font-serif);font-size:1.6rem;font-weight:400;margin:0 0 1rem;">Upload &amp; Approve Individual Intern Certificates</h2>
          <table>
            <thead>
              <tr><th>Intern</th><th>Weekly Projects</th><th>Uploaded Certificate</th><th>Approval</th><th>Upload &amp; Action</th></tr>
            </thead>
            <tbody>
              ${interns
                .map(
                  (u) => `
                <tr>
                  <td><strong>${escapeHtml(u.fullName)}</strong><br/><span class="pill">${escapeHtml(u.internCode)}</span></td>
                  <td>${u.progress.submitted} / ${u.progress.total}</td>
                  <td style="font-size:0.8rem;">
                    ${u.certificate?.uploadedCert?.originalName ? `<span class="pill pill--accent">${escapeHtml(u.certificate.uploadedCert.originalName)}</span>` : `<span style="color:var(--ink-muted);">Default template</span>`}
                  </td>
                  <td><span class="pill ${u.certificate?.approvedByAdmin ? "pill--accent" : ""}">${u.certificate?.approvedByAdmin ? "Approved ✓" : "Pending"}</span></td>
                  <td>
                    <div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center;">
                      <input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" data-cert-file="${escapeHtml(u.id)}" style="max-width:190px;font-size:0.78rem;" />
                      <button type="button" class="btn-primary btn-sm" data-upload-cert="${escapeHtml(u.id)}">Upload &amp; Approve</button>
                      <button type="button" class="btn-ghost btn-sm" data-issue-cert="${escapeHtml(u.id)}">Approve Only</button>
                    </div>
                  </td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3 style="font-family:var(--font-serif);font-size:1.4rem;font-weight:400;margin:0 0 0.75rem;">Recent Delivery Logs</h3>
          <ul style="padding-left:1.1rem;margin:0;font-size:0.84rem;color:var(--ink-muted);">
            ${
              deliveryLogs.length
                ? deliveryLogs
                    .map((l) => `<li>${escapeHtml(l.certificateId)} → ${escapeHtml(l.channels.join(", "))} (${escapeHtml(l.timestamp)})</li>`)
                    .join("")
                : `<li>No certificate deliveries logged yet.</li>`
            }
          </ul>
        </div>
      `;

      body.querySelectorAll("[data-upload-cert]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const userId = btn.dataset.uploadCert;
          const fileInput = body.querySelector(`[data-cert-file="${userId}"]`);
          const file = fileInput?.files?.[0];
          if (!file) {
            notify("Please select a certificate PNG, JPG, or PDF file first.", true);
            return;
          }
          btn.disabled = true;
          btn.textContent = "Uploading...";
          try {
            await api.uploadAdminCertificate(userId, file);
            notify("Custom certificate uploaded & approved!");
            await loadAll();
            render();
          } catch (err) {
            notify(err.message, true);
          } finally {
            btn.disabled = false;
          }
        });
      });

      body.querySelectorAll("[data-issue-cert]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            await api.issueCertificate(btn.dataset.issueCert);
            notify("Certificate approved & queued for Website, Email & WhatsApp.");
            await loadAll();
            render();
          } catch (err) {
            notify(err.message, true);
          }
        });
      });
    }
  }

  render();
}
