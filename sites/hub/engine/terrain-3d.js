// LanternLine 3D Geospatial Disaster Relief Map — Pure Monochrome + Semantic Color Only
// Features: Monochrome topographic wireframe + elevation contour isolines, semantic blue coastal
// flood-surge basin, animated relief shuttle vehicles along corridors, rotating radar sweep,
// camera presets (orbit / top / oblique), clickable shelter beacon towers, and semantic
// blue (Stage 1 scan), green (Stage 2/3 verified), and red (deflected attack) packet arcs.

export class TacticalTerrain3D {
  constructor(canvas, shelters, onSelectShelter) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.shelters = shelters;
    this.onSelectShelter = onSelectShelter;

    this.yaw = -0.22;
    this.pitch = 0.72;
    this.targetYaw = -0.22;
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
      hub: { x: 0.0, z: 0.02, label: "HUB · SLY_DATA", sub: "0.00B PII" },
      "st-jude-gym": { x: -0.86, z: -0.38, label: "01 HARBORVIEW GYM", sub: "ZONE 4 · DESK B" },
      "district-triage": { x: 0.86, z: -0.36, label: "02 MERCY TRIAGE", sub: "ZONE 3 · PEDIATRIC" },
      "railway-camp": { x: -0.78, z: 0.44, label: "03 CENTRAL RAIL", sub: "PLATFORM 1" },
      "community-hall": { x: 0.78, z: 0.44, label: "04 SOUTHGATE HALL", sub: "ZONE 5 · SOUTH" },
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
    this.w = Math.max(320, rect.width || 880);
    this.h = Math.max(380, rect.height || 480);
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
        this.targetPitch = Math.max(0.32, Math.min(1.42, this.targetPitch + dy * 0.005));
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

  setCameraPreset(mode) {
    if (mode === "top") {
      this.targetYaw = 0;
      this.targetPitch = 1.38;
      this.autoSway = false;
    } else if (mode === "oblique") {
      this.targetYaw = 0.45;
      this.targetPitch = 0.44;
      this.autoSway = false;
    } else {
      this.targetYaw = -0.22;
      this.targetPitch = 0.72;
      this.autoSway = true;
    }
  }

  resetCamera() {
    this.setCameraPreset("orbit");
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
    this.beams.push({ from: "hub", to: shelterId, p: 0, speed: 0.017, mode: "verified" });
  }

  triggerAttackDeflect() {
    for (const id of ["st-jude-gym", "district-triage", "railway-camp", "community-hall"]) {
      this.beams.push({ from: id, to: "hub", p: 0, speed: 0.032, mode: "attack" });
    }
  }

  _elevation(x, z) {
    const floodBasin = -0.18 * Math.exp(-(x * x * 1.8 + z * z * 2.2));
    const ridge =
      0.145 * Math.sin(x * 2.65) * Math.cos(z * 2.45) +
      0.075 * Math.cos((x - z) * 3.5) +
      0.03 * Math.sin((x + z) * 5.1);
    const surgeWave = 0.013 * Math.sin(x * 7.5 + this.t * 1.4) * Math.cos(z * 6.5 - this.t);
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

    const camDist = 2.34;
    const scale = Math.min(this.w * 0.68, this.h * 1.54) / (camDist + z2);
    return {
      x: this.w * 0.50 + x1 * scale,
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
        this.targetYaw = -0.22 + Math.sin(this.t * 0.22) * 0.14;
      }
    }
    this.yaw += (this.targetYaw - this.yaw) * 0.08;
    this.pitch += (this.targetPitch - this.pitch) * 0.08;

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const fg = isLight ? "10,12,16" : "245,247,250";
    const blue = "59,130,246";
    const green = "34,197,94";
    const red = "239,68,68";
    ctx.clearRect(0, 0, this.w, this.h);

