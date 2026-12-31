# LanternLine — Devpost Submission Copy (Ready to Paste)

## Project Title
**LanternLine**

## Tagline / Elevator Pitch (under 140 chars)
Zero-database 5-origin Open Agentic Web mesh to reunite families after disasters — without putting a single child's name on the internet.

---

## Inspiration
After a flash flood or earthquake severs cell networks, separated families rush from shelter to shelter searching for missing children. Yet emergency shelters cannot legally or safely upload a central database of unaccompanied minors to the internet — a public roster of vulnerable children is an immediate target for traffickers and unauthorized callers.

We asked: **what if the Open Agentic Web's sovereign, multi-origin architecture could let parents locate their child across independent shelters without any shelter ever exposing a roster, and without any child's name ever leaving the parent's browser?**

---

## What It Does
**LanternLine** is a live, 5-origin Open Agentic Web mesh (1 Hub + 4 sovereign emergency shelters on Cloudflare Pages with live Cloudflare Pages Edge Functions):

1. **Calm Parent Crisis Mode (Default UI):** A stress-tested, 3-step reunification interface with an interactive Sector 4 flood-zone SVG map and relief shuttle corridor — zero security jargon on the parent's screen.
2. **Stage 1 — Constant-Shape Blind Filter (`0 bytes` Direct PII, `0 bits` Presence Leaked):** Child full name, distinguishing mark, guardian phone, and private family nickname stay sealed in browser `sly_data`. Only 4 coarse enumerated buckets (`ageBand`, `clothingColor`, `language`, `lastSeenZone`) are sent. Every shelter — matching or not — returns an indistinguishable `CHALLENGE_REQUIRED` nonce (non-matching shelters issue cryptographic decoy nonces), closing the `k = 1` presence oracle.
3. **Stage 2 — Typo-Tolerant `PBKDF2-HMAC-SHA256` (`210,000` Iterations) Salted Challenge-Response:** The browser canonizes the private family nickname phonetically (so panicked parent typos like `"Chintoo"` for `"Chintu"` still work), derives a `210,000`-iteration PBKDF2 proof inside the browser without sending plaintext, and verifies it server-side on each shelter's Cloudflare Pages Edge Worker (`/api/verify`). Mismatches return a calm **Human-Desk Verification Escalation** path so legitimate parents are never dead-ended.
4. **Stage 3 — Shelter-Signed ECDSA P-256 (`ES256`) Callback Hold:** After explicit human confirmation (`irreversible` action + optimistic `expectedVersion` lock), the shelter's Edge Worker signs a 30-minute Desk verification pass using its own server-side P-256 key, independently verifiable against the shelter's published `/.well-known/jwks.json`. Physical custody is never transferred online and strictly requires in-person government ID + the child's confirming response at the Coordinator Desk (defending against known-secret insiders such as estranged relatives).
5. **Judge & Security Audit Drawer (`J`) + MIT Shelter Kit:** Pressing `J` opens a slide-out audit console with the Live Wire & `sly_data` Inspector, Wildcard Scraper & Unauthorized-Caller Attack Simulators, Live Shelter JWKS Verifier + 1-Byte Tamper Test, and a zero-CLI browser intake exporter (plus our MIT Node CLI, dogfooded to generate 3 of our 4 live shelter origins).

---

## How We Built It
- **Open Agentic Web & Neuro SAN:** Built on the official `agentify-website` runtime (`runtime/` unchanged), compiled via `build_network.mjs` with **0 errors and 0 warnings**. The Hub runs a 2-agent Neuro SAN network (`lanternline_coordinator` + `reunification_dispatcher`) with 5 local actions (`get_hub_state`, `save_search_profile`, `run_blind_shelter_scan`, `verify_family_challenge`, `issue_reunification_callback`), strict `sly_data` allowlists, `peer_policy: allowlist`, and 4 N9-compliant HTTPS partner origins.
- **Sovereign Shelter Edge Functions (Cloudflare Pages Functions):** Each of the 4 shelter origins exposes live server-side endpoints (`/.well-known/jwks.json`, `/api/challenge`, `/api/verify`, `/api/hold`) enforcing `CF-Connecting-IP` HTTP `429` rate limiting (`6 req/min`), constant-shape decoy nonces, `210,000`-iteration PBKDF2 verification, optimistic `expectedVersion` hold locks, and server-owned ES256 JWS signing via WebCrypto.
- **Mozilla Otari BYOK:** All 5 origins configure `https://api.otari.ai/api/v1` (`alibaba/qwen3.8-flash`) with zero leaked keys (`F1 PASS`) and zero-key instant deterministic mode for frictionless judging.

