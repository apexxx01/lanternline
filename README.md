# LanternLine

**Find your child after a disaster — without putting a single child's name on the internet.**

After Coastal Typhoon Meridian severs regional cell networks, Elena is searching for her 8-year-old son Leo across four emergency shelters. None of those shelters can legally or safely publish a central database of unaccompanied minors online — a public roster of separated children is a gift to traffickers and unauthorized callers. With **LanternLine**, every shelter stays sovereign on its own HTTPS origin, zero direct PII ever leaves the browser (`sly_data`), **Stage 1 returns constant-shape decoy nonces from all 4 shelters (`0 bits` of presence leaked)**, **Stage 2 runs phonetic typo-tolerant `PBKDF2-HMAC-SHA256` (`210,000` iterations) salted challenge-response verified server-side on each shelter's Cloudflare Pages Edge Worker**, and **Stage 3 issues a shelter-signed ECDSA P-256 (`ES256`) JWS callback hold verifiable against each shelter's published `/.well-known/jwks.json`**.

> **Synthetic Drill Notice:** All 59 sheltered child records across the four emergency shelter nodes are synthetic UN-OCHA Coastal Typhoon Meridian emergency drill data. Zero real personal data is used.

---

## Visual & Interactive Architecture

- **Interactive 3D Tactical Relief Mesh (`sites/hub/engine/terrain-3d.js`):** Real-time 60-FPS 3D flood-basin terrain canvas with drag-to-orbit camera, animated storm-surge waves, 4 glowing sovereign shelter lantern pillars with pulsing radar rings, and animated 3D parabolic packet beams for Stage-1 blind scans, Stage-2 PBKDF2 proofs, and red scraper-attack deflections — zero external CDNs.
- **Live Cryptographic Pipeline Infographic (`sites/hub/engine/crypto-flow-viz.js`):** Interactive stage-by-stage SVG architecture view showing `sly_data` isolation, constant-shape decoy nonces (`0 bits` leaked), `210,000×` PBKDF2 Edge verification, and server-owned ES256 JWKS signing.
- **Sovereign Vault Radar & Shield (`shelter-radar.js` on all 4 shelters):** Bespoke obsidian glassmorphic console on every shelter origin with a live animated cryptographic perimeter radar and live `/.well-known/jwks.json` Edge status indicator.

---

## Live 5-Origin Sovereign Edge Mesh (Cloudflare Pages + Pages Functions)

| Origin | Role | Live Endpoints |
|---|---|---|
| **LanternLine Hub** | 3D Tactical Mesh + Calm Parent Crisis UI + Judge Audit Drawer (`J`) + 2-Agent Neuro SAN Mesh | `https://lanternline-hub.pages.dev` |
| **Harborview Civic Gymnasium** | Sovereign Shelter 1 (18 drill records · Zone 4 North Harbor) | `https://lanternline-shelter-gym.pages.dev` (`/.well-known/jwks.json`, `/api/{challenge,verify,hold}`) |
| **Mercy Regional Pediatric Triage** | Sovereign Shelter 2 (12 drill records · Zone 3 Hospital Corridor) | `https://lanternline-shelter-triage.pages.dev` (`/.well-known/jwks.json`, `/api/{challenge,verify,hold}`) |
| **Central Rail Transit Relief Camp** | Sovereign Shelter 3 (15 drill records · Central Rail Concourse) | `https://lanternline-shelter-rail.pages.dev` (`/.well-known/jwks.json`, `/api/{challenge,verify,hold}`) |
| **Southgate Community Relief Hall** | Sovereign Shelter 4 (14 drill records · Zone 5 South Ward) | `https://lanternline-shelter-hall.pages.dev` (`/.well-known/jwks.json`, `/api/{challenge,verify,hold}`) |

---

## Cryptographic & Child-Protection Threat Model (Exact Boundaries)

| Threat | Mechanism | Exact Guarantee & Honest Limit |
|---|---|---|
| **Roster scraping / enumeration** | Server-side `CF-Connecting-IP` rate limit (`6 req/min` → HTTP `429`), min-2-field entropy floor, wildcard block | No roster listing or dump endpoint exists on any origin. |
| **Stage-1 presence oracle (`k = 1` collapse)** | **Constant-shape Stage-1 decoy nonces** across all 4 shelters | Every shelter returns an identical `CHALLENGE_REQUIRED` + nonce + salt schema in Stage 1 — **0 bits of shelter presence leak** before Stage 2. |
| **Offline dictionary / GPU cracking** | **WebCrypto `PBKDF2-HMAC-SHA256` (`210,000` iterations)** + per-request shelter salt + single-use nonce | Server-side verification on each shelter's Edge Worker; plaintext family secret stays sealed in browser `sly_data` and is never transmitted. |
| **Panicked parent typos / transliteration** | **Phonetic canonicalization** (`Pippin` / `Pipin` / `PIP-PIN!` match) + **Human-Desk Escalation** on mismatch | Legitimate parents are never dead-ended; mismatches display the nearest Coordinator Desk for in-person ID verification. |
| **Client-forged callback passes** | **Shelter-owned ECDSA P-256 (`ES256`) Edge keypair** + public `/.well-known/jwks.json` | Private signing key never exists in the browser; attacker-generated keys and 1-byte tampered payloads are rejected against the shelter's JWKS. |
| **Known-secret insiders (estranged / abusive relatives)** | **In-person physical Desk government ID + child's confirming response** | Online secrets alone cannot stop an insider who already knows household nicknames; LanternLine never transfers custody online and restricts remote actions to a 30-minute Desk verification hold. |

