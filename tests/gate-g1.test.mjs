// Gate G1 Automated Test Suite for LanternLine Hub & Harborview Civic Gymnasium Sovereign Shelter.
// Run with: node --test tests/gate-g1.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { ShelterData } from "../sites/shelter-gym/shelter-data.js";
import { ShelterEngine } from "../sites/shelter-gym/shelter-engine.js";
import { HubCore } from "../sites/hub/engine/hub-core.js";

const repoRoot = path.resolve(import.meta.dirname, "..");

test("ShelterEngine: exact Leo descriptor yields match with zero roster leakage", async () => {
  const engine = new ShelterEngine(ShelterData.PRIVATE_ROSTER, ShelterData.SITE_INFO);
  const res = await engine.evaluateBlindMatch({
    ageBand: "7-9",
    clothingColor: "red",
    language: "english",
    lastSeenZone: "sector-4",
    firstInitial: "L",
  }, 1_700_000_000_000);

  assert.equal(res.ok, true);
  assert.equal(res.matchTier, 3);
  assert.equal(res.rosterExposed, false);
  assert.ok(res.matchToken && res.matchToken.startsWith("LL-ST-JUDE-GYM-"));
  const serialized = JSON.stringify(res);
  assert.equal(serialized.includes("SJG-401"), false, "Must never expose private intakeRef");
  assert.equal(serialized.includes("rain jacket"), false, "Must never leak specific roster item");
});

test("ShelterEngine: anti-enumeration blocks low-entropy single-attribute probe", async () => {
  const engine = new ShelterEngine(ShelterData.PRIVATE_ROSTER, ShelterData.SITE_INFO);
  const res = await engine.evaluateBlindMatch({ ageBand: "7-9" }, 1_700_000_000_000);

  assert.equal(res.ok, false);
  assert.equal(res.blocked, true);
  assert.equal(res.code, "LOW_ENTROPY_QUERY");
  assert.equal(engine.getPublicState().metrics.blockedEnumerationAttempts, 1);
});

test("ShelterEngine: anti-enumeration blocks wildcard / dump probe", async () => {
  const engine = new ShelterEngine(ShelterData.PRIVATE_ROSTER, ShelterData.SITE_INFO);
  const res = await engine.evaluateBlindMatch({
    ageBand: "7-9",
    clothingColor: "red",
    firstInitial: "*",
  }, 1_700_000_000_000);

  assert.equal(res.ok, false);
  assert.equal(res.blocked, true);
  assert.equal(res.code, "WILDCARD_BLOCKED");
});

test("ShelterEngine: anti-enumeration rate-limits after 6 queries in 60s window", async () => {
  const engine = new ShelterEngine(ShelterData.PRIVATE_ROSTER, ShelterData.SITE_INFO);
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < 6; i += 1) {
    const okRes = await engine.evaluateBlindMatch(
      { ageBand: "7-9", clothingColor: "blue" },
      t0 + i * 1000
    );
    assert.equal(okRes.ok, true);
  }
  const blockedRes = await engine.evaluateBlindMatch(
    { ageBand: "7-9", clothingColor: "blue" },
    t0 + 10_000
  );
  assert.equal(blockedRes.ok, false);
  assert.equal(blockedRes.code, "RATE_LIMIT_EXCEEDED");
});

test("ShelterEngine: callback hold enforces optimistic expectedVersion lock", async () => {
  const engine = new ShelterEngine(ShelterData.PRIVATE_ROSTER, ShelterData.SITE_INFO);
  const match = await engine.evaluateBlindMatch({
    ageBand: "7-9",
    clothingColor: "red",
    language: "english",
    lastSeenZone: "sector-4",
  });
  assert.equal(match.matchTier, 3);

  const stale = await engine.placeCallbackHold({
    matchToken: match.matchToken,
    guardianLabel: "Elena",
    expectedVersion: 99,
  });
  assert.equal(stale.ok, false);
  assert.equal(stale.field, "expectedVersion");

  const valid = await engine.placeCallbackHold({
    matchToken: match.matchToken,
    guardianLabel: "Elena",
    expectedVersion: engine.getPublicState().version,
  });
  assert.equal(valid.ok, true);
  assert.ok(valid.hold.holdCode.startsWith("HOLD-"));
});

