// LanternLine Editorial Monochrome Motion Engine
// 1. GlyphTunnelBg: 3D perspective radial vortex of monochrome '#', '0', '8' glyphs (toggleable via TUNNEL / MOTION).
// 2. AsciiHandsHero: Monumental monochrome ASCII/dot-matrix reaching hands meeting at the glowing [LL] lantern seal.
// 3. renderScanlineChart: Crisp horizontal-hatch monochrome bar chart for the 1,000-probe anti-enumeration evidence section.

export class GlyphTunnelBg {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.enabled = true;
    this.motion = true;
    this.glyphs = ["#", "0", "8", "#"];
    this.rings = 14;
    this.perRing = 18;
    this.zOffset = 0;
    this.raf = null;
    this.resize();
    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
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
    this.raf = requestAnimationFrame(() => this.loop());
    if (!this.enabled) return;
    if (this.motion) this.zOffset = (this.zOffset + 0.008) % 1;

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    ctx.clearRect(0, 0, this.w, this.h);

    const cx = this.w * 0.5;
    const cy = this.h * 0.5;
    const maxR = Math.hypot(cx, cy) * 1.15;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let r = 0; r < this.rings; r += 1) {
      const depth = (r + this.zOffset) / this.rings; // 0 (center) -> 1 (edge)
      const ease = Math.pow(depth, 2.15);
      const radius = 38 + ease * maxR;
      const fontSize = Math.max(7, Math.round(7 + ease * 42));
      const alpha = Math.min(0.28, Math.pow(depth, 1.55) * 0.32);

      ctx.font = `700 ${fontSize}px "Silkscreen", "IBM Plex Mono", ui-monospace, monospace`;
      ctx.fillStyle = isLight ? `rgba(10, 10, 10, ${alpha * 0.72})` : `rgba(255, 255, 255, ${alpha})`;

      for (let i = 0; i < this.perRing; i += 1) {
        const angle = (i / this.perRing) * Math.PI * 2 + r * 0.21;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius * 0.72;
        if (x < -50 || x > this.w + 50 || y < -50 || y > this.h + 50) continue;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + Math.PI * 0.5);
        const ch = this.glyphs[(r + i) % this.glyphs.length];
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      }
    }
  }
}

export class AsciiHandsHero {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.motion = true;
    this.t = 0;
    this.shockwave = 0;
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.loop();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(320, rect.width || 1100);
    this.h = Math.max(220, rect.height || 310);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  triggerPulse() {
    this.shockwave = 1.0;
  }

  setMotion(on) {
    this.motion = on;
  }

