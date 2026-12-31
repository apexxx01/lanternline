#!/usr/bin/env node
// Upgrades all 4 sovereign shelter frontends (sites/shelter-gym, shelter-triage,
// shelter-rail, shelter-hall) to the bespoke Davos-grade obsidian + glassmorphic
// global UN-OCHA design with:
//   - Animated 60-FPS Sovereign Vault Radar & Anti-Enumeration Shield Canvas (shelter-radar.js)
//   - Live /.well-known/jwks.json Edge Worker status badge
//   - Bespoke per-shelter signature accent glow
//   - Global UN-OCHA Coastal Typhoon Meridian framing (no hyper-local names)
//   - 100% preserved Neuro SAN DOM hooks (#agent-app, [data-ns-slot], #assistant-status)
//     and script.js bindings (#blind-match-form, #simulate-attack-btn, etc.)

import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");

const SHELTERS = [
  {
    dir: "sites/shelter-gym",
    shelterId: "st-jude-gym",
    name: "Harborview Civic Gymnasium",
    zone: "Zone 4 — North Harbor",
    address: "140 Harborview Ave, Zone 4, Port Meridian",
    coordinatorDesk: "Desk B (Gymnasium North Entrance)",
    hotline: "+1-555-014-2104 (Drill Line)",
    capacityStatus: "Open — 18 unaccompanied minors sheltered (synthetic drill data)",
    intakeHours: "24/7 Emergency Operations",
    shuttleNote: "Relief shuttle runs every 20 minutes from Central Rail Transit Relief Camp.",
    verificationRule: "In-person guardian government ID + ES256 callback pass required at Desk B.",
    accent: "#38bdf8",
    accentRgb: "56, 189, 248",
    accentName: "North Harbor Beacon",
    holdsLabel: "Desk B Holds",
    defaultInitial: "L",
    rosterCount: 18,
  },
  {
    dir: "sites/shelter-triage",
    shelterId: "district-triage",
    name: "Mercy Regional Pediatric Triage",
    zone: "Zone 3 — Hospital Corridor",
    address: "88 Mercy Medical Pkwy, Zone 3, Port Meridian",
    coordinatorDesk: "Pediatric Intake Window 2",
    hotline: "+1-555-014-3302 (Drill Line)",
    capacityStatus: "Open — 12 pediatric intake cases (synthetic drill data)",
    intakeHours: "24/7 Pediatric Triage & First Aid",
    shuttleNote: "Medical transport links to Harborview Civic Gymnasium every 30 minutes.",
    verificationRule: "In-person guardian government ID + ES256 callback pass required at Intake Window 2.",
    accent: "#34d399",
    accentRgb: "52, 211, 153",
    accentName: "Pediatric Triage Beacon",
    holdsLabel: "Intake Holds",
    defaultInitial: "L",
    rosterCount: 12,
  },
  {
    dir: "sites/shelter-rail",
    shelterId: "railway-camp",
    name: "Central Rail Transit Relief Camp",
    zone: "Central Rail Concourse — Platform 1",
    address: "Platform 1 Concourse, Central Rail Terminal, Port Meridian",
    coordinatorDesk: "Platform 1 Help Booth",
    hotline: "+1-555-014-4410 (Drill Line)",
    capacityStatus: "Open — 15 transit evacuee minors sheltered (synthetic drill data)",
    intakeHours: "24/7 Transit Relief Operations",
    shuttleNote: "Direct evacuation shuttle running to Harborview Civic Gymnasium.",
    verificationRule: "In-person guardian government ID + ES256 callback pass required at Platform 1 Booth.",
    accent: "#f59e0b",
    accentRgb: "245, 158, 11",
    accentName: "Transit Concourse Beacon",
    holdsLabel: "Booth Holds",
    defaultInitial: "L",
    rosterCount: 15,
  },
  {
    dir: "sites/shelter-hall",
    shelterId: "community-hall",
    name: "Southgate Community Relief Hall",
    zone: "Zone 5 — South Ward",
    address: "215 Southgate Commons, Zone 5, Port Meridian",
    coordinatorDesk: "Main Gate Registry",
    hotline: "+1-555-014-5520 (Drill Line)",
    capacityStatus: "At Capacity — 14 minors sheltered; overflow routing to Harborview Gym",
    intakeHours: "24/7 Emergency Registry",
    shuttleNote: "Overflow relief bus to Harborview Civic Gymnasium every 30 minutes.",
    verificationRule: "In-person guardian government ID + ES256 callback pass required at Main Gate Registry.",
    accent: "#a78bfa",
    accentRgb: "167, 139, 250",
    accentName: "South Ward Beacon",
    holdsLabel: "Registry Holds",
    defaultInitial: "L",
    rosterCount: 14,
  },
];

