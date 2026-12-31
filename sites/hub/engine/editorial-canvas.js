// LanternLine Cinematic Ambient Motion Engine
// 1. GlyphTunnelBg (kept export name for compatibility): Flowing luminous aurora orbs,
//    organic silk topographic wave ribbons, and subtle cursor-reactive starfield particles.
// 2. renderPixelNumerals & renderScanlineChart: Crisp geometric KPI displays & rounded bar chart.

export class GlyphTunnelBg {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.enabled = true;
    this.motion = true;
    this.t = 0;
    this.mx = 0.5;
    this.my = 0.5;
    this.particles = Array.from({ length: 54 }, (_, i) => ({
      x: (i * 0.173) % 1,
      y: (i * 0.291) % 1,
      r: 0.8 + (i % 3) * 0.55,
      vx: ((i % 5) - 2) * 0.00008,
      vy: -0.00009 - (i % 4) * 0.00004,
      a: 0.15 + (i % 5) * 0.08,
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
    if (this.motion) this.t += 0.008;

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    ctx.clearRect(0, 0, this.w, this.h);

    const px = (this.mx - 0.5) * 36;
    const py = (this.my - 0.5) * 28;

    // 1. Soft breathing ambient aurora orbs (subtle lavender + indigo + glacier mist)
    const orbs = isLight
      ? [
          { x: this.w * 0.22 + Math.sin(this.t * 0.7) * 60 + px, y: this.h * 0.25 + Math.cos(this.t * 0.5) * 40 + py, r: this.w * 0.42, c: "rgba(168, 85, 247, 0.08)" },
          { x: this.w * 0.78 + Math.cos(this.t * 0.6) * 70 - px, y: this.h * 0.62 + Math.sin(this.t * 0.8) * 50 - py, r: this.w * 0.46, c: "rgba(99, 102, 241, 0.07)" },
        ]
      : [
          { x: this.w * 0.20 + Math.sin(this.t * 0.7) * 70 + px, y: this.h * 0.24 + Math.cos(this.t * 0.5) * 45 + py, r: this.w * 0.44, c: "rgba(192, 132, 252, 0.11)" },
          { x: this.w * 0.80 + Math.cos(this.t * 0.6) * 80 - px, y: this.h * 0.58 + Math.sin(this.t * 0.75) * 55 - py, r: this.w * 0.48, c: "rgba(99, 102, 241, 0.10)" },
          { x: this.w * 0.50 + Math.sin(this.t * 0.4) * 50, y: this.h * 0.85 + Math.cos(this.t * 0.6) * 35, r: this.w * 0.38, c: "rgba(226, 232, 240, 0.05)" },
        ];

    for (const o of orbs) {
      const grad = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
      grad.addColorStop(0, o.c);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    // 2. Flowing organic silk contour ribbons
    const ribbonCount = 7;
    for (let r = 0; r < ribbonCount; r += 1) {
      ctx.beginPath();
      const baseY = this.h * (0.16 + (r / (ribbonCount - 1)) * 0.72);
      for (let x = -20; x <= this.w + 20; x += 24) {
        const nx = x / this.w;
        const wave =
          Math.sin(nx * 4.2 + this.t * (0.9 + r * 0.12) + r * 1.1) * 28 +
          Math.cos(nx * 2.4 - this.t * 0.6 + r * 0.7) * 18;
        const y = baseY + wave + py * (0.2 + r * 0.08);
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = r % 2 === 0 ? 1.1 : 0.7;
      ctx.strokeStyle = isLight
        ? `rgba(15, 15, 25, ${0.045 + (r % 3) * 0.015})`
        : `rgba(216, 180, 254, ${0.05 + (r % 3) * 0.025})`;
      ctx.stroke();
    }

    // 3. Subtle drifting atmospheric particles
    for (const p of this.particles) {
      if (this.motion) {
        p.x = (p.x + p.vx + 1) % 1;
        p.y = (p.y + p.vy + 1) % 1;
      }
      const x = p.x * this.w + px * 0.4;
      const y = p.y * this.h + py * 0.4;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = isLight
        ? `rgba(15, 15, 25, ${p.a * 0.5})`
        : `rgba(233, 213, 255, ${p.a})`;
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
  const visualHeights = [78, 66, 72, 70, 76, 82, 62, 88, 74, 80, 94, 68, 70, 64, 72, 54, 96, 92, 68, 76];

  const svgW = 920;
  const svgH = 216;
  const padL = 78;
  const padR = 16;
  const chartW = svgW - padL - padR;
  const barGap = 8;
  const barW = (chartW - barGap * (visualHeights.length - 1)) / visualHeights.length;
  const baseY = 158;

  const bars = visualHeights
    .map((h, i) => {
      const x = padL + i * (barW + barGap);
      const y = baseY - h;
      return `
        <g>
          <text x="${x + barW / 2}" y="${y - 7}" text-anchor="middle" class="chart-val">${probeCounts[i]}</text>
          <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="url(#bar-glow-grad)" opacity="0.92"/>
          <rect x="${x}" y="${baseY + 24}" width="${barW}" height="3" rx="1.5" fill="currentColor" opacity="0.22"/>
        </g>
      `;
    })
    .join("");

  container.innerHTML = `
    <svg viewBox="0 0 ${svgW} ${svgH}" class="scanline-svg" role="img" aria-label="1,000 adversarial probes blocked vs 0 roster rows leaked">
      <defs>
        <linearGradient id="bar-glow-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e9b8ff" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="#818cf8" stop-opacity="0.35"/>
        </linearGradient>
      </defs>
      <text x="8" y="${baseY - 4}" class="chart-label">BLOCKED</text>
      <text x="8" y="${baseY + 28}" class="chart-label">LEAKED</text>
      <line x1="${padL}" y1="${baseY}" x2="${svgW - padR}" y2="${baseY}" stroke="currentColor" stroke-width="1" opacity="0.18"/>
      ${bars}
    </svg>
  `;
}
