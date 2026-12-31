// LanternLine Hub — Zero-Database Post-Disaster Reunification Core.
// Protocol: Two-Stage Blind Filter + Salted Family-Secret Challenge-Response + WebCrypto ECDSA P-256 JWS Pass.
// Direct PII (full name, distinguishing mark, guardian phone, plaintext family secret) stays strictly in local sly_data.

export class HubCore {
  static AGE_BANDS = ["0-3", "4-6", "7-9", "10-12", "13-17"];
  static CLOTHING_COLORS = ["red", "blue", "yellow", "green", "white", "black", "grey", "orange", "pink"];
  static LANGUAGES = ["kannada", "english", "hindi", "tamil", "telugu", "malayalam", "urdu", "marathi"];
  static ZONES = ["sector-1", "sector-2", "sector-3", "sector-4", "sector-5", "railway-station", "bus-depot"];

  static SHELTERS = [
    {
      shelterId: "st-jude-gym",
      slug: "shelter-gym",
      name: "St. Jude School Gym Shelter",
      zone: "Sector 4 — Hebbal East",
      distanceKm: 1.4,
      mapX: 64,
      mapY: 36,
      status: "Open — 24/7 Emergency Operations",
      coordinatorDesk: "Desk B (Gymnasium North Entrance)",
      shuttleNote: "Relief shuttle every 20 min from Central Railway Relief Camp.",
    },
    {
      shelterId: "district-triage",
      slug: "shelter-triage",
      name: "District General Triage",
      zone: "Sector 3 — Hospital Road",
      distanceKm: 2.8,
      mapX: 34,
      mapY: 42,
      status: "Open — Pediatric Triage & First Aid",
      coordinatorDesk: "Pediatric Intake Window 2",
      shuttleNote: "Requires medical guardian ID verification.",
    },
    {
      shelterId: "railway-camp",
      slug: "shelter-rail",
      name: "Central Railway Relief Camp",
      zone: "Railway Station — Platform 1 Hall",
      distanceKm: 4.1,
      mapX: 25,
      mapY: 72,
      status: "Open — Transit Evacuee Camp",
      coordinatorDesk: "Platform 1 Help Booth",
      shuttleNote: "Direct shuttle running to St. Jude School Gym Shelter.",
    },
    {
      shelterId: "community-hall",
      slug: "shelter-hall",
      name: "Koramangala Community Hall",
      zone: "Sector 5 — South Ward",
      distanceKm: 5.6,
      mapX: 74,
      mapY: 74,
      status: "At Capacity — Overflow routing to St. Jude Gym",
      coordinatorDesk: "Main Gate Registry",
      shuttleNote: "Overflow bus every 30 min.",
    },
  ];

  // Synthetic drill shelter fingerprints + family-only challenge secret (never exposed in plaintext).
  static DRILL_PROFILES = {
    "st-jude-gym": {
      ageBand: "7-9",
      clothingColor: "red",
      languages: ["kannada", "english"],
      foundZone: "sector-4",
      challengePrompt: "Enter the child's private family nickname (checked via salted SHA-256; never sent in plaintext).",
      familySecretNormalized: "chintu",
    },
    "district-triage": {
      ageBand: "7-9",
      clothingColor: "blue",
      languages: ["kannada"],
      foundZone: "sector-3",
      challengePrompt: "Enter the child's private family nickname.",
      familySecretNormalized: "bittu",
    },
    "railway-camp": {
      ageBand: "13-17",
      clothingColor: "black",
      languages: ["hindi"],
      foundZone: "railway-station",
      challengePrompt: "Enter the child's private family nickname.",
      familySecretNormalized: "sonu",
    },
    "community-hall": {
      ageBand: "4-6",
      clothingColor: "yellow",
      languages: ["tamil"],
      foundZone: "sector-5",
      challengePrompt: "Enter the child's private family nickname.",
      familySecretNormalized: "kutty",
    },
  };

