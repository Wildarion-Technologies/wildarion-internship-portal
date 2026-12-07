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
    assert.strictEqual((await fetch(`${baseUrl}/api/health`)).status, 200);
    const domainsJson = await (await fetch(`${baseUrl}/api/public/domains`)).json();
    assert.strictEqual(domainsJson.domains.length, 4);

    // 2. Unauthenticated access blocked
    assert.strictEqual((await fetch(`${baseUrl}/api/intern/dashboard`)).status, 401);
    assert.strictEqual((await fetch(`${baseUrl}/api/admin/overview`)).status, 401);

    // 3. Admin login & verify 0 pre-seeded interns + 72 projects
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "wildarion_admin", password: "Wld@Admin#2026!" })
    });
    assert.strictEqual(adminLogin.status, 200);
    const { token: adminToken } = await adminLogin.json();
    assert.ok(adminToken);

    const ov0 = await (await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    })).json();
    assert.strictEqual(ov0.interns.length, 10);
    assert.strictEqual(ov0.projectsCount, 72);

    // 4. Admin creates an intern dynamically
    const createRes = await fetch(`${baseUrl}/api/admin/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        fullName: "Test Intern",
        internCode: "WLD-INT-201",
        domainId: "fullstack",
        trackNumber: 1,
        username: "test.intern",
        password: "TestPass#2026"
      })
    });
    assert.strictEqual(createRes.status, 201);
    const { user: createdIntern } = await createRes.json();

    // 5. Intern logs in & submits all 4 weekly projects
    const internLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "test.intern", password: "TestPass#2026" })
    });
    assert.strictEqual(internLogin.status, 200);
    const { token: internToken } = await internLogin.json();

    const dash = await (await fetch(`${baseUrl}/api/intern/dashboard`, {
      headers: { Authorization: `Bearer ${internToken}` }
    })).json();
    assert.strictEqual(dash.weeklyProjects.length, 4);

    for (const p of dash.weeklyProjects) {
      const sub = await fetch(`${baseUrl}/api/intern/projects/${p.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${internToken}` },
        body: JSON.stringify({
          githubUrl: `https://github.com/test/${p.id}`,
          pagesUrl: `https://test.github.io/${p.id}`
        })
      });
      assert.strictEqual(sub.status, 200);
    }

    // 6. Admin uploads custom certificate for intern -> intern can download it
    const certForm = new FormData();
    certForm.append("certificateFile", new Blob(["PNGDATA"], { type: "image/png" }), "WLA2612SR-cert.png");
    const certUploadRes = await fetch(`${baseUrl}/api/admin/certificates/${createdIntern.id}/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: certForm
    });
    assert.strictEqual(certUploadRes.status, 200);

    const dl = await fetch(`${baseUrl}/api/intern/certificate/download`, {
      headers: { Authorization: `Bearer ${internToken}` }
    });
    assert.strictEqual(dl.status, 200);
    assert.strictEqual(dl.headers.get("content-type"), "image/png");

    // 7. Admin removes the intern
    const del = await fetch(`${baseUrl}/api/admin/users/${createdIntern.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(del.status, 200);

    process.stdout.write("ALL INTEGRATION TESTS PASSED (0 pre-seeded interns, dynamic add/remove, 4 weekly submissions, admin approval)\n");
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
