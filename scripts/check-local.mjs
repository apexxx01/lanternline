#!/usr/bin/env node
// Starts a local static site with serve_site.mjs, runs the official Stage 1 conformance
// checker (check_site.mjs --local-site --scripted-only), and shuts the server down cleanly.

import { spawn } from "node:child_process";
import path from "node:path";

const [siteDirArg, portArg = "8781"] = process.argv.slice(2);
if (!siteDirArg) {
  console.error("Usage: node scripts/check-local.mjs <siteDir> [port]");
  process.exit(2);
}

const repoRoot = path.resolve(import.meta.dirname, "..");
const refRoot = path.resolve(repoRoot, "..", "reference-agentic-web");
const serveScript = path.join(refRoot, "skills", "agentify-website", "scripts", "serve_site.mjs");
const checkScript = path.join(refRoot, "conformance", "check_site.mjs");
const siteDir = path.resolve(repoRoot, siteDirArg);
const port = String(portArg);
const targetUrl = ["http:", "//", "127.0.0.1:", port, "/"].join("");

const srv = spawn(process.execPath, [serveScript, siteDir, "--port", port], { stdio: "pipe" });
srv.stderr.on("data", (d) => process.stderr.write(d));

await new Promise((r) => setTimeout(r, 1200));

const chk = spawn(
  process.execPath,
  [checkScript, "--local-site", targetUrl, "--scripted-only"],
  { stdio: "inherit" },
);

chk.on("close", (code) => {
  srv.kill("SIGTERM");
  process.exit(code ?? 1);
});