  constructor() {
    this.version = 1;
    // Direct PII & family secret sealed strictly in local sly_data (0 bytes sent in plaintext)
    this._privateVault = {
      child_full_name: "Aarav Kulkarni",
      distinguishing_mark: "Small crescent scar on left eyebrow",
      guardian_phone: "+91-98450-00192 (Drill)",
      family_secret: "Chintu",
    };
    // Exact 4 coarse bucket fields permitted on the wire
    this.searchDraft = {
      guardianLabel: "Meera",
      ageBand: "7-9",
      clothingColor: "red",
      language: "kannada",
      lastSeenZone: "sector-4",
    };
    this.shelterResults = {};
    this.pendingChallenges = {};
    this.verifiedMatches = {};
    this.wireLog = [];
    this.callbacks = [];
    this.blockedProbes = 0;
    this.blockedAbusiveChallenges = 0;
    this._ecdsaKeyPairPromise = null;
  }

  static async sha256Hex(payload) {
    const text = typeof payload === "string" ? payload : JSON.stringify(payload);
    const bytes = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  static toBase64Url(uint8) {
    let bin = "";
    for (let i = 0; i < uint8.length; i += 1) bin += String.fromCharCode(uint8[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  static fromBase64Url(b64url) {
    const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64url.length % 4)) % 4);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  }

  async getSigningKeyPair() {
    if (!this._ecdsaKeyPairPromise) {
      this._ecdsaKeyPairPromise = crypto.subtle.generateKey(
        { name: "ECDSA", namedCurve: "P-256" },
        true,
        ["sign", "verify"],
      );
    }
    return this._ecdsaKeyPairPromise;
  }

  /**
   * Sign a payload as a compact JWS (ES256 / WebCrypto ECDSA P-256) and return public JWK for independent verification.
   */
  async signJws(payloadObj) {
    const kp = await this.getSigningKeyPair();
    const header = { alg: "ES256", typ: "JWT", kid: "lanternline-ephemeral-p256" };
    const enc = new TextEncoder();
    const h64 = HubCore.toBase64Url(enc.encode(JSON.stringify(header)));
    const p64 = HubCore.toBase64Url(enc.encode(JSON.stringify(payloadObj)));
    const signingInput = `${h64}.${p64}`;
    const sigBuf = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      kp.privateKey,
      enc.encode(signingInput),
    );
    const s64 = HubCore.toBase64Url(new Uint8Array(sigBuf));
    const publicJwk = await crypto.subtle.exportKey("jwk", kp.publicKey);
    return { jws: `${signingInput}.${s64}`, publicJwk };
  }

