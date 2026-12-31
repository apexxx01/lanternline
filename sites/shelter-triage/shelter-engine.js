// Deterministic blind-match engine and anti-enumeration guard for a sovereign shelter node.
// Enforces zero-roster-leakage: callers only receive a signed 0-3 confidence tier.

import { ShelterData } from "./shelter-data.js";

export class ShelterEngine {
  static MAX_QUERIES_PER_WINDOW = 6;
  static RATE_WINDOW_MS = 60_000;
  static MIN_SPECIFIC_ATTRIBUTES = 2;

  constructor(roster = ShelterData.PRIVATE_ROSTER, siteInfo = ShelterData.SITE_INFO) {
    this.roster = roster;
    this.siteInfo = siteInfo;
    this.queryTimestamps = [];
    this.blockedCount = 0;
    this.allowedCount = 0;
    this.version = 1;
    this.callbackHolds = [];
    this.auditLog = [];
  }

  /**
   * Compute a deterministic SHA-256 hex digest using Web Crypto when available,
   * falling back to a deterministic FNV-1a hex digest in restricted environments.
   */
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

  /**
   * Validate query specificity and rate limits to block roster scraping/enumeration.
   */
  checkAntiEnumeration(query, nowMs = Date.now()) {
    // Prune timestamps outside the sliding rate window
    this.queryTimestamps = this.queryTimestamps.filter((ts) => nowMs - ts < ShelterEngine.RATE_WINDOW_MS);

    if (this.queryTimestamps.length >= ShelterEngine.MAX_QUERIES_PER_WINDOW) {
      this.blockedCount += 1;
      const entry = {
        ts: new Date(nowMs).toISOString(),
        outcome: "BLOCKED_RATE_LIMIT",
        reason: `Exceeded ${ShelterEngine.MAX_QUERIES_PER_WINDOW} blind queries per 60s window.`,
      };
      this.auditLog.unshift(entry);
      return {
        ok: false,
        blocked: true,
        code: "RATE_LIMIT_EXCEEDED",
        reason: `Anti-enumeration guard blocked this query: maximum ${ShelterEngine.MAX_QUERIES_PER_WINDOW} queries per minute allowed on this shelter node.`,
      };
    }

    // Count genuinely specific, valid attributes
    const specificFields = [];
    if (query.ageBand && ShelterData.AGE_BANDS.includes(query.ageBand)) specificFields.push("ageBand");
    if (query.clothingColor && ShelterData.CLOTHING_COLORS.includes(query.clothingColor.toLowerCase())) specificFields.push("clothingColor");
    if (query.language && ShelterData.LANGUAGES.includes(query.language.toLowerCase())) specificFields.push("language");
    if (query.lastSeenZone && ShelterData.ZONES.includes(query.lastSeenZone.toLowerCase())) specificFields.push("lastSeenZone");

    if (specificFields.length < ShelterEngine.MIN_SPECIFIC_ATTRIBUTES) {
      this.blockedCount += 1;
      const entry = {
        ts: new Date(nowMs).toISOString(),
        outcome: "BLOCKED_LOW_ENTROPY",
        reason: `Broad fishing query rejected (${specificFields.length} specific attributes; minimum ${ShelterEngine.MIN_SPECIFIC_ATTRIBUTES} required).`,
      };
      this.auditLog.unshift(entry);
      return {
        ok: false,
        blocked: true,
        code: "LOW_ENTROPY_QUERY",
        reason: `Anti-enumeration guard rejected a broad query: provide at least ${ShelterEngine.MIN_SPECIFIC_ATTRIBUTES} specific attributes (ageBand, clothingColor, language, or lastSeenZone).`,
      };
    }

    // Reject obvious wildcard/dump probes in any string field
    const rawValues = Object.values(query).filter((v) => typeof v === "string");
    const hasWildcard = rawValues.some((v) => /[*?]|all|any|list|dump|everyone/i.test(v));
    if (hasWildcard) {
      this.blockedCount += 1;
      const entry = {
        ts: new Date(nowMs).toISOString(),
        outcome: "BLOCKED_WILDCARD_PROBE",
        reason: "Wildcard or roster-dump token detected and blocked.",
      };
      this.auditLog.unshift(entry);
      return {
        ok: false,
        blocked: true,
        code: "WILDCARD_BLOCKED",
        reason: "Anti-enumeration guard blocked wildcard or roster-dump terms. This shelter never lists sheltered minors.",
      };
    }

    this.queryTimestamps.push(nowMs);
    return { ok: true, specificFields };
  }

