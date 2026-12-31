// LanternLine 3D Topographic Disaster Relief Map & Sovereign 4-Shelter Mesh
// Elevation-shaded coastal flood basin (storm cyan trough -> slate ridges -> amber shelter peaks),
// rotating storm-surge radar sweep, glowing lantern beacon pillars, smooth rounded pill callouts,
// interactive 360-degree drag-to-orbit camera, and animated parabolic cryptographic packet arcs.

export class TacticalTerrain3D {
  constructor(canvas, shelters, onSelectShelter) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.shelters = shelters;
    this.onSelectShelter = onSelectShelter;

    this.yaw = -0.20;
    this.pitch = 0.72;
    this.targetYaw = -0.20;
    this.targetPitch = 0.72;
    this.autoSway = true;
    this.motion = true;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.shelterStates = new Map();
    this.selectedShelterId = null;
    this.hoveredShelterId = null;
    this.beams = [];
    this.t = 0;

    this.positions = {
      hub: { x: 0.0, z: 0.04, label: "HUB · SLY_DATA", sub: "0 BYTES PII" },
      "st-jude-gym": { x: -0.84, z: -0.36, label: "01 HARBORVIEW GYM", sub: "ZONE 4 · DESK B" },
      "district-triage": { x: 0.84, z: -0.34, label: "02 MERCY TRIAGE", sub: "ZONE 3 · PEDIATRIC" },
      "railway-camp": { x: -0.76, z: 0.42, label: "03 CENTRAL RAIL", sub: "PLATFORM 1" },
      "community-hall": { x: 0.76, z: 0.42, label: "04 SOUTHGATE HALL", sub: "ZONE 5 · SOUTH" },
    };

    this.corridors = [
      ["st-jude-gym", "railway-camp"],
      ["district-triage", "community-hall"],
      ["st-jude-gym", "district-triage"],
      ["railway-camp", "community-hall"],
    ];

