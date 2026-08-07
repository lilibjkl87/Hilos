import { spawn } from "node:child_process";

process.env.NODE_ENV = "production";

const PORT = process.env.PORT || "3000";
const API_PORT = process.env.API_PORT || "4000";

process.env.API_PORT = API_PORT;
process.env.API_PROXY_TARGET =
  process.env.API_PROXY_TARGET || `http://127.0.0.1:${API_PORT}/api`;

const isWin = process.platform === "win32";

const web = spawn(
  isWin ? "npx.cmd" : "npx",
  ["next", "start", "-p", PORT],
  { stdio: "inherit", shell: isWin }
);

const api = spawn(
  process.execPath,
  ["--no-warnings", "node_modules/tsx/dist/cli.mjs", "server/index.ts"],
  { stdio: "inherit" }
);

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  web.kill(signal);
  api.kill(signal);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

function onExit(code, name, other) {
  if (shuttingDown) return;
  shuttingDown = true;
  other.kill("SIGTERM");
  setTimeout(() => process.exit(code ?? 1), 500);
}

web.on("exit", (code) => onExit(code, "web", api));
api.on("exit", (code) => onExit(code, "api", web));
