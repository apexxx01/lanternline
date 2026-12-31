// Gate G3 Deep Boundary, Cryptography (PBKDF2 210k + Server-Owned ES256 JWKS),
// Constant-Shape Presence-Oracle Mitigation, Phonetic Typo Tolerance,
// Server-Side Edge Rate-Limit/Lock, and Secret-Scan Tests.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { ShelterData as GymData } from "../sites/shelter-gym/shelter-data.js";
import { ShelterEngine as GymEngine } from "../sites/shelter-gym/shelter-engine.js";
import { HubCore } from "../sites/hub/engine/hub-core.js";
import { EdgeRateGuard } from "../edge/rate-limit-worker.js";
import {
  PBKDF2_ITERATIONS,
  phoneticCanonicalize,
  derivePbkdf2ProofHex,
  verifyJwsWithJwk,
  ShelterEdgeNode,
} from "../edge/shelter-edge-core.js";
import { parseRosterCsv } from "../packages/shelter-kit/generate-shelter.mjs";

const repoRoot = path.resolve(import.meta.dirname, "..");

// 1. Hand-calculated shelter scoring boundary tests
const syntheticSingleRoster = [
  {
    intakeRef: "BND-001",
    ageBand: "7-9",
    exactAge: 8,
    clothingColor: "red",
    clothingItem: "jacket",
    languages: ["english"],
    foundZone: "sector-4",
    firstInitial: "l",
    status: "safe",
    checkedInAt: "07:00 UTC",
  },
];

const scoreCases = [
  { name: "0 pts (no match) -> bucket 0", q: { ageBand: "0-3", clothingColor: "blue" }, tier: 0, hasToken: false },
  { name: "15 pts (zone only + wrong color) -> bucket 0", q: { lastSeenZone: "sector-4", clothingColor: "blue" }, tier: 0, hasToken: false },
  { name: "20 pts (lang only + wrong color) -> bucket 0", q: { language: "english", clothingColor: "blue" }, tier: 0, hasToken: false },
  { name: "30 pts (color only + wrong age) -> bucket 0", q: { clothingColor: "red", ageBand: "0-3" }, tier: 0, hasToken: false },
  { name: "35 pts (age only + wrong color) -> bucket 1", q: { ageBand: "7-9", clothingColor: "blue" }, tier: 1, hasToken: false },
  { name: "50 pts (color+lang) -> bucket 1", q: { clothingColor: "red", language: "english" }, tier: 1, hasToken: false },
  { name: "55 pts (age+lang) -> bucket 1", q: { ageBand: "7-9", language: "english" }, tier: 1, hasToken: false },
  { name: "65 pts (age+color) -> bucket 2", q: { ageBand: "7-9", clothingColor: "red" }, tier: 2, hasToken: true },
  { name: "80 pts (age+color+zone) -> bucket 2", q: { ageBand: "7-9", clothingColor: "red", lastSeenZone: "sector-4" }, tier: 2, hasToken: true },
  { name: "85 pts (age+color+lang) -> bucket 3", q: { ageBand: "7-9", clothingColor: "red", language: "english" }, tier: 3, hasToken: true },
  { name: "100 pts (age+color+lang+zone) -> bucket 3", q: { ageBand: "7-9", clothingColor: "red", language: "english", lastSeenZone: "sector-4" }, tier: 3, hasToken: true },
  { name: "110 pts (all 5 incl initial) -> bucket 3", q: { ageBand: "7-9", clothingColor: "red", language: "english", lastSeenZone: "sector-4", firstInitial: "l" }, tier: 3, hasToken: true },
];

for (const sc of scoreCases) {
  test(`Scoring boundary: ${sc.name}`, async () => {
    const eng = new GymEngine(syntheticSingleRoster, GymData.SITE_INFO);
    const res = await eng.evaluateBlindMatch(sc.q, 1_700_000_000_000);
    assert.equal(res.ok, true);
    assert.equal(res.matchTier, sc.tier);
    assert.equal(Boolean(res.matchToken), sc.hasToken);
  });
}

