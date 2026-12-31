import { ShelterEdgeNode } from "./_edge-core.js";

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const node = new ShelterEdgeNode({
  "shelterId": "community-hall",
  "shelterName": "Koramangala Community Hall",
  "coordinatorDesk": "Main Gate Registry",
  "originUrl": "https://lanternline-shelter-hall.pages.dev",
  "profile": {
    "ageBand": "4-6",
    "clothingColor": "yellow",
    "languages": [
      "tamil"
    ],
    "foundZone": "sector-5",
    "familySecret": "Kutty"
  }
});

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS, ...extraHeaders },
  });
}

export function optionsResponse() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
