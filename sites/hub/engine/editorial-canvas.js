// LanternLine Cinematic Ambient Motion Engine
// 1. GlyphTunnelBg (kept export name for compatibility): Subtle atmospheric lantern-amber
//    and storm-cyan light fields, drifting topographic silk contours, and floating ember dust.
// 2. renderPixelNumerals & renderScanlineChart: Crisp condensed KPI stats & luminous bar chart.

export class GlyphTunnelBg {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.enabled = true;
    this.motion = true;
    this.t = 0;
    this.mx = 0.5;
    this.my = 0.5;
    this.particles = Array.from({ length: 48 }, (_, i) => ({
      x: (i * 0.193) % 1,
      y: (i * 0.317) % 1,
      r: 0.7 + (i % 3) * 0.5,
      vx: ((i % 5) - 2) * 0.00006,
      vy: -0.00008 - (i % 4) * 0.000035,
      a: 0.14 + (i % 5) * 0.07,
      amber: i % 3 === 0,
    }));
    window.addEventListener("pointermove", (e) => {
      this.mx = e.clientX / Math.max(1, window.innerWidth);
      this.my = e.clientY / Math.max(1, window.innerHeight);
    });
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.loop();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) this.ctx.clearRect(0, 0, this.w, this.h);
  }

  setMotion(on) {
    this.motion = on;
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    if (!this.enabled) return;
    if (this.motion) this.t += 0.007;

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    ctx.clearRect(0, 0, this.w, this.h);

    const px = (this.mx - 0.5) * 32;
    const py = (this.my - 0.5) * 24;

    // 1. Atmospheric Lantern Amber & Storm Cyan ambient light fields
    const orbs = isLight
      ? [
          { x: this.w * 0.24 + Math.sin(this.t * 0.65) * 55 + px, y: this.h * 0.22 + Math.cos(this.t * 0.5) * 38 + py, r: this.w * 0.44, c: "rgba(217, 119, 6, 0.08)" },
          { x: this.w * 0.78 + Math.cos(this.t * 0.55) * 65 - px, y: this.h * 0.66 + Math.sin(this.t * 0.7) * 45 - py, r: this.w * 0.46, c: "rgba(2, 132, 199, 0.07)" },
        ]
      : [
          { x: this.w * 0.22 + Math.sin(this.t * 0.65) * 65 + px, y: this.h * 0.20 + Math.cos(this.t * 0.48) * 40 + py, r: this.w * 0.44, c: "rgba(255, 176, 32, 0.095)" },
          { x: this.w * 0.80 + Math.cos(this.t * 0.55) * 75 - px, y: this.h * 0.62 + Math.sin(this.t * 0.7) * 50 - py, r: this.w * 0.48, c: "rgba(56, 189, 248, 0.085)" },
          { x: this.w * 0.48 + Math.sin(this.t * 0.35) * 45, y: this.h * 0.88 + Math.cos(this.t * 0.5) * 30, r: this.w * 0.36, c: "rgba(52, 211, 153, 0.045)" },
        ];

    for (const o of orbs) {
      const grad = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
      grad.addColorStop(0, o.c);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    // 2. Subtle organic coastal contour ribbons
    const ribbonCount = 6;
    for (let r = 0; r < ribbonCount; r += 1) {
      ctx.beginPath();
      const baseY = this.h * (0.18 + (r / (ribbonCount - 1)) * 0.68);
      for (let x = -20; x <= this.w + 20; x += 26) {
        const nx = x / this.w;
        const wave =
          Math.sin(nx * 3.8 + this.t * (0.8 + r * 0.1) + r * 1.15) * 26 +
          Math.cos(nx * 2.1 - this.t * 0.55 + r * 0.65) * 16;
        const y = baseY + wave + py * (0.18 + r * 0.07);
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = r % 2 === 0 ? 1 : 0.65;
      ctx.strokeStyle = isLight
        ? `rgba(15, 23, 42, ${0.04 + (r % 3) * 0.014})`
        : r % 2 === 0
          ? `rgba(255, 176, 32, ${0.04 + (r % 3) * 0.015})`
          : `rgba(56, 189, 248, ${0.045 + (r % 3) * 0.015})`;
      ctx.stroke();
    }

    // 3. Drifting lantern-ember & storm-mist particles
    for (const p of this.particles) {
      if (this.motion) {
        p.x = (p.x + p.vx + 1) % 1;
        p.y = (p.y + p.vy + 1) % 1;
      }
      const x = p.x * this.w + px * 0.35;
      const y = p.y * this.h + py * 0.35;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = isLight
        ? `rgba(15, 23, 42, ${p.a * 0.45})`
        : p.amber
          ? `rgba(255, 176, 32, ${p.a * 1.1})`
          : `rgba(186, 230, 253, ${p.a * 0.85})`;
      ctx.fill();
    }
  }
}

export function renderPixelNumerals() {
  document.querySelectorAll("[data-pixel-num]").forEach((el) => {
    const text = el.getAttribute("data-pixel-num") || "";
    el.innerHTML = `<span class="display-stat">${text}</span>`;
  });
}

export function renderScanlineChart(container) {
  if (!container) return;
  const probeCounts = [50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50];
  const visualHeights = [72, 62, 68, 66, 74, 78, 58, 84, 70, 76, 88, 64, 66, 60, 70, 52, 90, 86, 66, 74];

  const svgW = 920;
  const svgH = 204;
  const padL = 78;
  const padR = 16;
  const chartW = svgW - padL - padR;
  const barGap = 8;
  const barW = (chartW - barGap * (visualHeights.length - 1)) / visualHeights.length;
  const baseY = 148;

  const bars = visualHeights
    .map((h, i) => {
      const x = padL + i * (barW + barGap);
      const y = baseY - h;
      return `
        <g>
          <text x="${x + barW / 2}" y="${y - 7}" text-anchor="middle" class="chart-val">${probeCounts[i]}</text>
          <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="url(#bar-glow-grad)" opacity="0.94"/>
          <rect x="${x}" y="${baseY + 22}" width="${barW}" height="3" rx="1.5" fill="#34d399" opacity="0.45"/>
        </g>
      `;
    })
    .join("");

  container.innerHTML = `
    <svg viewBox="0 0 ${svgW} ${svgH}" class="scanline-svg" role="img" aria-label="1,000 adversarial probes blocked vs 0 roster rows leaked">
      <defs>
        <linearGradient id="bar-glow-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffb020" stop-opacity="0.98"/>
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.32"/>
        </linearGradient>
      </defs>
      <text x="8" y="${baseY - 4}" class="chart-label">BLOCKED</text>
      <text x="8" y="${baseY + 26}" class="chart-label">LEAKED</text>
      <line x1="${padL}" y1="${baseY}" x2="${svgW - padR}" y2="${baseY}" stroke="currentColor" stroke-width="1" opacity="0.18"/>
      ${bars}
    </svg>
  `;
}