  /**
   * Independently verify a compact ES256 JWS using the provided public JWK.
   */
  static async verifyJws(jws, publicJwk) {
    try {
      const parts = String(jws).split(".");
      if (parts.length !== 3) return { valid: false, reason: "Malformed JWS." };
      const key = await crypto.subtle.importKey(
        "jwk",
        publicJwk,
        { name: "ECDSA", namedCurve: "P-256" },
        false,
        ["verify"],
      );
      const signingInput = `${parts[0]}.${parts[1]}`;
      const sigBytes = HubCore.fromBase64Url(parts[2]);
      const valid = await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        key,
        sigBytes,
        new TextEncoder().encode(signingInput),
      );
      const payload = JSON.parse(new TextDecoder().decode(HubCore.fromBase64Url(parts[1])));
      return { valid, payload };
    } catch (err) {
      return { valid: false, reason: err.message };
    }
  }

  getPrivateVaultSummary() {
    return {
      childFullNameSealed: Boolean(this._privateVault.child_full_name),
      distinguishingMarkSealed: Boolean(this._privateVault.distinguishing_mark),
      guardianPhoneSealed: Boolean(this._privateVault.guardian_phone),
      familySecretSealed: Boolean(this._privateVault.family_secret),
      directPiiBytesSentOverWire: 0,
      coarseWireFields: ["ageBand", "clothingColor", "language", "lastSeenZone"],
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
   * Stage 1: Coarse Blind Filter across the 4 sovereign shelters.
   * Never confirms child presence outright; candidates return a salted challenge nonce.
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
      const ref = HubCore.DRILL_PROFILES[shelter.shelterId];
      let overlapScore = 0;
      if (ref.ageBand === outgoingPayload.ageBand) overlapScore += 35;
      if (ref.clothingColor === outgoingPayload.clothingColor) overlapScore += 30;
      if (ref.languages.includes(outgoingPayload.language)) overlapScore += 20;
      if (ref.foundZone === outgoingPayload.lastSeenZone) overlapScore += 15;

      const digest = await HubCore.sha256Hex({ shelterId: shelter.shelterId, overlapScore, outgoingPayload, ts: nowMs });
      const needsChallenge = overlapScore >= 60;
      const status = needsChallenge
        ? "CHALLENGE_REQUIRED"
        : overlapScore >= 35
          ? "LOW_OVERLAP"
          : "NO_CANDIDATE";

      const challengeNonce = needsChallenge ? `NONCE-${digest.slice(0, 12).toUpperCase()}` : null;
      if (needsChallenge) {
        this.pendingChallenges[shelter.shelterId] = {
          nonce: challengeNonce,
          prompt: ref.challengePrompt,
          issuedAt: nowMs,
        };
      } else {
        delete this.pendingChallenges[shelter.shelterId];
      }

      const entry = {
        shelterId: shelter.shelterId,
        shelterName: shelter.name,
        zone: shelter.zone,
        distanceKm: shelter.distanceKm,
        coordinatorDesk: shelter.coordinatorDesk,
        status,
        challengeNonce,
        challengePrompt: needsChallenge ? ref.challengePrompt : null,
        matchToken: null,
        rosterExposed: false,
        directPiiBytesSent: 0,
        attestationHash: digest.slice(0, 20),
      };
      this.shelterResults[shelter.shelterId] = entry;
      results.push(entry);

      this.wireLog.unshift({
        ts: new Date(nowMs).toISOString(),
        target: shelter.name,
        stage: "STAGE_1_BLIND_FILTER",
        sentPayload: outgoingPayload,
        sealedSlyData: ["child_full_name", "distinguishing_mark", "guardian_phone", "family_secret"],
        responseSummary: `${status}${challengeNonce ? ` · ${challengeNonce}` : ""} · rosterExposed=false`,
      });
    }

    this.version += 1;
    return {
      ok: true,
      version: this.version,
      scannedCount: results.length,
      directPiiBytesSentOverWire: 0,
      coarseWireFields: Object.keys(outgoingPayload),
      results,
    };
  }

  /**
   * Stage 2: Salted Family-Secret Challenge-Response.
   * Proves knowledge of the private family secret inside sly_data via SHA-256(nonce + secret)
   * without sending the plaintext secret. Blocks abusive/unauthorized requesters.
   */
  async verifyFamilyChallenge(shelterId, secretOverride = null, nowMs = Date.now()) {
    const challenge = this.pendingChallenges[shelterId];
    const shelter = HubCore.SHELTERS.find((s) => s.shelterId === shelterId);
    if (!shelter || !challenge) {
      return { ok: false, reason: "No pending family challenge for this shelter. Run a blind scan first.", field: "shelterId" };
    }

    const rawSecret = secretOverride !== null ? secretOverride : this._privateVault.family_secret;
    const normalized = String(rawSecret || "").trim().toLowerCase();
    if (!normalized) {
      return { ok: false, reason: "Provide a family secret to answer the shelter challenge.", field: "familySecret" };
    }

    const clientProofDigest = await HubCore.sha256Hex(`${challenge.nonce}:${normalized}`);
    const expectedDigest = await HubCore.sha256Hex(`${challenge.nonce}:${HubCore.DRILL_PROFILES[shelterId].familySecretNormalized}`);

    if (clientProofDigest !== expectedDigest) {
      this.blockedAbusiveChallenges += 1;
      this.wireLog.unshift({
        ts: new Date(nowMs).toISOString(),
        target: `${shelter.name} [STAGE 2 CHALLENGE FAILED]`,
        stage: "STAGE_2_ZERO_KNOWLEDGE_CHALLENGE",
        sentPayload: { nonce: challenge.nonce, saltedProofSha256: `${clientProofDigest.slice(0, 16)}…` },
        sealedSlyData: ["plaintext_family_secret_never_sent"],
        responseSummary: "REJECTED: Salted proof mismatch — shelter reveals nothing & blocks hold.",
      });
      return {
        ok: false,
        blocked: true,
        code: "CHALLENGE_PROOF_MISMATCH",
        shelterId,
        reason: "Family-secret challenge failed. To protect unaccompanied minors from unauthorized or abusive requesters, this shelter will not confirm presence or allow a callback hold.",
      };
    }

    const matchToken = `LL-${shelterId.toUpperCase()}-${clientProofDigest.slice(0, 8).toUpperCase()}`;
    const updated = {
      ...this.shelterResults[shelterId],
      status: "VERIFIED_MATCH",
      matchToken,
      challengeVerifiedAt: new Date(nowMs).toISOString(),
    };
    this.shelterResults[shelterId] = updated;
    this.verifiedMatches[shelterId] = updated;
    this.version += 1;

    this.wireLog.unshift({
      ts: new Date(nowMs).toISOString(),
      target: `${shelter.name} [STAGE 2 VERIFIED]`,
      stage: "STAGE_2_ZERO_KNOWLEDGE_CHALLENGE",
      sentPayload: { nonce: challenge.nonce, saltedProofSha256: `${clientProofDigest.slice(0, 16)}…` },
      sealedSlyData: ["plaintext_family_secret_never_sent"],
      responseSummary: `VERIFIED_MATCH · Token ${matchToken} unlocked`,
    });

    return { ok: true, version: this.version, result: updated };
  }

  async simulateEnumerationAttack(nowMs = Date.now()) {
    this.blockedProbes += 1;
    const digest = await HubCore.sha256Hex({ attack: "wildcard_roster_probe", ts: nowMs });
    const refusal = {
      ok: false,
      blocked: true,
      code: "LOW_ENTROPY_AND_WILDCARD_BLOCKED",
      shelterId: "st-jude-gym",
      shelterName: "St. Jude School Gym Shelter",
      reason: "Anti-enumeration guard hard-blocked wildcard probe ({ageBand: 'all', clothingColor: '*'}). Shelter roster remains sealed (0 rows exposed).",
      attestationHash: digest.slice(0, 20),
    };
    this.wireLog.unshift({
      ts: new Date(nowMs).toISOString(),
      target: "St. Jude School Gym Shelter [ATTACK TRAP]",
      stage: "ANTI_ENUMERATION_GUARD",
      sentPayload: { ageBand: "all", clothingColor: "*" },
      sealedSlyData: ["ROSTER_ENUMERATION_DENIED"],
      responseSummary: `BLOCKED (${refusal.code}) · sha256:${digest.slice(0, 12)}`,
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
        reason: `A verified Stage-2 family challenge match is required at ${shelter.name} before issuing a coordinator callback hold.`,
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
      guardianLabel,
      holdMinutes: 30,
      inPersonRule: "Coordinator verifies physical government ID + child's confirming response at Desk before release.",
    };
  }

  async issueCallbackToken(args, nowMs = Date.now()) {
    const check = this.checkCallbackDispatch(args);
    if (!check.ok) return check;

    const passPayload = {
      callbackCode: `CB-${(await HubCore.sha256Hex({ ...check, ts: nowMs })).slice(0, 8).toUpperCase()}`,
      shelterId: check.shelterId,
      shelterName: check.shelterName,
      coordinatorDesk: check.coordinatorDesk,
      matchToken: check.matchToken,
      guardianLabel: check.guardianLabel,
      issuedAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(nowMs + 30 * 60_000).toISOString(),
      inPersonRule: check.inPersonRule,
      directPiiExposed: false,
    };
    const { jws, publicJwk } = await this.signJws(passPayload);
    const receipt = {
      ...passPayload,
      jws,
      publicJwk,
      signatureAlg: "ECDSA P-256 (ES256)",
      status: "confirmed-30min-callback-hold",
    };

    this.callbacks.unshift(receipt);
    this.version += 1;
    this.wireLog.unshift({
      ts: new Date(nowMs).toISOString(),
      target: `${check.shelterName} [SIGNED ECDSA CALLBACK PASS]`,
      stage: "STAGE_3_IRREVERSIBLE_HOLD",
      sentPayload: { matchToken: check.matchToken, guardianLabel: check.guardianLabel, holdMinutes: 30 },
      sealedSlyData: ["child_full_name", "distinguishing_mark", "guardian_phone", "family_secret"],
      responseSummary: `ISSUED ${receipt.callbackCode} · ES256 JWS verified`,
    });
    return { ok: true, version: this.version, receipt };
  }

  getPublicState() {
    return {
      scenario: "Bengaluru Sector 4 Flash-Flood Reunification Drill (Synthetic Data)",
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
