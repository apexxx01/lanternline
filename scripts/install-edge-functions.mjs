#!/usr/bin/env node
// Installs live Cloudflare Pages Functions (/.well-known/jwks.json, /api/challenge, /api/verify, /api/hold)
// into all 4 sovereign shelter origins so each *.pages.dev site runs server-side IP rate limiting,
// constant-shape decoy nonces, server-side PBKDF2 verification, and server-owned ES256 JWS signing.

import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const edgeCoreSrc = fs.readFileSync(path.join(repoRoot, "edge", "shelter-edge-core.js"), "utf8");

const SHELTERS = [
  {
    dir: "sites/shelter-gym",
    shelterId: "st-jude-gym",
    shelterName: "St. Jude School Gym Shelter",
    coordinatorDesk: "Desk B (Gymnasium North Entrance)",
    originUrl: "https://lanternline-shelter-gym.pages.dev",
    profile: { ageBand: "7-9", clothingColor: "red", languages: ["kannada", "english"], foundZone: "sector-4", familySecret: "Chintu" },
  },
  {
    dir: "sites/shelter-triage",
    shelterId: "district-triage",
    shelterName: "District General Triage",
    coordinatorDesk: "Pediatric Intake Window 2",
    originUrl: "https://lanternline-shelter-triage.pages.dev",
    profile: { ageBand: "7-9", clothingColor: "blue", languages: ["kannada"], foundZone: "sector-3", familySecret: "Bittu" },
  },
  {
    dir: "sites/shelter-rail",
    shelterId: "railway-camp",
    shelterName: "Central Railway Relief Camp",
    coordinatorDesk: "Platform 1 Help Booth",
    originUrl: "https://lanternline-shelter-rail.pages.dev",
    profile: { ageBand: "13-17", clothingColor: "black", languages: ["hindi"], foundZone: "railway-station", familySecret: "Sonu" },
  },
  {
    dir: "sites/shelter-hall",
    shelterId: "community-hall",
    shelterName: "Koramangala Community Hall",
    coordinatorDesk: "Main Gate Registry",
    originUrl: "https://lanternline-shelter-hall.pages.dev",
    profile: { ageBand: "4-6", clothingColor: "yellow", languages: ["tamil"], foundZone: "sector-5", familySecret: "Kutty" },
  },
];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

for (const s of SHELTERS) {
  const fnRoot = path.join(repoRoot, s.dir, "functions");
  const apiDir = path.join(fnRoot, "api");
  const wkDir = path.join(fnRoot, ".well-known");
  fs.mkdirSync(apiDir, { recursive: true });
  fs.mkdirSync(wkDir, { recursive: true });

  // Copy self-contained edge core into each site's functions/_lib so Wrangler bundles cleanly
  fs.writeFileSync(path.join(fnRoot, "_edge-core.js"), edgeCoreSrc);

  // Singleton node per isolate
  const sharedJs = `import { ShelterEdgeNode } from "./_edge-core.js";

export const CORS_HEADERS = ${JSON.stringify(corsHeaders, null, 2)};

export const node = new ShelterEdgeNode(${JSON.stringify({
    shelterId: s.shelterId,
    shelterName: s.shelterName,
    coordinatorDesk: s.coordinatorDesk,
    originUrl: s.originUrl,
    profile: s.profile,
  }, null, 2)});

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS, ...extraHeaders },
  });
}

export function optionsResponse() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
`;
  fs.writeFileSync(path.join(fnRoot, "_shared.js"), sharedJs);

  // /.well-known/jwks.json
  fs.writeFileSync(
    path.join(wkDir, "jwks.json.js"),
    `import { node, jsonResponse, optionsResponse } from "../_shared.js";
export async function onRequestOptions() { return optionsResponse(); }
export async function onRequestGet(context) {
  const jwks = await node.exportJwks(context.env?.SHELTER_PRIVATE_JWK || null);
  return jsonResponse(jwks, 200, { "Cache-Control": "public, max-age=300" });
}
`,
  );

  // /api/challenge
  fs.writeFileSync(
    path.join(apiDir, "challenge.js"),
    `import { node, jsonResponse, optionsResponse } from "../_shared.js";
export async function onRequestOptions() { return optionsResponse(); }
export async function onRequestPost(context) {
  const ip = context.request.headers.get("CF-Connecting-IP") || "local";
  let payload = {};
  try { payload = await context.request.json(); } catch {}
  const res = await node.issueStage1Challenge(payload, ip);
  const extra = res.status === 429 && res.body.retryAfterSec ? { "Retry-After": String(res.body.retryAfterSec) } : {};
  return jsonResponse(res.body, res.status, extra);
}
`,
  );

  // /api/verify
  fs.writeFileSync(
    path.join(apiDir, "verify.js"),
    `import { node, jsonResponse, optionsResponse } from "../_shared.js";
export async function onRequestOptions() { return optionsResponse(); }
export async function onRequestPost(context) {
  const ip = context.request.headers.get("CF-Connecting-IP") || "local";
  let payload = {};
  try { payload = await context.request.json(); } catch {}
  const res = await node.verifyStage2Proof(payload, ip, Date.now(), context.env?.SHELTER_PRIVATE_JWK || null);
  const extra = res.status === 429 && res.body.retryAfterSec ? { "Retry-After": String(res.body.retryAfterSec) } : {};
  return jsonResponse(res.body, res.status, extra);
}
`,
  );

  // /api/hold
  fs.writeFileSync(
    path.join(apiDir, "hold.js"),
    `import { node, jsonResponse, optionsResponse } from "../_shared.js";
export async function onRequestOptions() { return optionsResponse(); }
export async function onRequestPost(context) {
  const ip = context.request.headers.get("CF-Connecting-IP") || "local";
  let payload = {};
  try { payload = await context.request.json(); } catch {}
  const res = await node.issueStage3Hold(payload, ip, Date.now(), context.env?.SHELTER_PRIVATE_JWK || null);
  const extra = res.status === 429 && res.body.retryAfterSec ? { "Retry-After": String(res.body.retryAfterSec) } : {};
  return jsonResponse(res.body, res.status, extra);
}
`,
  );

  console.log(`Installed live Pages Functions into ${s.dir}/functions/`);
}
