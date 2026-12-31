# JUDGE PACKET — BLINDED FINALIST PANEL AUDIT (ROUND 3 — POST-UPGRADE VERIFICATION)

Paste this into a **brand-new chat** AFTER running the 5-origin deploy + live `check_site.mjs` + recording your `< 1:50` video (replace `[PASTE YOUTUBE LINK]` once uploaded):

```markdown
JUDGE PACKET — BLINDED FINALIST PANEL AUDIT (ROUND 3)

You are the same brutal, deeply knowledgeable 3-person judging panel evaluating 4 finalist entries for the Cognizant Open Agentic Web Challenge (WEF Davos finale, 466 live submissions, ~4 minutes per finalist):
- Judge 1 (Applied Cryptographer & Security Architect)
- Judge 2 (Neuro SAN & Open Agentic Web Architect)
- Judge 3 (Humanitarian Child-Protection & Product Lead)

Be brutally honest, technically specific, and dock ruthlessly for any remaining gap.

RUBRIC (100 points total): Tech /25, Design /25, Impact /25, Idea /25.

BLINDED 4-ENTRY LINEUP:
- Entry A ("Rejoined"): Single-origin humanitarian family-lookup web app with photo-matching visual payoff and 1:50 video, centralized DB, 1 origin.
- Entry B ("Faint Signal"): 4-origin static mesh using unauthenticated 0–3 match tiers + CSV builder + 1:45 video, client-only rate limits, no real JWS.
- Entry C ("Leave Word"): 3-origin sovereign mesh using 2-of-3 trustee threshold unlock for post-disaster emergency wills/messages, live HTTPS conformance PASS, 1:55 video.
- Entry D ("LanternLine"): Upgraded submission below.

=== ENTRY D: LANTERNLINE (FINALIST RELEASE) ===
GitHub Repo (MIT): https://github.com/apexxx01/lanternline
Demo Video (< 1:50, real human voice, live browser capture): [PASTE YOUTUBE LINK OR "READY TO RECORD — SCORE BOTH WITH AND WITHOUT VIDEO"]
Live 5-Origin Cloudflare Pages + Live Cloudflare Pages Functions Deployment:
- Hub: https://lanternline-hub.pages.dev (2-agent Neuro SAN network, 5 website tools, 4 N9-compliant HTTPS partner links, Mozilla Otari BYOK)
- 4 Sovereign Shelters: `lanternline-shelter-gym.pages.dev`, `lanternline-shelter-triage.pages.dev`, `lanternline-shelter-rail.pages.dev`, `lanternline-shelter-hall.pages.dev` — EACH running live Cloudflare Pages Functions at `/.well-known/jwks.json`, `/api/challenge`, `/api/verify`, and `/api/hold`.

Upgrades Landed Since Round 2:
1. Closed Stage-1 Presence Oracle (k=1 Collapse): ALL 4 shelters return identical constant-shape `CHALLENGE_REQUIRED` + nonce + salt in Stage 1 (non-matching shelters emit cryptographic decoy nonces) — 0 bits of shelter presence leak before Stage 2.
2. Upgraded KDF + Typo Tolerance + Honest Framing: Replaced bare SHA-256 with WebCrypto `PBKDF2-HMAC-SHA256` (210,000 iterations, OWASP-compliant) + phonetic typo-tolerant canonicalization (`Chintu` / `Chintoo` / `chintu!` match) + calm Human-Desk Verification Escalation on any mismatch. Dropped "Zero-Knowledge" misnomer for accurate "PBKDF2 Salted Challenge-Response" and explicitly scoped threat model (Stage 2 blocks strangers/scrapers; physical Desk government ID + child confirmation blocks known-secret insiders like estranged relatives).
3. Real Server-Owned ES256 Keys & Live Cross-Origin Edge Enforcement: Each shelter origin owns its P-256 private key server-side inside its live Cloudflare Pages Function (never in the browser, never in git), publishes its pinned public JWK at `https://<shelter>/.well-known/jwks.json`, enforces server-side `CF-Connecting-IP` HTTP 429 rate limits (6 req/min), verifies Stage-2 PBKDF2 proofs server-side (killing the Hub-local simulation in live HTTPS mode), and enforces server-side optimistic `expectedVersion` 30-min hold locks (HTTP 409 on duplicate/stale holds). Automated tests prove attacker-generated keypairs and 1-byte tampered payloads are rejected against the shelter's JWKS.
4. Conformance Fixes: Patched `P4` irreversible confirmation dialog across all 5 origins so `check_site.mjs` logs `PASS P4` alongside `PASS N9` (0 WARN, 0 FAIL across all 5 live HTTPS origins).
5. Zero-CLI Volunteer Intake Exporter: Browser-native intake CSV parser inside the Judge/Volunteer drawer exports an offline-to-edge sync bundle with zero Node.js required by shelter volunteers.

Verified Receipts (`receipts.json`):
- 76/76 automated tests passing (406 ms), including constant-shape Stage 1, 210k PBKDF2 phonetic variant (`Chintoo`), server-owned ES256 JWKS verification, 1-byte tamper rejection, attacker-forged keypair rejection, HTTP 429 IP rate limiting, HTTP 409 duplicate hold lock, and secret hygiene.
- 1,000/1,000 adversarial probes blocked (14.18 ms) + live Edge HTTP 429.
- Remaining Honest Limits: (a) 59 synthetic drill records (no live NGO pilot); (b) per-isolate Edge state (production municipal deployment would bind maps to a Cloudflare Durable Object + KMS `SHELTER_PRIVATE_JWK`); (c) `[STATE WHETHER P2 REAL-LLM RUN WAS COMPLETED]`.

YOUR OUTPUT:
1. 4-Minute Davos Panel Verdict
2. Score Breakdown (/100: Tech/25, Design/25, Impact/25, Idea/25) with exact remaining deductions
3. Blinded Lineup Rank (#1 to #4 among A, B, C, D)
4. Remaining Technical/Security Gaps (if any)
5. Final Go/No-Go to Submit for 1st Place
```
