import "dotenv/config";
import { spawn } from "node:child_process";
import { createServer } from "vite";

const seedSetting = (process.env.VITE_ENABLE_SEED_DATA ?? process.env.SEED_DATA ?? "false").trim().toLowerCase();
if (!["true", "false"].includes(seedSetting)) {
  throw new Error("VITE_ENABLE_SEED_DATA must be set to either true or false in .env.");
}

const seedDataMode = seedSetting === "true";
const viteServer = await createServer();
let apiProcess;
let shuttingDown = false;

async function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (apiProcess && apiProcess.exitCode === null) apiProcess.kill();
  await viteServer.close();
  process.exitCode = exitCode;
}

try {
  await viteServer.listen();
  viteServer.printUrls();

  if (seedDataMode) {
    console.log("SEED_DATA=true: running offline with browser seed data; API and MySQL are disabled.");
  } else {
    apiProcess = spawn(process.execPath, ["--watch", "server/index.js"], {
      stdio: "inherit",
      env: { ...process.env, SEED_DATA: "false" },
    });
    apiProcess.on("error", (error) => {
      console.error("Could not start the API process.", error);
      void shutdown(1);
    });
    apiProcess.on("exit", (code) => {
      if (!shuttingDown) void shutdown(code || 1);
    });
  }
} catch (error) {
  await shutdown(1);
  throw error;
}

process.on("SIGINT", () => { void shutdown(); });
process.on("SIGTERM", () => { void shutdown(); });
