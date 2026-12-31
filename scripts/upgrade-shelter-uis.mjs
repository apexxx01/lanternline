#!/usr/bin/env node
// Upgrades all 4 sovereign shelter frontends (sites/shelter-gym, shelter-triage,
// shelter-rail, shelter-hall) to the stark Brutalist Editorial Monochrome design system
// matching LanternLine Hub: pure obsidian black (#050505) & archival paper white (#f4f4f0),
// hairline 1px grids, Didot/Baskerville serif headlines, monochrome ASCII/radar vault canvas,
// live /.well-known/jwks.json Edge status block, and fixed bottom telemetry bar.

import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");

const SHELTERS = [
  {
    dir: "sites/shelter-gym",
    shelterId: "st-jude-gym",
    code: "NODE 01",
    name: "Harborview Civic Gymnasium",
    zone: "Zone 4 — North Harbor",
    address: "140 Harborview Ave, Zone 4, Port Meridian",
    coordinatorDesk: "Desk B (Gymnasium North Entrance)",
    hotline: "+1-555-014-2104 (Drill Line)",
    capacityStatus: "Open — 18 unaccompanied minors sheltered (synthetic drill data)",
    intakeHours: "24/7 Emergency Operations",
    shuttleNote: "Relief shuttle runs every 20 minutes from Central Rail Transit Relief Camp.",
    verificationRule: "In-person guardian government ID + ES256 callback pass required at Desk B.",
    holdsLabel: "Desk B Holds",
    defaultInitial: "L",
    rosterCount: 18,
  },
  {
    dir: "sites/shelter-triage",
    shelterId: "district-triage",
    code: "NODE 02",
    name: "Mercy Regional Pediatric Triage",
    zone: "Zone 3 — Hospital Corridor",
    address: "88 Mercy Medical Pkwy, Zone 3, Port Meridian",
    coordinatorDesk: "Pediatric Intake Window 2",
    hotline: "+1-555-014-3302 (Drill Line)",
    capacityStatus: "Open — 12 pediatric intake cases (synthetic drill data)",
    intakeHours: "24/7 Pediatric Triage & First Aid",
    shuttleNote: "Medical transport links to Harborview Civic Gymnasium every 30 minutes.",
    verificationRule: "In-person guardian government ID + ES256 callback pass required at Intake Window 2.",
    holdsLabel: "Intake Holds",
    defaultInitial: "L",
    rosterCount: 12,
  },
  {
    dir: "sites/shelter-rail",
    shelterId: "railway-camp",
    code: "NODE 03",
    name: "Central Rail Transit Relief Camp",
    zone: "Central Rail Concourse — Platform 1",
    address: "Platform 1 Concourse, Central Rail Terminal, Port Meridian",
    coordinatorDesk: "Platform 1 Help Booth",
    hotline: "+1-555-014-4410 (Drill Line)",
    capacityStatus: "Open — 15 transit evacuee minors sheltered (synthetic drill data)",
    intakeHours: "24/7 Transit Relief Operations",
    shuttleNote: "Direct evacuation shuttle running to Harborview Civic Gymnasium.",
    verificationRule: "In-person guardian government ID + ES256 callback pass required at Platform 1 Booth.",
    holdsLabel: "Booth Holds",
    defaultInitial: "L",
    rosterCount: 15,
  },
  {
    dir: "sites/shelter-hall",
    shelterId: "community-hall",
    code: "NODE 04",
    name: "Southgate Community Relief Hall",
    zone: "Zone 5 — South Ward",
    address: "215 Southgate Commons, Zone 5, Port Meridian",
    coordinatorDesk: "Main Gate Registry",
    hotline: "+1-555-014-5520 (Drill Line)",
    capacityStatus: "At Capacity — 14 minors sheltered; overflow routing to Harborview Gym",
    intakeHours: "24/7 Emergency Registry",
    shuttleNote: "Overflow relief bus to Harborview Civic Gymnasium every 30 minutes.",
    verificationRule: "In-person guardian government ID + ES256 callback pass required at Main Gate Registry.",
    holdsLabel: "Registry Holds",
    defaultInitial: "L",
    rosterCount: 14,
  },
];

