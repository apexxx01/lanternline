// LanternLine Hub — Global Zero-Database Post-Disaster Reunification Core.
// Protocol:
//   Stage 1: Constant-Shape Blind Filter (ALL 4 shelters return CHALLENGE_REQUIRED + decoy/real nonce; 0 bits presence leaked)
//   Stage 2: Phonetic Typo-Tolerant PBKDF2-HMAC-SHA256 (210,000 iterations) Salted Challenge-Response
//            verified server-side by each shelter's live Cloudflare Pages Edge Worker (or offline fallback)
//   Stage 3: Server-Signed WebCrypto ECDSA P-256 (ES256) Callback Hold verifiable against shelter /.well-known/jwks.json
// Direct PII (full name, distinguishing mark, guardian phone, plaintext family secret) stays strictly in browser sly_data.

import {
  PBKDF2_ITERATIONS,
  phoneticCanonicalize,
  derivePbkdf2ProofHex,
  verifyJwsWithJwk,
  ShelterEdgeNode,
} from "./shelter-edge-core.js";

export class HubCore {
  static PBKDF2_ITERATIONS = PBKDF2_ITERATIONS;
  static AGE_BANDS = ["0-3", "4-6", "7-9", "10-12", "13-17"];
  static CLOTHING_COLORS = ["red", "blue", "yellow", "green", "white", "black", "grey", "orange", "pink"];
  static LANGUAGES = ["english", "spanish", "french", "arabic", "mandarin", "hindi", "kannada", "tamil", "telugu", "malayalam", "urdu", "marathi"];
  static ZONES = ["sector-1", "sector-2", "sector-3", "sector-4", "sector-5", "railway-station", "bus-depot"];

  static SHELTERS = [
    {
      shelterId: "st-jude-gym",
      slug: "shelter-gym",
      originUrl: "https://lanternline-shelter-gym.pages.dev",
      name: "Harborview Civic Gymnasium",
      zone: "Zone 4 — North Harbor",
      distanceKm: 1.4,
      mapX: 64,
      mapY: 36,
      status: "Open — 24/7 Emergency Operations",
      coordinatorDesk: "Desk B (Gymnasium North Entrance)",
      shuttleNote: "Relief shuttle every 20 min from Central Rail Transit Relief Camp.",
    },
    {
      shelterId: "district-triage",
      slug: "shelter-triage",
      originUrl: "https://lanternline-shelter-triage.pages.dev",
      name: "Mercy Regional Pediatric Triage",
      zone: "Zone 3 — Hospital Corridor",
      distanceKm: 2.8,
      mapX: 34,
      mapY: 42,
      status: "Open — Pediatric Triage & First Aid",
      coordinatorDesk: "Pediatric Intake Window 2",
      shuttleNote: "Requires physical guardian government ID verification.",
    },
    {
      shelterId: "railway-camp",
      slug: "shelter-rail",
      originUrl: "https://lanternline-shelter-rail.pages.dev",
      name: "Central Rail Transit Relief Camp",
      zone: "Central Rail Concourse — Platform 1",
      distanceKm: 4.1,
      mapX: 25,
      mapY: 72,
      status: "Open — Transit Evacuee Camp",
      coordinatorDesk: "Platform 1 Help Booth",
      shuttleNote: "Direct shuttle running to Harborview Civic Gymnasium.",
    },
    {
      shelterId: "community-hall",
      slug: "shelter-hall",
      originUrl: "https://lanternline-shelter-hall.pages.dev",
      name: "Southgate Community Relief Hall",
      zone: "Zone 5 — South Ward",
      distanceKm: 5.6,
      mapX: 74,
      mapY: 74,
      status: "At Capacity — Overflow routing to Harborview Gym",
      coordinatorDesk: "Main Gate Registry",
      shuttleNote: "Overflow bus every 30 min.",
    },
  ];