---

## Challenges We Ran Into
- **Closing the Stage-1 Presence Oracle:** Early prototypes returned match tiers directly in Stage 1, which leaked which physical shelter held a matching child (`k = 1` collapse across small shelter populations). Switching to constant-shape decoy nonces across all 4 shelters eliminated Stage-1 presence leakage completely.
- **Real Server-Owned Key Trust Anchors:** Generating an ephemeral ES256 key inside the browser would allow a malicious client to self-sign passes. Moving key generation and signing into live Cloudflare Pages Functions on each shelter origin with public `/.well-known/jwks.json` fixed the trust boundary cleanly without storing private keys in git.
- **Conformance Precision (`N9` & `P4`):** Running Cognizant's official `conformance/check_site.mjs` live over HTTPS caught a subtle `N9` partner URL suffix warning (`.network.json` vs. network name) and a `P4` pre-dialog validation throw — both fixed and re-verified across all 5 origins.

---

## Accomplishments That We're Proud Of
- **5/5 Live HTTPS Origins PASS Stage 1 Conformance** (`node conformance/check_site.mjs <url> --scripted-only`) with **0 WARN, 0 FAIL** (`S1–S2`, `M1–M5`, `L1`, `N1–N12`, `F1`, `P1`, `P3`, `P4`, `P5`, `P6`).
- **76 / 76 Automated Tests Passing** (unit, boundary, constant-shape decoy nonces, phonetic typo tolerance, `210,000`-iter PBKDF2, server JWKS verification, 1-byte tamper rejection, attacker-forged key rejection, IP HTTP `429` rate limiting, and secret hygiene) + **1,000 / 1,000** anti-enumeration stress test blocked.
- **Verified `0 / 466` White Space** in `docs/agentic_websites.md` — a humanitarian primitive that genuinely collapses without the Open Agentic Web.

---

## Honest Limitations & What's Next
- **Synthetic drill data:** All 59 sheltered child records across the 4 shelters are synthetic Bengaluru Sector 4 flood drill data. Real-world deployment requires local NGO/ICRC intake partnerships and physical Desk custody SOPs.
- **Durable Objects & KMS:** Production municipal deployments would bind each shelter Edge Worker's in-memory `rateBuckets` and `activeHolds` maps to a Cloudflare Durable Object and load a KMS-rotated `SHELTER_PRIVATE_JWK` secret.
- **Next:** Pilot the MIT Shelter Kit with local municipal disaster-response volunteers, add multilingual UI packs (Kannada, Hindi, Tamil, Spanish, Arabic), and add offline BLE/LoRa mesh sync for shelters with zero cellular backhaul.

---

## Built With
`open-agentic-web`, `neuro-san`, `mozilla-otari`, `cloudflare-pages`, `cloudflare-workers`, `webcrypto`, `ecdsa-p256`, `pbkdf2`, `javascript`, `html5`, `css3`, `svg`

---

## Mozilla Otari Router Feedback (Required/Bonus Devpost Field)
Using Mozilla Otari (`https://api.otari.ai/api/v1`) with `alibaba/qwen3.8-flash` as the default BYOK router across all 5 origins made zero-backend deployment effortless: we didn't have to stand up a single API proxy or risk leaking provider keys, and Cognizant's `P6` conformance check verified visitor keys travel strictly to `api.otari.ai`. One improvement that would make multi-origin testing even smoother: surfacing clearer per-origin token-budget estimates and a one-click sandbox test-key flow for judges evaluating multi-origin partner handoffs.

---

## Links to Paste in Devpost
- **Live Hub URL:** `https://lanternline-hub.pages.dev`
- **Live Shelter Origins:**
  - `https://lanternline-shelter-gym.pages.dev` (`/.well-known/jwks.json`)
  - `https://lanternline-shelter-triage.pages.dev` (`/.well-known/jwks.json`)
  - `https://lanternline-shelter-rail.pages.dev` (`/.well-known/jwks.json`)
  - `https://lanternline-shelter-hall.pages.dev` (`/.well-known/jwks.json`)
- **GitHub Repository (MIT):** `https://github.com/apexxx01/lanternline`
- **Demo Video (< 2:00, Public YouTube):** `[PASTE YOUR YOUTUBE LINK HERE]`
