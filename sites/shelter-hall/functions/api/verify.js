import { node, jsonResponse, optionsResponse } from "../_shared.js";
export async function onRequestOptions() { return optionsResponse(); }
export async function onRequestPost(context) {
  const ip = context.request.headers.get("CF-Connecting-IP") || "local";
  let payload = {};
  try { payload = await context.request.json(); } catch {}
  const res = await node.verifyStage2Proof(payload, ip, Date.now(), context.env?.SHELTER_PRIVATE_JWK || null);
  const extra = res.status === 429 && res.body.retryAfterSec ? { "Retry-After": String(res.body.retryAfterSec) } : {};
  return jsonResponse(res.body, res.status, extra);
}
