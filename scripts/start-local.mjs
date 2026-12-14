// Runs the finished (production) build on this computer: much faster than `npm run dev`.
// Use after `npm run build`. Changes to the code need a new build.
//   npm run fast
import { cpSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");
if (!existsSync(path.join(standalone, "server.js"))) {
  console.error("No build found. Run `npm run build` first.");
  process.exit(1);
}
// The standalone server needs the static files and public folder next to it.
cpSync(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"), { recursive: true });
cpSync(path.join(root, "public"), path.join(standalone, "public"), { recursive: true });

try {
  process.loadEnvFile(path.join(root, ".env"));
} catch {}
process.env.PORT ??= "3000";
// Listen on IPv6 and IPv4. On Windows "localhost" tries IPv6 first; IPv4-only adds ~0.2 s to every request.
process.env.HOSTNAME = "::";
// Uploaded photos stay in this project's storage folder (.env may give it relative to the project)
process.env.STORAGE_DIR = path.resolve(root, process.env.STORAGE_DIR || "storage");

console.log(`Fast local site: http://localhost:${process.env.PORT}`);
spawn(process.execPath, ["server.js"], { cwd: standalone, stdio: "inherit", env: process.env }).on("exit", (code) => process.exit(code ?? 0));