    // Top-left geospatial sector header
    const deg = (((-this.yaw * 180) / Math.PI) % 360 + 360) % 360;
    ctx.font = `600 10px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = `rgba(${fg}, 0.9)`;
    ctx.fillText("PORT MERIDIAN COASTAL RELIEF · 5-ORIGIN MESH", 18, 16);
    ctx.fillStyle = `rgba(${fg}, 0.45)`;
    ctx.fillText(`AZ ${String(Math.round(deg)).padStart(3, "0")}° · EL ${Math.round(this.pitch * 57)}° · FLOOD SURGE ZONE (BLUE) · SHELTERS ON HIGH GROUND`, 18, 31);

    // 1. Monochrome 3D topographic grid (blue ONLY inside low flood-surge basin)
    const NX = 34;
    const NZ = 22;

    for (let i = 0; i <= NX; i += 1) {
      const u = (i / NX) * 2.4 - 1.2;
      const isMajor = i % 4 === 0;
      const inBasin = Math.abs(u) < 0.42;
      ctx.beginPath();
      for (let j = 0; j <= NZ; j += 1) {
        const v = (j / NZ) * 1.56 - 0.78;
        const p = this._project(u, this._elevation(u, v), v);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.lineWidth = isMajor ? 1.1 : 0.55;
      ctx.strokeStyle = isMajor
        ? inBasin ? `rgba(${blue}, 0.36)` : `rgba(${fg}, 0.22)`
        : `rgba(${fg}, 0.085)`;
      ctx.stroke();
    }

    for (let j = 0; j <= NZ; j += 1) {
      const v = (j / NZ) * 1.56 - 0.78;
      const isMajor = j % 4 === 0;
      const inBasin = Math.abs(v) < 0.30;
      ctx.beginPath();
      for (let i = 0; i <= NX; i += 1) {
        const u = (i / NX) * 2.4 - 1.2;
        const p = this._project(u, this._elevation(u, v), v);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.lineWidth = isMajor ? 1.1 : 0.55;
      ctx.strokeStyle = isMajor
        ? inBasin ? `rgba(${blue}, 0.36)` : `rgba(${fg}, 0.22)`
        : `rgba(${fg}, 0.085)`;
      ctx.stroke();
    }

    // 2. Flood-basin radar rings + rotating scanline spoke
    for (const rad of [0.26, 0.54, 0.86]) {
      ctx.beginPath();
      for (let a = 0; a <= 48; a += 1) {
        const theta = (a / 48) * Math.PI * 2;
        const x = Math.cos(theta) * rad;
        const z = Math.sin(theta) * rad * 0.78;
        const pt = this._project(x, this._elevation(x, z) + 0.008, z);
        if (a === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = rad === 0.26 ? `rgba(${blue}, 0.42)` : `rgba(${fg}, 0.14)`;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    const sweepAngle = this.t * 0.85;
    const pCenter = this._project(0, this._elevation(0, 0.02) + 0.012, 0.02);
    const sx = Math.cos(sweepAngle) * 0.86;
    const sz = Math.sin(sweepAngle) * 0.86 * 0.78;
    const pEdge = this._project(sx, this._elevation(sx, sz) + 0.012, sz);
    const sweepGrad = ctx.createLinearGradient(pCenter.x, pCenter.y, pEdge.x, pEdge.y);
    sweepGrad.addColorStop(0, `rgba(${fg}, 0.35)`);
    sweepGrad.addColorStop(1, `rgba(${blue}, 0.0)`);
    ctx.beginPath();
    ctx.moveTo(pCenter.x, pCenter.y);
    ctx.lineTo(pEdge.x, pEdge.y);
    ctx.strokeStyle = sweepGrad;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 3. Relief shuttle corridors + live moving shuttle dots
    ctx.save();
    ctx.setLineDash([3, 5]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${fg}, 0.22)`;
    this.corridors.forEach(([aId, bId], idx) => {
      const a = this.positions[aId];
      const b = this.positions[bId];
      ctx.beginPath();
      for (let s = 0; s <= 16; s += 1) {
        const k = s / 16;
        const x = a.x + (b.x - a.x) * k;
        const z = a.z + (b.z - a.z) * k;
        const pt = this._project(x, this._elevation(x, z) + 0.014, z);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      // Animated relief shuttle dot
      const kDot = ((this.t * 0.16 + idx * 0.27) % 1);
      const dx = a.x + (b.x - a.x) * kDot;
      const dz = a.z + (b.z - a.z) * kDot;
      const pDot = this._project(dx, this._elevation(dx, dz) + 0.02, dz);
      ctx.beginPath();
      ctx.arc(pDot.x, pDot.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${fg}, 0.85)`;
      ctx.fill();
    });
    ctx.restore();

    // 4. Sovereign mesh arcs from Hub to all 4 shelters
    for (const id of ["st-jude-gym", "district-triage", "railway-camp", "community-hall"]) {
      const a = this.positions.hub;
      const c = this.positions[id];
      const st = this.shelterStates.get(id) || "IDLE";
      const isSelected = id === this.hoveredShelterId || id === this.selectedShelterId;
      ctx.beginPath();
      for (let s = 0; s <= 24; s += 1) {
        const k = s / 24;
        const x = a.x + (c.x - a.x) * k;
        const z = a.z + (c.z - a.z) * k;
        const arcY = this._elevation(x, z) + Math.sin(k * Math.PI) * 0.36;
        const pt = this._project(x, arcY, z);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = st === "VERIFIED_MATCH"
        ? `rgba(${green}, 0.95)`
        : st === "CHALLENGE_REQUIRED"
          ? `rgba(${blue}, 0.65)`
          : isSelected
            ? `rgba(${fg}, 0.72)`
            : `rgba(${fg}, 0.22)`;
      ctx.lineWidth = st === "VERIFIED_MATCH" ? 2.5 : isSelected ? 1.8 : 1;
      ctx.stroke();
    }

    // 5. Semantic animated cryptographic packet beams (Blue = Scan, Green = Verified, Red = Attack)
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
        ? `rgba(${red}, 0.98)`
        : b.mode === "verified"
          ? `rgba(${green}, 1)`
          : `rgba(${blue}, 0.98)`;
      ctx.strokeStyle = beamCol;
      ctx.lineWidth = b.mode === "verified" ? 3 : 2.2;
      ctx.stroke();
      ctx.setLineDash([]);
      if (headPt) {
        ctx.beginPath();
        ctx.arc(headPt.x, headPt.y, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = beamCol;
        ctx.fill();
      }
    }

    // 6. Monochrome Beacons with Semantic Status Rings
    this.projectedBeacons = [];
    const entries = Object.entries(this.positions).map(([id, pos]) => {
      const baseY = this._elevation(pos.x, pos.z);
      const st = this.shelterStates.get(id) || (id === "hub" ? "HUB" : "IDLE");
      const h = id === "hub" ? 0.35 : st === "VERIFIED_MATCH" ? 0.43 : 0.27;
      const pBase = this._project(pos.x, baseY, pos.z);
      const pTop = this._project(pos.x, baseY + h, pos.z);
      return { id, pos, st, pBase, pTop };
    });
    entries.sort((a, b) => b.pBase.z - a.pBase.z);

    for (const { id, pos, st, pBase, pTop } of entries) {
      const isVerified = st === "VERIFIED_MATCH";
      const isScanning = st === "CHALLENGE_REQUIRED";
      const isSelected = id === this.selectedShelterId || id === this.hoveredShelterId;
      const rgb = isVerified ? green : isScanning ? blue : fg;

      ctx.beginPath();
      ctx.arc(pBase.x, pBase.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, 0.55)`;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y);
      ctx.lineTo(pTop.x, pTop.y);
      ctx.strokeStyle = `rgba(${rgb}, ${isVerified || id === "hub" ? 0.95 : 0.52})`;
      ctx.lineWidth = isVerified || id === "hub" ? 2.2 : 1.3;
      ctx.stroke();

      if (id === "hub" || isVerified || isScanning || isSelected) {
        const phase = (this.t * 18 + id.length * 5) % 28;
        ctx.beginPath();
        ctx.arc(pTop.x, pTop.y, 10 + phase, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb}, ${(1 - phase / 28) * 0.65})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      if (id === "hub") {
        ctx.beginPath();
        ctx.arc(pTop.x, pTop.y, 15, 0, Math.PI * 2);
        ctx.fillStyle = isLight ? "#0a0c10" : "#ffffff";
        ctx.fill();
        ctx.fillStyle = isLight ? "#ffffff" : "#07080a";
        ctx.font = `700 10.5px "Space Grotesk", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("LL", pTop.x, pTop.y + 0.5);
      } else {
        const r = isVerified ? 7.5 : isSelected ? 6.5 : 5.2;
        ctx.beginPath();
        ctx.arc(pTop.x, pTop.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isVerified ? `rgb(${green})` : isScanning ? `rgb(${blue})` : (isLight ? "#f8fafc" : "#0c0e13");
        ctx.fill();
        ctx.strokeStyle = `rgb(${rgb})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.font = `600 9.5px "JetBrains Mono", ui-monospace, monospace`;
      const tag = id === "hub"
        ? `${pos.label} · ${pos.sub}`
        : isVerified
          ? `${pos.label} · VERIFIED`
          : isScanning
            ? `${pos.label} · NONCE`
            : pos.label;
      const tagW = ctx.measureText(tag).width + 16;

      if (id === "hub") {
        this._drawPill(
          ctx,
          pTop.x - tagW / 2,
          pTop.y - 42,
          tagW,
          21,
          999,
          isLight ? "rgba(255,255,255,0.94)" : "rgba(12,14,19,0.9)",
          `rgba(${fg}, 0.25)`,
        );
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = `rgb(${fg})`;
        ctx.fillText(tag, pTop.x, pTop.y - 31.5);
      } else {
        const onLeft = pTop.x < this.w * 0.5;
        const pillX = onLeft ? Math.max(12, pTop.x - tagW - 12) : Math.min(this.w - tagW - 12, pTop.x + 12);
        const pillY = pTop.y - 11;

        this._drawPill(
          ctx,
          pillX,
          pillY,
          tagW,
          21,
          999,
          isVerified
            ? `rgb(${green})`
            : isScanning
              ? `rgba(${blue}, 0.22)`
              : isLight ? "rgba(255,255,255,0.94)" : "rgba(12,14,19,0.88)",
          isVerified ? `rgb(${green})` : isScanning ? `rgba(${blue}, 0.65)` : `rgba(${fg}, 0.16)`,
        );

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = isVerified ? "#06080a" : `rgb(${fg})`;
        ctx.fillText(tag, pillX + 8, pillY + 10.5);

        ctx.font = `400 8.5px "JetBrains Mono", ui-monospace, monospace`;
        ctx.fillStyle = `rgba(${fg}, 0.5)`;
        ctx.fillText(pos.sub, pillX + 8, pillY + 29);

        this.projectedBeacons.push({ id, x: pTop.x, y: pTop.y });
      }
    }
  }
}
