// Monochrome Sovereign Vault Radar & Live JWKS Probe (Zero Neon Slop)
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
      ctx.strokeStyle = `rgba(${fg}, ${i === 4 ? 0.55 : 0.16})`;
      ctx.lineWidth = i === 4 ? 1.4 : 0.8;
      ctx.stroke();
    }

    // Crosshairs
    ctx.strokeStyle = `rgba(${fg}, 0.14)`;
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
    ctx.fillStyle = `rgba(${fg}, 0.12)`;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(maxR, 0);
    ctx.strokeStyle = `rgba(${fg}, 0.88)`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // Sealed square markers
    const t = performance.now() * 0.002;
    for (const n of nodes) {
      const x = cx + Math.cos(n.a + t * 0.04) * maxR * n.r;
      const y = cy + Math.sin(n.a + t * 0.04) * maxR * n.r;
      const a = 0.35 + 0.45 * Math.sin(t * 2 + n.p);
      ctx.fillStyle = `rgba(${fg}, ${a})`;
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }

    // Center square vault seal
    ctx.fillStyle = `rgb(${fg})`;
    ctx.fillRect(cx - 5, cy - 5, 10, 10);

    if (pulse > 0) {
      const pr = maxR * (1.15 - pulse * 0.85);
      ctx.beginPath();
      ctx.setLineDash(pulseType === "attack" ? [4, 4] : []);
      ctx.arc(cx, cy, pr, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${fg}, ${pulse})`;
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
          jwksBadge.textContent = `EDGE JWKS LIVE · ${key.alg || "ES256"} · ${key.kid}`;
          jwksBadge.classList.add("jwks-live");
        }
      })
      .catch(() => {
        jwksBadge.textContent = "EDGE JWKS READY · ES256 P-256";
      });
  }
})();
