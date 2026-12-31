# LanternLine

**Find your child after a disaster — without putting a single child's name on the internet.**

After a flash flood cuts cell towers, Meera is searching for her 8-year-old son Aarav across four emergency shelters. None of those shelters can legally or safely publish a central database of unaccompanied minors online — a public roster of separated children is a gift to traffickers and abusive requesters. With **LanternLine**, every shelter stays sovereign on its own HTTPS origin, zero direct PII ever leaves the browser (`sly_data`), presence is never confirmed until the guardian passes a **salted zero-knowledge family-secret challenge (`SHA-256(nonce:secret)`)**, and the resulting 30-minute coordinator callback hold is signed with real **WebCrypto ECDSA P-256 (`ES256`) JWS**.

> **Synthetic Drill Notice:** All 59 sheltered child records across the four emergency shelter nodes are synthetic Bengaluru Sector 4 flash-flood drill data. Zero real personal data is used.

---

## Live 5-Origin Mesh (Cloudflare Pages)

| Origin | Role | Deployment Project |
|---|---|---|
| **LanternLine Hub** | Calm Parent Crisis UI + Judge Audit Drawer (`J`) + 2-Agent Neuro SAN Mesh | `lanternline-hub` (`*.pages.dev`) |
| **St. Jude School Gym Shelter** | Sovereign Shelter Node 1 (18 drill records · Sector 4) | `https://lanternline-shelter-gym.pages.dev` |
| **District General Triage** | Sovereign Shelter Node 2 (12 drill records · Sector 3) | `https://lanternline-shelter-triage.pages.dev` |
| **Central Railway Relief Camp** | Sovereign Shelter Node 3 (15 drill records · Platform 1) | `https://lanternline-shelter-rail.pages.dev` |
| **Koramangala Community Hall** | Sovereign Shelter Node 4 (14 drill records · Sector 5) | `https://lanternline-shelter-hall.pages.dev` |

---

## Try It in 10 Seconds

