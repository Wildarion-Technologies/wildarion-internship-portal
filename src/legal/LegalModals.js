const LEGAL_DOCS = {
  terms: {
    title: "Terms & Conditions — Wildarion Internship Program",
    body: [
      "1. Program Window: The Wildarion Technologies Internship runs from November 6 to January 1 across four domains: Full-Stack Web Development, AI & Computer Vision, Mobile App Development, and UI/UX & Motion Design.",
      "2. Weekly Project Deliverables: Each intern is assigned 4 weekly website design & engineering projects (Personal Portfolio Website, Interactive Resume Builder, and two Resume-Ready Domain Projects) inside their project folder.",
      "3. GitHub & GitHub Pages Submission: Interns must push their original code to GitHub and submit both the GitHub repository URL and live GitHub Pages URL for all 4 weekly projects.",
      "4. Admin Approval & Anti-Screenshot Policy: Certificates are unlocked only after all 4 weekly project links are submitted and approved by the Wildarion Admin. Official certificate downloads unlock on January 1. Certificate previews are watermarked and protected against screenshots.",
      "5. Account Security: Credentials are issued per individual intern. Sharing accounts or attempting to bypass role-based access controls results in immediate disqualification."
    ]
  },
  cookies: {
    title: "Cookies Policy — Wildarion Technologies",
    body: [
      "1. Essential Session Cookies: Wildarion uses a single strictly necessary HttpOnly, SameSite=Lax signed cookie (wld_session) to authenticate your intern or admin session securely.",
      "2. No Third-Party Tracking: We do not use advertising, cross-site tracking, or third-party analytics cookies.",
      "3. Security & Rate Limiting: Session cookies and request rate-limit headers protect your account, submissions, and uploaded project files from unauthorized access."
    ]
  }
};

export function openLegalModal(root, kind) {
  const doc = LEGAL_DOCS[kind] || LEGAL_DOCS.terms;
  root.innerHTML = `
    <div class="modal-backdrop" id="legal-backdrop" role="dialog" aria-modal="true" aria-labelledby="legal-modal-title">
      <div class="modal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1rem;">
          <h2 id="legal-modal-title" style="font-family:var(--font-serif);font-size:1.85rem;font-weight:400;margin:0;">${doc.title}</h2>
          <button type="button" class="btn-ghost btn-sm" id="close-legal-btn">Close ✕</button>
        </div>
        ${doc.body.map((p) => `<p style="line-height:1.65;color:var(--ink-muted);margin:0 0 0.9rem;">${p}</p>`).join("")}
      </div>
    </div>
  `;

  const close = () => {
    root.innerHTML = "";
  };
  root.querySelector("#close-legal-btn").addEventListener("click", close);
  root.querySelector("#legal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "legal-backdrop") close();
  });
}