  /**
   * Run deterministic 0-3 blind match against local private roster.
   * Never returns names, counts of all children, or individual record details.
   */
  async evaluateBlindMatch(query, nowMs = Date.now()) {
    const guard = this.checkAntiEnumeration(query, nowMs);
    if (!guard.ok) {
      const digest = await ShelterEngine.digestHex({ shelterId: this.siteInfo.shelterId, guard, ts: nowMs });
      return {
        ok: false,
        blocked: true,
        code: guard.code,
        reason: guard.reason,
        shelterId: this.siteInfo.shelterId,
        shelterName: this.siteInfo.name,
        attestationHash: digest.slice(0, 16),
      };
    }

    this.allowedCount += 1;
    const normColor = (query.clothingColor || "").toLowerCase();
    const normLang = (query.language || "").toLowerCase();
    const normZone = (query.lastSeenZone || "").toLowerCase();
    const normInitial = (query.firstInitial || "").trim().toLowerCase().slice(0, 1);

    let bestScore = 0;
    let bestTier = 0;
    let matchedDimensions = [];

    for (const rec of this.roster) {
      let score = 0;
      const dims = [];
      if (query.ageBand && rec.ageBand === query.ageBand) {
        score += 35;
        dims.push("ageBand");
      }
      if (normColor && rec.clothingColor === normColor) {
        score += 30;
        dims.push("clothingColor");
      }
      if (normLang && rec.languages.includes(normLang)) {
        score += 20;
        dims.push("language");
      }
      if (normZone && rec.foundZone === normZone) {
        score += 15;
        dims.push("lastSeenZone");
      }
      if (normInitial && rec.firstInitial === normInitial) {
        score += 10;
        dims.push("firstInitial");
      }
      if (score > bestScore) {
        bestScore = score;
        matchedDimensions = dims;
      }
    }

    if (bestScore >= 85) bestTier = 3;
    else if (bestScore >= 60) bestTier = 2;
    else if (bestScore >= 35) bestTier = 1;
    else bestTier = 0;

    const tierLabels = {
      0: "Tier 0 — No match at this shelter",
      1: "Tier 1 — Weak partial overlap (unlikely)",
      2: "Tier 2 — Moderate match (worth coordinator check)",
      3: "Tier 3 — High-confidence blind match (coordinator callback recommended)",
    };

    const matchToken = bestTier >= 2
      ? `LL-${this.siteInfo.shelterId.toUpperCase()}-${(await ShelterEngine.digestHex({ bestTier, matchedDimensions, ts: nowMs })).slice(0, 8).toUpperCase()}`
      : null;

    const attestationPayload = {
      shelterId: this.siteInfo.shelterId,
      tier: bestTier,
      matchedDimensionsCount: matchedDimensions.length,
      rosterExposed: false,
      ts: new Date(nowMs).toISOString(),
    };
    const attestationHash = (await ShelterEngine.digestHex(attestationPayload)).slice(0, 24);

    this.auditLog.unshift({
      ts: attestationPayload.ts,
      outcome: `TIER_${bestTier}`,
      reason: `Scoped blind match (${guard.specificFields.join(", ")}) -> Tier ${bestTier}. Zero roster rows exposed.`,
    });

    return {
      ok: true,
      shelterId: this.siteInfo.shelterId,
      shelterName: this.siteInfo.name,
      zone: this.siteInfo.zone,
      matchTier: bestTier,
      tierLabel: tierLabels[bestTier],
      matchedAttributesCount: matchedDimensions.length,
      matchToken,
      rosterExposed: false,
      verificationRule: this.siteInfo.verificationRule,
      coordinatorDesk: this.siteInfo.coordinatorDesk,
      shuttleNote: this.siteInfo.shuttleNote,
      attestationHash,
      syntheticDrillNotice: "Synthetic disaster-drill shelter node.",
    };
  }