// 2. Rate-limit sliding window recovery test
test("Anti-enumeration: rate limit resets cleanly after 60-second sliding window passes", async () => {
  const eng = new GymEngine(syntheticSingleRoster, GymData.SITE_INFO);
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < 6; i += 1) {
    const r = await eng.evaluateBlindMatch({ ageBand: "7-9", clothingColor: "blue" }, t0 + i * 1000);
    assert.equal(r.ok, true);
  }
  const blocked = await eng.evaluateBlindMatch({ ageBand: "7-9", clothingColor: "blue" }, t0 + 10_000);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, "RATE_LIMIT_EXCEEDED");

  const recovered = await eng.evaluateBlindMatch({ ageBand: "7-9", clothingColor: "blue" }, t0 + 61_000);
  assert.equal(recovered.ok, true);
});

// 3. Constant-Shape Stage-1 Presence-Oracle Mitigation (0 bits leaked!)
test("Presence-oracle mitigation: ALL 4 shelters return identical CHALLENGE_REQUIRED shape in Stage 1", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  const scan = await hub.runBlindShelterScan();
  assert.equal(scan.ok, true);
  assert.equal(scan.presenceOracleMitigated, true);
  assert.equal(scan.results.length, 4);
  for (const r of scan.results) {
    assert.equal(r.status, "CHALLENGE_REQUIRED", `${r.shelterId} must issue constant-shape challenge`);
    assert.ok(r.challengeNonce && r.challengeNonce.startsWith("NONCE-"));
    assert.equal(r.matchToken, null);
    assert.equal(r.pbkdf2Iterations, PBKDF2_ITERATIONS);
  }
});

// 4. Phonetic Typo-Tolerant Normalization + PBKDF2-HMAC-SHA256 (210,000 iterations)
test("Phonetic canonicalization: handles panicked parent typos/transliteration while keeping distinct names separate", () => {
  assert.equal(phoneticCanonicalize("Pippin"), phoneticCanonicalize("Pipin"));
  assert.equal(phoneticCanonicalize("Pippin"), phoneticCanonicalize("  PIP-PIN! "));
  assert.equal(phoneticCanonicalize("Pippin"), phoneticCanonicalize("pippinn"));
  assert.notEqual(phoneticCanonicalize("Pippin"), phoneticCanonicalize("Bramble"));
  assert.notEqual(phoneticCanonicalize("Pippin"), phoneticCanonicalize("Koda"));
});

test("PBKDF2-HMAC-SHA256 (210,000 iterations): typo variant 'Pipin' passes Stage-2 challenge", async () => {
  assert.equal(PBKDF2_ITERATIONS, 210_000);
  const hub = new HubCore({ useLiveEdge: false });
  await hub.runBlindShelterScan();
  const res = await hub.verifyFamilyChallenge("st-jude-gym", "Pipin");
  assert.equal(res.ok, true);
  assert.equal(res.result.status, "VERIFIED_MATCH");
  assert.equal(res.result.stage2JwsValid, true);
});

// 5. Unauthorized-Caller Defense + Human-Desk Escalation on Mismatch
test("Unauthorized-caller defense: wrong secret fails Stage-2, returns Human-Desk Escalation, and blocks hold", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  await hub.runBlindShelterScan();

  const attack = await hub.verifyFamilyChallenge("st-jude-gym", "wrong-guess");
  assert.equal(attack.ok, false);
  assert.equal(attack.blocked, true);
  assert.equal(attack.code, "CHALLENGE_PROOF_MISMATCH");
  assert.ok(attack.humanDeskEscalation && attack.humanDeskEscalation.desk.includes("Desk B"));
  assert.equal(hub.getPublicState().blockedAbusiveChallenges, 1);

  const holdAttempt = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Unauthorized Caller",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(holdAttempt.ok, false);
});

test("Decoy shelter returns identical 403 CHALLENGE_PROOF_MISMATCH as wrong secret", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  await hub.runBlindShelterScan();
  const decoyRes = await hub.verifyFamilyChallenge("railway-camp", "Pippin");
  assert.equal(decoyRes.ok, false);
  assert.equal(decoyRes.code, "CHALLENGE_PROOF_MISMATCH");
  assert.ok(decoyRes.humanDeskEscalation);
});

test("Stage-2 challenge rejects empty family secret cleanly", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  await hub.runBlindShelterScan();
  const empty = await hub.verifyFamilyChallenge("st-jude-gym", "   ");
  assert.equal(empty.ok, false);
  assert.equal(empty.field, "familySecret");
});

