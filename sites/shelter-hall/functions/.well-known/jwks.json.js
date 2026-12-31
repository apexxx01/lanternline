import { node, jsonResponse, optionsResponse } from "../_shared.js";
export async function onRequestOptions() { return optionsResponse(); }
export async function onRequestGet(context) {
  const jwks = await node.exportJwks(context.env?.SHELTER_PRIVATE_JWK || null);
  return jsonResponse(jwks, 200, { "Cache-Control": "public, max-age=300" });
}