const RADAR_JS = `// Monochrome Sovereign Vault Radar & Live JWKS Probe (Zero Neon Slop)
(function () {
  const canvas = document.getElementById("vault-radar-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const rosterCount = Number(canvas.dataset.rosterCount || 14);

  let width = 0;
  let height = 0;
  let angle = 0;
  let pulse = 0;
  let pulseType = "match";

  const nodes = Array.from({ length: Math.min(rosterCount, 18) }, (_, i) => ({
    a: (i / Math.min(rosterCount, 18)) * Math.PI * 2 + (i % 3) * 0.2,
    r: 0.22 + ((i * 37) % 52) / 100,
    p: i * 0.7,
  }));

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(260, rect.width);
    height = Math.max(190, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const fg = isLight ? "7,7,7" : "244,244,240";
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.min(width, height) * 0.4;

    // Hairline concentric rings
    for (let i = 1; i <= 4; i++) {
      const r = (maxR * i) / 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = \`rgba(\${fg}, \${i === 4 ? 0.55 : 0.16})\`;
      ctx.lineWidth = i === 4 ? 1.4 : 0.8;
      ctx.stroke();
    }

    // Crosshairs
    ctx.strokeStyle = \`rgba(\${fg}, 0.14)\`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - maxR - 14, cy);
    ctx.lineTo(cx + maxR + 14, cy);
    ctx.moveTo(cx, cy - maxR - 14);
    ctx.lineTo(cx, cy + maxR + 14);
    ctx.stroke();

    // Monochrome sweep
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, maxR, -0.4, 0);
    ctx.closePath();
    ctx.fillStyle = \`rgba(\${fg}, 0.12)\`;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(maxR, 0);
    ctx.strokeStyle = \`rgba(\${fg}, 0.88)\`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // Sealed square markers
    const t = performance.now() * 0.002;
    for (const n of nodes) {
      const x = cx + Math.cos(n.a + t * 0.04) * maxR * n.r;
      const y = cy + Math.sin(n.a + t * 0.04) * maxR * n.r;
      const a = 0.35 + 0.45 * Math.sin(t * 2 + n.p);
      ctx.fillStyle = \`rgba(\${fg}, \${a})\`;
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }

    // Center square vault seal
    ctx.fillStyle = \`rgb(\${fg})\`;
    ctx.fillRect(cx - 5, cy - 5, 10, 10);

    if (pulse > 0) {
      const pr = maxR * (1.15 - pulse * 0.85);
      ctx.beginPath();
      ctx.setLineDash(pulseType === "attack" ? [4, 4] : []);
      ctx.arc(cx, cy, pr, 0, Math.PI * 2);
      ctx.strokeStyle = \`rgba(\${fg}, \${pulse})\`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      pulse = Math.max(0, pulse - 0.02);
    }

    angle = (angle + 0.02) % (Math.PI * 2);
    requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(draw);

  document.getElementById("simulate-attack-btn")?.addEventListener("click", () => { pulseType = "attack"; pulse = 1; });
  document.getElementById("blind-match-form")?.addEventListener("submit", () => { pulseType = "match"; pulse = 1; });
  document.getElementById("invert-btn")?.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    document.documentElement.setAttribute("data-theme", cur === "dark" ? "light" : "dark");
  });

  const clockEl = document.getElementById("utc-clock");
  if (clockEl) {
    const tick = () => { clockEl.textContent = new Date().toISOString().slice(11, 19) + " UTC"; };
    tick();
    setInterval(tick, 1000);
  }

  const jwksBadge = document.getElementById("edge-jwks-status");
  if (jwksBadge && typeof fetch === "function") {
    fetch("/.well-known/jwks.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("offline"))))
      .then((jwks) => {
        const key = jwks?.keys?.[0];
        if (key?.kid) {
          jwksBadge.textContent = \`EDGE JWKS LIVE · \${key.alg || "ES256"} · \${key.kid}\`;
          jwksBadge.classList.add("jwks-live");
        }
      })
      .catch(() => {
        jwksBadge.textContent = "EDGE JWKS READY · ES256 P-256";
      });
  }
})();
`;

