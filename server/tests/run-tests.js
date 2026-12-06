import assert from "assert";
import fs from "fs/promises";
import { createApp } from "../index.js";
import { CONFIG } from "../config.js";
import { getDb } from "../db.js";

async function runTests() {
  await fs.rm(CONFIG.DB_PATH, { force: true });
  await getDb();

  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health & public domains
    const health = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(health.status, 200);

    const domainsRes = await fetch(`${baseUrl}/api/public/domains`);
    const domainsJson = await domainsRes.json();
    assert.strictEqual(domainsJson.domains.length, 4);

    // 2. Unauthenticated access blocked
    assert.strictEqual((await fetch(`${baseUrl}/api/intern/dashboard`)).status, 401);
    assert.strictEqual((await fetch(`${baseUrl}/api/admin/overview`)).status, 401);

    // 3. Intern login + RBAC check
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "aarav.sharma", password: "Wld#FS101!" })
    });
    assert.strictEqual(loginRes.status, 200);
    assert.ok(loginRes.headers.get("ratelimit-limit"), "Rate limit header must be present");
    const internCookie = loginRes.headers.get("set-cookie").split(";")[0];

    const forbiddenAdmin = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Cookie: internCookie }
    });
    assert.strictEqual(forbiddenAdmin.status, 403);

    // 4. Intern dashboard has 4 weekly projects
    const dashRes = await fetch(`${baseUrl}/api/intern/dashboard`, {
      headers: { Cookie: internCookie }
    });
    assert.strictEqual(dashRes.status, 200);
    const dash = await dashRes.json();
    assert.strictEqual(dash.weeklyProjects.length, 4);

    // 5. Reject invalid GitHub / Pages URLs, accept valid ones for all 4 weekly projects
    const badSubmit = await fetch(`${baseUrl}/api/intern/projects/${dash.weeklyProjects[0].id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: internCookie },
      body: JSON.stringify({ githubUrl: "https://evil.example.com/repo", pagesUrl: "not-a-url" })
    });
    assert.strictEqual(badSubmit.status, 400);

    for (const p of dash.weeklyProjects) {
      const okSubmit = await fetch(`${baseUrl}/api/intern/projects/${p.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: internCookie },
        body: JSON.stringify({
          githubUrl: `https://github.com/aarav/${p.id}`,
          pagesUrl: `https://aarav.github.io/${p.id}`,
          notes: "Deployed on GitHub Pages"
        })
      });
      assert.strictEqual(okSubmit.status, 200);
    }

    // 6. File upload validation (reject .exe, accept .md)
    const badForm = new FormData();
    badForm.append("projectFile", new Blob(["bad"], { type: "application/octet-stream" }), "malware.exe");
    assert.strictEqual(
      (await fetch(`${baseUrl}/api/intern/project/upload`, { method: "POST", headers: { Cookie: internCookie }, body: badForm })).status,
      400
    );

    const goodForm = new FormData();
    goodForm.append("projectFile", new Blob(["Portfolio README"], { type: "text/plain" }), "README.md");
    assert.strictEqual(
      (await fetch(`${baseUrl}/api/intern/project/upload`, { method: "POST", headers: { Cookie: internCookie }, body: goodForm })).status,
      200
    );

    // 7. Claiming certificate before Admin approval -> 403
    const beforeApproval = await fetch(`${baseUrl}/api/intern/certificate/claim`, {
      method: "POST",
      headers: { Cookie: internCookie }
    });
    assert.strictEqual(beforeApproval.status, 403);

    // 8. Admin login, verify 6 interns & 72 projects, edit credentials, approve certificate
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "wildarion_admin", password: "Wld@Admin#2026!" })
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminCookie = adminLogin.headers.get("set-cookie").split(";")[0];

    const ov = await (await fetch(`${baseUrl}/api/admin/overview`, { headers: { Cookie: adminCookie } })).json();
    assert.strictEqual(ov.interns.length, 6);
    assert.strictEqual(ov.projectsCount, 72);
    assert.strictEqual(ov.interns[0].progress.submitted, 4);

    // Approve certificate for intern 0
    const issueRes = await fetch(`${baseUrl}/api/admin/certificates/${ov.interns[0].id}/issue`, {
      method: "POST",
      headers: { Cookie: adminCookie }
    });
    assert.strictEqual(issueRes.status, 200);

    // Download still locked before Jan 1, 2027
    const downloadLocked = await fetch(`${baseUrl}/api/intern/certificate/download`, {
      headers: { Cookie: internCookie }
    });
    assert.strictEqual(downloadLocked.status, 403);

    process.stdout.write("ALL INTEGRATION TESTS PASSED (6 interns, 72 projects, 4 weekly submissions, admin approval)\n");
  } finally {
    server.close();
    await fs.rm(CONFIG.DB_PATH, { force: true });
    await getDb();
  }
}

runTests().catch((err) => {
  process.stderr.write(`Test failure: ${err.stack || err.message}\n`);
  process.exit(1);
});
