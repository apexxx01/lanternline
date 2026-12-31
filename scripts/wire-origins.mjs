#!/usr/bin/env node
// Wires four deployed HTTPS shelter origins into LanternLine Hub's allowed_peers,
// links.json, and lanternline_hub.hocon, then recompiles lanternline_hub.network.json.
//
// Usage:
//   node scripts/wire-origins.mjs <gymUrl> <triageUrl> <railUrl> <hallUrl>

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const [gymUrl, triageUrl, railUrl, hallUrl] = process.argv.slice(2);
if (!gymUrl || !triageUrl || !railUrl || !hallUrl) {
  console.error("Usage: node scripts/wire-origins.mjs <gymUrl> <triageUrl> <railUrl> <hallUrl>");
  process.exit(2);
}

const norm = (u) => u.replace(/\/+$/, "");
const peers = [
  { key: "st_jude_shelter", label: "St. Jude School Gym Shelter", base: norm(gymUrl) },
  { key: "district_triage_shelter", label: "District General Triage", base: norm(triageUrl) },
  { key: "railway_relief_camp", label: "Central Railway Relief Camp", base: norm(railUrl) },
  { key: "koramangala_hall_shelter", label: "Koramangala Community Hall", base: norm(hallUrl) },
];

const repoRoot = path.resolve(import.meta.dirname, "..");
const hubDir = path.join(repoRoot, "sites", "hub");
const manifestPath = path.join(hubDir, "agent-manifest.json");
const linksPath = path.join(hubDir, "links.json");
const hoconPath = path.join(hubDir, "lanternline_hub.hocon");

// 1. Update agent-manifest.json allowed_peers + peer_policy
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
manifest.allowed_peers = peers.map((p) => new URL(p.base).origin);
manifest.peer_policy = {
  mode: "allowlist",
  deny_origins: [],
  note: "Explicitly allowlisted four sovereign LanternLine emergency shelter origins.",
};
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

// 2. Update links.json
const links = {
  version: 1,
  networks: {
    lanternline_hub: Object.fromEntries(
      peers.map((p) => [p.key, `${p.base}/${p.key}.network.json`]),
    ),
  },
};
fs.writeFileSync(linksPath, JSON.stringify(links, null, 2) + "\n");

// 3. Recompile Hub HOCON with official build_network.mjs
const buildScript = path.resolve(
  repoRoot,
  "..",
  "reference-agentic-web",
  "skills",
  "agentify-website",
  "scripts",
  "build_network.mjs",
);
execFileSync(process.execPath, [buildScript, "lanternline_hub.hocon", "--manifest", "agent-manifest.json"], {
  cwd: hubDir,
  stdio: "inherit",
});
console.log("OK: wired 4 live HTTPS shelter origins into LanternLine Hub.");