  /**
   * Read-only validation before confirming an irreversible coordinator callback hold.
   */
  checkCallbackHold(args) {
    if (!args || typeof args !== "object") {
      return { ok: false, reason: "Missing callback hold details.", field: "matchToken" };
    }
    if (args.expectedVersion !== this.version) {
      return {
        ok: false,
        reason: `State version changed (expected ${args.expectedVersion}, current ${this.version}). Read shelter state again before confirming.`,
        field: "expectedVersion",
      };
    }
    const token = String(args.matchToken || "").trim();
    if (!token.startsWith(`LL-${this.siteInfo.shelterId.toUpperCase()}-`) || token.length < 16) {
      return {
        ok: false,
        reason: "A valid Tier-2 or Tier-3 matchToken from this shelter is required before requesting a coordinator callback hold.",
        field: "matchToken",
      };
    }
    const guardianLabel = String(args.guardianLabel || "").trim();
    if (guardianLabel.length < 2 || guardianLabel.length > 60) {
      return {
        ok: false,
        reason: "Provide a guardian first name or label between 2 and 60 characters.",
        field: "guardianLabel",
      };
    }
    return {
      ok: true,
      shelterName: this.siteInfo.name,
      coordinatorDesk: this.siteInfo.coordinatorDesk,
      matchToken: token,
      guardianLabel,
      holdMinutes: 30,
    };
  }

  /**
   * Place a 30-minute coordinator callback hold after explicit confirmation.
   */
  async placeCallbackHold(args, nowMs = Date.now()) {
    const check = this.checkCallbackHold(args);
    if (!check.ok) return check;

    const holdCode = `HOLD-${(await ShelterEngine.digestHex({ ...check, ts: nowMs })).slice(0, 8).toUpperCase()}`;
    const expiresAt = new Date(nowMs + 30 * 60_000).toISOString();
    const record = {
      holdCode,
      shelterId: this.siteInfo.shelterId,
      shelterName: this.siteInfo.name,
      coordinatorDesk: this.siteInfo.coordinatorDesk,
      matchToken: check.matchToken,
      guardianLabel: check.guardianLabel,
      expiresAt,
      status: "confirmed-30min-hold",
    };
    this.callbackHolds.unshift(record);
    this.version += 1;
    this.auditLog.unshift({
      ts: new Date(nowMs).toISOString(),
      outcome: "CALLBACK_HOLD_CONFIRMED",
      reason: `Issued 30-min coordinator hold ${holdCode} for Desk B verification.`,
    });
    return { ok: true, version: this.version, hold: record };
  }

  getPublicState() {
    return {
      siteInfo: { ...this.siteInfo },
      version: this.version,
      antiEnumerationPolicy: {
        maxQueriesPerMinute: ShelterEngine.MAX_QUERIES_PER_WINDOW,
        minSpecificAttributes: ShelterEngine.MIN_SPECIFIC_ATTRIBUTES,
        rosterDumpAllowed: false,
      },
      metrics: {
        allowedQueries: this.allowedCount,
        blockedEnumerationAttempts: this.blockedCount,
        activeCallbackHolds: this.callbackHolds.length,
      },
      allowedDescriptors: {
        ageBands: [...ShelterData.AGE_BANDS],
        clothingColors: [...ShelterData.CLOTHING_COLORS],
        languages: [...ShelterData.LANGUAGES],
        zones: [...ShelterData.ZONES],
      },
      latestHold: this.callbackHolds[0] ? { ...this.callbackHolds[0] } : null,
      recentAudit: this.auditLog.slice(0, 8).map((e) => ({ ...e })),
    };
  }
}