---

## Try It in 10 Seconds

- **3D Tactical Mesh & Calm Parent Crisis Mode (Zero-Key Live Edge Flow):**
  1. Open `https://lanternline-hub.pages.dev`, drag the 3D terrain to orbit, and click **Step 1 · Pulse 4 Sovereign Shelters** (`S`). Only the **4 coarse bucket fields** (`ageBand`, `clothingColor`, `language`, `lastSeenZone`) traverse the wire (`0 bytes` direct PII). Watch all 4 3D beacons emit indistinguishable constant-shape `CHALLENGE_REQUIRED` nonces.
  2. Click **Verify Private Family Nickname Across Shelters (PBKDF2)** to compute a `210,000`-iteration `PBKDF2-HMAC-SHA256` salted proof from `sly_data` (try `"Pipin"` to test phonetic typo tolerance) and verify server-side against the 4 live shelter Edge Workers.
  3. Click **Step 3: Confirm 30-Min Coordinator Hold** to confirm an irreversible hold and receive a physical-grade **Shelter-Signed ES256 Reunification Boarding Pass** verifiable live against `/.well-known/jwks.json`.
- **Judge & Security Audit Drawer (`J`):** Press `J` to inspect the **Live Wire & `sly_data` Inspector**, trigger the **Wildcard Scraper Attack** (watch red attack beams deflect off the 3D perimeter) and **Unauthorized Caller (Wrong Secret)** tests, run **Verify Against Shelter JWKS + 1-Byte Tamper Test**, and test the **Zero-CLI Volunteer Intake Exporter**.
- **Mozilla Otari BYOK Mode:** Open **AI model settings** in the embedded Neuro SAN assistant and connect a Mozilla Otari key (`https://api.otari.ai/api/v1`, default model `alibaba/qwen3.8-flash`).
- **One-Command Local Verification & Receipts:**
  ```bash
  node --test tests/ && node scripts/generate-receipts.mjs
  ```

---

## Verified Receipts (`receipts.json`)

| Proof | Verified Result | Reproduce Command |
|---|---|---|
| Automated test suite | **76 / 76 passing** | `node --test tests/` |
| Constant-shape Stage 1 + PBKDF2 `210k` + Server ES256 JWKS | **0 bits Stage-1 leak, `"Pipin"` typo verified, 1-byte tamper rejected, attacker-forged key rejected** | `node scripts/generate-receipts.mjs` |
| Anti-enumeration benchmark | **1,000 / 1,000 adversarial probes blocked (100%)** + live Edge HTTP `429` | `node scripts/generate-receipts.mjs` |
| Stage 1 Live HTTPS Conformance | **5 / 5 live Cloudflare Pages origins PASS** (`S1–S2`, `M1–M5`, `L1`, `N1–N12` incl. `PASS N9`, `F1`, `R1`, `P1`, `P3`, `PASS P4`, `P5`, `P6`) | `node conformance/check_site.mjs <url> --scripted-only` |

---

## Offline Volunteer Intake → Edge Sync (LanternLine Shelter Kit, MIT)

Disaster shelter volunteers do **not** need Node.js or developer tools to add newly arrived children:
- **In-browser Zero-CLI Intake Exporter** (inside the Judge/Volunteer Drawer): parses a local intake CSV strictly in-browser (`0 bytes` uploaded) and exports a hashed, Stage-1-conformant node bundle ready to sync when connectivity resumes.
- **CLI Generator** (dogfooded to build 3 of our 4 live shelter origins):
  ```bash
  node packages/shelter-kit/generate-shelter.mjs \
    --config packages/shelter-kit/seeds/triage.config.json \
    --csv packages/shelter-kit/seeds/triage.csv \
    --out ./my-shelter-node
  ```

---

## Known Limits & Honesty

- **Synthetic drill data:** All 59 shelter records and the Coastal Typhoon Meridian scenario are synthetic drill data; real-world deployment requires NGO/ICRC intake integration and physical Desk custody protocols.
- **Edge isolate persistence vs. Durable Objects:** In this hackathon deployment, Cloudflare Pages Functions run live server-side IP rate limiting, PBKDF2 verification, and server-owned ES256 JWKS signing per edge isolate (with `env.SHELTER_PRIVATE_JWK` supported for KMS-managed keys); a multi-region production deployment would bind the `activeHolds` and `rateBuckets` maps to a Cloudflare Durable Object for globally strong consistency.

## License

MIT — see [`LICENSE`](./LICENSE).
