import { ShelterEdgeNode } from "./_edge-core.js";

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const node = new ShelterEdgeNode({
  "shelterId": "st-jude-gym",
  "shelterName": "St. Jude School Gym Shelter",
  "coordinatorDesk": "Desk B (Gymnasium North Entrance)",
  "originUrl": "https://lanternline-shelter-gym.pages.dev",
  "profile": {
    "ageBand": "7-9",
    "clothingColor": "red",
    "languages": [
      "kannada",
      "english"
    ],
    "foundZone": "sector-4",
    "familySecret": "Chintu"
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
