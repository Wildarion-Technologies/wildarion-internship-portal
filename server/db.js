import fs from "fs/promises";
import path from "path";
import { CONFIG } from "./config.js";
import { createInitialDatabase } from "./seed.js";

let writeQueue = Promise.resolve();
let memoryCache = null;

const GIST_ID = process.env.GITHUB_GIST_ID || "";
const GIST_TOKEN = process.env.GITHUB_GIST_TOKEN || "";
const GIST_ENABLED = Boolean(GIST_ID && GIST_TOKEN);
const GIST_FILENAME = "wildarion-db.json";

async function ensureStorage() {
  await fs.mkdir(path.dirname(CONFIG.DB_PATH), { recursive: true });
  await fs.mkdir(CONFIG.UPLOAD_DIR, { recursive: true });
}

async function fetchFromGist() {
  if (!GIST_ENABLED) return null;
  try {
    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      headers: {
        Authorization: `Bearer ${GIST_TOKEN}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "wildarion-backend"
      }
    });
    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.files?.[GIST_FILENAME]?.content;
    if (!content) return null;
    const parsed = JSON.parse(content);
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.projects)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function pushToGist(data) {
  if (!GIST_ENABLED) return;
  try {
    await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${GIST_TOKEN}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "wildarion-backend"
      },
      body: JSON.stringify({
        files: {
          [GIST_FILENAME]: {
            content: JSON.stringify(data)
          }
        }
      })
    });
  } catch {
    // keep local write even if remote sync temporarily fails
  }
}

export async function getDb() {
  if (memoryCache) return memoryCache;
  await ensureStorage();

  if (GIST_ENABLED) {
    const remote = await fetchFromGist();
    if (remote) {
      memoryCache = remote;
      await fs.writeFile(CONFIG.DB_PATH, JSON.stringify(remote, null, 2), "utf8").catch(() => {});
      return memoryCache;
    }
  }

  try {
    const raw = await fs.readFile(CONFIG.DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.projects)) {
      throw new Error("Invalid DB schema");
    }
    memoryCache = parsed;
    return memoryCache;
  } catch {
    const initial = createInitialDatabase();
    await saveDb(initial);
    return initial;
  }
}

export async function saveDb(data) {
  memoryCache = data;
  await ensureStorage();
  const task = writeQueue.then(async () => {
    const tmpPath = `${CONFIG.DB_PATH}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmpPath, CONFIG.DB_PATH);
    await pushToGist(data);
  });
  writeQueue = task.catch(() => {});
  return task;
}

export async function updateDb(mutator) {
  const current = await getDb();
  const result = await mutator(current);
  await saveDb(current);
  return result;
}
