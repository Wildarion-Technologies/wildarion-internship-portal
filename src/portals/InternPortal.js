import { api } from "../api/client.js";

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function renderInternPortal(container, { onLogout, onBackToShowcase, onOpenLegal, notify }) {
  container.innerHTML = `
    <header class="portal-topbar">
      <div style="display:flex;align-items:center;gap:0.75rem;">
        <span class="brand-dot"></span>
        <strong>WILDARION INTERN PORTAL</strong>
      </div>
      <button type="button" class="btn-ghost btn-sm" id="intern-logout-btn">Sign Out</button>
    </header>
    <main class="portal-container"><div class="card">Loading your weekly projects...</div></main>
  `;

  let state;
  try {
    state = await api.getDashboard();
  } catch (err) {
    container.querySelector("main").innerHTML = `<div class="card"><p style="color:var(--red);">${escapeHtml(err.message)}</p><button type="button" class="btn-primary" id="retry-dash-btn">Retry</button></div>`;
    container.querySelector("#retry-dash-btn")?.addEventListener("click", () =>
      renderInternPortal(container, { onLogout, onBackToShowcase, onOpenLegal, notify })
    );
    container.querySelector("#intern-logout-btn")?.addEventListener("click", onLogout);
    return;
  }

  let activeTab = "projects";

  function render() {
    const { user, domain, weeklyProjects, progress, schedule } = state;
    const allSubmitted = progress.submitted >= progress.total;
    const adminApproved = Boolean(user.certificate?.approvedByAdmin);
    const claimed = Boolean(user.certificate?.claimed);
    const unlocked = Boolean(schedule.certUnlocked);

    container.innerHTML = `
      <header class="portal-topbar">
        <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap;">
          <span class="brand-dot"></span>
          <strong>${escapeHtml(user.fullName)}</strong>
          <span class="pill">${escapeHtml(user.internCode)}</span>
          <span class="pill">Track 0${escapeHtml(user.trackNumber || 1)}</span>
          <span class="pill pill--accent">${escapeHtml(domain.name)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
          <button type="button" class="nav-link" id="intern-showcase-btn">3D Showcase</button>
          <button type="button" class="nav-link" data-legal="terms">Terms</button>
          <button type="button" class="nav-link" data-legal="cookies">Cookies</button>
          <button type="button" class="btn-ghost btn-sm" id="intern-logout-btn">Sign Out</button>
        </div>
      </header>

      <main class="portal-container">
        <!-- Aligned Summary Card -->
        <section class="card" style="margin-bottom:1.5rem;">
          <div class="grid-3" style="align-items:center;">
            <div>
              <p class="ending-kicker" style="text-align:left;margin-bottom:0.35rem;">ASSIGNED DOMAIN &amp; TRACK</p>
              <h1 style="font-family:var(--font-serif);font-size:2rem;font-weight:400;margin:0;">${escapeHtml(domain.name)}</h1>
              <p style="color:var(--ink-muted);font-size:0.86rem;margin:0.4rem 0 0;">${escapeHtml(domain.summary)}</p>
            </div>
            <div>
              <p class="ending-kicker" style="text-align:left;margin-bottom:0.35rem;">WEEKLY PROJECTS</p>
              <div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:0.45rem;">
                <strong>${progress.submitted} / ${progress.total} Weekly Projects Submitted</strong>
                <span>${progress.percent}%</span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${progress.percent}%"></div></div>
              <p style="color:var(--ink-muted);font-size:0.78rem;margin:0.45rem 0 0;">
                Code inside your project folder, push to GitHub, and submit your GitHub Pages live link weekly.
              </p>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <span class="pill ${adminApproved ? "pill--accent" : ""}">
                ${claimed ? "Certificate Claimed ✓" : adminApproved ? "Admin Approved — Ready to Claim" : allSubmitted ? "Submitted — Awaiting Admin Approval" : `${progress.total - progress.submitted} Weekly Projects Remaining`}
              </span>
            </div>
          </div>
        </section>

        <!-- Navigation Tabs -->
        <div class="tabs">
          <button type="button" class="tab-btn ${activeTab === "projects" ? "is-active" : ""}" data-tab="projects">4 Weekly Projects (Portfolio &amp; Resume)</button>
          <button type="button" class="tab-btn ${activeTab === "uploads" ? "is-active" : ""}" data-tab="uploads">Project Folder Upload</button>
          <button type="button" class="tab-btn ${activeTab === "certificate" ? "is-active" : ""}" data-tab="certificate">Certificate &amp; Approval</button>
        </div>

        <div id="intern-tab-body"></div>
      </main>
    `;

    container.querySelector("#intern-logout-btn").addEventListener("click", onLogout);
    container.querySelector("#intern-showcase-btn").addEventListener("click", onBackToShowcase);
    container.querySelectorAll("[data-legal]").forEach((btn) => {
      btn.addEventListener("click", () => onOpenLegal(btn.dataset.legal));
    });
    container.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        render();
      });
    });

    const body = container.querySelector("#intern-tab-body");

    if (activeTab === "projects") {
      body.innerHTML = `
        <div class="grid-2">
          ${weeklyProjects
            .map(
              (p) => `
            <article class="card" data-project-card="${escapeHtml(p.id)}" style="display:flex;flex-direction:column;justify-content:space-between;gap:1.1rem;cursor:pointer;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.65rem;">
                  <span class="pill pill--accent">Week 0${p.weekNumber} • ${escapeHtml(p.category)}</span>
                  <span class="pill ${p.submitted ? "pill--accent" : ""}">${p.submitted ? "Submitted ✓" : "Pending"}</span>
                </div>
                <h2 style="font-family:var(--font-serif);font-size:1.55rem;font-weight:400;margin:0 0 0.5rem;">${escapeHtml(p.title)}</h2>
                <p style="color:var(--ink-muted);font-size:0.88rem;line-height:1.55;margin:0 0 0.75rem;">${escapeHtml(p.target)}</p>
                <p style="font-family:var(--font-mono);font-size:0.76rem;color:var(--ink);margin:0;">Deliverable: ${escapeHtml(p.deliverable)}</p>
              </div>
              <button type="button" class="btn-primary" data-open-brief="${escapeHtml(p.id)}" style="width:100%;">
                ${p.submitted ? "View Brief & Update Links →" : "Open Brief & Submit Links →"}
              </button>
            </article>`
            )
            .join("")}
        </div>
        <div id="project-brief-modal-root"></div>
      `;

      const modalRoot = body.querySelector("#project-brief-modal-root");
      const openProjectBrief = (projectId) => {
        const p = weeklyProjects.find((item) => item.id === projectId);
        if (!p) return;
        const reqs = Array.isArray(p.requirements) && p.requirements.length
          ? p.requirements
          : [p.target, `Deliverable: ${p.deliverable}`];

        modalRoot.innerHTML = `
          <div class="modal-backdrop" id="brief-backdrop" role="dialog" aria-modal="true">
            <div class="modal-card" style="max-width:740px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:0.75rem;">
                <span class="pill pill--accent">Week 0${p.weekNumber} • ${escapeHtml(p.category)}</span>
                <button type="button" class="btn-ghost btn-sm" id="close-brief-btn">Close ✕</button>
              </div>
              <h2 style="font-family:var(--font-serif);font-size:1.95rem;font-weight:400;margin:0 0 0.6rem;">${escapeHtml(p.title)}</h2>
              <p style="color:var(--ink-muted);line-height:1.6;margin:0 0 1rem;">${escapeHtml(p.target)}</p>

              <div style="background:var(--bg);border:1px solid var(--border);border-radius:14px;padding:1.1rem 1.25rem;margin-bottom:1.25rem;">
                <strong style="font-size:0.84rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--red);">Step-by-Step Project Requirements</strong>
                <ol style="margin:0.65rem 0 0;padding-left:1.25rem;line-height:1.65;font-size:0.9rem;">
                  ${reqs.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
                </ol>
              </div>

              <form class="weekly-submit-form" data-project-id="${escapeHtml(p.id)}">
                <div class="field">
                  <label>GitHub Repository URL</label>
                  <input class="input" name="githubUrl" type="url" required placeholder="https://github.com/username/week-0${p.weekNumber}-project" value="${escapeHtml(p.submission?.githubUrl || "")}" />
                </div>
                <div class="field">
                  <label>GitHub Pages Live URL</label>
                  <input class="input" name="pagesUrl" type="url" required placeholder="https://username.github.io/week-0${p.weekNumber}-project" value="${escapeHtml(p.submission?.pagesUrl || "")}" />
                </div>
                <div class="field">
                  <label>Notes (Optional)</label>
                  <input class="input" name="notes" type="text" placeholder="Summary of features built..." value="${escapeHtml(p.submission?.notes || "")}" />
                </div>
                <button type="submit" class="btn-primary" style="width:100%;">
                  ${p.submitted ? "Update Week 0" + p.weekNumber + " Links →" : "Submit Week 0" + p.weekNumber + " Project →"}
                </button>
              </form>
            </div>
          </div>
        `;

        const close = () => { modalRoot.innerHTML = ""; };
        modalRoot.querySelector("#close-brief-btn").addEventListener("click", close);
        modalRoot.querySelector("#brief-backdrop").addEventListener("click", (e) => {
          if (e.target.id === "brief-backdrop") close();
        });

        const form = modalRoot.querySelector(".weekly-submit-form");
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const btn = form.querySelector("button[type='submit']");
          const fd = new FormData(form);
          btn.disabled = true;
          btn.textContent = "Submitting...";
          try {
            const res = await api.submitWeeklyProject(p.id, Object.fromEntries(fd.entries()));
            state.user = res.user;
            p.submitted = true;
            p.submission = res.user.projectSubmissions[p.id];
            state.progress.submitted = res.submitted;
            state.progress.total = res.total;
            state.progress.percent = res.total ? Math.round((res.submitted / res.total) * 100) : 0;
            notify(`Week 0${p.weekNumber} links submitted! (${res.submitted}/${res.total} done)`);
            close();
            render();
          } catch (err) {
            notify(err.message, true);
          } finally {
            btn.disabled = false;
          }
        });
      };

      body.querySelectorAll("[data-project-card]").forEach((card) => {
        card.addEventListener("click", () => openProjectBrief(card.dataset.projectCard));
      });
    } else if (activeTab === "uploads") {
      body.innerHTML = `
        <div class="grid-2">
          <div class="card">
            <h2 style="font-family:var(--font-serif);font-size:1.65rem;font-weight:400;margin:0 0 0.65rem;">Upload Project Folder Archive</h2>
            <p style="color:var(--ink-muted);font-size:0.88rem;margin:0 0 1rem;line-height:1.55;">
              Upload a compressed archive (.zip) or supporting asset (.pdf, .png, .jpg, .html, .css, .js) from your project folder (max 10 MB).
            </p>
            <form id="upload-form">
              <div class="field">
                <label for="project-file-input">Select Project File</label>
                <input class="input" id="project-file-input" type="file" required />
              </div>
              <button type="submit" class="btn-primary" id="upload-file-btn">Upload Project File →</button>
            </form>
          </div>
          <div class="card">
            <h2 style="font-family:var(--font-serif);font-size:1.65rem;font-weight:400;margin:0 0 0.65rem;">Uploaded Files (${user.uploadedFiles.length})</h2>
            <ul style="padding-left:1.1rem;margin:0;font-size:0.86rem;line-height:1.7;">
              ${
                user.uploadedFiles.length
                  ? user.uploadedFiles
                      .map((f) => `<li>${escapeHtml(f.originalName)} (${Math.round(f.size / 1024)} KB)</li>`)
                      .join("")
                  : `<li style="color:var(--ink-muted);">No files uploaded yet.</li>`
              }
            </ul>
          </div>
        </div>
      `;

      body.querySelector("#upload-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const input = body.querySelector("#project-file-input");
        const file = input.files?.[0];
        if (!file) return;
        const btn = body.querySelector("#upload-file-btn");
        btn.disabled = true;
        btn.textContent = "Uploading...";
        try {
          const res = await api.uploadProjectFile(file);
          state.user = res.user;
          notify(`Uploaded ${res.file.originalName}`);
          render();
        } catch (err) {
          notify(err.message, true);
        } finally {
          btn.disabled = false;
          btn.textContent = "Upload Project File →";
        }
      });
    } else if (activeTab === "certificate") {
      body.innerHTML = `
        <div class="card" style="margin-bottom:1.5rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;">
            <div>
              <h2 style="font-family:var(--font-serif);font-size:1.85rem;font-weight:400;margin:0 0 0.35rem;">Internship Certificate</h2>
              <p style="color:var(--ink-muted);font-size:0.9rem;margin:0;">
                Submit all ${progress.total} weekly GitHub Pages links and receive <strong>Admin Approval</strong> to open and download your certificate.
              </p>
            </div>
            <div style="display:flex;gap:0.65rem;flex-wrap:wrap;">
              ${
                !claimed
                  ? `<button type="button" class="btn-primary" id="claim-cert-btn" ${allSubmitted && adminApproved ? "" : "disabled"}>
                      ${
                        !allSubmitted
                          ? `Submit All ${progress.total} Projects (${progress.submitted}/${progress.total})`
                          : !adminApproved
                          ? "Awaiting Admin Approval"
                          : "Open / Claim Certificate →"
                      }
                    </button>`
                  : `<button type="button" class="btn-primary" id="download-cert-btn" ${adminApproved ? "" : "disabled"}>
                      ${adminApproved ? "Download Certificate ↓" : "Awaiting Admin Approval"}
                    </button>`
              }
            </div>
          </div>
        </div>

        ${
          claimed && adminApproved
            ? `
          <div class="certificate-preview" id="cert-preview-box">
            <div class="cert-watermark" aria-hidden="true">
              ${Array.from({ length: 9 })
                .map(() => `<span>${escapeHtml(user.internCode)} • NO SCREENSHOTS</span>`)
                .join("")}
            </div>
            <p class="ending-kicker" style="text-align:left;">WILDARION TECHNOLOGIES • ANTI-SCREENSHOT PROTECTED</p>
            ${
              user.certificate?.uploadedCert?.dataUrl && user.certificate.uploadedCert.mimeType?.startsWith("image/")
                ? `<img src="${user.certificate.uploadedCert.dataUrl}" alt="Wildarion Certificate" style="width:100%;max-width:820px;border-radius:12px;display:block;margin:0.75rem auto 1rem;pointer-events:none;" draggable="false" />`
                : `<h3 style="font-family:var(--font-serif);font-size:2.4rem;font-weight:400;margin:0.4rem 0 0.8rem;">Certificate of Internship Completion</h3>
                  <p style="margin:0 0 0.4rem;color:var(--ink-muted);">Awarded to</p>
                  <p style="font-family:var(--font-serif);font-size:2.1rem;color:var(--red);margin:0 0 0.8rem;">${escapeHtml(user.fullName)}</p>
                  <p style="margin:0 0 1rem;">
                    Intern ID: <strong>${escapeHtml(user.internCode)}</strong> &nbsp;•&nbsp;
                    Domain: <strong>${escapeHtml(domain.name)}</strong> &nbsp;•&nbsp;
                    Certificate ID: <strong>${escapeHtml(user.certificate.certificateId)}</strong>
                  </p>`
            }
            <p style="font-size:0.82rem;color:var(--ink-muted);margin:0;">
              Note: Screenshots of this certificate are disabled. Official delivery channels: Website Claim, Email, and WhatsApp.
            </p>
          </div>

          <div class="card" style="margin-top:1.25rem;display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;">
            <div>
              <strong>Delivery Channels</strong>
              <p style="margin:0.25rem 0 0;font-size:0.84rem;color:var(--ink-muted);">
                Email: ${user.certificate.deliveries?.email ? "Queued / Sent ✓" : "Pending"} &nbsp;|&nbsp;
                WhatsApp: ${user.certificate.deliveries?.whatsapp ? "Queued / Sent ✓" : "Pending"} &nbsp;|&nbsp;
                Web: ${user.certificate.deliveries?.web ? "Claimed ✓" : "Pending"}
              </p>
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              <button type="button" class="btn-ghost btn-sm" data-deliver="email">Send via Email</button>
              <button type="button" class="btn-ghost btn-sm" data-deliver="whatsapp">Send via WhatsApp</button>
            </div>
          </div>
        `
            : ""
        }
      `;

      body.querySelector("#download-cert-btn")?.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        try {
          const { blob, filename } = await api.downloadCertificate();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        } catch (err) {
          notify(err.message, true);
        } finally {
          btn.disabled = false;
        }
      });

      body.querySelector("#claim-cert-btn")?.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        try {
          const res = await api.claimCertificate();
          state.user = res.user;
          notify("Certificate opened! Delivery queued for Email, WhatsApp & Web.");
          render();
        } catch (err) {
          notify(err.message, true);
        } finally {
          btn.disabled = false;
        }
      });

      body.querySelectorAll("[data-deliver]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            const res = await api.deliverCertificate(btn.dataset.deliver);
            state.user = res.user;
            notify(`Certificate delivery triggered via ${btn.dataset.deliver}.`);
            render();
          } catch (err) {
            notify(err.message, true);
          }
        });
      });

      const certBox = body.querySelector("#cert-preview-box");
      if (certBox) {
        certBox.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          notify("Screenshots and saving preview images are disabled.", true);
        });
        const blurOn = () => certBox.classList.add("is-blurred");
        const blurOff = () => certBox.classList.remove("is-blurred");
        window.addEventListener("blur", blurOn);
        window.addEventListener("focus", blurOff);
        window.addEventListener("keyup", (e) => {
          if (e.key === "PrintScreen" || (e.metaKey && e.shiftKey && ["3", "4", "5"].includes(e.key))) {
            blurOn();
            notify("Screenshots are disabled for Wildarion certificates.", true);
            setTimeout(blurOff, 1800);
          }
        });
      }
    }
  }

  render();
}
