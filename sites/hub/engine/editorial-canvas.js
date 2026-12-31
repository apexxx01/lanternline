// LanternLine Monochrome Ambient Motion Engine
// Subtle graphite/silver topographic contour ribbons + gentle drifting nodes (zero color wash).

export class GlyphTunnelBg {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.enabled = true;
    this.motion = true;
    this.t = 0;
    this.mx = 0.5;
    this.my = 0.5;
    this.particles = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 0.193) % 1,
      y: (i * 0.317) % 1,
      r: 0.7 + (i % 3) * 0.45,
      vx: ((i % 5) - 2) * 0.00005,
      vy: -0.00007 - (i % 4) * 0.00003,
      a: 0.12 + (i % 5) * 0.06,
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
    if (this.motion) this.t += 0.006;

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const fg = isLight ? "10,12,16" : "255,255,255";
    ctx.clearRect(0, 0, this.w, this.h);

    const px = (this.mx - 0.5) * 26;
    const py = (this.my - 0.5) * 20;

    // 1. Subtle monochrome spotlight glow
    const grad = ctx.createRadialGradient(
      this.w * 0.5 + px,
      this.h * 0.28 + py,
      0,
      this.w * 0.5 + px,
      this.h * 0.28 + py,
      this.w * 0.52,
    );
    grad.addColorStop(0, `rgba(${fg}, ${isLight ? 0.035 : 0.045})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.w, this.h);

    // 2. Monochrome topographic silk contour lines
    const ribbonCount = 6;
    for (let r = 0; r < ribbonCount; r += 1) {
      ctx.beginPath();
      const baseY = this.h * (0.14 + (r / (ribbonCount - 1)) * 0.74);
      for (let x = -20; x <= this.w + 20; x += 28) {
        const nx = x / this.w;
        const wave =
          Math.sin(nx * 3.8 + this.t * (0.75 + r * 0.09) + r * 1.1) * 24 +
          Math.cos(nx * 2.2 - this.t * 0.5 + r * 0.65) * 14;
        const y = baseY + wave + py * (0.16 + r * 0.06);
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = r % 2 === 0 ? 0.9 : 0.55;
      ctx.strokeStyle = `rgba(${fg}, ${isLight ? 0.05 : 0.042 + (r % 3) * 0.012})`;
      ctx.stroke();
    }

    // 3. Drifting monochrome dust particles
    for (const p of this.particles) {
      if (this.motion) {
        p.x = (p.x + p.vx + 1) % 1;
        p.y = (p.y + p.vy + 1) % 1;
      }
      const x = p.x * this.w + px * 0.3;
      const y = p.y * this.h + py * 0.3;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${fg}, ${isLight ? p.a * 0.45 : p.a})`;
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
  const visualHeights = [68, 58, 64, 62, 70, 74, 54, 80, 66, 72, 84, 60, 62, 56, 66, 48, 86, 82, 62, 70];

  const svgW = 920;
  const svgH = 192;
  const padL = 78;
  const padR = 16;
  const chartW = svgW - padL - padR;
  const barGap = 8;
  const barW = (chartW - barGap * (visualHeights.length - 1)) / visualHeights.length;
  const baseY = 138;

  const bars = visualHeights
    .map((h, i) => {
      const x = padL + i * (barW + barGap);
      const y = baseY - h;
      return `
        <g>
          <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" class="chart-val">${probeCounts[i]}</text>
          <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="5" fill="currentColor" opacity="0.86"/>
          <rect x="${x}" y="${baseY + 20}" width="${barW}" height="3" rx="1.5" fill="#22c55e" opacity="0.7"/>
        </g>
      `;
    })
    .join("");

  container.innerHTML = `
    <svg viewBox="0 0 ${svgW} ${svgH}" class="scanline-svg" role="img" aria-label="1,000 adversarial probes blocked vs 0 roster rows leaked">
      <text x="8" y="${baseY - 4}" class="chart-label">BLOCKED</text>
      <text x="8" y="${baseY + 24}" class="chart-label">LEAKED</text>
      <line x1="${padL}" y1="${baseY}" x2="${svgW - padR}" y2="${baseY}" stroke="currentColor" stroke-width="1" opacity="0.18"/>
      ${bars}
    </svg>
  `;
}