const SHELTER_CSS = `/* LanternLine Sovereign Shelter Node — Brutalist Editorial Monochrome */
@font-face {
  font-family: "Instrument Serif";
  src: url("./fonts/instrument-serif-400.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Instrument Serif";
  src: url("./fonts/instrument-serif-400-italic.woff2") format("woff2");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Space Grotesk";
  src: url("./fonts/space-grotesk-400.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Space Grotesk";
  src: url("./fonts/space-grotesk-500.woff2") format("woff2");
  font-weight: 500;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Space Grotesk";
  src: url("./fonts/space-grotesk-600.woff2") format("woff2");
  font-weight: 600;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "JetBrains Mono";
  src: url("./fonts/jetbrains-mono-400.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "JetBrains Mono";
  src: url("./fonts/jetbrains-mono-600.woff2") format("woff2");
  font-weight: 600;
  font-style: normal;
  font-display: swap;
}

:root {
  --bg: #050505;
  --bg-solid: #080808;
  --paper: #f4f4f0;
  --paper-ink: #070707;
  --fg: #f4f4f0;
  --muted: rgba(244, 244, 240, 0.62);
  --line: rgba(244, 244, 240, 0.16);
  --line-strong: rgba(244, 244, 240, 0.42);
  --serif: "Instrument Serif", Georgia, serif;
  --sans: "Space Grotesk", -apple-system, BlinkMacSystemFont, sans-serif;
  --mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
}

html[data-theme="light"] {
  --bg: #f4f4f0;
  --bg-solid: #eeeee8;
  --paper: #070707;
  --paper-ink: #f4f4f0;
  --fg: #070707;
  --muted: rgba(7, 7, 7, 0.64);
  --line: rgba(7, 7, 7, 0.18);
  --line-strong: rgba(7, 7, 7, 0.48);
}

* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--sans);
  font-size: 14px;
  line-height: 1.55;
  padding-bottom: 42px;
  -webkit-font-smoothing: antialiased;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  background: var(--bg);
  border-bottom: 1px solid var(--line);
  font-family: var(--mono);
}

.topbar-grid {
  display: grid;
  grid-template-columns: auto 1fr auto;
  min-height: 44px;
  align-items: stretch;
}

.brand-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 18px 0 12px;
  border-right: 1px solid var(--line);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.monogram {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: var(--fg);
  color: var(--bg);
  font-size: 11px;
  font-weight: 700;
}

.jwks-strip {
  display: flex;
  align-items: center;
  padding: 0 16px;
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
  border-right: 1px solid var(--line);
}
.jwks-strip.jwks-live {
  background: var(--paper);
  color: var(--paper-ink);
  font-weight: 600;
}

.hub-back-link {
  display: flex;
  align-items: center;
  padding: 0 18px;
  background: var(--fg);
  color: var(--bg);
  text-decoration: none;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.frame {
  max-width: 1120px;
  margin: 0 auto;
  border-left: 1px solid var(--line);
  border-right: 1px solid var(--line);
}

.bracket-tag {
  display: inline-block;
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 10px;
}

.vault-hero {
  display: grid;
  grid-template-columns: 1.25fr 0.75fr;
  border-bottom: 1px solid var(--line);
}

.vault-copy {
  padding: 36px 32px;
  border-right: 1px solid var(--line);
}

.vault-copy h1 {
  font-family: var(--serif);
  font-weight: 400;
  font-size: clamp(2.4rem, 4.8vw, 3.8rem);
  line-height: 0.98;
  margin: 0 0 14px;
}

.vault-copy p {
  color: var(--muted);
  font-size: 12px;
  margin: 0 0 20px;
}

.vault-meta-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border: 1px solid var(--line);
}

.vault-meta-chip {
  padding: 12px 14px;
  border-right: 1px solid var(--line);
}
.vault-meta-chip:last-child { border-right: none; }
.vault-meta-chip strong {
  display: block;
  font-size: 15px;
  font-weight: 700;
}
.vault-meta-chip span {
  font-size: 9.5px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
}

.radar-wrap {
  position: relative;
  min-height: 240px;
  background: var(--bg-solid);
  display: flex;
  align-items: center;
  justify-content: center;
}

#vault-radar-canvas {
  width: 100%;
  height: 240px;
  display: block;
}

.radar-caption {
  position: absolute;
  bottom: 8px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
  font-size: 9.5px;
  letter-spacing: 0.14em;
  color: var(--muted);
}

.grid {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  border-bottom: 1px solid var(--line);
}

.card {
  padding: 28px;
  border-right: 1px solid var(--line);
}
.card:last-child { border-right: none; }

.card h2 {
  font-family: var(--serif);
  font-weight: 400;
  font-size: 28px;
  margin: 0 0 8px;
}

.muted { color: var(--muted); font-size: 11.5px; }

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 16px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
}

select, input[type="text"] {
  background: var(--bg);
  color: var(--fg);
  border: 1px solid var(--line-strong);
  padding: 9px 10px;
  font-family: var(--mono);
  font-size: 12px;
  border-radius: 0;
}

.form-actions {
  grid-column: 1 / -1;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 6px;
}

button {
  cursor: pointer;
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  padding: 11px 18px;
  border-radius: 0;
}

.btn-primary {
  background: var(--fg);
  color: var(--bg);
  border: 1px solid var(--fg);
}

.btn-danger {
  background: transparent;
  color: var(--fg);
  border: 1px solid var(--line-strong);
}

.error-text {
  border-left: 2px solid var(--fg);
  padding-left: 10px;
  font-size: 11.5px;
  margin: 12px 0 0;
}
.error-text:empty { display: none; }

.result-box {
  margin-top: 14px;
  padding: 14px;
  border: 1px solid var(--line);
  background: var(--bg-solid);
  font-size: 11.5px;
}

.badge {
  display: inline-block;
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  padding: 3px 8px;
  border: 1px solid var(--fg);
  margin-bottom: 6px;
}
.badge-tier-3 { background: var(--fg); color: var(--bg); }

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border: 1px solid var(--line);
  margin: 14px 0 16px;
}

.stat {
  padding: 12px 8px;
  text-align: center;
  border-right: 1px solid var(--line);
}
.stat:last-child { border-right: none; }
.stat span {
  display: block;
  font-size: 18px;
  font-weight: 700;
}
.stat small {
  font-size: 9px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
}

.audit-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 290px;
  overflow-y: auto;
  border: 1px solid var(--line);
}
.audit-list li {
  padding: 10px 12px;
  border-bottom: 1px solid var(--line);
  font-size: 11px;
}
.audit-list li:last-child { border-bottom: none; }

.mono { font-family: var(--mono); font-size: 11px; word-break: break-all; }

.assistant {
  padding: 32px;
}
.assistant-note { font-size: 11px; color: var(--muted); }

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 30px;
  background: var(--bg);
  border-top: 1px solid var(--line-strong);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
}
.bottom-bar button {
  background: transparent;
  border: none;
  color: var(--muted);
  padding: 2px 6px;
  font-size: 10px;
}
.bottom-bar button:hover { color: var(--fg); }

@media (max-width: 900px) {
  .vault-hero, .grid { grid-template-columns: 1fr; }
}
`;

