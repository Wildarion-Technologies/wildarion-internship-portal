import fs from "fs/promises";
import path from "path";
import { CONFIG } from "./config.js";
import { createInitialDatabase } from "./seed.js";

let writeQueue = Promise.resolve();

async function ensureStorage() {
  await fs.mkdir(path.dirname(CONFIG.DB_PATH), { recursive: true });
  await fs.mkdir(CONFIG.UPLOAD_DIR, { recursive: true });
}

export async function getDb() {
  await ensureStorage();
  try {
    const raw = await fs.readFile(CONFIG.DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.projects)) {
      throw new Error("Invalid DB schema");
    }
    return parsed;
  } catch {
    const initial = createInitialDatabase();
    await saveDb(initial);
    return initial;
  }
}

export async function saveDb(data) {
  await ensureStorage();
  const task = writeQueue.then(async () => {
    const tmpPath = `${CONFIG.DB_PATH}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmpPath, CONFIG.DB_PATH);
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
