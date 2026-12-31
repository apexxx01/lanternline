# LanternLine — < 1:50 Real-Voice Demo Video Script & Shotlist

**Strict Contest Rules Check:**
- Duration: **Target `1:45 – 1:52`** (MUST be strictly under `2:00`).
- Audio: **Your real human voice** (NO AI TTS, NO background copyrighted music).
- Visuals: **100% live browser footage** on your live Hub (`lanternline-hub.pages.dev`) — no slides, no third-party trademarks/logos.
- Upload: **Public** YouTube video so Davos judges never hit a permissions wall.

---

## Pre-Recording Setup (60 seconds)
1. Open Chrome at `1440×900` (100% zoom, bookmarks bar hidden, Dark Mode).
2. Open `https://lanternline-hub.pages.dev` in Tab 1.
3. Open St. Jude's live JWKS endpoint (`/.well-known/jwks.json` on `lanternline-shelter-gym.pages.dev`) in Tab 2 so you can flash the live server-owned public P-256 key for 3 seconds.
4. Record with QuickTime (`Cmd + Shift + 5` → Record Selected Portion) or OBS using your MacBook mic in a quiet room. Speak at a calm, confident, human pace.

---

## Second-by-Second Shotlist & Spoken Script (Total: ~1:48)

### [0:00 – 0:18] The Hook & Why the Open Agentic Web Must Exist
**Visual:** Start on `https://lanternline-hub.pages.dev` (Calm Parent Crisis Mode, SVG flood map visible). Gently hover over the `0 bytes Direct PII Sent` counter and the 4 sovereign shelter pins.
**Say:**
> "After a flash flood cuts cell towers, Meera is looking for her eight-year-old son Aarav across four emergency shelters. None of those shelters can publish a central database of unaccompanied minors online — a public roster of separated children is a gift to traffickers. LanternLine solves this with a five-origin Open Agentic Web mesh: every shelter stays sovereign on its own HTTPS origin, and zero bytes of direct PII ever leave Meera's browser."

### [0:18 – 0:42] Stage 1: Constant-Shape Blind Filter (0 Bits Presence Leaked)
**Visual:** Point to the 4 coarse bucket fields (`7–9 yrs`, `Red`, `Kannada`, `Sector 4`) vs. the green sealed `sly_data` vault (`Aarav Kulkarni`, `Chintu`, phone). Click **Search 4 Sovereign Shelters**. Show all 4 shelter cards turning amber (`Challenge Issued`) with indistinguishable nonces.
**Say:**
> "In Step 1, Meera sends only four coarse buckets — age band, clothing color, language, and zone. Her son's name, birthmark, phone, and private family nickname stay sealed in browser `sly_data`. Notice something critical: all four shelters return identical challenge nonces. Non-matching shelters issue cryptographic decoy nonces, so Stage 1 leaks zero bits about which shelter actually holds a child."

### [0:42 – 1:06] Stage 2: Typo-Tolerant PBKDF2 Challenge + Stage 3: Shelter-Signed ES256 Hold
**Visual:** Click **Verify Private Family Nickname Across Shelters (PBKDF2)**. Watch `St. Jude School Gym Shelter` light up green (`Verified Match`) on the SVG map while the other 3 shelters stay unmatched. Click **Step 3: Confirm 30-Min Coordinator Hold**, click OK on the confirmation dialog, and show the green **Shelter-Signed ES256 Pass** (`CB-...`) + `Issuer JWKS` line.
**Say:**
> "In Step 2, the browser computes a 210,000-iteration PBKDF2-HMAC-SHA256 proof from `sly_data` — with phonetic typo tolerance for panicked parents — and verifies it server-side against each shelter's live Cloudflare Edge Worker. Plaintext never leaves the browser. Only St. Jude School Gym confirms a match. In Step 3, Meera explicitly confirms a 30-minute Desk B hold and gets an ECDSA P-256 pass signed by St. Jude's own server key — with physical custody strictly requiring government ID at the desk."

### [1:06 – 1:34] Judge & Security Audit Drawer (`J`) + Live Shelter JWKS Proof
**Visual:** Press `J` to slide open the **Judge & Security Audit Drawer**.
1. Scroll briefly over the **Live Outgoing Wire Log** (`0 bytes` direct PII).
2. Click **Simulate Scraper Attack** → show `HTTP 400 BLOCKED (WILDCARD_BLOCKED)`.
3. Click **Simulate Unauthorized Caller (Wrong Secret)** → show `403 CHALLENGE_PROOF_MISMATCH` + Human-Desk Escalation.
4. Click **Verify Against Shelter JWKS** (`VALID ✓`), then click **Test 1-Byte Tamper** (`1-BYTE TAMPER DETECTED ✓`).
5. Quickly flash Tab 2 (`/.well-known/jwks.json` on `lanternline-shelter-gym.pages.dev`) for 3 seconds.
**Say:**
> "Pressing `J` opens the Judge Audit Drawer so Meera's crisis screen stays calm. Here's the live wire log confirming zero PII sent. Watch the shelter Edge Worker hard-block a wildcard roster scraper, block an unauthorized caller guessing the wrong family secret, verify our ES256 pass live against St. Jude's published `jwks.json` endpoint, and immediately reject a one-byte tampered payload."

### [1:34 – 1:48] Shelter Kit, Receipts & Close
**Visual:** Scroll down 1 notch in the Audit Drawer to show the **Zero-CLI Volunteer Shelter Kit Builder**, click **Build Node Preview**, then close back to the calm SVG map.
**Say:**
> "Every shelter can deploy its own sovereign node from a local CSV using our MIT Shelter Kit with zero developer tools. All five live HTTPS origins pass Cognizant's Stage 1 conformance checker with zero warnings and 76 passing automated tests. LanternLine: reunite families after disasters without putting a single child's name on the internet."

---

## Final Check Before Uploading
- [ ] Total length strictly under `1:55` (well below the `2:00` hard cap).
- [ ] Clear real human voice, zero clipping, zero copyrighted music.
- [ ] Public YouTube link tested in an Incognito window.
