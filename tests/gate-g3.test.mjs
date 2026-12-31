// Gate G3 Deep Boundary, Cryptography (ES256 JWS), Abusive-Requester Defense,
// Edge Worker Rate-Limit/Lock, and Secret-Scan Tests.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { ShelterData as GymData } from "../sites/shelter-gym/shelter-data.js";
import { ShelterEngine as GymEngine } from "../sites/shelter-gym/shelter-engine.js";
import { HubCore } from "../sites/hub/engine/hub-core.js";
import { EdgeRateGuard } from "../edge/rate-limit-worker.js";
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
    languages: ["kannada"],
    foundZone: "sector-4",
    firstInitial: "a",
    status: "safe",
    checkedInAt: "07:00 IST",
  },
];

const scoreCases = [
  { name: "0 pts (no match) -> bucket 0", q: { ageBand: "0-3", clothingColor: "blue" }, tier: 0, hasToken: false },
  { name: "15 pts (zone only + wrong color) -> bucket 0", q: { lastSeenZone: "sector-4", clothingColor: "blue" }, tier: 0, hasToken: false },
  { name: "20 pts (lang only + wrong color) -> bucket 0", q: { language: "kannada", clothingColor: "blue" }, tier: 0, hasToken: false },
  { name: "30 pts (color only + wrong age) -> bucket 0", q: { clothingColor: "red", ageBand: "0-3" }, tier: 0, hasToken: false },
  { name: "35 pts (age only + wrong color) -> bucket 1", q: { ageBand: "7-9", clothingColor: "blue" }, tier: 1, hasToken: false },
  { name: "50 pts (color+lang) -> bucket 1", q: { clothingColor: "red", language: "kannada" }, tier: 1, hasToken: false },
  { name: "55 pts (age+lang) -> bucket 1", q: { ageBand: "7-9", language: "kannada" }, tier: 1, hasToken: false },
  { name: "65 pts (age+color) -> bucket 2", q: { ageBand: "7-9", clothingColor: "red" }, tier: 2, hasToken: true },
  { name: "80 pts (age+color+zone) -> bucket 2", q: { ageBand: "7-9", clothingColor: "red", lastSeenZone: "sector-4" }, tier: 2, hasToken: true },
  { name: "85 pts (age+color+lang) -> bucket 3", q: { ageBand: "7-9", clothingColor: "red", language: "kannada" }, tier: 3, hasToken: true },
  { name: "100 pts (age+color+lang+zone) -> bucket 3", q: { ageBand: "7-9", clothingColor: "red", language: "kannada", lastSeenZone: "sector-4" }, tier: 3, hasToken: true },
  { name: "110 pts (all 5 incl initial) -> bucket 3", q: { ageBand: "7-9", clothingColor: "red", language: "kannada", lastSeenZone: "sector-4", firstInitial: "a" }, tier: 3, hasToken: true },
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

// 3. Stage-2 Abusive-Requester Defense & WebCrypto ECDSA P-256 (ES256) JWS Verification + Tamper Tests
test("Abusive-requester defense: wrong family secret fails Stage-2 challenge and blocks hold", async () => {
  const hub = new HubCore();
  await hub.runBlindShelterScan();

  const attack = await hub.verifyFamilyChallenge("st-jude-gym", "wrong-guess");
  assert.equal(attack.ok, false);
  assert.equal(attack.blocked, true);
  assert.equal(attack.code, "CHALLENGE_PROOF_MISMATCH");
  assert.equal(hub.getPublicState().blockedAbusiveChallenges, 1);

  const holdAttempt = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Unauthorized Caller",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(holdAttempt.ok, false);
});

test("Stage-2 challenge rejects empty family secret cleanly", async () => {
  const hub = new HubCore();
  await hub.runBlindShelterScan();
  const empty = await hub.verifyFamilyChallenge("st-jude-gym", "   ");
  assert.equal(empty.ok, false);
  assert.equal(empty.field, "familySecret");
});

test("Stage-2 challenge rejects shelter without pending challenge", async () => {
  const hub = new HubCore();
  await hub.runBlindShelterScan();
  const res = await hub.verifyFamilyChallenge("railway-camp", "sonu");
  assert.equal(res.ok, false);
  assert.equal(res.field, "shelterId");
});

test("WebCrypto ES256 JWS: authentic pass verifies valid and 1-byte payload tamper fails verification", async () => {
  const hub = new HubCore();
  await hub.runBlindShelterScan();
  await hub.verifyFamilyChallenge("st-jude-gym");
  const cb = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Meera",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(cb.ok, true);

  // Authentic JWS -> valid
  const authentic = await HubCore.verifyJws(cb.receipt.jws, cb.receipt.publicJwk);
  assert.equal(authentic.valid, true);
  assert.equal(authentic.payload.shelterId, "st-jude-gym");

  // 1-byte payload tamper -> invalid
  const parts = cb.receipt.jws.split(".");
  const mutatedPayload = parts[1].slice(0, -2) + (parts[1].endsWith("AA") ? "BB" : "AA");
  const tampered = await HubCore.verifyJws(`${parts[0]}.${mutatedPayload}.${parts[2]}`, cb.receipt.publicJwk);
  assert.equal(tampered.valid, false);
});

test("WebCrypto ES256 JWS: malformed token string is rejected safely", async () => {
  const hub = new HubCore();
  const { publicJwk } = await hub.signJws({ test: true });
  const bad = await HubCore.verifyJws("not-a-valid-jws", publicJwk);
  assert.equal(bad.valid, false);
});

// 4. Optional Production Edge Worker (EdgeRateGuard) Server-Side Enforcement Tests
test("EdgeRateGuard: enforces 6 req/min per IP and resets after 60s window", () => {
  const guard = new EdgeRateGuard(6, 60_000);
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < 6; i += 1) {
    assert.equal(guard.checkIpRate("203.0.113.10", t0 + i * 1000).allowed, true);
  }
  const denied = guard.checkIpRate("203.0.113.10", t0 + 10_000);
  assert.equal(denied.allowed, false);
  assert.ok(denied.retryAfterSec > 0);

  // Different IP is unaffected
  assert.equal(guard.checkIpRate("203.0.113.11", t0 + 10_000).allowed, true);

  // Original IP recovers after 60s
  assert.equal(guard.checkIpRate("203.0.113.10", t0 + 61_000).allowed, true);
});