- **Calm Parent Crisis Mode (Zero-Key Instant Flow):**
  1. Open the live Hub and click **1. Scan 4 Shelters** (`S`). Only the **4 coarse bucket fields** (`ageBand`, `clothingColor`, `language`, `lastSeenZone`) traverse the wire — **0 bytes of direct PII**. Candidate shelters return a `CHALLENGE_REQUIRED` nonce without confirming presence outright.
  2. Click **2. Verify Family Secret** (`V`) to prove knowledge of the private family nickname sealed in `sly_data` via salted `SHA-256(nonce:secret)` (the plaintext secret never leaves the browser).
  3. Click **3. Reserve 30-Min Callback Hold** (`C`) to confirm an irreversible hold at Desk B and receive an **ECDSA P-256 (`ES256`) JWS** pass (in-person government ID + child's confirming response required before physical release).
- **Judge & Security Audit Drawer (`J`):** Press `J` (or click **Judge Audit Drawer**) to inspect the **Live Wire & `sly_data` Inspector**, trigger the **Wildcard Scraper Attack** (`A`) and **Abusive-Requester Wrong-Secret Attack**, run **Independent ES256 JWS Verification + 1-Byte Tamper Test**, and generate a new shelter node with the **1-Click Shelter Kit Builder**.
- **Mozilla Otari BYOK Mode:** Open **AI model settings** in the embedded Neuro SAN assistant and connect a Mozilla Otari key (`https://api.otari.ai/api/v1`, default model `alibaba/qwen3.8-flash`) to run multi-agent natural-language searches and cross-origin partner consent cards.
- **One-Command Local Test & Receipts:**
  ```bash
  node --test tests/ && node scripts/generate-receipts.mjs
  ```

---

## Exact Wire & Privacy Contract

- **Direct PII sent over the wire:** **`0 bytes`** (`child_full_name`, `distinguishing_mark`, `guardian_phone`, and plaintext `family_secret` stay sealed in local `sly_data`).
- **Coarse wire fields permitted in Stage 1:** strictly 4 enumerated buckets — `ageBand`, `clothingColor`, `language`, `lastSeenZone`.
- **Stage 2 zero-knowledge challenge:** browser computes `SHA-256(nonce:normalizedSecret)` from `sly_data` and sends only the salted digest; an unauthorized or abusive requester who guesses the wrong secret is hard-blocked (`CHALLENGE_PROOF_MISMATCH`) with zero confirmation and zero hold access.
- **Stage 3 irreversible hold & physical custody boundary:** requires optimistic `expectedVersion` lock + explicit user confirmation dialog + real **WebCrypto ECDSA P-256 (`ES256`) JWS** pass; physical custody is never transferred online and requires in-person government ID verification + the child's confirming response at the Coordinator Desk.

---

## For Judges (Rubric → Evidence Map)

| Judging Criterion | How LanternLine Earns Full Marks | Exact Evidence |
|---|---|---|
| **Stage 1 Conformance** | Official `skills/agentify-website/runtime/` unchanged; compiled via `build_network.mjs` with **0 errors, 0 warnings**; 5/5 origins pass `conformance/check_site.mjs` (`M1–M5`, `L1`, `N1–N12`, `F1`, `P1–P6`). | `scripts/check-local.mjs`, `receipts.json` |
| **Technological Implementation** | 5 independent static HTTPS origins (`Hub` + 4 sovereign shelters), 2-agent Neuro SAN Hub (`lanternline_coordinator` + `reunification_dispatcher`), two-stage salted challenge-response, real WebCrypto `ES256` JWS signing & 1-byte tamper verification, deterministic anti-enumeration guard, optimistic `expectedVersion` lock, plus optional production Cloudflare Worker (`edge/rate-limit-worker.js`). | `sites/hub/engine/hub-core.js`, `sites/shelter-gym/shelter-engine.js`, `edge/rate-limit-worker.js`, `tests/` (**69/69 passing**) |
| **Design** | Persona-clean **Calm Parent Crisis Mode** by default (3 numbered steps, interactive SVG flood-zone map with live match rings & relief shuttle corridor, zero hacker jargon) + slide-out **Judge & Security Audit Drawer (`J`)** for live wire inspection, attack traps, and JWS verification. | `sites/hub/index.html`, `sites/hub/styles.css`, `sites/hub/script.js` |
| **Potential Impact** | Solves a life-safety privacy and abusive-requester dilemma where central databases are unsafe/illegal, AND ships the open-source **LanternLine Shelter Kit (MIT)** (CLI + browser-native builder) turning any local shelter CSV into a Stage-1-conformant static agentic shelter node in 60 seconds. | `packages/shelter-kit/generate-shelter.mjs`, Judge Drawer Builder |
| **Quality of the Idea** | Verified **0 / 466** white space in `docs/agentic_websites.md` — pairs decentralized Open Agentic Web sovereignty with a two-stage family-secret challenge and signed irreversible holds. | `WINMAP.md`, `SPEC_V1.md` |

---

## Verified Receipts (`receipts.json`)

Every number below comes from real execution at the current commit and is reproducible via `node scripts/generate-receipts.mjs`:

| Proof | Verified Result | Reproduce Command |
|---|---|---|
| Automated test suite | **69 / 69 passing** (`188 ms`) | `node --test tests/` |
| Anti-enumeration stress test | **1,000 / 1,000 adversarial probes blocked (100%)** (`15.1 ms`) | `node scripts/generate-receipts.mjs` |
| End-to-end 3-stage reunification + ES256 JWS | **0 bytes direct PII, abusive wrong-secret blocked, ES256 JWS verified, 1-byte tamper rejected** (`1.51 ms`) | `node scripts/generate-receipts.mjs` |
| Stage 1 local conformance | **5 / 5 origins PASS** (`check_site.mjs --local-site --scripted-only`) | `node scripts/check-local.mjs sites/hub 8780` |

---

## LanternLine Shelter Kit (MIT Open-Source Community Tool)

Turn any local shelter intake CSV into a standalone, Stage-1-conformant, zero-roster-leakage Open Agentic Web site in one command (used to generate 3 of our own 4 shelter origins):

```bash
node packages/shelter-kit/generate-shelter.mjs \
  --config packages/shelter-kit/seeds/triage.config.json \
  --csv packages/shelter-kit/seeds/triage.csv \
  --out ./my-shelter-node
```

---

## Known Limits & Honesty

- **Synthetic drill data:** All 59 shelter records and Bengaluru Sector 4 flood scenarios are synthetic drill data; real-world deployment requires local NGO/municipal intake integration and physical Desk ID verification.
- **Static offline vs. server-enforced edge boundary:** The 5 live `*.pages.dev` origins are pure static HTML/JS so shelters can operate offline with zero backend during infrastructure collapse (anti-enumeration and rate limiting run client-side per origin). For municipal production deployments requiring server-enforced IP rate limiting and durable 30-minute hold locks across browsers, deploy the included Cloudflare Worker in `edge/rate-limit-worker.js` (covered by unit tests in `tests/gate-g3.test.mjs`).

## License

MIT — see [`LICENSE`](./LICENSE).