// 6. Server-Owned ES256 JWKS + Forged Attacker Key Rejection + 1-Byte Tamper Test
test("Server-owned ES256 JWKS: authentic pass verifies, 1-byte tamper fails, and attacker-forged key fails", async () => {
  const edge = new ShelterEdgeNode({
    shelterId: "st-jude-gym",
    shelterName: "Harborview Civic Gymnasium",
    coordinatorDesk: "Desk B",
    originUrl: "https://lanternline-shelter-gym.pages.dev",
    profile: { ageBand: "7-9", clothingColor: "red", languages: ["english"], foundZone: "sector-4", familySecret: "Pippin" },
  });

  const jwks = await edge.exportJwks();
  assert.equal(jwks.keys.length, 1);
  assert.equal(jwks.keys[0].alg, "ES256");
  assert.equal(jwks.keys[0].kid, "st-jude-gym-edge-p256");

  const ch = await edge.issueStage1Challenge({ ageBand: "7-9", clothingColor: "red", language: "english", lastSeenZone: "sector-4" }, "203.0.113.5");
  assert.equal(ch.status, 200);

  const proof = await derivePbkdf2ProofHex("Pippin", ch.body.salt, ch.body.pbkdf2Iterations);
  const ver = await edge.verifyStage2Proof({ nonce: ch.body.nonce, proofHex: proof }, "203.0.113.5");
  assert.equal(ver.status, 200);

  const hold = await edge.issueStage3Hold({ matchToken: ver.body.matchToken, guardianLabel: "Elena", expectedVersion: ver.body.version }, "203.0.113.5");
  assert.equal(hold.status, 200);

  // Authentic verification against shelter JWKS
  const authentic = await verifyJwsWithJwk(hold.body.receipt.jws, jwks.keys[0]);
  assert.equal(authentic.valid, true);
  assert.equal(authentic.payload.shelterId, "st-jude-gym");

  // 1-byte payload tamper -> rejected
  const parts = hold.body.receipt.jws.split(".");
  const mutatedPayload = parts[1].slice(0, -2) + (parts[1].endsWith("AA") ? "BB" : "AA");
  const tampered = await verifyJwsWithJwk(`${parts[0]}.${mutatedPayload}.${parts[2]}`, jwks.keys[0]);
  assert.equal(tampered.valid, false);

  // Attacker-generated keypair trying to forge a shelter pass -> rejected by shelter JWKS!
  const attackerNode = new ShelterEdgeNode({
    shelterId: "st-jude-gym",
    shelterName: "Attacker Forge",
    coordinatorDesk: "Desk B",
    profile: { ageBand: "7-9", clothingColor: "red", languages: ["english"], foundZone: "sector-4", familySecret: "Pippin" },
  });
  const forged = await attackerNode.signServerJws(authentic.payload);
  const forgedCheck = await verifyJwsWithJwk(forged.jws, jwks.keys[0]);
  assert.equal(forgedCheck.valid, false, "Shelter JWKS must reject pass signed by attacker keypair");
});

test("ShelterEdgeNode: server-side IP rate limit returns HTTP 429 and duplicate hold returns HTTP 409", async () => {
  const edge = new ShelterEdgeNode({
    shelterId: "st-jude-gym",
    shelterName: "Harborview Civic Gymnasium",
    coordinatorDesk: "Desk B",
    profile: { ageBand: "7-9", clothingColor: "red", languages: ["english"], foundZone: "sector-4", familySecret: "Pippin" },
    iterations: 1000, // fast iterations for rate-limit unit test
  });
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < 6; i += 1) {
    const r = await edge.issueStage1Challenge({ ageBand: "7-9", clothingColor: "red" }, "198.51.100.2", t0 + i * 1000);
    assert.equal(r.status, 200);
  }
  const limited = await edge.issueStage1Challenge({ ageBand: "7-9", clothingColor: "red" }, "198.51.100.2", t0 + 10_000);
  assert.equal(limited.status, 429);
  assert.equal(limited.body.code, "EDGE_RATE_LIMIT_EXCEEDED");

  // Duplicate hold lock returns 409
  const ch = await edge.issueStage1Challenge({ ageBand: "7-9", clothingColor: "red" }, "198.51.100.9", t0);
  const proof = await derivePbkdf2ProofHex("Pippin", ch.body.salt, 1000);
  const ver = await edge.verifyStage2Proof({ nonce: ch.body.nonce, proofHex: proof }, "198.51.100.9", t0 + 500);
  const h1 = await edge.issueStage3Hold({ matchToken: ver.body.matchToken, guardianLabel: "Elena", expectedVersion: ver.body.version }, "198.51.100.9", t0 + 1000);
  assert.equal(h1.status, 200);
  const h2 = await edge.issueStage3Hold({ matchToken: ver.body.matchToken, guardianLabel: "Impostor", expectedVersion: h1.body.version }, "198.51.100.9", t0 + 2000);
  assert.equal(h2.status, 409);
});

