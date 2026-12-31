// LanternLine Editorial Monochrome Motion Engine
// 1. GlyphTunnelBg: 3D perspective radial vortex of monochrome '#', '0', '8' glyphs.
// 2. renderPixelNumerals / renderScanlineChart: Crisp 5x7 dot-matrix pixel numerals (zero external fonts) & scanline bar chart.

export class GlyphTunnelBg {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.enabled = true;
    this.motion = true;
    this.glyphs = ["#", "0", "8", "#"];
    this.rings = 15;
    this.perRing = 18;
    this.zOffset = 0;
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
    if (this.motion) this.zOffset = (this.zOffset + 0.007) % 1;

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    ctx.clearRect(0, 0, this.w, this.h);

    const cx = this.w * 0.5;
    const cy = this.h * 0.5;
    const maxR = Math.hypot(cx, cy) * 1.15;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let r = 0; r < this.rings; r += 1) {
      const depth = (r + this.zOffset) / this.rings;
      const ease = Math.pow(depth, 2.2);
      const radius = 42 + ease * maxR;
      const fontSize = Math.max(7, Math.round(7 + ease * 40));
      const alpha = Math.min(0.24, Math.pow(depth, 1.6) * 0.28);

      ctx.font = `700 ${fontSize}px ui-monospace, "SF Mono", Menlo, monospace`;
      ctx.fillStyle = isLight ? `rgba(10, 10, 10, ${alpha * 0.7})` : `rgba(255, 255, 255, ${alpha})`;

      for (let i = 0; i < this.perRing; i += 1) {
        const angle = (i / this.perRing) * Math.PI * 2 + r * 0.22;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius * 0.74;
        if (x < -50 || x > this.w + 50 || y < -50 || y > this.h + 50) continue;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + Math.PI * 0.5);
        ctx.fillText(this.glyphs[(r + i) % this.glyphs.length], 0, 0);
        ctx.restore();
      }
    }
  }
}

// 5x7 crisp dot-matrix pixel font renderer (SVG) — authentic pixel numerals with zero external font URLs
const PIXEL_FONT = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  ".": ["000", "000", "000", "000", "000", "010", "111"],
  ",": ["000", "000", "000", "000", "000", "010", "100"],
  "%": ["11001", "11010", "00100", "00100", "01011", "10011", "00000"],
  "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  "×": ["00000", "10001", "01010", "00100", "01010", "10001", "00000"],
  "/": ["00001", "00010", "00100", "00100", "01000", "10000", "00000"],
  " ": ["00", "00", "00", "00", "00", "00", "00"],
};

export function renderPixelNumerals() {
  document.querySelectorAll("[data-pixel-num]").forEach((el) => {
    const text = el.getAttribute("data-pixel-num") || "";
    const px = Number(el.getAttribute("data-pixel-size") || 8);
    const gap = 1;
    let cursorX = 0;
    const rects = [];
    for (const ch of text) {
      const glyph = PIXEL_FONT[ch] || PIXEL_FONT[" "];
      const cols = glyph[0].length;
      for (let r = 0; r < glyph.length; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (glyph[r][c] === "1") {
            rects.push(`<rect x="${cursorX + c * (px + gap)}" y="${r * (px + gap)}" width="${px}" height="${px}" fill="currentColor"/>`);
          }
        }
      }
      cursorX += (cols + 1.2) * (px + gap);
    }
    const totalW = Math.max(10, Math.ceil(cursorX - (px + gap)));
    const totalH = 7 * (px + gap);
    el.innerHTML = `<svg viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}" class="pixel-svg" role="img" aria-label="${text}">${rects.join("")}</svg>`;
  });
}

export function renderScanlineChart(container) {
  if (!container) return;
  const probeCounts = [50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50];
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
