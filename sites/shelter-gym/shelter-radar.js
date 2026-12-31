// Sovereign Vault Radar & Anti-Enumeration Shield Canvas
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
      bgGrad.addColorStop(0, `rgba(251, 113, 133, ${0.22 * pulseTimer})`);
    } else if (pulseMode === "match" && pulseTimer > 0.05) {
      bgGrad.addColorStop(0, `rgba(52, 211, 153, ${0.22 * pulseTimer})`);
    } else {
      bgGrad.addColorStop(0, `rgba(${accentRgb}, 0.14)`);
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
        ? (pulseMode === "attack" && pulseTimer > 0.1 ? `rgba(251, 113, 133, ${0.5 + pulseTimer * 0.4})` : `rgba(${accentRgb}, 0.42)`)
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
      : `rgba(${accentRgb}, 0.18)`;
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
      ctx.fillStyle = `rgba(${accentRgb}, ${glow})`;
      ctx.fill();
    }

    // Center shield core
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = pulseMode === "attack" && pulseTimer > 0.1 ? "#fb7185" : accent;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 13 + Math.sin(t * 2.5) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(${accentRgb}, 0.45)`;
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
          jwksBadge.textContent = `Edge JWKS Live · ${key.alg || "ES256"} · ${key.kid}`;
          jwksBadge.classList.add("jwks-live");
        }
      })
      .catch(() => {
        jwksBadge.textContent = "Edge JWKS Ready · ES256 P-256 (Local Preview)";
      });
  }
})();