// 7. Standalone EdgeRateGuard unit tests
test("EdgeRateGuard: enforces 6 req/min per IP and resets after 60s window", () => {
  const guard = new EdgeRateGuard(6, 60_000);
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < 6; i += 1) {
    assert.equal(guard.checkIpRate("203.0.113.10", t0 + i * 1000).allowed, true);
  }
  const denied = guard.checkIpRate("203.0.113.10", t0 + 10_000);
  assert.equal(denied.allowed, false);
  assert.ok(denied.retryAfterSec > 0);
  assert.equal(guard.checkIpRate("203.0.113.11", t0 + 10_000).allowed, true);
  assert.equal(guard.checkIpRate("203.0.113.10", t0 + 61_000).allowed, true);
});

test("EdgeRateGuard: prevents concurrent duplicate 30-minute hold locks on same matchToken", () => {
  const guard = new EdgeRateGuard();
  const t0 = 1_700_000_000_000;
  assert.equal(guard.acquireHoldLock("LL-ST-JUDE-GYM-ABCD1234", "Elena", t0).ok, true);
  assert.equal(guard.acquireHoldLock("LL-ST-JUDE-GYM-ABCD1234", "Impostor", t0 + 60_000).ok, false);
  assert.equal(guard.acquireHoldLock("LL-ST-JUDE-GYM-ABCD1234", "Elena", t0 + 31 * 60_000).ok, true);
});

// 8. HubCore input validation refusals (every field)
const invalidProfileCases = [
  { field: "guardianLabel", input: { guardianLabel: "A" } },
  { field: "guardianLabel", input: { guardianLabel: "x".repeat(65) } },
  { field: "ageBand", input: { ageBand: "99-100" } },
  { field: "clothingColor", input: { clothingColor: "ultraviolet" } },
  { field: "language", input: { language: "klingon" } },
  { field: "lastSeenZone", input: { lastSeenZone: "mars-base" } },
];

for (const c of invalidProfileCases) {
  test(`HubCore: refuses invalid ${c.field} without mutating version`, () => {
    const hub = new HubCore({ useLiveEdge: false });
    const beforeVer = hub.getPublicState().version;
    const res = hub.saveSearchProfile(c.input);
    assert.equal(res.ok, false);
    assert.equal(res.field, c.field);
    assert.equal(hub.getPublicState().version, beforeVer);
  });
}

// 9. HubCore callback dispatch validation refusals
test("HubCore: refuses callback hold with stale older expectedVersion", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  await hub.runBlindShelterScan();
  await hub.verifyFamilyChallenge("st-jude-gym");
  const res = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Elena",
    expectedVersion: 1,
  });
  assert.equal(res.ok, false);
  assert.equal(res.field, "expectedVersion");
});

test("HubCore: refuses callback hold with stale newer expectedVersion", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  await hub.runBlindShelterScan();
  await hub.verifyFamilyChallenge("st-jude-gym");
  const res = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Elena",
    expectedVersion: 999,
  });
  assert.equal(res.ok, false);
  assert.equal(res.field, "expectedVersion");
});

test("HubCore: refuses callback hold with unknown shelterId", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  await hub.runBlindShelterScan();
  await hub.verifyFamilyChallenge("st-jude-gym");
  const res = await hub.issueCallbackToken({
    shelterId: "unknown-shelter",
    guardianLabel: "Elena",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(res.ok, false);
  assert.equal(res.field, "shelterId");
});

test("HubCore: refuses callback hold with short guardianLabel", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  await hub.runBlindShelterScan();
  await hub.verifyFamilyChallenge("st-jude-gym");
  const res = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "E",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(res.ok, false);
  assert.equal(res.field, "guardianLabel");
});

test("HubCore: subset shelter scan only scans requested shelterIds", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  const res = await hub.runBlindShelterScan(["st-jude-gym", "district-triage"]);
  assert.equal(res.ok, true);
  assert.equal(res.scannedCount, 2);
});

test("HubCore: refuses empty/invalid shelterIds subset scan", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  const res = await hub.runBlindShelterScan(["nonexistent"]);
  assert.equal(res.ok, false);
  assert.equal(res.field, "shelterIds");
});