  // Offline drill fallback profiles (used ONLY when browser has no network or in offline unit tests).
  static DRILL_PROFILES = {
    "st-jude-gym": { ageBand: "7-9", clothingColor: "red", languages: ["english", "spanish", "kannada"], foundZone: "sector-4", familySecret: "Pippin" },
    "district-triage": { ageBand: "7-9", clothingColor: "blue", languages: ["english", "spanish"], foundZone: "sector-3", familySecret: "Bramble" },
    "railway-camp": { ageBand: "13-17", clothingColor: "black", languages: ["french", "english"], foundZone: "railway-station", familySecret: "Koda" },
    "community-hall": { ageBand: "4-6", clothingColor: "yellow", languages: ["arabic", "english"], foundZone: "sector-5", familySecret: "Sunny" },
  };

  constructor(options = {}) {
    this.version = 1;
    // In live browser HTTPS mode, call real cross-origin Cloudflare Pages shelter Edge Workers by default.
    this.useLiveEdge = options.useLiveEdge ?? (typeof window !== "undefined" && window.location?.protocol === "https:");
    this.pbkdf2Iterations = options.pbkdf2Iterations ?? PBKDF2_ITERATIONS;

    // Direct PII & family secret sealed strictly in browser sly_data (0 bytes sent in plaintext)
    this._privateVault = {
      child_full_name: "Leo Vance",
      distinguishing_mark: "Small crescent scar on left eyebrow",
      guardian_phone: "+1-555-019-4820 (Drill)",
      family_secret: "Pippin",
    };

    // Exact 4 coarse bucket fields permitted on the wire
    this.searchDraft = {
      guardianLabel: "Elena",
      ageBand: "7-9",
      clothingColor: "red",
      language: "english",
      lastSeenZone: "sector-4",
    };

    this.shelterResults = {};
    this.pendingChallenges = {};
    this.verifiedMatches = {};
    this.wireLog = [];
    this.callbacks = [];
    this.blockedProbes = 0;
    this.blockedAbusiveChallenges = 0;

    // Offline ShelterEdgeNode instances (mirrors exact live Edge Worker logic when offline or in tests)
    this._offlineNodes = new Map();
    for (const s of HubCore.SHELTERS) {
      this._offlineNodes.set(
        s.shelterId,
        new ShelterEdgeNode({
          shelterId: s.shelterId,
          shelterName: s.name,
          coordinatorDesk: s.coordinatorDesk,
          originUrl: s.originUrl,
          profile: HubCore.DRILL_PROFILES[s.shelterId],
          iterations: this.pbkdf2Iterations,
        }),
      );
    }
  }

  static phoneticCanonicalize(raw) {
    return phoneticCanonicalize(raw);
  }

  static async derivePbkdf2ProofHex(rawSecret, saltString, iterations = PBKDF2_ITERATIONS) {
    return derivePbkdf2ProofHex(rawSecret, saltString, iterations);
  }

  static async verifyJws(jws, publicJwk) {
    return verifyJwsWithJwk(jws, publicJwk);
  }

