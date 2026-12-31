import { ShelterEdgeNode } from "./_edge-core.js";

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const node = new ShelterEdgeNode({
  "shelterId": "railway-camp",
  "shelterName": "Central Railway Relief Camp",
  "coordinatorDesk": "Platform 1 Help Booth",
  "originUrl": "https://lanternline-shelter-rail.pages.dev",
  "profile": {
    "ageBand": "13-17",
    "clothingColor": "black",
    "languages": [
      "hindi"
    ],
    "foundZone": "railway-station",
    "familySecret": "Sonu"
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
