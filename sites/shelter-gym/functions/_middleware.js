import { ShelterEdgeNode } from "./_edge-core.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const node = new ShelterEdgeNode({
  "shelterId": "st-jude-gym",
  "shelterName": "Harborview Civic Gymnasium",
  "coordinatorDesk": "Desk B (Gymnasium North Entrance)",
  "originUrl": "https://lanternline-shelter-gym.pages.dev",
  "profile": {
    "ageBand": "7-9",
    "clothingColor": "red",
    "languages": [
      "english",
      "spanish",
      "kannada"
    ],
    "foundZone": "sector-4",
    "familySecret": "Pippin"
  }
});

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