test("EdgeRateGuard: prevents concurrent duplicate 30-minute hold locks on same matchToken", () => {
  const guard = new EdgeRateGuard();
  const t0 = 1_700_000_000_000;
  const first = guard.acquireHoldLock("LL-ST-JUDE-GYM-ABCD1234", "Meera", t0);
  assert.equal(first.ok, true);

  const duplicate = guard.acquireHoldLock("LL-ST-JUDE-GYM-ABCD1234", "Impostor", t0 + 60_000);
  assert.equal(duplicate.ok, false);

  // After 30 minutes, lock expires cleanly
  const expired = guard.acquireHoldLock("LL-ST-JUDE-GYM-ABCD1234", "Meera", t0 + 31 * 60_000);
  assert.equal(expired.ok, true);
});

// 5. HubCore input validation refusals (every field)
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
    const hub = new HubCore();
    const beforeVer = hub.getPublicState().version;
    const res = hub.saveSearchProfile(c.input);
    assert.equal(res.ok, false);
    assert.equal(res.field, c.field);
    assert.equal(hub.getPublicState().version, beforeVer);
  });
}

// 6. HubCore callback dispatch validation refusals
test("HubCore: refuses callback hold with stale older expectedVersion", async () => {
  const hub = new HubCore();
  await hub.runBlindShelterScan();
  await hub.verifyFamilyChallenge("st-jude-gym");
  const res = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Meera",
    expectedVersion: 1,
  });
  assert.equal(res.ok, false);
  assert.equal(res.field, "expectedVersion");
});

test("HubCore: refuses callback hold with stale newer expectedVersion", async () => {
  const hub = new HubCore();
  await hub.runBlindShelterScan();
  await hub.verifyFamilyChallenge("st-jude-gym");
  const res = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Meera",
    expectedVersion: 999,
  });
  assert.equal(res.ok, false);
  assert.equal(res.field, "expectedVersion");
});

test("HubCore: refuses callback hold with unknown shelterId", async () => {
  const hub = new HubCore();
  await hub.runBlindShelterScan();
  await hub.verifyFamilyChallenge("st-jude-gym");
  const res = await hub.issueCallbackToken({
    shelterId: "unknown-shelter",
    guardianLabel: "Meera",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(res.ok, false);
  assert.equal(res.field, "shelterId");
});

test("HubCore: refuses callback hold with short guardianLabel", async () => {
  const hub = new HubCore();
  await hub.runBlindShelterScan();
  await hub.verifyFamilyChallenge("st-jude-gym");
  const res = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "M",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(res.ok, false);
  assert.equal(res.field, "guardianLabel");
});

test("HubCore: subset shelter scan only scans requested shelterIds", async () => {
  const hub = new HubCore();
  const res = await hub.runBlindShelterScan(["st-jude-gym", "district-triage"]);
  assert.equal(res.ok, true);
  assert.equal(res.scannedCount, 2);
});

test("HubCore: refuses empty/invalid shelterIds subset scan", async () => {
  const hub = new HubCore();
  const res = await hub.runBlindShelterScan(["nonexistent"]);
  assert.equal(res.ok, false);
  assert.equal(res.field, "shelterIds");
});

test("HubCore: simulateEnumerationAttack increments blocked counter and logs refusal", async () => {
  const hub = new HubCore();
  const r = await hub.simulateEnumerationAttack(1_700_000_000_000);
  assert.equal(r.ok, false);
  assert.equal(r.blocked, true);
  assert.equal(hub.getPublicState().blockedEnumerationProbes, 1);
  assert.equal(hub.wireLog.length, 1);
});

// 7. ShelterEngine callback hold boundary refusals
test("ShelterEngine: rejects forged matchToken from another shelter", async () => {
  const eng = new GymEngine(GymData.PRIVATE_ROSTER, GymData.SITE_INFO);
  const res = await eng.placeCallbackHold({
    matchToken: "LL-OTHER-SHELTER-12345678",
    guardianLabel: "Meera",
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

// 8. Shelter Kit edge cases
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

// 9. Repository-wide secret hygiene & manifest integrity across all 5 origins
const SITE_DIRS = [
  "sites/hub",
  "sites/shelter-gym",
  "sites/shelter-triage",
  "sites/shelter-rail",
  "sites/shelter-hall",
];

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