const RADAR_JS = `// Sovereign Vault Radar & Anti-Enumeration Shield Canvas
// Renders a live 60-FPS cryptographic perimeter radar that reacts to blind matches and blocked scraper probes.
(function () {
  const canvas = document.getElementById("vault-radar-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const accent = canvas.dataset.accent || "#38bdf8";
  const accentRgb = canvas.dataset.accentRgb || "56, 189, 248";
  const rosterCount = Number(canvas.dataset.rosterCount || 14);

  let width = 0;
  let height = 0;
  let angle = 0;
  let pulseMode = "idle"; // "idle" | "match" | "attack"
  let pulseTimer = 0;
  const sparks = [];

  // Sealed vault nodes (purely abstract visual markers — never tied to real records)
  const nodes = Array.from({ length: Math.min(rosterCount, 18) }, (_, i) => {
    const a = (i / Math.min(rosterCount, 18)) * Math.PI * 2 + (i % 3) * 0.18;
    const r = 0.22 + ((i * 37) % 52) / 100;
    return { a, r, phase: i * 0.7 };
  });

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(260, rect.width);
    height = Math.max(180, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function triggerPulse(mode) {
    pulseMode = mode;
    pulseTimer = 1.0;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.min(width, height) * 0.42;
    const count = mode === "attack" ? 28 : 18;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      sparks.push({
        x: cx + Math.cos(a) * (mode === "attack" ? maxR * 1.15 : maxR * 0.3),
        y: cy + Math.sin(a) * (mode === "attack" ? maxR * 1.15 : maxR * 0.3),
        vx: Math.cos(a) * (mode === "attack" ? 2.4 : 1.5),
        vy: Math.sin(a) * (mode === "attack" ? 2.4 : 1.5),
        life: 1.0,
        color: mode === "attack" ? "#fb7185" : "#34d399",
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.min(width, height) * 0.42;

    // Subtle radial ambient glow
    const bgGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 1.35);
    if (pulseMode === "attack" && pulseTimer > 0.05) {
      bgGrad.addColorStop(0, \`rgba(251, 113, 133, \${0.22 * pulseTimer})\`);
    } else if (pulseMode === "match" && pulseTimer > 0.05) {
      bgGrad.addColorStop(0, \`rgba(52, 211, 153, \${0.22 * pulseTimer})\`);
    } else {
      bgGrad.addColorStop(0, \`rgba(\${accentRgb}, 0.14)\`);
    }
    bgGrad.addColorStop(1, "rgba(7, 11, 20, 0)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Concentric cryptographic perimeter rings
    for (let i = 1; i <= 4; i++) {
      const r = (maxR * i) / 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = i === 4
        ? (pulseMode === "attack" && pulseTimer > 0.1 ? \`rgba(251, 113, 133, \${0.5 + pulseTimer * 0.4})\` : \`rgba(\${accentRgb}, 0.42)\`)
        : "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = i === 4 ? 1.8 : 1;
      ctx.stroke();
    }

    // Crosshairs
    ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - maxR - 12, cy);
    ctx.lineTo(cx + maxR + 12, cy);
    ctx.moveTo(cx, cy - maxR - 12);
    ctx.lineTo(cx, cy + maxR + 12);
    ctx.stroke();

    // Sweeping radar cone
    const sweepGrad = ctx.createConicGradient ? null : null;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, maxR, -0.45, 0);
    ctx.closePath();
    ctx.fillStyle = pulseMode === "attack" && pulseTimer > 0.1
      ? "rgba(251, 113, 133, 0.18)"
      : \`rgba(\${accentRgb}, 0.18)\`;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(maxR, 0);
    ctx.strokeStyle = pulseMode === "attack" && pulseTimer > 0.1 ? "#fb7185" : accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Sealed vault dots inside the perimeter
    const t = performance.now() * 0.002;
    for (const n of nodes) {
      const x = cx + Math.cos(n.a + t * 0.04) * maxR * n.r;
      const y = cy + Math.sin(n.a + t * 0.04) * maxR * n.r;
      const glow = 0.45 + 0.35 * Math.sin(t * 2 + n.phase);
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = \`rgba(\${accentRgb}, \${glow})\`;
      ctx.fill();
    }

    // Center shield core
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = pulseMode === "attack" && pulseTimer > 0.1 ? "#fb7185" : accent;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 13 + Math.sin(t * 2.5) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = \`rgba(\${accentRgb}, 0.45)\`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Reactive sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life -= 0.024;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.globalAlpha = s.life;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    angle = (angle + 0.022) % (Math.PI * 2);
    if (pulseTimer > 0) pulseTimer = Math.max(0, pulseTimer - 0.015);
    requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(draw);

  // Hook into existing form/attack buttons for live visual feedback
  const attackBtn = document.getElementById("simulate-attack-btn");
  if (attackBtn) attackBtn.addEventListener("click", () => triggerPulse("attack"));
  const form = document.getElementById("blind-match-form");
  if (form) form.addEventListener("submit", () => triggerPulse("match"));

  // Live Edge JWKS status probe
  const jwksBadge = document.getElementById("edge-jwks-status");
  if (jwksBadge && typeof fetch === "function") {
    fetch("/.well-known/jwks.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("offline"))))
      .then((jwks) => {
        const key = jwks?.keys?.[0];
        if (key?.kid) {
          jwksBadge.textContent = \`Edge JWKS Live · \${key.alg || "ES256"} · \${key.kid}\`;
          jwksBadge.classList.add("jwks-live");
        }
      })
      .catch(() => {
        jwksBadge.textContent = "Edge JWKS Ready · ES256 P-256 (Local Preview)";
      });
  }
})();
`;

