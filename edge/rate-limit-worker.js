// Optional Production Edge Enforcement Worker (Cloudflare Workers / MIT).
// Static *.pages.dev shelter nodes work offline with zero backend during disasters.
// For municipal production deployments requiring server-enforced IP rate limits and
// optimistic hold-lock persistence, deploy this Worker in front of a shelter origin.

export class EdgeRateGuard {
  constructor(maxPerMinute = 6, windowMs = 60_000) {
    this.maxPerMinute = maxPerMinute;
    this.windowMs = windowMs;
    this.buckets = new Map();
    this.activeHolds = new Map();
  }

  checkIpRate(ip, nowMs = Date.now()) {
    const key = String(ip || "unknown");
    const list = (this.buckets.get(key) || []).filter((ts) => nowMs - ts < this.windowMs);
    if (list.length >= this.maxPerMinute) {
      this.buckets.set(key, list);
      return { allowed: false, remaining: 0, retryAfterSec: Math.ceil((this.windowMs - (nowMs - list[0])) / 1000) };
    }
    list.push(nowMs);
    this.buckets.set(key, list);
    return { allowed: true, remaining: this.maxPerMinute - list.length, retryAfterSec: 0 };
  }

  acquireHoldLock(matchToken, guardianLabel, nowMs = Date.now()) {
    const existing = this.activeHolds.get(matchToken);
    if (existing && existing.expiresAt > nowMs) {
      return { ok: false, reason: "An active 30-minute coordinator hold already exists for this match token." };
    }
    const lock = { matchToken, guardianLabel, expiresAt: nowMs + 30 * 60_000 };
    this.activeHolds.set(matchToken, lock);
    return { ok: true, lock };
  }
}

const defaultGuard = new EdgeRateGuard(6, 60_000);

export default {
  async fetch(request) {
    const ip = request.headers.get("CF-Connecting-IP") || "local";
    const rate = defaultGuard.checkIpRate(ip);
    if (!rate.allowed) {
      return new Response(
        JSON.stringify({ ok: false, blocked: true, code: "EDGE_RATE_LIMIT_EXCEEDED", retryAfterSec: rate.retryAfterSec }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(rate.retryAfterSec),
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }
    return new Response(
      JSON.stringify({ ok: true, remaining: rate.remaining, enforcement: "edge-worker-active" }),
      { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } },
    );
  },
};