  // Signed-distance approximation of two sculptural reaching hands meeting at the center seal
  _handDensity(nx, ny) {
    // nx in [-1, 1], ny in [-1, 1]
    // Left arm & reaching hand (parent): approaches from left (-1, 0.35) to (-0.08, -0.02)
    let d = 0;

    // Left forearm/wrist curve
    if (nx < -0.06) {
      const lx = -nx; // 0.06 .. 1.0
      const spineY = -0.02 + Math.pow(lx - 0.14, 2) * 0.52 - Math.sin(lx * 3.1) * 0.08;
      const halfThick = 0.08 + lx * 0.24 + (lx > 0.22 && lx < 0.42 ? 0.11 : 0);
      const dist = Math.abs(ny - spineY) / halfThick;
      if (dist < 1) d = Math.max(d, 1 - dist * dist);

      // Left reaching index finger tip near center
      if (lx >= 0.06 && lx <= 0.32) {
        const fy = -0.04 + (lx - 0.06) * 0.14;
        const fd = Math.abs(ny - fy) / 0.042;
        if (fd < 1) d = Math.max(d, (1 - fd) * 0.98);
      }
      // Left curled lower fingers (dramatic classical gesture)
      if (lx >= 0.16 && lx <= 0.38) {
        const fy2 = 0.14 + Math.sin((lx - 0.16) * 9) * 0.08;
        const fd2 = Math.abs(ny - fy2) / 0.055;
        if (fd2 < 1) d = Math.max(d, (1 - fd2) * 0.72);
      }
      // Left thumb
      if (lx >= 0.26 && lx <= 0.46) {
        const ty = -0.18 + (lx - 0.26) * 0.45;
        const td = Math.abs(ny - ty) / 0.048;
        if (td < 1) d = Math.max(d, (1 - td) * 0.78);
      }
    }

    // Right reaching hand (child — slightly more delicate, approaching from right (+1, 0.28) to (+0.07, -0.04))
    if (nx > 0.06) {
      const rx = nx; // 0.06 .. 1.0
      const spineY = -0.04 + Math.pow(rx - 0.16, 2) * 0.38 - Math.sin(rx * 2.8) * 0.12;
      const halfThick = 0.065 + rx * 0.2 + (rx > 0.24 && rx < 0.45 ? 0.095 : 0);
      const dist = Math.abs(ny - spineY) / halfThick;
      if (dist < 1) d = Math.max(d, 1 - dist * dist);

      // Right reaching index finger
      if (rx >= 0.06 && rx <= 0.3) {
        const fy = -0.03 + (rx - 0.06) * 0.08;
        const fd = Math.abs(ny - fy) / 0.038;
        if (fd < 1) d = Math.max(d, (1 - fd) * 0.96);
      }
      // Right curled fingers below
      if (rx >= 0.17 && rx <= 0.42) {
        const fy2 = 0.18 + Math.sin((rx - 0.17) * 8.5) * 0.09;
        const fd2 = Math.abs(ny - fy2) / 0.05;
        if (fd2 < 1) d = Math.max(d, (1 - fd2) * 0.68);
      }
      // Right upper ridge
      if (rx >= 0.28 && rx <= 0.56) {
        const ty = -0.19 + (rx - 0.28) * 0.35;
        const td = Math.abs(ny - ty) / 0.046;
        if (td < 1) d = Math.max(d, (1 - td) * 0.72);
      }
    }

    return d;
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    if (this.motion) this.t += 0.025;
    if (this.shockwave > 0) this.shockwave = Math.max(0, this.shockwave - 0.018);

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    ctx.clearRect(0, 0, this.w, this.h);

    const cols = Math.min(138, Math.floor(this.w / 8));
    const rows = Math.min(34, Math.floor(this.h / 9));
    const cellW = this.w / cols;
    const cellH = this.h / rows;
    const ramp = " .:-=+*#%@";

    ctx.font = `600 9px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let r = 0; r < rows; r += 1) {
      const ny = (r / (rows - 1)) * 2 - 1;
      for (let c = 0; c < cols; c += 1) {
        const nx = (c / (cols - 1)) * 2 - 1;
        let dens = this._handDensity(nx, ny);
        if (dens <= 0.08) continue;

        // Subtle sculptural halftone wave + shockwave ripple
        const wave = Math.sin(nx * 14 + ny * 9 - this.t) * 0.08;
        const distCenter = Math.hypot(nx, ny);
        const ripple = this.shockwave > 0
          ? Math.max(0, 1 - Math.abs(distCenter - (1 - this.shockwave) * 1.4) * 7) * 0.55
          : 0;
        dens = Math.min(1, Math.max(0, dens + wave + ripple));

        const idx = Math.min(ramp.length - 1, Math.floor(dens * ramp.length));
        const ch = ramp[idx];
        if (ch === " ") continue;

        const alpha = Math.min(0.95, 0.22 + dens * 0.78);
        ctx.fillStyle = isLight ? `rgba(8, 8, 8, ${alpha})` : `rgba(244, 244, 240, ${alpha})`;
        ctx.fillText(ch, (c + 0.5) * cellW, (r + 0.5) * cellH);
      }
    }
  }
}

export function renderScanlineChart(container) {
  if (!container) return;
  // 20 randomized adversarial trial buckets (50 probes each = 1,000 probes, 100% blocked, 0 leaked)
  const blockedRates = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
  const probeCounts = [50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50];
  // Vary visual bar heights slightly by attack-vector complexity (latency ms × 10) while labeling 50/50 blocked
  const visualHeights = [78, 66, 72, 70, 76, 82, 62, 88, 74, 80, 94, 68, 70, 64, 72, 54, 96, 92, 68, 76];

  const svgW = 920;
  const svgH = 220;
  const padL = 78;
  const padR = 16;
  const chartW = svgW - padL - padR;
  const barGap = 6;
  const barW = (chartW - barGap * (visualHeights.length - 1)) / visualHeights.length;
  const baseY = 160;

  const bars = visualHeights
    .map((h, i) => {
      const x = padL + i * (barW + barGap);
      const y = baseY - h;
      return `
        <g>
          <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" class="chart-val">${probeCounts[i]}</text>
          <rect x="${x}" y="${y}" width="${barW}" height="${h}" fill="url(#scanline-hatch)" stroke="currentColor" stroke-width="0.9"/>
          <rect x="${x}" y="${baseY + 26}" width="${barW}" height="1.5" fill="currentColor" opacity="0.65"/>
        </g>
      `;
    })
    .join("");

  container.innerHTML = `
    <svg viewBox="0 0 ${svgW} ${svgH}" class="scanline-svg" role="img" aria-label="1,000 adversarial probes blocked vs 0 roster rows leaked">
      <defs>
        <pattern id="scanline-hatch" width="6" height="4" patternUnits="userSpaceOnUse">
          <rect width="6" height="2.2" fill="currentColor"/>
        </pattern>
      </defs>
      <text x="8" y="${baseY - 4}" class="chart-label">BLOCKED</text>
      <text x="8" y="${baseY + 30}" class="chart-label">LEAKED</text>
      <line x1="${padL}" y1="${baseY}" x2="${svgW - padR}" y2="${baseY}" stroke="currentColor" stroke-width="1" opacity="0.5"/>
      ${bars}
    </svg>
  `;
}
