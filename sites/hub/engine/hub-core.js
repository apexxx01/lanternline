// LanternLine Hub — Deterministic browser-local coordination core.
// Enforces strict sly_data separation: private family PII never leaves this module
// or enters any remote shelter query or LLM tool output.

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

  // Local synthetic drill fingerprints used strictly in zero-key offline drill mode.
  // Live multi-origin deployments query each sovereign shelter's Action Bridge.
  static DRILL_PROFILES = {
    "st-jude-gym": { ageBand: "7-9", clothingColor: "red", languages: ["kannada", "english"], foundZone: "sector-4", firstInitial: "a" },
    "district-triage": { ageBand: "7-9", clothingColor: "blue", languages: ["kannada"], foundZone: "sector-3", firstInitial: "r" },
    "railway-camp": { ageBand: "13-17", clothingColor: "black", languages: ["hindi"], foundZone: "railway-station", firstInitial: "s" },
    "community-hall": { ageBand: "4-6", clothingColor: "yellow", languages: ["tamil"], foundZone: "sector-5", firstInitial: "k" },
  };

  constructor() {
    this.version = 1;
    // Sealed local-only sly_data fields — never returned by getPublicState()
    this._privateVault = {
      child_full_name: "Aarav Kulkarni",
      distinguishing_mark: "Small crescent scar on left eyebrow",
      guardian_phone: "+91-98450-00192 (Drill)",
    };
    // Coarse non-identifying descriptors safe for blind shelter queries
    this.searchDraft = {
      guardianLabel: "Meera",
      ageBand: "7-9",
      clothingColor: "red",
      language: "kannada",
      lastSeenZone: "sector-4",
      firstInitial: "A",
    };
    this.shelterResults = {};
    this.wireLog = [];
    this.callbacks = [];
    this.blockedProbes = 0;
  }

  static async digestHex(payload) {
    const text = typeof payload === "string" ? payload : JSON.stringify(payload);
    if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
      const bytes = new TextEncoder().encode(text);
      const buf = await crypto.subtle.digest("SHA-256", bytes);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }

  getPrivateVaultSummary() {
    return {
      childFullNameSealed: Boolean(this._privateVault.child_full_name),
      distinguishingMarkSealed: Boolean(this._privateVault.distinguishing_mark),
      guardianPhoneSealed: Boolean(this._privateVault.guardian_phone),
      piiBytesSentOverWire: 0,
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
    if (input.firstInitial !== undefined) {
      nextDraft.firstInitial = String(input.firstInitial).trim().slice(0, 1).toUpperCase();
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
      firstInitial: this.searchDraft.firstInitial,
    };

    const results = [];
    for (const shelter of targets) {
      const ref = HubCore.DRILL_PROFILES[shelter.shelterId];
      let score = 0;
      let matchedCount = 0;
      if (ref.ageBand === outgoingPayload.ageBand) { score += 35; matchedCount += 1; }
      if (ref.clothingColor === outgoingPayload.clothingColor) { score += 30; matchedCount += 1; }
      if (ref.languages.includes(outgoingPayload.language)) { score += 20; matchedCount += 1; }
      if (ref.foundZone === outgoingPayload.lastSeenZone) { score += 15; matchedCount += 1; }
      if (outgoingPayload.firstInitial && ref.firstInitial === outgoingPayload.firstInitial.toLowerCase()) {
        score += 10;
        matchedCount += 1;
      }

      const tier = score >= 85 ? 3 : score >= 60 ? 2 : score >= 35 ? 1 : 0;
      const digest = await HubCore.digestHex({ shelterId: shelter.shelterId, tier, outgoingPayload, ts: nowMs });
      const matchToken = tier >= 2 ? `LL-${shelter.shelterId.toUpperCase()}-${digest.slice(0, 8).toUpperCase()}` : null;

      const entry = {
        shelterId: shelter.shelterId,
        shelterName: shelter.name,
        zone: shelter.zone,
        distanceKm: shelter.distanceKm,
        coordinatorDesk: shelter.coordinatorDesk,
        matchTier: tier,
        matchedAttributesCount: matchedCount,
        matchToken,
        rosterExposed: false,
        piiBytesSent: 0,
        attestationHash: digest.slice(0, 20),
        mode: "zero-key-drill",
      };
      this.shelterResults[shelter.shelterId] = entry;
      results.push(entry);

      this.wireLog.unshift({
        ts: new Date(nowMs).toISOString(),
        target: shelter.name,
        sentPayload: outgoingPayload,
        blockedPiiFields: ["child_full_name", "distinguishing_mark", "guardian_phone"],
        responseSummary: `Tier ${tier} · rosterExposed=false · sha256:${digest.slice(0, 12)}`,
      });
    }

    this.version += 1;
    return {
      ok: true,
      version: this.version,
      scannedCount: results.length,
      piiBytesSentOverWire: 0,
      results,
    };
  }

  async simulateEnumerationAttack(nowMs = Date.now()) {
    this.blockedProbes += 1;
    const digest = await HubCore.digestHex({ attack: "wildcard_roster_probe", ts: nowMs });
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
      sentPayload: { ageBand: "all", clothingColor: "*" },
      blockedPiiFields: ["ROSTER_ENUMERATION_DENIED"],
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
    if (!match || match.matchTier < 2 || !match.matchToken) {
      return {
        ok: false,
        reason: `No Tier-2 or Tier-3 match token exists yet for ${shelter.name}. Run a blind shelter scan first.`,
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
      matchTier: match.matchTier,
      guardianLabel,
      holdMinutes: 30,
    };
  }

  async issueCallbackToken(args, nowMs = Date.now()) {
    const check = this.checkCallbackDispatch(args);
    if (!check.ok) return check;

    const digest = await HubCore.digestHex({ ...check, ts: nowMs });
    const receipt = {
      callbackCode: `CB-${digest.slice(0, 8).toUpperCase()}`,
      shelterId: check.shelterId,
      shelterName: check.shelterName,
      coordinatorDesk: check.coordinatorDesk,
      matchToken: check.matchToken,
      matchTier: check.matchTier,
      guardianLabel: check.guardianLabel,
      expiresAt: new Date(nowMs + 30 * 60_000).toISOString(),
      sha256Receipt: digest,
      status: "confirmed-30min-callback-hold",
      piiExposedToShelter: false,
    };
    this.callbacks.unshift(receipt);
    this.version += 1;
    this.wireLog.unshift({
      ts: new Date(nowMs).toISOString(),
      target: `${check.shelterName} [CONFIRMED CALLBACK]`,
      sentPayload: { matchToken: check.matchToken, guardianLabel: check.guardianLabel, holdMinutes: 30 },
      blockedPiiFields: ["child_full_name", "distinguishing_mark"],
      responseSummary: `ISSUED ${receipt.callbackCode} · sha256:${digest.slice(0, 12)}`,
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
      latestCallback: this.callbacks[0] ? { ...this.callbacks[0] } : null,
      wireLogCount: this.wireLog.length,
    };
  }
}
