import { spawn } from "child_process";

const server = spawn("node", ["server/index.js"], { stdio: "inherit" });
const vite = spawn("npx", ["vite"], { stdio: "inherit" });

function shutdown() {
  server.kill("SIGTERM");
  vite.kill("SIGTERM");
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

server.on("exit", (code) => {
  if (code !== 0 && code !== null) {
    vite.kill("SIGTERM");
    process.exit(code);
  }
});

vite.on("exit", (code) => {
  server.kill("SIGTERM");
  process.exit(code ?? 0);
});
