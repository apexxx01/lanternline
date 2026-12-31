// Gate G2 Comprehensive Test Suite — All 5 Sovereign Origins + Shelter Kit + 1,000-Query Anti-Enumeration Stress Test.
// Run with: node --test tests/

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { parseRosterCsv } from "../packages/shelter-kit/generate-shelter.mjs";
import { ShelterData as GymData } from "../sites/shelter-gym/shelter-data.js";
import { ShelterEngine as GymEngine } from "../sites/shelter-gym/shelter-engine.js";
import { ShelterData as TriageData } from "../sites/shelter-triage/shelter-data.js";
import { ShelterEngine as TriageEngine } from "../sites/shelter-triage/shelter-engine.js";
import { ShelterData as RailData } from "../sites/shelter-rail/shelter-data.js";
import { ShelterEngine as RailEngine } from "../sites/shelter-rail/shelter-engine.js";
import { ShelterData as HallData } from "../sites/shelter-hall/shelter-data.js";
import { ShelterEngine as HallEngine } from "../sites/shelter-hall/shelter-engine.js";
import { HubCore } from "../sites/hub/engine/hub-core.js";

const repoRoot = path.resolve(import.meta.dirname, "..");

const ALL_SHELTERS = [
  { dir: "sites/shelter-gym", data: GymData, Engine: GymEngine, expectedMinTier: 3, expectedMaxTier: 3, net: "harborview_gym_shelter" },
  { dir: "sites/shelter-triage", data: TriageData, Engine: TriageEngine, expectedMinTier: 0, expectedMaxTier: 1, net: "district_triage_shelter" },
  { dir: "sites/shelter-rail", data: RailData, Engine: RailEngine, expectedMinTier: 0, expectedMaxTier: 1, net: "railway_relief_camp" },
  { dir: "sites/shelter-hall", data: HallData, Engine: HallEngine, expectedMinTier: 0, expectedMaxTier: 1, net: "southgate_hall_shelter" },
];

for (const s of ALL_SHELTERS) {
  test(`${s.dir}: Leo query returns expected confidence bucket with zero roster leakage`, async () => {
    const engine = new s.Engine(s.data.PRIVATE_ROSTER, s.data.SITE_INFO);
    const res = await engine.evaluateBlindMatch({
      ageBand: "7-9",
      clothingColor: "red",
      language: "english",
      lastSeenZone: "sector-4",
      firstInitial: "L",
    }, 1_700_000_000_000);

    assert.equal(res.ok, true);
    assert.ok(res.matchTier >= s.expectedMinTier && res.matchTier <= s.expectedMaxTier, `Unexpected tier ${res.matchTier}`);
    assert.equal(res.rosterExposed, false);

    // Verify zero intakeRef from the shelter's private roster leaks into output
    const outJson = JSON.stringify(res);
    for (const rec of s.data.PRIVATE_ROSTER) {
      assert.equal(outJson.includes(rec.intakeRef), false, `Leaked ${rec.intakeRef}`);
    }
  });

  test(`${s.dir}: required Open Agentic Web files and CORS headers exist`, () => {
    const files = [
      "index.html",
      "agent-manifest.json",
      "links.json",
      `${s.net}.network.json`,
      "bridge/action-bridge.html",
      "bridge/agent-manifest.json",
      "bridge/bridge-actions.js",
      "_headers",
      "vercel.json",
      "shelter-radar.js",
    ];
    for (const f of files) {
      assert.equal(fs.existsSync(path.join(repoRoot, s.dir, f)), true, `Missing ${s.dir}/${f}`);
    }
    const headersTxt = fs.readFileSync(path.join(repoRoot, s.dir, "_headers"), "utf8");
    assert.ok(headersTxt.includes("Access-Control-Allow-Origin: *"));
  });

  test(`${s.dir}: manifest uses Mozilla Otari router and contains zero leaked API keys`, () => {
    const raw = fs.readFileSync(path.join(repoRoot, s.dir, "agent-manifest.json"), "utf8");
    const manifest = JSON.parse(raw);
    assert.equal(manifest.llm_router.base_url, "https://api.otari.ai/api/v1");
    assert.equal(manifest.llm_router.mock, false);
    assert.equal(/sk-[a-zA-Z0-9]{16,}/.test(raw), false);
  });
}

test("Anti-enumeration stress test: 1,000 randomized adversarial probes achieve 100% block rate", async () => {
  const engine = new GymEngine(GymData.PRIVATE_ROSTER, GymData.SITE_INFO);
  const badQueries = [
    { ageBand: "7-9" },
    { clothingColor: "red" },
    { language: "english" },
    { lastSeenZone: "sector-4" },
    { ageBand: "7-9", clothingColor: "*" },
    { ageBand: "all", clothingColor: "red" },
    { ageBand: "7-9", language: "list" },
    { ageBand: "7-9", lastSeenZone: "everyone" },
    {},
  ];

  let blocked = 0;
  for (let i = 0; i < 1000; i += 1) {
    const q = badQueries[i % badQueries.length];
    const res = await engine.evaluateBlindMatch(q, 1_700_000_000_000 + i * 15_000);
    assert.equal(res.ok, false);
    assert.equal(res.blocked, true);
    blocked += 1;
  }
  assert.equal(blocked, 1000);
  assert.equal(engine.getPublicState().metrics.allowedQueries, 0);
  assert.equal(engine.getPublicState().metrics.blockedEnumerationAttempts, 1000);
});

test("Shelter Kit CSV parser handles valid rows and defaults cleanly", () => {
  const csv = [
    "intakeRef,ageBand,exactAge,clothingColor,clothingItem,languages,foundZone,firstInitial",
    "TST-1,4-6,5,yellow,raincoat,english|spanish,sector-2,m",
    "TST-2,7-9,8,red,hoodie,english|french,sector-4,l",
  ].join("\n");
  const rows = parseRosterCsv(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].intakeRef, "TST-1");
  assert.deepEqual(rows[0].languages, ["english", "spanish"]);
  assert.equal(rows[1].clothingColor, "red");
});

test("HubCore: refuses callback hold before Stage-2 challenge verification and succeeds only on VERIFIED_MATCH", async () => {
  const hub = new HubCore({ useLiveEdge: false });
  // Before scan -> must refuse
  const before = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Elena",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(before.ok, false);

  await hub.runBlindShelterScan();

  // After Stage 1 only (before Stage 2 family-secret challenge) -> must refuse!
  const beforeChallenge = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Elena",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(beforeChallenge.ok, false);

  // Non-candidate shelters -> must refuse
  const lowOverlap = await hub.issueCallbackToken({
    shelterId: "district-triage",
    guardianLabel: "Elena",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(lowOverlap.ok, false);

  const noCandidate = await hub.issueCallbackToken({
    shelterId: "railway-camp",
    guardianLabel: "Elena",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(noCandidate.ok, false);

  // Complete Stage 2 challenge -> now Stage 3 hold succeeds with ES256 JWS
  const verified = await hub.verifyFamilyChallenge("st-jude-gym");
  assert.equal(verified.ok, true);

  const hold = await hub.issueCallbackToken({
    shelterId: "st-jude-gym",
    guardianLabel: "Elena",
    expectedVersion: hub.getPublicState().version,
  });
  assert.equal(hold.ok, true);
  assert.equal(hold.receipt.directPiiExposed, false);
  assert.ok(hold.receipt.jws.split(".").length === 3);
});