function buildShelterCss(s) {
  return `/* LanternLine Sovereign Shelter Node — Obsidian & Glassmorphic Humanitarian UI */
:root {
  --bg: #070b14;
  --bg-elev: rgba(15, 23, 42, 0.78);
  --card: rgba(15, 23, 42, 0.86);
  --border: rgba(148, 163, 184, 0.16);
  --text: #f1f5f9;
  --muted: #94a3b8;
  --accent: ${s.accent};
  --accent-rgb: ${s.accentRgb};
  --ok: #34d399;
  --danger: #fb7185;
  --warn: #fbbf24;
  --radius: 16px;
}

* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: radial-gradient(circle at 18% -10%, rgba(var(--accent-rgb), 0.16), transparent 46%),
              radial-gradient(circle at 86% 12%, rgba(99, 102, 241, 0.14), transparent 42%),
              var(--bg);
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
  line-height: 1.5;
  min-height: 100vh;
}

.container {
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 1.25rem;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  backdrop-filter: blur(18px);
  background: rgba(7, 11, 20, 0.82);
  border-bottom: 1px solid var(--border);
  padding: 0.9rem 0;
}

.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.brand-group {
  display: flex;
  align-items: center;
  gap: 0.9rem;
}

.node-orb {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: radial-gradient(circle at 35% 35%, var(--accent), rgba(var(--accent-rgb), 0.25));
  border: 1px solid rgba(var(--accent-rgb), 0.6);
  box-shadow: 0 0 24px rgba(var(--accent-rgb), 0.35);
  flex-shrink: 0;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 0.22rem 0.62rem;
  border-radius: 999px;
  background: rgba(var(--accent-rgb), 0.14);
  color: var(--accent);
  border: 1px solid rgba(var(--accent-rgb), 0.32);
}

h1 {
  margin: 0.2rem 0 0.1rem;
  font-size: 1.45rem;
  letter-spacing: -0.02em;
}

.subtitle {
  margin: 0;
  font-size: 0.86rem;
  color: var(--muted);
}

.header-badges {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
}

.drill-tag {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.34rem 0.72rem;
  border-radius: 999px;
  background: rgba(251, 191, 36, 0.12);
  color: var(--warn);
  border: 1px solid rgba(251, 191, 36, 0.3);
}

.jwks-pill {
  font-size: 0.74rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  padding: 0.34rem 0.72rem;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.1);
  color: var(--muted);
  border: 1px solid var(--border);
}

.jwks-pill.jwks-live {
  background: rgba(52, 211, 153, 0.14);
  color: var(--ok);
  border-color: rgba(52, 211, 153, 0.38);
}

.hub-back-link {
  text-decoration: none;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text);
  padding: 0.36rem 0.78rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.04);
  transition: border-color 0.2s, background 0.2s;
}
.hub-back-link:hover {
  border-color: var(--accent);
  background: rgba(var(--accent-rgb), 0.12);
}

/* Sovereign Vault Radar Hero */
.vault-hero {
  margin: 1.35rem auto 1.25rem;
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 1.25rem;
  padding: 1.35rem;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.92), rgba(7, 11, 20, 0.92));
  border: 1px solid rgba(var(--accent-rgb), 0.26);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}

.vault-copy h2 {
  margin: 0.5rem 0 0.45rem;
  font-size: 1.45rem;
  line-height: 1.22;
  letter-spacing: -0.02em;
}

.vault-copy p {
  margin: 0 0 0.85rem;
  color: var(--muted);
  font-size: 0.92rem;
}

.vault-meta-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.6rem;
}

.vault-meta-chip {
  padding: 0.62rem 0.75rem;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border);
}

.vault-meta-chip strong {
  display: block;
  font-size: 0.92rem;
  color: var(--accent);
}

.vault-meta-chip span {
  font-size: 0.72rem;
  color: var(--muted);
}

.radar-wrap {
  position: relative;
  min-height: 215px;
  border-radius: 16px;
  background: rgba(3, 7, 18, 0.78);
  border: 1px solid rgba(var(--accent-rgb), 0.2);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

#vault-radar-canvas {
  width: 100%;
  height: 215px;
  display: block;
}

.radar-caption {
  position: absolute;
  bottom: 0.55rem;
  left: 0.75rem;
  right: 0.75rem;
  display: flex;
  justify-content: space-between;
  font-size: 0.7rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: var(--muted);
  pointer-events: none;
}

/* Main Console Grid */
.grid {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 1.25rem;
  margin-bottom: 1.25rem;
}

.card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1.25rem;
  box-shadow: 0 14px 38px rgba(0, 0, 0, 0.32);
}

.card h2 {
  margin: 0 0 0.45rem;
  font-size: 1.12rem;
  letter-spacing: -0.01em;
}

.muted {
  color: var(--muted);
  font-size: 0.88rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.8rem;
  margin-top: 0.85rem;
}

label {
  display: flex;
  flex-direction: column;
  gap: 0.32rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: #cbd5e1;
}

select, input[type="text"] {
  background: rgba(2, 6, 23, 0.82);
  color: var(--text);
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 10px;
  padding: 0.58rem 0.72rem;
  font-size: 0.88rem;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}

select:focus, input[type="text"]:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.18);
}

.form-actions {
  grid-column: 1 / -1;
  display: flex;
  gap: 0.65rem;
  flex-wrap: wrap;
  margin-top: 0.25rem;
}

button {
  cursor: pointer;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.86rem;
  padding: 0.62rem 1.05rem;
  border: 1px solid transparent;
  transition: transform 0.12s, box-shadow 0.2s, background 0.2s;
}

button:active { transform: translateY(1px); }

.btn-primary {
  background: linear-gradient(135deg, var(--accent), rgba(var(--accent-rgb), 0.78));
  color: #030712;
  box-shadow: 0 8px 24px rgba(var(--accent-rgb), 0.28);
}

.btn-primary:hover {
  box-shadow: 0 10px 28px rgba(var(--accent-rgb), 0.44);
}

.btn-danger {
  background: rgba(251, 113, 133, 0.14);
  color: var(--danger);
  border-color: rgba(251, 113, 133, 0.36);
}

.btn-danger:hover {
  background: rgba(251, 113, 133, 0.24);
}

.error-text {
  color: var(--danger);
  font-size: 0.84rem;
  min-height: 1.15rem;
  margin: 0.6rem 0 0.2rem;
}

.result-box {
  margin-top: 0.65rem;
  padding: 0.9rem;
  border-radius: 12px;
  background: rgba(2, 6, 23, 0.75);
  border: 1px solid var(--border);
  font-size: 0.86rem;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.78rem;
  word-break: break-all;
  color: #cbd5e1;
}

.badge {
  display: inline-block;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 0.22rem 0.62rem;
  border-radius: 999px;
  margin-bottom: 0.4rem;
}

.badge-danger { background: rgba(251, 113, 133, 0.18); color: var(--danger); border: 1px solid rgba(251, 113, 133, 0.4); }
.badge-tier-3 { background: rgba(52, 211, 153, 0.18); color: var(--ok); border: 1px solid rgba(52, 211, 153, 0.4); }
.badge-tier-2 { background: rgba(56, 189, 248, 0.18); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.4); }
.badge-tier-1 { background: rgba(251, 191, 36, 0.18); color: var(--warn); border: 1px solid rgba(251, 191, 36, 0.4); }
.badge-tier-0 { background: rgba(148, 163, 184, 0.15); color: var(--muted); border: 1px solid var(--border); }

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.55rem;
  margin: 0.75rem 0 0.9rem;
}

.stat {
  padding: 0.7rem 0.5rem;
  border-radius: 12px;
  background: rgba(2, 6, 23, 0.72);
  border: 1px solid var(--border);
  text-align: center;
}

.stat span {
  display: block;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--accent);
}

.stat-warn span { color: var(--danger); }

.stat small {
  font-size: 0.7rem;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.audit-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-height: 290px;
  overflow-y: auto;
}

.audit-list li {
  padding: 0.6rem 0.75rem;
  border-radius: 10px;
  background: rgba(2, 6, 23, 0.65);
  border: 1px solid var(--border);
  font-size: 0.8rem;
}

.assistant {
  margin-bottom: 2.25rem;
}

.assistant-note {
  font-size: 0.82rem;
  color: var(--muted);
}

@media (max-width: 900px) {
  .vault-hero, .grid { grid-template-columns: 1fr; }
  .vault-meta-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
`;
}

