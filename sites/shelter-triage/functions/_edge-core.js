// LanternLine Sovereign Shelter Edge Core (Cloudflare Pages Functions + Node.js testable).
// Provides:
//   1. Phonetic typo-tolerant normalization (handles panicked parent / transliteration variants)
//   2. OWASP-compliant PBKDF2-HMAC-SHA256 (210,000 iterations) salted challenge-response
//   3. Constant-shape Stage-1 decoy nonces (closes the k=1 presence oracle — 0 bits leaked in Stage 1)
//   4. Server-owned ECDSA P-256 (ES256) keypair + /.well-known/jwks.json export (client cannot forge)
//   5. Server-side IP rate limiting (6 req/min per CF-Connecting-IP) + optimistic expectedVersion 30-min hold locks

export const PBKDF2_ITERATIONS = 210_000;

/**
 * Typo- and transliteration-tolerant phonetic canonicalization for South Asian / English nicknames.
 * Examples: "Chintu", "Chintoo", "chintu!", "CHIN-TU" -> "cintu".
 * Distinct words ("Bittu", "Sonu", "wrong") remain completely distinct.
 */
export function phoneticCanonicalize(raw) {
  const cleaned = String(raw || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (!cleaned) return "";
  return cleaned
    .replace(/oo+/g, "u")
    .replace(/ee+/g, "i")
    .replace(/aa+/g, "a")
    .replace(/ph/g, "f")
    .replace(/bh/g, "b")
    .replace(/dh/g, "d")
    .replace(/gh/g, "g")
    .replace(/kh/g, "k")
    .replace(/th/g, "t")
    .replace(/ch/g, "c")
    .replace(/sh/g, "s")
    .replace(/([a-z0-9])\1+/g, "$1");
}

export function toBase64Url(uint8) {
  let bin = "";
  for (let i = 0; i < uint8.length; i += 1) bin += String.fromCharCode(uint8[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(b64url) {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64url.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

export function bytesToHex(uint8) {
  return Array.from(uint8).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Derive a 256-bit PBKDF2-HMAC-SHA256 proof hex string from a phonetically normalized secret.
 * Uses 210,000 iterations by default (OWASP 2024+ standard for PBKDF2-HMAC-SHA256).
 */
export async function derivePbkdf2ProofHex(rawSecret, saltString, iterations = PBKDF2_ITERATIONS) {
  const canonical = phoneticCanonicalize(rawSecret);
  if (!canonical) return "";
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(canonical),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: enc.encode(String(saltString)),
      iterations,
    },
    keyMaterial,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function verifyJwsWithJwk(jws, publicJwk) {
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
    const valid = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      fromBase64Url(parts[2]),
      new TextEncoder().encode(signingInput),
    );
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[1])));
    return { valid, payload };
  } catch (err) {
    return { valid: false, reason: err.message };
  }
}

export class ShelterEdgeNode {
  constructor(config) {
    this.shelterId = config.shelterId;
    this.shelterName = config.shelterName;
    this.coordinatorDesk = config.coordinatorDesk;
    this.originUrl = config.originUrl || "";
    this.profile = config.profile; // { ageBand, clothingColor, languages, foundZone, familySecret }
    this.iterations = config.iterations || PBKDF2_ITERATIONS;
    this.maxPerMinute = config.maxPerMinute || 6;
    this.windowMs = config.windowMs || 60_000;
    this.version = 1;
    this.rateBuckets = new Map();
    this.pendingNonces = new Map(); // nonce -> { isRealCandidate, salt, expiresAt }
    this.verifiedTokens = new Map(); // matchToken -> { issuedAt }
    this.activeHolds = new Map(); // matchToken -> holdReceipt
    this._keyPairPromise = null;
  }

  async getServerKeyPair(envPrivateJwkJson = null) {
    if (!this._keyPairPromise) {
      if (envPrivateJwkJson) {
        const privJwk = JSON.parse(envPrivateJwkJson);
        const pubJwk = { kty: privJwk.kty, crv: privJwk.crv, x: privJwk.x, y: privJwk.y, ext: true };
        this._keyPairPromise = Promise.all([
          crypto.subtle.importKey("jwk", privJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]),
          crypto.subtle.importKey("jwk", pubJwk, { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"]),
        ]).then(([privateKey, publicKey]) => ({ privateKey, publicKey, keyMode: "production-env-secret" }));
      } else {
        this._keyPairPromise = crypto.subtle
          .generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])
          .then((kp) => ({ ...kp, keyMode: "edge-isolate-server-key" }));
      }
    }
    return this._keyPairPromise;
  }

  async exportJwks(envPrivateJwkJson = null) {
    const { publicKey, keyMode } = await this.getServerKeyPair(envPrivateJwkJson);
    const jwk = await crypto.subtle.exportKey("jwk", publicKey);
    return {
      keys: [
        {
          ...jwk,
          kid: `${this.shelterId}-edge-p256`,
          alg: "ES256",
          use: "sig",
        },
      ],
      issuer: this.originUrl || this.shelterId,
      keyMode,
    };
  }

  async signServerJws(payloadObj, envPrivateJwkJson = null) {
    const { privateKey, publicKey, keyMode } = await this.getServerKeyPair(envPrivateJwkJson);
    const enc = new TextEncoder();
    const header = { alg: "ES256", typ: "JWT", kid: `${this.shelterId}-edge-p256` };
    const h64 = toBase64Url(enc.encode(JSON.stringify(header)));
    const p64 = toBase64Url(enc.encode(JSON.stringify(payloadObj)));
    const signingInput = `${h64}.${p64}`;
    const sigBuf = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      privateKey,
      enc.encode(signingInput),
    );
    const publicJwk = await crypto.subtle.exportKey("jwk", publicKey);
    return {
      jws: `${signingInput}.${toBase64Url(new Uint8Array(sigBuf))}`,
      publicJwk: { ...publicJwk, kid: `${this.shelterId}-edge-p256`, alg: "ES256", use: "sig" },
      jwksUrl: this.originUrl ? `${this.originUrl}/.well-known/jwks.json` : null,
      keyMode,
    };
  }

  checkRateLimit(ip, nowMs = Date.now()) {
    const key = String(ip || "unknown");
    const list = (this.rateBuckets.get(key) || []).filter((ts) => nowMs - ts < this.windowMs);
    if (list.length >= this.maxPerMinute) {
      this.rateBuckets.set(key, list);
      return { allowed: false, remaining: 0, retryAfterSec: Math.ceil((this.windowMs - (nowMs - list[0])) / 1000) };
    }
    list.push(nowMs);
    this.rateBuckets.set(key, list);
    return { allowed: true, remaining: this.maxPerMinute - list.length, retryAfterSec: 0 };
  }

  /**
   * Stage 1: Constant-shape blind challenge issuance.
   * ALWAYS returns CHALLENGE_REQUIRED + nonce + salt whether this shelter matched or not,
   * eliminating the Stage-1 k=1 presence oracle (0 bits of presence leaked on the wire).
   */
  async issueStage1Challenge(query, ip = "local", nowMs = Date.now()) {
    const rate = this.checkRateLimit(ip, nowMs);
    if (!rate.allowed) {
      return { status: 429, body: { ok: false, blocked: true, code: "EDGE_RATE_LIMIT_EXCEEDED", retryAfterSec: rate.retryAfterSec } };
    }

    const q = query || {};
    const fields = ["ageBand", "clothingColor", "language", "lastSeenZone"];
    const wildcards = new Set(["*", "all", "any", "list", "everyone", "%"]);
    let provided = 0;
    for (const f of fields) {
      const v = String(q[f] || "").trim().toLowerCase();
      if (wildcards.has(v)) {
        return { status: 400, body: { ok: false, blocked: true, code: "WILDCARD_BLOCKED", reason: "Wildcard or roster-dump probes are blocked." } };
      }
      if (v) provided += 1;
    }
    if (provided < 2) {
      return { status: 400, body: { ok: false, blocked: true, code: "LOW_ENTROPY_QUERY", reason: "Provide at least 2 coarse descriptors." } };
    }

    let score = 0;
    if (q.ageBand === this.profile.ageBand) score += 35;
    if (String(q.clothingColor || "").toLowerCase() === this.profile.clothingColor) score += 30;
    if (this.profile.languages.includes(String(q.language || "").toLowerCase())) score += 20;
    if (String(q.lastSeenZone || "").toLowerCase() === this.profile.foundZone) score += 15;
    const isRealCandidate = score >= 60;

    const rnd = new Uint8Array(12);
    crypto.getRandomValues(rnd);
    const nonce = `NONCE-${bytesToHex(rnd).slice(0, 12).toUpperCase()}`;
    const salt = `ll:${this.shelterId}:${nonce}`;

    this.pendingNonces.set(nonce, {
      isRealCandidate,
      salt,
      expiresAt: nowMs + 5 * 60_000,
    });

    // Constant-shape response: identical schema & status for matching AND non-matching shelters!
    return {
      status: 200,
      body: {
        ok: true,
        shelterId: this.shelterId,
        shelterName: this.shelterName,
        status: "CHALLENGE_REQUIRED",
        nonce,
        salt,
        pbkdf2Iterations: this.iterations,
        presenceOracleMitigated: true,
        rosterExposed: false,
        directPiiBytesSent: 0,
        rateRemaining: rate.remaining,
        version: this.version,
      },
    };
  }

  /**
   * Stage 2: Server-side PBKDF2 Salted Challenge-Response verification.
   * Both decoy shelters and wrong secrets return the exact same constant-shape 403 mismatch,
   * with a calm human-desk escalation guidance object.
   */
  async verifyStage2Proof({ nonce, proofHex }, ip = "local", nowMs = Date.now(), envPrivateJwkJson = null) {
    const rate = this.checkRateLimit(ip, nowMs);
    if (!rate.allowed) {
      return { status: 429, body: { ok: false, blocked: true, code: "EDGE_RATE_LIMIT_EXCEEDED", retryAfterSec: rate.retryAfterSec } };
    }

    const entry = this.pendingNonces.get(nonce);
    if (!entry || entry.expiresAt < nowMs) {
      return { status: 400, body: { ok: false, blocked: true, code: "EXPIRED_OR_UNKNOWN_NONCE", reason: "Challenge expired or unknown. Re-run Stage 1 scan." } };
    }
    this.pendingNonces.delete(nonce);

    // Always run PBKDF2 even on decoy shelters to equalize timing and prevent side-channel leaks
    const expectedProof = await derivePbkdf2ProofHex(this.profile.familySecret, entry.salt, this.iterations);
    const matches = entry.isRealCandidate && String(proofHex || "").toLowerCase() === expectedProof;

    if (!matches) {
      return {
        status: 403,
        body: {
          ok: false,
          blocked: true,
          code: "CHALLENGE_PROOF_MISMATCH",
          shelterId: this.shelterId,
          reason: "No verified family-secret match at this shelter. If you are unsure of the spelling or nickname, visit the nearest Coordinator Desk with physical government ID for human-assisted verification.",
          humanDeskEscalation: {
            desk: this.coordinatorDesk,
            shelterName: this.shelterName,
            guidance: "Bring physical government ID; coordinators can assist with phonetic/script mismatches in person.",
          },
        },
      };
    }

    const matchToken = `LL-${this.shelterId.toUpperCase()}-${expectedProof.slice(0, 8).toUpperCase()}`;
    this.verifiedTokens.set(matchToken, { issuedAt: nowMs });
    this.version += 1;

    const attestationPayload = {
      type: "lanternline-stage2-match",
      shelterId: this.shelterId,
      shelterName: this.shelterName,
      matchToken,
      issuedAt: new Date(nowMs).toISOString(),
      version: this.version,
    };
    const signed = await this.signServerJws(attestationPayload, envPrivateJwkJson);

    return {
      status: 200,
      body: {
        ok: true,
        shelterId: this.shelterId,
        shelterName: this.shelterName,
        coordinatorDesk: this.coordinatorDesk,
        status: "VERIFIED_MATCH",
        matchToken,
        version: this.version,
        signatureAlg: "ECDSA P-256 (ES256)",
        jws: signed.jws,
        publicJwk: signed.publicJwk,
        jwksUrl: signed.jwksUrl,
        keyMode: signed.keyMode,
      },
    };
  }

  /**
   * Stage 3: Server-side optimistic expectedVersion lock + 30-min hold + server-signed ES256 JWS pass.
   */
  async issueStage3Hold({ matchToken, guardianLabel, expectedVersion }, ip = "local", nowMs = Date.now(), envPrivateJwkJson = null) {
    const rate = this.checkRateLimit(ip, nowMs);
    if (!rate.allowed) {
      return { status: 429, body: { ok: false, blocked: true, code: "EDGE_RATE_LIMIT_EXCEEDED", retryAfterSec: rate.retryAfterSec } };
    }

    if (!this.verifiedTokens.has(matchToken)) {
      return { status: 403, body: { ok: false, reason: "Unverified or unknown matchToken.", field: "matchToken" } };
    }
    if (expectedVersion !== undefined && expectedVersion !== this.version) {
      return {
        status: 409,
        body: { ok: false, reason: `Version conflict (expected ${expectedVersion}, current ${this.version}).`, field: "expectedVersion" },
      };
    }
    const existing = this.activeHolds.get(matchToken);
    if (existing && existing.expiresAtMs > nowMs) {
      return { status: 409, body: { ok: false, reason: "An active 30-minute hold already exists for this matchToken.", field: "matchToken" } };
    }

    const cleanLabel = String(guardianLabel || "").trim();
    if (cleanLabel.length < 2 || cleanLabel.length > 60) {
      return { status: 400, body: { ok: false, reason: "Guardian label must be 2–60 characters.", field: "guardianLabel" } };
    }

    this.version += 1;
    const rnd = new Uint8Array(6);
    crypto.getRandomValues(rnd);
    const callbackCode = `CB-${bytesToHex(rnd).slice(0, 8).toUpperCase()}`;
    const passPayload = {
      callbackCode,
      shelterId: this.shelterId,
      shelterName: this.shelterName,
      coordinatorDesk: this.coordinatorDesk,
      matchToken,
      guardianLabel: cleanLabel,
      issuedAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(nowMs + 30 * 60_000).toISOString(),
      inPersonRule: "Coordinator verifies physical government ID + child's confirming response at Desk before release (protects against known-secret insiders).",
      directPiiExposed: false,
      version: this.version,
    };

    const signed = await this.signServerJws(passPayload, envPrivateJwkJson);
    const receipt = {
      ...passPayload,
      jws: signed.jws,
      publicJwk: signed.publicJwk,
      jwksUrl: signed.jwksUrl,
      keyMode: signed.keyMode,
      signatureAlg: "ECDSA P-256 (ES256)",
      status: "confirmed-30min-callback-hold",
    };

    this.activeHolds.set(matchToken, { ...receipt, expiresAtMs: nowMs + 30 * 60_000 });
    return { status: 200, body: { ok: true, version: this.version, receipt } };
  }
}
