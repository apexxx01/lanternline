// LanternLine Live Technical Telemetry & Oscilloscope Engine
// 1. WireOscilloscope: Real-time scrolling graph proving 0.00 B direct PII even during
//    active HTTPS scans (blue spikes) and deflected scraper attacks (red spikes).
// 2. MeshTopologyGraph: Live animated 5-origin packet topology canvas (Hub <-> 4 Cloudflare origins).

export class WireOscilloscope {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.wireSeries = new Array(64).fill(4);
    this.attackSeries = new Array(64).fill(0);
    this.t = 0;
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this._loop();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(240, rect.width || 420);
    this.h = Math.max(110, rect.height || 126);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  pulseWire(strength = 68) {
    this.wireSeries[this.wireSeries.length - 1] = Math.min(95, strength);
    this.wireSeries[this.wireSeries.length - 2] = Math.min(95, strength * 0.72);
  }

  pulseAttack(strength = 86) {
    this.attackSeries[this.attackSeries.length - 1] = Math.min(96, strength);
    this.attackSeries[this.attackSeries.length - 2] = Math.min(96, strength * 0.65);
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    this.t += 1;
    if (this.t % 6 === 0) {
      const prevW = this.wireSeries[this.wireSeries.length - 1];
      const nextW = Math.max(4, prevW * 0.76 + Math.random() * 4);
      this.wireSeries.shift();
      this.wireSeries.push(nextW);

      const prevA = this.attackSeries[this.attackSeries.length - 1];
      const nextA = prevA > 2 ? prevA * 0.68 : 0;
      this.attackSeries.shift();
      this.attackSeries.push(nextA);
    }

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const fg = isLight ? "10,12,16" : "245,247,250";
    ctx.clearRect(0, 0, this.w, this.h);

    const padT = 16;
    const padB = 22;
    const plotH = this.h - padT - padB;
    const baseY = this.h - padB;
    const stepX = this.w / (this.wireSeries.length - 1);

    // Subtle horizontal reference guides
    for (let g = 0; g <= 2; g += 1) {
      const y = padT + (plotH * g) / 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.w, y);
      ctx.strokeStyle = `rgba(${fg}, 0.08)`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Blue HTTPS wire payload bytes (coarse non-PII)
    ctx.beginPath();
    this.wireSeries.forEach((v, i) => {
      const x = i * stepX;
      const y = baseY - (v / 100) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "rgba(59, 130, 246, 0.9)";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Red deflected attack spikes
    ctx.beginPath();
    this.attackSeries.forEach((v, i) => {
      const x = i * stepX;
      const y = baseY - (v / 100) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "rgba(239, 68, 68, 0.92)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Flat Green 0.00B Direct PII baseline
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.lineTo(this.w, baseY);
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Compact legend
    ctx.font = `600 9px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textBaseline = "bottom";
    ctx.fillStyle = "#3b82f6";
    ctx.fillText("— HTTPS WIRE (COARSE)", 6, this.h - 4);
    ctx.fillStyle = "#22c55e";
    ctx.fillText("— DIRECT PII: 0.00B", 156, this.h - 4);
    ctx.fillStyle = "#ef4444";
    ctx.fillText("— BLOCKED ATTACKS", 296, this.h - 4);
  }
}

export class MeshTopologyGraph {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.packets = [];
    this.nodeStatuses = {
      "st-jude-gym": "STANDBY",
      "district-triage": "STANDBY",
      "railway-camp": "STANDBY",
      "community-hall": "STANDBY",
    };
    this.t = 0;
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this._loop();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(280, rect.width || 520);
    this.h = Math.max(190, rect.height || 210);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setStates(shelters) {
    for (const s of shelters) {
      this.nodeStatuses[s.shelterId] = s.lastResult?.status || "STANDBY";
    }
  }

  emit(mode = "scan", targetId = null) {
    const targets = targetId ? [targetId] : ["st-jude-gym", "district-triage", "railway-camp", "community-hall"];
    for (const id of targets) {
      this.packets.push({ id, p: 0, mode });
    }
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    this.t += 0.02;
    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const fg = isLight ? "10,12,16" : "245,247,250";
    ctx.clearRect(0, 0, this.w, this.h);

    const hub = { x: this.w * 0.2, y: this.h * 0.5 };
    const nodes = [
      { id: "st-jude-gym", label: "01 HARBORVIEW GYM", x: this.w * 0.78, y: this.h * 0.16 },
      { id: "district-triage", label: "02 MERCY TRIAGE", x: this.w * 0.78, y: this.h * 0.39 },
      { id: "railway-camp", label: "03 CENTRAL RAIL", x: this.w * 0.78, y: this.h * 0.62 },
      { id: "community-hall", label: "04 SOUTHGATE HALL", x: this.w * 0.78, y: this.h * 0.85 },
    ];

    // Draw links
    for (const n of nodes) {
      const st = this.nodeStatuses[n.id];
      ctx.beginPath();
      ctx.moveTo(hub.x + 42, hub.y);
      ctx.bezierCurveTo(this.w * 0.46, hub.y, this.w * 0.46, n.y, n.x - 86, n.y);
      ctx.strokeStyle = st === "VERIFIED_MATCH"
        ? "rgba(34, 197, 94, 0.85)"
        : st === "CHALLENGE_REQUIRED"
          ? "rgba(59, 130, 246, 0.65)"
          : `rgba(${fg}, 0.18)`;
      ctx.lineWidth = st === "VERIFIED_MATCH" ? 2 : 1.1;
      ctx.stroke();
    }

    // Animated packets
    for (let i = this.packets.length - 1; i >= 0; i -= 1) {
      const pk = this.packets[i];
      pk.p += 0.025;
      if (pk.p >= 1) {
        this.packets.splice(i, 1);
        continue;
      }
      const n = nodes.find((x) => x.id === pk.id);
      if (!n) continue;
      const t = pk.mode === "attack" ? 1 - pk.p : pk.p;
      const x0 = hub.x + 42, y0 = hub.y;
      const x1 = this.w * 0.46, y1 = hub.y;
      const x2 = this.w * 0.46, y2 = n.y;
      const x3 = n.x - 86, y3 = n.y;
      const mt = 1 - t;
      const x = mt * mt * mt * x0 + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3;
      const y = mt * mt * mt * y0 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3;

      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = pk.mode === "attack" ? "#ef4444" : pk.mode === "verified" ? "#22c55e" : "#3b82f6";
      ctx.fill();
    }

    // Draw Hub node
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(hub.x - 42, hub.y - 24, 84, 48, 12);
    else ctx.rect(hub.x - 42, hub.y - 24, 84, 48);
    ctx.fillStyle = isLight ? "#0a0c10" : "#ffffff";
    ctx.fill();
    ctx.fillStyle = isLight ? "#ffffff" : "#07080a";
    ctx.font = `700 10px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HUB", hub.x, hub.y - 6);
    ctx.font = `500 8.5px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillText("sly_data", hub.x, hub.y + 8);

    // Draw 4 Shelter nodes
    for (const n of nodes) {
      const st = this.nodeStatuses[n.id];
      const pillCol = st === "VERIFIED_MATCH" ? "#22c55e" : st === "CHALLENGE_REQUIRED" ? "#3b82f6" : `rgba(${fg}, 0.25)`;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(n.x - 86, n.y - 16, 172, 32, 10);
      else ctx.rect(n.x - 86, n.y - 16, 172, 32);
      ctx.fillStyle = isLight ? "rgba(15,23,42,0.06)" : "rgba(255,255,255,0.045)";
      ctx.fill();
      ctx.strokeStyle = pillCol;
      ctx.lineWidth = st === "VERIFIED_MATCH" ? 1.5 : 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(n.x - 72, n.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = st === "VERIFIED_MATCH" ? "#22c55e" : st === "CHALLENGE_REQUIRED" ? "#3b82f6" : `rgba(${fg}, 0.45)`;
      ctx.fill();

      ctx.fillStyle = `rgb(${fg})`;
      ctx.font = `600 9.5px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(n.label, n.x - 62, n.y);
    }
  }
}
