#!/usr/bin/env node
// Installs live Cloudflare Pages Functions (_middleware.js handling /.well-known/jwks.json,
// /api/challenge, /api/verify, /api/hold) into all 4 sovereign shelter origins.
// Deploy each shelter from inside its own directory:
//   (cd sites/shelter-gym && npx wrangler pages deploy . --project-name lanternline-shelter-gym --branch main --commit-dirty=true)

import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const edgeCoreSrc = fs.readFileSync(path.join(repoRoot, "edge", "shelter-edge-core.js"), "utf8");

const SHELTERS = [
  {
    dir: "sites/shelter-gym",
    shelterId: "st-jude-gym",
    shelterName: "Harborview Civic Gymnasium",
    coordinatorDesk: "Desk B (Gymnasium North Entrance)",
    originUrl: "https://lanternline-shelter-gym.pages.dev",
    profile: { ageBand: "7-9", clothingColor: "red", languages: ["english", "spanish", "kannada"], foundZone: "sector-4", familySecret: "Pippin" },
  },
  {
    dir: "sites/shelter-triage",
    shelterId: "district-triage",
    shelterName: "Mercy Regional Pediatric Triage",
    coordinatorDesk: "Pediatric Intake Window 2",
    originUrl: "https://lanternline-shelter-triage.pages.dev",
    profile: { ageBand: "7-9", clothingColor: "blue", languages: ["english", "spanish"], foundZone: "sector-3", familySecret: "Bramble" },
  },
  {
    dir: "sites/shelter-rail",
    shelterId: "railway-camp",
    shelterName: "Central Rail Transit Relief Camp",
    coordinatorDesk: "Platform 1 Help Booth",
    originUrl: "https://lanternline-shelter-rail.pages.dev",
    profile: { ageBand: "13-17", clothingColor: "black", languages: ["french", "english"], foundZone: "railway-station", familySecret: "Koda" },
  },
  {
    dir: "sites/shelter-hall",
    shelterId: "community-hall",
    shelterName: "Southgate Community Relief Hall",
    coordinatorDesk: "Main Gate Registry",
    originUrl: "https://lanternline-shelter-hall.pages.dev",
    profile: { ageBand: "4-6", clothingColor: "yellow", languages: ["arabic", "english"], foundZone: "sector-5", familySecret: "Sunny" },
  },
];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

for (const s of SHELTERS) {
  const fnRoot = path.join(repoRoot, s.dir, "functions");
  // Clean old subdirs so _middleware.js is the single clean router
  fs.rmSync(fnRoot, { recursive: true, force: true });
  fs.mkdirSync(fnRoot, { recursive: true });

  fs.writeFileSync(path.join(fnRoot, "_edge-core.js"), edgeCoreSrc);

  const middlewareJs = `import { ShelterEdgeNode } from "./_edge-core.js";

const CORS_HEADERS = ${JSON.stringify(corsHeaders, null, 2)};

const node = new ShelterEdgeNode(${JSON.stringify({
    shelterId: s.shelterId,
    shelterName: s.shelterName,
    coordinatorDesk: s.coordinatorDesk,
    originUrl: s.originUrl,
    profile: s.profile,
  }, null, 2)});

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS, ...extraHeaders },
  });
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const p = url.pathname;
  const method = context.request.method;

  const isEdgeRoute =
    p === "/.well-known/jwks.json" ||
    p === "/api/jwks.json" ||
    p === "/api/challenge" ||
    p === "/api/verify" ||
    p === "/api/hold";

  if (!isEdgeRoute) {
    return context.next();
  }

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const envKey = context.env?.SHELTER_PRIVATE_JWK || null;
  const ip = context.request.headers.get("CF-Connecting-IP") || "local";

  if ((p === "/.well-known/jwks.json" || p === "/api/jwks.json") && method === "GET") {
    const jwks = await node.exportJwks(envKey);
    return jsonResponse(jwks, 200, { "Cache-Control": "public, max-age=300" });
  }

  if (method !== "POST") {
    return jsonResponse({ ok: false, reason: "Method not allowed" }, 405);
  }

  let payload = {};
  try {
    payload = await context.request.json();
  } catch {}

  let res;
  if (p === "/api/challenge") {
    res = await node.issueStage1Challenge(payload, ip);
  } else if (p === "/api/verify") {
    res = await node.verifyStage2Proof(payload, ip, Date.now(), envKey);
  } else if (p === "/api/hold") {
    res = await node.issueStage3Hold(payload, ip, Date.now(), envKey);
  } else {
    return jsonResponse({ ok: false, reason: "Not found" }, 404);
  }

  const extra = res.status === 429 && res.body.retryAfterSec
    ? { "Retry-After": String(res.body.retryAfterSec) }
    : {};
  return jsonResponse(res.body, res.status, extra);
}
`;

  fs.writeFileSync(path.join(fnRoot, "_middleware.js"), middlewareJs);
  console.log(`Installed single-router Cloudflare Pages Function (_middleware.js) into ${s.dir}/functions/`);
}