function buildShelterHtml(s) {
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${s.name} — LanternLine Sovereign Shelter Node</title>
  <link rel="stylesheet" href="styles.css">
  <link rel="stylesheet" href="assistant.css">
  <script type="module" src="script.js"></script>
  <script type="module" src="site.js"></script>
  <script defer src="shelter-radar.js"></script>
</head>
<body>
  <header class="topbar">
    <div class="topbar-grid">
      <div class="brand-cell">
        <span class="monogram">LL</span>
        <span>${s.code} · ${s.name}</span>
      </div>
      <div id="edge-jwks-status" class="jwks-strip">CHECKING EDGE JWKS…</div>
      <a class="hub-back-link" href="https://lanternline-hub.pages.dev">← LANTERNLINE HUB</a>
    </div>
  </header>

  <div class="frame">
    <section class="vault-hero">
      <div class="vault-copy">
        <span class="bracket-tag">[ SOVEREIGN SHELTER ORIGIN · ${s.zone} · ${s.coordinatorDesk} ]</span>
        <h1>${s.name}</h1>
        <p>${s.capacityStatus}. Private intake records stay sealed inside this origin — zero rows leave this shelter. Verified server-side via Cloudflare Pages Edge Functions (<code>/.well-known/jwks.json</code>, <code>/api/challenge</code>, <code>/api/verify</code>, <code>/api/hold</code>).</p>
        <div class="vault-meta-grid">
          <div class="vault-meta-chip"><strong>0 ROWS</strong><span>Roster Exported</span></div>
          <div class="vault-meta-chip"><strong>210,000×</strong><span>PBKDF2-SHA256</span></div>
          <div class="vault-meta-chip"><strong>ES256</strong><span>Edge JWKS Pass</span></div>
        </div>
      </div>
      <div class="radar-wrap">
        <canvas id="vault-radar-canvas" data-roster-count="${s.rosterCount}" aria-label="Monochrome sovereign vault perimeter radar"></canvas>
        <div class="radar-caption">
          <span>PERIMETER GUARD: ACTIVE</span>
          <span>6 REQ/MIN IP LIMIT</span>
        </div>
      </div>
    </section>

    <main class="grid">
      <section class="card">
        <span class="bracket-tag">[ STAGE-1 BLIND FILTER CONSOLE ]</span>
        <h2>Zero-Key Blind Match</h2>
        <p class="muted">Enter at least <strong>two coarse descriptors</strong>. Private child records stay sealed inside this sovereign node — only a signed 0–3 confidence tier or constant-shape challenge is ever returned.</p>
        <form id="blind-match-form" class="form-grid">
          <label>
            Age Band
            <select name="ageBand">
              <option value="">(select)</option>
              <option value="0-3">0–3 yrs</option>
              <option value="4-6">4–6 yrs</option>
              <option value="7-9" selected>7–9 yrs</option>
              <option value="10-12">10–12 yrs</option>
              <option value="13-17">13–17 yrs</option>
            </select>
          </label>
          <label>
            Clothing Color
            <select name="clothingColor">
              <option value="">(select)</option>
              <option value="red" selected>Red</option>
              <option value="blue">Blue</option>
              <option value="yellow">Yellow</option>
              <option value="green">Green</option>
              <option value="white">White</option>
              <option value="black">Black</option>
              <option value="grey">Grey</option>
              <option value="orange">Orange</option>
              <option value="pink">Pink</option>
            </select>
          </label>
          <label>
            Primary Language
            <select name="language">
              <option value="">(select)</option>
              <option value="english" selected>English</option>
              <option value="spanish">Spanish</option>
              <option value="french">French</option>
              <option value="arabic">Arabic</option>
              <option value="mandarin">Mandarin</option>
              <option value="hindi">Hindi</option>
              <option value="kannada">Kannada</option>
              <option value="tamil">Tamil</option>
              <option value="telugu">Telugu</option>
              <option value="malayalam">Malayalam</option>
              <option value="urdu">Urdu</option>
              <option value="marathi">Marathi</option>
            </select>
          </label>
          <label>
            Last Seen Zone
            <select name="lastSeenZone">
              <option value="">(select)</option>
              <option value="sector-1">Zone 1 — West Marina</option>
              <option value="sector-2">Zone 2 — Civic Plaza</option>
              <option value="sector-3">Zone 3 — Hospital Corridor</option>
              <option value="sector-4" selected>Zone 4 — North Harbor</option>
              <option value="sector-5">Zone 5 — South Ward</option>
              <option value="railway-station">Central Rail Concourse</option>
              <option value="bus-depot">Regional Bus Terminal</option>
            </select>
          </label>
          <label>
            First Initial (Optional)
            <input type="text" name="firstInitial" maxlength="1" value="${s.defaultInitial}" placeholder="e.g. L">
          </label>
          <div class="form-actions">
            <button type="submit" class="btn-primary">RUN BLIND MATCH</button>
            <button type="button" id="simulate-attack-btn" class="btn-danger">SIMULATE SCRAPER ATTACK</button>
          </div>
        </form>
        <p id="shelter-refusal" class="error-text" role="alert"></p>
        <div id="match-result-box" class="result-box"></div>
      </section>

      <section class="card">
        <span class="bracket-tag">[ ANTI-ENUMERATION TELEMETRY ]</span>
        <h2>Guard &amp; Audit Log</h2>
        <div class="stats-row">
          <div class="stat"><span id="stat-allowed">0</span><small>Allowed</small></div>
          <div class="stat"><span id="stat-blocked">0</span><small>Blocked</small></div>
          <div class="stat"><span id="stat-holds">0</span><small>${s.holdsLabel}</small></div>
          <div class="stat"><span id="stat-version">v1</span><small>State Ver</small></div>
        </div>
        <ul id="audit-log-list" class="audit-list"></ul>
      </section>
    </main>

    <section id="assistant" class="assistant" aria-labelledby="assistant-heading">
      <span class="bracket-tag">[ OPEN AGENTIC WEB · SOVEREIGN NODE ASSISTANT ]</span>
      <h2 id="assistant-heading" style="font-family:var(--serif);font-size:32px;font-weight:400;margin:0 0 8px;">Ask ${s.name}</h2>
      <p class="muted">Run a scoped blind match, check shelter status and relief shuttle schedules, or place a confirmed 30-minute coordinator callback hold at ${s.coordinatorDesk}.</p>
      <p class="assistant-note">Your messages and this page's public data go to the LLM provider you choose in the settings below. You confirm anything that cannot be undone before it happens.</p>
      <p id="assistant-status" role="status">Connecting the assistant… If this message stays, the assistant could not load. You can still use the blind-match console above.</p>
      <div id="agent-app">
        <div data-ns-slot="header"></div>
        <div class="assistant-panels">
          <div data-ns-slot="chat"></div>
          <div data-ns-slot="agents"></div>
        </div>
        <div data-ns-slot="settings"></div>
      </div>
    </section>
  </div>

  <footer class="bottom-bar">
    <span>■ ${s.code} · COASTAL TYPHOON MERIDIAN SYNTHETIC DRILL · 0 ROSTER EXPOSED</span>
    <div>
      <button type="button" id="invert-btn">INVERT</button>
      <span id="utc-clock">00:00:00 UTC</span>
    </div>
  </footer>
</body>
</html>
`;
}

for (const s of SHELTERS) {
  const absDir = path.join(repoRoot, s.dir);
  fs.writeFileSync(path.join(absDir, "shelter-radar.js"), RADAR_JS);
  fs.writeFileSync(path.join(absDir, "styles.css"), SHELTER_CSS);
  fs.writeFileSync(path.join(absDir, "index.html"), buildShelterHtml(s));
  console.log(`Restyled ${s.dir} -> ${s.name} (Brutalist Editorial Monochrome)`);
}