test("HubCore: simulateEnumerationAttack increments blocked counter and logs refusal", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  const r = await hub.simulateEnumerationAttack(1_700_000_000_000);
  assert.equal(r.ok, false);
  assert.equal(r.blocked, true);
  assert.equal(hub.getPublicState().blockedEnumerationProbes, 1);
  assert.equal(hub.wireLog.length, 1);
});

// 10. ShelterEngine callback hold boundary refusals
test("ShelterEngine: rejects forged matchToken from another shelter", async () => {
  const eng = new GymEngine(GymData.PRIVATE_ROSTER, GymData.SITE_INFO);
  const res = await eng.placeCallbackHold({
    matchToken: "LL-OTHER-SHELTER-12345678",
    guardianLabel: "Elena",
    expectedVersion: 1,
  });
  assert.equal(res.ok, false);
  assert.equal(res.field, "matchToken");
});

test("ShelterEngine: rejects empty guardianLabel on callback hold", async () => {
  const eng = new GymEngine(GymData.PRIVATE_ROSTER, GymData.SITE_INFO);
  const res = await eng.placeCallbackHold({
    matchToken: "LL-ST-JUDE-GYM-ABCDEF12",
    guardianLabel: " ",
    expectedVersion: 1,
  });
  assert.equal(res.ok, false);
  assert.equal(res.field, "guardianLabel");
});

// 11. Shelter Kit edge cases & Pages Functions presence across all 4 shelters
test("Shelter Kit CSV parser returns empty array for header-only CSV", () => {
  assert.deepEqual(parseRosterCsv("intakeRef,ageBand,exactAge"), []);
});

test("Shelter Kit CSV parser sanitizes invalid ageBand/color to safe defaults", () => {
  const rows = parseRosterCsv("intakeRef,ageBand,exactAge,clothingColor,languages,foundZone\nX-1,bad,7,neon,english,nowhere");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].ageBand, "7-9");
  assert.equal(rows[0].clothingColor, "blue");
  assert.equal(rows[0].foundZone, "sector-4");
});

const SHELTER_DIRS = [
  "sites/shelter-gym",
  "sites/shelter-triage",
  "sites/shelter-rail",
  "sites/shelter-hall",
];

for (const dir of SHELTER_DIRS) {
  test(`Cloudflare Pages Functions (${dir}): _middleware.js and _edge-core.js exist`, () => {
    for (const rel of ["functions/_edge-core.js", "functions/_middleware.js"]) {
      assert.equal(fs.existsSync(path.join(repoRoot, dir, rel)), true, `Missing ${dir}/${rel}`);
    }
    const mw = fs.readFileSync(path.join(repoRoot, dir, "functions/_middleware.js"), "utf8");
    assert.ok(mw.includes("/.well-known/jwks.json"));
    assert.ok(mw.includes("/api/challenge"));
    assert.ok(mw.includes("/api/verify"));
    assert.ok(mw.includes("/api/hold"));
  });
}

// 12. Repository-wide secret hygiene & manifest integrity across all 5 origins
const SITE_DIRS = ["sites/hub", ...SHELTER_DIRS];

for (const dir of SITE_DIRS) {
  test(`Security hygiene (${dir}): zero leaked API keys in published files`, () => {
    const absDir = path.join(repoRoot, dir);
    const files = fs.readdirSync(absDir).filter((f) => /\.(json|js|html|hocon|css)$/.test(f));
    const secretRe = /(sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{35}|otari_[A-Za-z0-9]{20,})/;
    for (const f of files) {
      const content = fs.readFileSync(path.join(absDir, f), "utf8");
      assert.equal(secretRe.test(content), false, `Potential secret in ${dir}/${f}`);
    }
  });

  test(`Manifest integrity (${dir}): actions.agentTools match compiled network toolbox agents`, () => {
    const absDir = path.join(repoRoot, dir);
    const manifest = JSON.parse(fs.readFileSync(path.join(absDir, "agent-manifest.json"), "utf8"));
    const netPath = path.join(absDir, manifest.networks[0].hocon);
    const net = JSON.parse(fs.readFileSync(netPath, "utf8"));
    const toolNames = new Set(net.tools.map((t) => t.name));
    for (const action of manifest.actions.agentTools) {
      assert.equal(toolNames.has(`website_${action}`), true, `Missing website_${action} in ${dir}`);
    }
  });
}