    this.projectedBeacons = [];
    this._bindEvents();
    this._resize();
    window.addEventListener("resize", () => this._resize());
    requestAnimationFrame(() => this._loop());
  }

  _resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(320, rect.width || 960);
    this.h = Math.max(420, rect.height || 520);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _bindEvents() {
    this.canvas.addEventListener("pointerdown", (e) => {
      this.dragging = true;
      this.autoSway = false;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener("pointermove", (e) => {
      if (this.dragging) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.targetYaw += dx * 0.006;
        this.targetPitch = Math.max(0.38, Math.min(1.12, this.targetPitch + dy * 0.005));
        return;
      }
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let hit = null;
      for (const b of this.projectedBeacons) {
        if (Math.hypot(mx - b.x, my - b.y) < 38) {
          hit = b.id;
          break;
        }
      }
      this.hoveredShelterId = hit;
      this.canvas.style.cursor = hit ? "pointer" : "grab";
    });
    window.addEventListener("pointerup", () => {
      this.dragging = false;
    });
    this.canvas.addEventListener("click", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      for (const b of this.projectedBeacons) {
        if (Math.hypot(mx - b.x, my - b.y) < 38) {
          this.selectedShelterId = b.id;
          this.onSelectShelter?.(b.id);
          return;
        }
      }
    });
  }

  setMotion(on) {
    this.motion = on;
  }

  resetCamera() {
    this.targetYaw = -0.20;
    this.targetPitch = 0.72;
    this.autoSway = true;
  }

  updateShelterStates(shelters, selectedId) {
    this.selectedShelterId = selectedId;
    for (const s of shelters) {
      this.shelterStates.set(s.shelterId, s.lastResult?.status || "IDLE");
    }
  }

  triggerStage1Pulse() {
    for (const id of ["st-jude-gym", "district-triage", "railway-camp", "community-hall"]) {
      this.beams.push({ from: "hub", to: id, p: 0, speed: 0.022, mode: "stage1" });
    }
  }

  triggerStage2Lock(shelterId) {
    this.beams.push({ from: "hub", to: shelterId, p: 0, speed: 0.016, mode: "verified" });
  }

  triggerAttackDeflect() {
    for (const id of ["st-jude-gym", "district-triage", "railway-camp", "community-hall"]) {
      this.beams.push({ from: id, to: "hub", p: 0, speed: 0.03, mode: "attack" });
    }
  }

  _elevation(x, z) {
    const floodBasin = -0.17 * Math.exp(-(x * x * 1.7 + z * z * 2.1));
    const ridge =
      0.145 * Math.sin(x * 2.6) * Math.cos(z * 2.4) +
      0.075 * Math.cos((x - z) * 3.5) +
      0.032 * Math.sin((x + z) * 5.0);
    const surgeWave = 0.014 * Math.sin(x * 7.5 + this.t * 1.4) * Math.cos(z * 6.5 - this.t);
    return floodBasin + ridge + surgeWave;
  }

  _project(x, y, z) {
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);

    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;

    const camDist = 2.38;
    const scale = Math.min(this.w * 0.62, this.h * 1.52) / (camDist + z2);
    return {
      x: this.w * 0.44 + x1 * scale,
      y: this.h * 0.54 - y2 * scale,
      z: z2,
      scale,
    };
  }

  _drawPill(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    if (this.motion) {
      this.t += 0.016;
      if (this.autoSway) {
        this.targetYaw = -0.20 + Math.sin(this.t * 0.24) * 0.13;
      }
    }
    this.yaw += (this.targetYaw - this.yaw) * 0.08;
    this.pitch += (this.targetPitch - this.pitch) * 0.08;

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const fg = isLight ? "15,23,42" : "241,245,249";
    const amber = isLight ? "217,119,6" : "255,176,32";
    const cyan = isLight ? "2,132,199" : "56,189,248";
    const emerald = "52,211,153";
    ctx.clearRect(0, 0, this.w, this.h);

    // Top-left minimal telemetry coordinate line
    const deg = (((-this.yaw * 180) / Math.PI) % 360 + 360) % 360;
    ctx.font = `600 10px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = `rgba(${amber}, 0.92)`;
    ctx.fillText("LIVE 3D COASTAL RELIEF · PORT MERIDIAN TYPHOON BASIN", 22, 20);
    ctx.fillStyle = `rgba(${fg}, 0.45)`;
    ctx.fillText(`AZIMUTH ${String(Math.round(deg)).padStart(3, "0")}° · ELEV ${Math.round(this.pitch * 57)}° · 5 SOVEREIGN ORIGINS`, 22, 36);

    // 1. Elevation-colored 3D topographic wireframe terrain
    const NX = 34;
    const NZ = 22;

    for (let i = 0; i <= NX; i += 1) {
      const u = (i / NX) * 2.4 - 1.2;
      const isMajor = i % 4 === 0;
      const inBasin = Math.abs(u) < 0.45;
      ctx.beginPath();
      for (let j = 0; j <= NZ; j += 1) {
        const v = (j / NZ) * 1.56 - 0.78;
        const p = this._project(u, this._elevation(u, v), v);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.lineWidth = isMajor ? 1.15 : 0.65;
      ctx.strokeStyle = isMajor
        ? inBasin ? `rgba(${cyan}, 0.34)` : `rgba(${amber}, 0.22)`
        : `rgba(${fg}, 0.10)`;
      ctx.stroke();
    }

    for (let j = 0; j <= NZ; j += 1) {
      const v = (j / NZ) * 1.56 - 0.78;
      const isMajor = j % 4 === 0;
      const inBasin = Math.abs(v) < 0.32;
      ctx.beginPath();
      for (let i = 0; i <= NX; i += 1) {
        const u = (i / NX) * 2.4 - 1.2;
        const p = this._project(u, this._elevation(u, v), v);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.lineWidth = isMajor ? 1.15 : 0.65;
      ctx.strokeStyle = isMajor
        ? inBasin ? `rgba(${cyan}, 0.34)` : `rgba(${amber}, 0.22)`
        : `rgba(${fg}, 0.10)`;
      ctx.stroke();
    }

    // 2. Concentric flood-basin sonar rings + rotating storm-radar sweep
    for (const rad of [0.28, 0.56, 0.88]) {
      ctx.beginPath();
      for (let a = 0; a <= 48; a += 1) {
        const theta = (a / 48) * Math.PI * 2;
        const x = Math.cos(theta) * rad;
        const z = Math.sin(theta) * rad * 0.78;
        const pt = this._project(x, this._elevation(x, z) + 0.008, z);
        if (a === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = `rgba(${cyan}, 0.24)`;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Rotating radar sweep spoke on basin floor
    const sweepAngle = this.t * 0.9;
    const pCenter = this._project(0, this._elevation(0, 0.04) + 0.012, 0.04);
    const sx = Math.cos(sweepAngle) * 0.88;
    const sz = Math.sin(sweepAngle) * 0.88 * 0.78;
    const pEdge = this._project(sx, this._elevation(sx, sz) + 0.012, sz);
    const sweepGrad = ctx.createLinearGradient(pCenter.x, pCenter.y, pEdge.x, pEdge.y);
    sweepGrad.addColorStop(0, `rgba(${amber}, 0.42)`);
    sweepGrad.addColorStop(1, `rgba(${cyan}, 0.0)`);
    ctx.beginPath();
    ctx.moveTo(pCenter.x, pCenter.y);
    ctx.lineTo(pEdge.x, pEdge.y);
    ctx.strokeStyle = sweepGrad;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Relief shuttle corridors
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = `rgba(${fg}, 0.20)`;
    for (const [aId, bId] of this.corridors) {
      const a = this.positions[aId];
      const b = this.positions[bId];
      ctx.beginPath();
      for (let s = 0; s <= 18; s += 1) {
        const k = s / 18;
        const x = a.x + (b.x - a.x) * k;
        const z = a.z + (b.z - a.z) * k;
        const pt = this._project(x, this._elevation(x, z) + 0.014, z);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 4. Sovereign mesh arcs from Hub to all 4 shelters
    for (const id of ["st-jude-gym", "district-triage", "railway-camp", "community-hall"]) {
      const a = this.positions.hub;
      const c = this.positions[id];
      const st = this.shelterStates.get(id) || "IDLE";
      const isActive = st === "VERIFIED_MATCH" || id === this.hoveredShelterId || id === this.selectedShelterId;
      ctx.beginPath();
      for (let s = 0; s <= 26; s += 1) {
        const k = s / 26;
        const x = a.x + (c.x - a.x) * k;
        const z = a.z + (c.z - a.z) * k;
        const arcY = this._elevation(x, z) + Math.sin(k * Math.PI) * 0.36;
        const pt = this._project(x, arcY, z);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = st === "VERIFIED_MATCH"
        ? `rgba(${emerald}, 0.95)`
        : isActive
          ? `rgba(${amber}, 0.72)`
          : `rgba(${cyan}, 0.25)`;
      ctx.lineWidth = st === "VERIFIED_MATCH" ? 2.6 : isActive ? 1.8 : 1.05;
      ctx.stroke();
    }

    // 5. Animated live cryptographic packet beams
    for (let i = this.beams.length - 1; i >= 0; i -= 1) {
      const b = this.beams[i];
      b.p += b.speed;
      if (b.p >= 1) {
        this.beams.splice(i, 1);
        continue;
      }
      const a = this.positions[b.from];
      const c = this.positions[b.to];
      ctx.beginPath();
      let headPt = null;
      for (let s = 0; s <= 24; s += 1) {
        const k = (s / 24) * b.p;
        const x = a.x + (c.x - a.x) * k;
        const z = a.z + (c.z - a.z) * k;
        const arcY = this._elevation(x, z) + Math.sin(k * Math.PI) * 0.44;
        const pt = this._project(x, arcY, z);
        headPt = pt;
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.setLineDash(b.mode === "attack" ? [5, 4] : []);
      const beamCol = b.mode === "attack"
        ? "rgba(251, 113, 133, 0.98)"
        : b.mode === "verified"
          ? `rgba(${emerald}, 1)`
          : `rgba(${cyan}, 0.98)`;
      ctx.strokeStyle = beamCol;
      ctx.lineWidth = b.mode === "verified" ? 3.2 : 2.3;
      ctx.stroke();
      ctx.setLineDash([]);
      if (headPt) {
        ctx.beginPath();
        ctx.arc(headPt.x, headPt.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = beamCol;
        ctx.fill();
      }
    }

    // 6. Glowing Lantern Beacons & Rounded Glass Pill Callouts
    this.projectedBeacons = [];
    const entries = Object.entries(this.positions).map(([id, pos]) => {
      const baseY = this._elevation(pos.x, pos.z);
      const st = this.shelterStates.get(id) || (id === "hub" ? "HUB" : "IDLE");
      const h = id === "hub" ? 0.36 : st === "VERIFIED_MATCH" ? 0.44 : 0.27;
      const pBase = this._project(pos.x, baseY, pos.z);
      const pTop = this._project(pos.x, baseY + h, pos.z);
      return { id, pos, st, pBase, pTop };
    });
    entries.sort((a, b) => b.pBase.z - a.pBase.z);

    for (const { id, pos, st, pBase, pTop } of entries) {
      const isVerified = st === "VERIFIED_MATCH";
      const isSelected = id === this.selectedShelterId || id === this.hoveredShelterId;
      const beaconRgb = isVerified ? emerald : id === "hub" || isSelected ? amber : cyan;

      // Ground anchor glow
      ctx.beginPath();
      ctx.arc(pBase.x, pBase.y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${beaconRgb}, 0.65)`;
      ctx.fill();

      // Luminous vertical light pillar
      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y);
      ctx.lineTo(pTop.x, pTop.y);
      ctx.strokeStyle = `rgba(${beaconRgb}, ${isVerified || id === "hub" ? 0.95 : 0.55})`;
      ctx.lineWidth = isVerified || id === "hub" ? 2.4 : 1.4;
      ctx.stroke();

      // Expanding circular lantern sonar ring
      if (id === "hub" || isVerified || st === "CHALLENGE_REQUIRED" || isSelected) {
        const phase = (this.t * 18 + id.length * 5) % 30;
        ctx.beginPath();
        ctx.arc(pTop.x, pTop.y, 10 + phase, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${beaconRgb}, ${(1 - phase / 30) * 0.72})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      if (id === "hub") {
        // Warm glowing lantern halo
        const halo = ctx.createRadialGradient(pTop.x, pTop.y, 4, pTop.x, pTop.y, 34);
        halo.addColorStop(0, `rgba(${amber}, 0.45)`);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pTop.x, pTop.y, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pTop.x, pTop.y, 16, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${amber})`;
        ctx.fill();
        ctx.fillStyle = "#06070b";
        ctx.font = `700 11px "Space Grotesk", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("LL", pTop.x, pTop.y + 0.5);
      } else {
        const r = isVerified ? 8 : isSelected ? 7 : 5.5;
        ctx.beginPath();
        ctx.arc(pTop.x, pTop.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isVerified ? `rgb(${emerald})` : isSelected ? `rgb(${amber})` : (isLight ? "#f8fafc" : "#0b0e17");
        ctx.fill();
        ctx.strokeStyle = `rgb(${beaconRgb})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Smooth rounded pill callout
      ctx.font = `600 10px "JetBrains Mono", ui-monospace, monospace`;
      const tag = id === "hub"
        ? `${pos.label} · ${pos.sub}`
        : isVerified
          ? `${pos.label} · VERIFIED ✓`
          : pos.label;
      const tagW = ctx.measureText(tag).width + 18;

      if (id === "hub") {
        this._drawPill(
          ctx,
          pTop.x - tagW / 2,
          pTop.y - 44,
          tagW,
          22,
          999,
          isLight ? "rgba(248,250,252,0.92)" : "rgba(10,12,20,0.88)",
          `rgba(${amber}, 0.5)`,
        );
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = `rgb(${fg})`;
        ctx.fillText(tag, pTop.x, pTop.y - 33);
      } else {
        const onLeft = pTop.x < this.w * 0.44;
        const pillX = onLeft ? Math.max(14, pTop.x - tagW - 14) : Math.min(this.w - tagW - 14, pTop.x + 14);
        const pillY = pTop.y - 12;

        this._drawPill(
          ctx,
          pillX,
          pillY,
          tagW,
          22,
          999,
          isVerified
            ? `rgb(${emerald})`
            : isSelected
              ? `rgb(${amber})`
              : isLight ? "rgba(248,250,252,0.92)" : "rgba(10,12,20,0.86)",
          `rgba(${beaconRgb}, ${isVerified || isSelected ? 1 : 0.35})`,
        );

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = isVerified || isSelected ? "#06070b" : `rgb(${fg})`;
        ctx.fillText(tag, pillX + 9, pillY + 11);

        ctx.font = `400 9px "JetBrains Mono", ui-monospace, monospace`;
        ctx.fillStyle = `rgba(${fg}, 0.55)`;
        ctx.fillText(pos.sub, pillX + 9, pillY + 32);

        this.projectedBeacons.push({ id, x: pTop.x, y: pTop.y });
      }
    }
  }
}