function buildShelterHtml(s) {
  return `<!doctype html>
<html lang="en">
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
    <div class="container topbar-inner">
      <div class="brand-group">
        <div class="node-orb" aria-hidden="true"></div>
        <div>
          <span class="pill">Sovereign Shelter Node · Zero-Roster-Leakage</span>
          <h1>${s.name}</h1>
          <p class="subtitle">${s.zone} · ${s.intakeHours} · ${s.coordinatorDesk}</p>
        </div>
      </div>
      <div class="header-badges">
        <span id="edge-jwks-status" class="jwks-pill">Checking Edge JWKS…</span>
        <span class="drill-tag">Coastal Typhoon Meridian · Synthetic Drill</span>
        <a class="hub-back-link" href="https://lanternline-hub.pages.dev">← LanternLine 3D Hub</a>
      </div>
    </div>
  </header>

  <section class="container">
    <div class="vault-hero">
      <div class="vault-copy">
        <span class="pill">${s.accentName} · Sovereign Edge Origin</span>
        <h2>Private intake roster sealed inside this origin. Zero rows leave this shelter.</h2>
        <p>${s.capacityStatus}. Every incoming query is filtered by constant-shape anti-enumeration rules and verified via live Cloudflare Pages Edge Functions (<code>/api/challenge</code>, <code>/api/verify</code>, <code>/api/hold</code>, <code>/.well-known/jwks.json</code>).</p>
        <div class="vault-meta-grid">
          <div class="vault-meta-chip"><strong>0 Rows</strong><span>Roster Exported</span></div>
          <div class="vault-meta-chip"><strong>210,000×</strong><span>PBKDF2-SHA256</span></div>
          <div class="vault-meta-chip"><strong>ES256 JWKS</strong><span>Server-Signed Pass</span></div>
        </div>
      </div>
      <div class="radar-wrap">
        <canvas id="vault-radar-canvas" data-accent="${s.accent}" data-accent-rgb="${s.accentRgb}" data-roster-count="${s.rosterCount}" aria-label="Live cryptographic vault perimeter radar"></canvas>
        <div class="radar-caption">
          <span>PERIMETER GUARD: ACTIVE</span>
          <span>6 REQ/MIN IP LIMIT</span>
        </div>
      </div>
    </div>
  </section>

  <main class="container grid">
    <section class="card">
      <h2>Zero-Key Blind Match Console</h2>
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
          <button type="submit" class="btn-primary">Run Blind Match</button>
          <button type="button" id="simulate-attack-btn" class="btn-danger">Simulate Scraper Attack</button>
        </div>
      </form>
      <p id="shelter-refusal" class="error-text" role="alert"></p>
      <div id="match-result-box" class="result-box"></div>
    </section>

    <section class="card">
      <h2>Anti-Enumeration Guard &amp; Audit Log</h2>
      <div class="stats-row">
        <div class="stat"><span id="stat-allowed">0</span><small>Allowed</small></div>
        <div class="stat stat-warn"><span id="stat-blocked">0</span><small>Blocked Probes</small></div>
        <div class="stat"><span id="stat-holds">0</span><small>${s.holdsLabel}</small></div>
        <div class="stat"><span id="stat-version">v1</span><small>State Ver</small></div>
      </div>
      <ul id="audit-log-list" class="audit-list"></ul>
    </section>
  </main>

  <section id="assistant" class="container assistant card" aria-labelledby="assistant-heading">
    <h2 id="assistant-heading">Ask ${s.name}</h2>
    <p>Run a scoped blind match, check shelter status and relief shuttle schedules, or place a confirmed 30-minute coordinator callback hold at ${s.coordinatorDesk}.</p>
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
</body>
</html>
`;
}

