import { ShelterEdgeNode } from "./_edge-core.js";

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const node = new ShelterEdgeNode({
  "shelterId": "district-triage",
  "shelterName": "District General Triage",
  "coordinatorDesk": "Pediatric Intake Window 2",
  "originUrl": "https://lanternline-shelter-triage.pages.dev",
  "profile": {
    "ageBand": "7-9",
    "clothingColor": "blue",
    "languages": [
      "kannada"
    ],
    "foundZone": "sector-3",
    "familySecret": "Bittu"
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