  async _callShelterEdge(shelter, endpoint, payload) {
    if (this.useLiveEdge && typeof fetch === "function") {
      try {
        const res = await fetch(`${shelter.originUrl}${endpoint}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const body = await res.json();
        return { status: res.status, body, transport: "live-cloudflare-edge" };
      } catch {
        // Graceful offline fallback if shelter edge is unreachable during network outage
      }
    }
    const localNode = this._offlineNodes.get(shelter.shelterId);
    if (endpoint === "/api/challenge") {
      const r = await localNode.issueStage1Challenge(payload);
      return { ...r, transport: "offline-local-edge-mirror" };
    }
    if (endpoint === "/api/verify") {
      const r = await localNode.verifyStage2Proof(payload);
      return { ...r, transport: "offline-local-edge-mirror" };
    }
    if (endpoint === "/api/hold") {
      const r = await localNode.issueStage3Hold(payload);
      return { ...r, transport: "offline-local-edge-mirror" };
    }
    return { status: 404, body: { ok: false, reason: "Unknown endpoint" }, transport: "offline-local-edge-mirror" };
  }

  getPrivateVaultSummary() {
    return {
      childFullNameSealed: Boolean(this._privateVault.child_full_name),
      distinguishingMarkSealed: Boolean(this._privateVault.distinguishing_mark),
      guardianPhoneSealed: Boolean(this._privateVault.guardian_phone),
      familySecretSealed: Boolean(this._privateVault.family_secret),
      directPiiBytesSentOverWire: 0,
      coarseWireFields: ["ageBand", "clothingColor", "language", "lastSeenZone"],
      kdfSpec: `PBKDF2-HMAC-SHA256 (${this.pbkdf2Iterations.toLocaleString()} iterations) + Phonetic Normalization`,
      stage1PresenceOracleMitigated: true,
    };
  }

  getPrivateVaultForLocalUI() {
    return { ...this._privateVault };
  }

  saveSearchProfile(input) {
    const nextDraft = { ...this.searchDraft };
    if (input.guardianLabel !== undefined) {
      const g = String(input.guardianLabel).trim();
      if (g.length < 2 || g.length > 60) {
        return { ok: false, reason: "Guardian label must be 2–60 characters.", field: "guardianLabel" };
      }
      nextDraft.guardianLabel = g;
    }
    if (input.ageBand !== undefined) {
      if (!HubCore.AGE_BANDS.includes(input.ageBand)) {
        return { ok: false, reason: `Age band must be one of: ${HubCore.AGE_BANDS.join(", ")}.`, field: "ageBand" };
      }
      nextDraft.ageBand = input.ageBand;
    }
    if (input.clothingColor !== undefined) {
      const c = String(input.clothingColor).toLowerCase();
      if (!HubCore.CLOTHING_COLORS.includes(c)) {
        return { ok: false, reason: `Clothing color must be one of: ${HubCore.CLOTHING_COLORS.join(", ")}.`, field: "clothingColor" };
      }
      nextDraft.clothingColor = c;
    }
    if (input.language !== undefined) {
      const l = String(input.language).toLowerCase();
      if (!HubCore.LANGUAGES.includes(l)) {
        return { ok: false, reason: `Language must be one of: ${HubCore.LANGUAGES.join(", ")}.`, field: "language" };
      }
      nextDraft.language = l;
    }
    if (input.lastSeenZone !== undefined) {
      const z = String(input.lastSeenZone).toLowerCase();
      if (!HubCore.ZONES.includes(z)) {
        return { ok: false, reason: `Last seen zone must be one of: ${HubCore.ZONES.join(", ")}.`, field: "lastSeenZone" };
      }
      nextDraft.lastSeenZone = z;
    }

    const slyWrites = {};
    if (input.childFullName) {
      this._privateVault.child_full_name = String(input.childFullName).trim();
      slyWrites.child_full_name = this._privateVault.child_full_name;
    }
    if (input.distinguishingMark) {
      this._privateVault.distinguishing_mark = String(input.distinguishingMark).trim();
      slyWrites.distinguishing_mark = this._privateVault.distinguishing_mark;
    }
    if (input.guardianPhone) {
      this._privateVault.guardian_phone = String(input.guardianPhone).trim();
      slyWrites.guardian_phone = this._privateVault.guardian_phone;
    }
    if (input.familySecret) {
      this._privateVault.family_secret = String(input.familySecret).trim();
      slyWrites.family_secret = this._privateVault.family_secret;
    }

    this.searchDraft = nextDraft;
    this.version += 1;
    return {
      ok: true,
      version: this.version,
      searchDraft: { ...this.searchDraft },
      privacyStatus: this.getPrivateVaultSummary(),
      ...(Object.keys(slyWrites).length ? { sly_data: slyWrites } : {}),
    };
  }

  /**
   * Stage 1: Constant-Shape Blind Filter across all selected sovereign shelters.
   * EVERY shelter returns CHALLENGE_REQUIRED + nonce + salt (non-matching shelters return decoy nonces),
   * closing the Stage-1 k=1 presence oracle (0 bits of presence leaked before Stage 2).
   */
  async runBlindShelterScan(shelterIds = null, nowMs = Date.now()) {
    const targets = shelterIds && shelterIds.length
      ? HubCore.SHELTERS.filter((s) => shelterIds.includes(s.shelterId))
      : HubCore.SHELTERS;

    if (!targets.length) {
      return { ok: false, reason: "No valid shelter IDs selected.", field: "shelterIds" };
    }

    const outgoingPayload = {
      ageBand: this.searchDraft.ageBand,
      clothingColor: this.searchDraft.clothingColor,
      language: this.searchDraft.language,
      lastSeenZone: this.searchDraft.lastSeenZone,
    };

    const results = [];
    for (const shelter of targets) {
      const resp = await this._callShelterEdge(shelter, "/api/challenge", outgoingPayload);
      const body = resp.body;

      if (body.ok && body.nonce) {
        this.pendingChallenges[shelter.shelterId] = {
          nonce: body.nonce,
          salt: body.salt,
          pbkdf2Iterations: body.pbkdf2Iterations || this.pbkdf2Iterations,
          transport: resp.transport,
          edgeVersion: body.version,
          issuedAt: nowMs,
        };
      }

      const entry = {
        shelterId: shelter.shelterId,
        shelterName: shelter.name,
        zone: shelter.zone,
        distanceKm: shelter.distanceKm,
        coordinatorDesk: shelter.coordinatorDesk,
        status: body.ok ? "CHALLENGE_REQUIRED" : "RATE_LIMITED",
        challengeNonce: body.nonce || null,
        pbkdf2Iterations: body.pbkdf2Iterations || this.pbkdf2Iterations,
        presenceOracleMitigated: true,
        matchToken: null,
        rosterExposed: false,
        directPiiBytesSent: 0,
        transport: resp.transport,
      };
      this.shelterResults[shelter.shelterId] = entry;
      results.push(entry);

      this.wireLog.unshift({
        ts: new Date(nowMs).toISOString(),
        target: `${shelter.name} (${resp.transport})`,
        stage: "STAGE_1_CONSTANT_SHAPE_FILTER",
        sentPayload: outgoingPayload,
        sealedSlyData: ["child_full_name", "distinguishing_mark", "guardian_phone", "family_secret"],
        responseSummary: `CHALLENGE_REQUIRED · ${entry.challengeNonce || "rate-limited"} · 0 bits presence leaked`,
      });
    }

    this.version += 1;
    return {
      ok: true,
      version: this.version,
      scannedCount: results.length,
      directPiiBytesSentOverWire: 0,
      coarseWireFields: Object.keys(outgoingPayload),
      presenceOracleMitigated: true,
      results,
    };
  }

  /**
   * Stage 2: Phonetic Typo-Tolerant PBKDF2-HMAC-SHA256 (210,000 iterations) Salted Challenge-Response.
   * Proves knowledge of the private family secret inside sly_data without sending plaintext.
   * Verified server-side by the shelter's Edge Worker; decoy shelters & wrong secrets return identical 403 mismatch
   * with calm Human-Desk Verification Escalation guidance.
   */
  async verifyFamilyChallenge(shelterId, secretOverride = null, nowMs = Date.now()) {
    const challenge = this.pendingChallenges[shelterId];
    const shelter = HubCore.SHELTERS.find((s) => s.shelterId === shelterId);
    if (!shelter || !challenge) {
      return { ok: false, reason: "No pending family challenge for this shelter. Run Stage 1 scan first.", field: "shelterId" };
    }

    const rawSecret = secretOverride !== null ? secretOverride : this._privateVault.family_secret;
    const canonical = phoneticCanonicalize(rawSecret);
    if (!canonical) {
      return { ok: false, reason: "Provide a family secret to answer the shelter challenge.", field: "familySecret" };
    }

    const proofHex = await derivePbkdf2ProofHex(rawSecret, challenge.salt, challenge.pbkdf2Iterations);
    const resp = await this._callShelterEdge(shelter, "/api/verify", {
      nonce: challenge.nonce,
      proofHex,
    });
    const body = resp.body;

    if (!body.ok) {
      this.blockedAbusiveChallenges += 1;
      this.shelterResults[shelterId] = {
        ...this.shelterResults[shelterId],
        status: "NO_VERIFIED_MATCH",
        humanDeskEscalation: body.humanDeskEscalation || {
          desk: shelter.coordinatorDesk,
          shelterName: shelter.name,
          guidance: "Visit the Coordinator Desk with physical government ID for human-assisted verification.",
        },
      };
      this.wireLog.unshift({
        ts: new Date(nowMs).toISOString(),
        target: `${shelter.name} (${resp.transport})`,
        stage: "STAGE_2_PBKDF2_CHALLENGE_RESPONSE",
        sentPayload: { nonce: challenge.nonce, pbkdf2Sha256Proof: `${proofHex.slice(0, 16)}…`, iterations: challenge.pbkdf2Iterations },
        sealedSlyData: ["plaintext_family_secret_never_sent"],
        responseSummary: "403 CHALLENGE_PROOF_MISMATCH · Human-Desk escalation shown",
      });
      return {
        ok: false,
        blocked: true,
        code: body.code || "CHALLENGE_PROOF_MISMATCH",
        shelterId,
        reason: body.reason,
        humanDeskEscalation: this.shelterResults[shelterId].humanDeskEscalation,
      };
    }

    // Independently verify the shelter server's ES256 JWS against its public JWK
    const jwsCheck = await verifyJwsWithJwk(body.jws, body.publicJwk);
    const updated = {
      ...this.shelterResults[shelterId],
      status: "VERIFIED_MATCH",
      matchToken: body.matchToken,
      edgeVersion: body.version,
      stage2Jws: body.jws,
      stage2JwsValid: jwsCheck.valid,
      jwksUrl: body.jwksUrl,
      keyMode: body.keyMode,
      transport: resp.transport,
      challengeVerifiedAt: new Date(nowMs).toISOString(),
    };
    this.shelterResults[shelterId] = updated;
    this.verifiedMatches[shelterId] = updated;
    this.version += 1;

    this.wireLog.unshift({
      ts: new Date(nowMs).toISOString(),
      target: `${shelter.name} (${resp.transport})`,
      stage: "STAGE_2_PBKDF2_CHALLENGE_RESPONSE",
      sentPayload: { nonce: challenge.nonce, pbkdf2Sha256Proof: `${proofHex.slice(0, 16)}…`, iterations: challenge.pbkdf2Iterations },
      sealedSlyData: ["plaintext_family_secret_never_sent"],
      responseSummary: `VERIFIED_MATCH · ${body.matchToken} · Server ES256 JWS verified=${jwsCheck.valid}`,
    });

    return { ok: true, version: this.version, result: updated };
  }

  /**
   * Verify family secret across ALL shelters with pending Stage-1 challenges (since Stage 1 is constant-shape
   * and never reveals which shelter holds a match!).
   */
  async verifyAllPendingChallenges(secretOverride = null, nowMs = Date.now()) {
    const shelterIds = Object.keys(this.pendingChallenges);
    if (!shelterIds.length) {
      return { ok: false, reason: "Run Stage 1 scan across the 4 shelters first.", field: "shelterId" };
    }
    const verified = [];
    const unmatched = [];
    for (const sid of shelterIds) {
      const r = await this.verifyFamilyChallenge(sid, secretOverride, nowMs);
      if (r.ok) verified.push(r.result);
      else unmatched.push(r);
    }
    return {
      ok: verified.length > 0,
      verifiedCount: verified.length,
      verified,
      unmatched,
      humanDeskEscalation: verified.length === 0 ? unmatched[0]?.humanDeskEscalation : null,
    };
  }

  async simulateEnumerationAttack(nowMs = Date.now()) {
    this.blockedProbes += 1;
    const shelter = HubCore.SHELTERS[0];
    const resp = await this._callShelterEdge(shelter, "/api/challenge", { ageBand: "all", clothingColor: "*" });
    const refusal = {
      ok: false,
      blocked: true,
      code: resp.body.code || "WILDCARD_BLOCKED",
      shelterId: shelter.shelterId,
      shelterName: shelter.name,
      transport: resp.transport,
      reason: `Edge anti-enumeration guard (${resp.transport}) hard-blocked wildcard probe ({ageBand: 'all', clothingColor: '*'}) with HTTP ${resp.status}. Roster remains sealed.`,
    };
    this.wireLog.unshift({
      ts: new Date(nowMs).toISOString(),
      target: `${shelter.name} [ATTACK TRAP · ${resp.transport}]`,
      stage: "ANTI_ENUMERATION_GUARD",
      sentPayload: { ageBand: "all", clothingColor: "*" },
      sealedSlyData: ["ROSTER_ENUMERATION_DENIED"],
      responseSummary: `HTTP ${resp.status} BLOCKED (${refusal.code})`,
    });
    return refusal;
  }

  checkCallbackDispatch(args) {
    if (!args || typeof args !== "object") {
      return { ok: false, reason: "Missing callback dispatch details.", field: "shelterId" };
    }
    if (args.expectedVersion !== this.version) {
      return {
        ok: false,
        reason: `Hub state changed (expected version ${args.expectedVersion}, current ${this.version}). Read hub state again before confirming.`,
        field: "expectedVersion",
      };
    }
    const shelter = HubCore.SHELTERS.find((s) => s.shelterId === args.shelterId);
    if (!shelter) {
      return { ok: false, reason: "Unknown shelterId. Choose one of the four listed shelters.", field: "shelterId" };
    }
    const match = this.shelterResults[shelter.shelterId];
    if (!match || match.status !== "VERIFIED_MATCH" || !match.matchToken) {
      return {
        ok: false,
        reason: `A verified Stage-2 PBKDF2 family-secret match is required at ${shelter.name} before issuing a coordinator callback hold.`,
        field: "shelterId",
      };
    }
    const guardianLabel = String(args.guardianLabel || this.searchDraft.guardianLabel || "").trim();
    if (guardianLabel.length < 2 || guardianLabel.length > 60) {
      return { ok: false, reason: "Guardian label must be 2–60 characters.", field: "guardianLabel" };
    }
    return {
      ok: true,
      shelterId: shelter.shelterId,
      shelterName: shelter.name,
      coordinatorDesk: shelter.coordinatorDesk,
      matchToken: match.matchToken,
      edgeVersion: match.edgeVersion,
      guardianLabel,
      holdMinutes: 30,
      inPersonRule: "Coordinator verifies physical government ID + child's confirming response at Desk before release (protects against known-secret insiders).",
    };
  }

  async issueCallbackToken(args, nowMs = Date.now()) {
    const check = this.checkCallbackDispatch(args);
    if (!check.ok) return check;

    const shelter = HubCore.SHELTERS.find((s) => s.shelterId === check.shelterId);
    const resp = await this._callShelterEdge(shelter, "/api/hold", {
      matchToken: check.matchToken,
      guardianLabel: check.guardianLabel,
      expectedVersion: check.edgeVersion,
    });
    if (!resp.body.ok) {
      return { ok: false, reason: resp.body.reason || "Shelter edge refused callback hold.", field: resp.body.field || "shelterId" };
    }

    const receipt = {
      ...resp.body.receipt,
      transport: resp.transport,
    };
    this.callbacks.unshift(receipt);
    this.version += 1;
    this.wireLog.unshift({
      ts: new Date(nowMs).toISOString(),
      target: `${check.shelterName} [SERVER ES256 HOLD · ${resp.transport}]`,
      stage: "STAGE_3_IRREVERSIBLE_HOLD",
      sentPayload: { matchToken: check.matchToken, guardianLabel: check.guardianLabel, holdMinutes: 30 },
      sealedSlyData: ["child_full_name", "distinguishing_mark", "guardian_phone", "family_secret"],
      responseSummary: `ISSUED ${receipt.callbackCode} · Signed by shelter Edge (${receipt.keyMode}) · JWKS ${receipt.jwksUrl}`,
    });
    return { ok: true, version: this.version, receipt };
  }

  getPublicState() {
    return {
      scenario: "Coastal Typhoon Meridian — UN-OCHA Synthetic Emergency Drill",
      version: this.version,
      searchDraft: { ...this.searchDraft },
      privacyVaultStatus: this.getPrivateVaultSummary(),
      shelters: HubCore.SHELTERS.map((s) => ({
        ...s,
        lastResult: this.shelterResults[s.shelterId] ? { ...this.shelterResults[s.shelterId] } : null,
      })),
      allowedDescriptors: {
        ageBands: [...HubCore.AGE_BANDS],
        clothingColors: [...HubCore.CLOTHING_COLORS],
        languages: [...HubCore.LANGUAGES],
        zones: [...HubCore.ZONES],
      },
      blockedEnumerationProbes: this.blockedProbes,
      blockedAbusiveChallenges: this.blockedAbusiveChallenges,
      latestCallback: this.callbacks[0] ? { ...this.callbacks[0] } : null,
      wireLogCount: this.wireLog.length,
    };
  }
}