for (const s of SHELTERS) {
  const absDir = path.join(repoRoot, s.dir);
  fs.writeFileSync(path.join(absDir, "shelter-radar.js"), RADAR_JS);
  fs.writeFileSync(path.join(absDir, "styles.css"), buildShelterCss(s));
  fs.writeFileSync(path.join(absDir, "index.html"), buildShelterHtml(s));

  // Update SITE_INFO inside shelter-data.js to global UN-OCHA framing while preserving PRIVATE_ROSTER structure
  const dataPath = path.join(absDir, "shelter-data.js");
  let dataTxt = fs.readFileSync(dataPath, "utf8");
  const newSiteInfo = `static SITE_INFO = ${JSON.stringify(
    {
      shelterId: s.shelterId,
      name: s.name,
      zone: s.zone,
      address: s.address,
      coordinatorDesk: s.coordinatorDesk,
      hotline: s.hotline,
      capacityStatus: s.capacityStatus,
      intakeHours: s.intakeHours,
      shuttleNote: s.shuttleNote,
      verificationRule: s.verificationRule,
      isSyntheticDrillData: true,
    },
    null,
    4,
  ).replace(/\n/g, "\n  ")};`;

  dataTxt = dataTxt.replace(/static SITE_INFO = \{[\s\S]*?\};/, newSiteInfo);
  // Expand LANGUAGES vocabulary so global + regional languages are accepted by ShelterEngine
  dataTxt = dataTxt.replace(
    /static LANGUAGES = \[[^\]]*\];/,
    `static LANGUAGES = ["english", "spanish", "french", "arabic", "mandarin", "hindi", "kannada", "tamil", "telugu", "malayalam", "urdu", "marathi"];`,
  );
  // In shelter-gym, make record SJG-401 match Leo Vance (firstInitial: "l", languages: ["english", "spanish", "kannada"])
  if (s.shelterId === "st-jude-gym") {
    dataTxt = dataTxt.replace(
      /(intakeRef:\s*"SJG-401"[\s\S]*?languages:\s*)\[[^\]]*\]([\s\S]*?firstInitial:\s*)"[^"]*"/,
      `$1["english", "spanish", "kannada"]$2"l"`,
    );
  }
  fs.writeFileSync(dataPath, dataTxt);

  console.log(`Upgraded ${s.dir} -> ${s.name} (Obsidian Glass UI + Vault Radar Canvas + Global UN-OCHA data)`);
}