test("HubCore: constant-shape Stage 1 + PBKDF2 Stage 2 + server ES256 JWKS keeps direct PII out of public state and wire logs", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  const saved = hub.saveSearchProfile({
    guardianLabel: "Elena",
    ageBand: "7-9",
    clothingColor: "red",
    language: "english",
    lastSeenZone: "sector-4",
    childFullName: "Leo Vance",
    distinguishingMark: "Crescent scar left eyebrow",
    guardianPhone: "+1-555-019-4820",
    familySecret: "Pippin",
  });
  assert.equal(saved.ok, true);
  assert.equal(saved.sly_data.child_full_name, "Leo Vance");
  assert.equal(saved.sly_data.family_secret, "Pippin");

  const publicStateJson = JSON.stringify(hub.getPublicState());
  assert.equal(publicStateJson.includes("Leo Vance"), false);
  assert.equal(publicStateJson.includes("Crescent scar"), false);
  assert.equal(publicStateJson.includes("555-019-4820"), false);
  assert.equal(publicStateJson.includes("Pippin"), false);

  // Stage 1: Coarse blind filter returns CHALLENGE_REQUIRED, never confirms child outright
  const scan = await hub.runBlindShelterScan();
  assert.equal(scan.ok, true);
  assert.equal(scan.directPiiBytesSentOverWire, 0);
  assert.deepEqual(scan.coarseWireFields, ["ageBand", "clothingColor", "language", "lastSeenZone"]);

  const harborview = scan.results.find((r) => r.shelterId === "st-jude-gym");
  assert.equal(harborview.status, "CHALLENGE_REQUIRED");
  assert.ok(harborview.challengeNonce && harborview.challengeNonce.startsWith("NONCE-"));
  assert.equal(harborview.matchToken, null);

  // Stage 2: PBKDF2-HMAC-SHA256 family-secret challenge unlocks VERIFIED_MATCH without sending plaintext secret
  const verified = await hub.verifyFamilyChallenge("st-jude-gym");
  assert.equal(verified.ok, true);
  assert.equal(verified.result.status, "VERIFIED_MATCH");
  assert.ok(verified.result.matchToken.startsWith("LL-ST-JUDE-GYM-"));

  const wireJson = JSON.stringify(hub.wireLog);
  assert.equal(wireJson.includes("Leo Vance"), false);
  assert.equal(wireJson.includes("555-019-4820"), false);
  assert.equal(wireJson.toLowerCase().includes("pippin"), false);

  // Stage 3: Irreversible callback hold signed with real WebCrypto ECDSA P-256 (ES256)
  const cb = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Elena",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(cb.ok, true);
  assert.ok(cb.receipt.callbackCode.startsWith("CB-"));
  assert.equal(cb.receipt.directPiiExposed, false);
  assert.equal(cb.receipt.signatureAlg, "ECDSA P-256 (ES256)");

  const jwsCheck = await HubCore.verifyJws(cb.receipt.jws, cb.receipt.publicJwk);
  assert.equal(jwsCheck.valid, true);
  assert.equal(jwsCheck.payload.callbackCode, cb.receipt.callbackCode);
});

test("Compiled artifacts exist for both Gate G1 sites", () => {
  const required = [
    "sites/hub/lanternline_hub.network.json",
    "sites/hub/agent-manifest.json",
    "sites/hub/links.json",
    "sites/shelter-gym/harborview_gym_shelter.network.json",
    "sites/shelter-gym/agent-manifest.json",
    "sites/shelter-gym/bridge/agent-manifest.json",
    "sites/shelter-gym/links.json",
  ];
  for (const rel of required) {
    assert.equal(fs.existsSync(path.join(repoRoot, rel)), true, `Missing ${rel}`);
  }
});
