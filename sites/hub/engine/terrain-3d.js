// LanternLine 3D Topographic Disaster Relief Map & Sovereign 4-Shelter Mesh
// Full-bleed monochrome architectural 3D relief terrain with layered elevation contours,
// coastal storm-surge wave grid, relief shuttle corridors, interactive drag-to-orbit camera,
// 4 clickable sovereign shelter beacons, and animated parabolic cryptographic packet arcs.

export class TacticalTerrain3D {
  constructor(canvas, shelters, onSelectShelter) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.shelters = shelters;
    this.onSelectShelter = onSelectShelter;

    this.yaw = -0.38;
    this.pitch = 0.56;
    this.targetYaw = -0.38;
    this.targetPitch = 0.56;
    this.autoRotate = true;
    this.motion = true;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.shelterStates = new Map();
    this.selectedShelterId = null;
    this.beams = [];
    this.t = 0;

    this.positions = {
      hub: { x: 0, z: 0.12, label: "HUB · SLY_DATA", sub: "0 BYTES PII" },
      "st-jude-gym": { x: 0.54, z: -0.38, label: "01 · HARBORVIEW GYM", sub: "ZONE 4 · DESK B" },
      "district-triage": { x: -0.56, z: -0.28, label: "02 · MERCY TRIAGE", sub: "ZONE 3 · PEDIATRIC" },
      "railway-camp": { x: -0.58, z: 0.44, label: "03 · CENTRAL RAIL", sub: "PLATFORM 1" },
      "community-hall": { x: 0.58, z: 0.42, label: "04 · SOUTHGATE HALL", sub: "ZONE 5 · SOUTH" },
    };

    // Relief shuttle corridors connecting shelters
    this.corridors = [
      ["railway-camp", "st-jude-gym"],
      ["district-triage", "st-jude-gym"],
      ["community-hall", "st-jude-gym"],
      ["railway-camp", "district-triage"],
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
    this.w = Math.max(320, rect.width || window.innerWidth);
    this.h = Math.max(220, rect.height || 340);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _bindEvents() {
    this.canvas.addEventListener("pointerdown", (e) => {
      this.dragging = true;
      this.autoRotate = false;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener("pointermove", (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.targetYaw += dx * 0.0055;
      this.targetPitch = Math.max(0.28, Math.min(1.02, this.targetPitch + dy * 0.0045));
    });
    window.addEventListener("pointerup", () => {
      this.dragging = false;
    });
    this.canvas.addEventListener("click", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      for (const b of this.projectedBeacons) {
        if (Math.hypot(mx - b.x, my - b.y) < 30) {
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
    this.targetYaw = -0.38;
    this.targetPitch = 0.56;
    this.autoRotate = true;
  }

  updateShelterStates(shelters, selectedId) {
    this.selectedShelterId = selectedId;
    for (const s of shelters) {
      this.shelterStates.set(s.shelterId, s.lastResult?.status || "IDLE");
    }
  }

  triggerStage1Pulse() {
    for (const id of ["st-jude-gym", "district-triage", "railway-camp", "community-hall"]) {
      this.beams.push({ from: "hub", to: id, p: 0, speed: 0.02, mode: "stage1" });
    }
  }

  triggerStage2Lock(shelterId) {
    this.beams.push({ from: "hub", to: shelterId, p: 0, speed: 0.016, mode: "verified" });
  }

  triggerAttackDeflect() {
    this.beams.push({ from: "st-jude-gym", to: "hub", p: 0, speed: 0.028, mode: "attack" });
  }

  _elevation(x, z) {
    const floodBasin = -0.11 * Math.exp(-(x * x * 2.6 + (z - 0.08) * (z - 0.08) * 2.6));
    const terrain =
      0.11 * Math.sin(x * 3.1) * Math.cos(z * 2.6) +
      0.055 * Math.cos((x - z) * 4.2) +
      0.03 * Math.sin((x + z) * 6.0);
    const surgeWave = 0.011 * Math.sin(x * 10 + this.t * 1.4) * Math.cos(z * 8 - this.t);
    return floodBasin + terrain + surgeWave;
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

    const camDist = 2.45;
    const scale = Math.min(this.w * 0.62, this.h * 1.38) / (camDist + z2);
    return {
      x: this.w * 0.5 + x1 * scale,
      y: this.h * 0.56 - y2 * scale,
      z: z2,
      scale,
    };
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    if (this.motion) {
      this.t += 0.016;
      if (this.autoRotate) this.targetYaw += 0.0014;
    }
    this.yaw += (this.targetYaw - this.yaw) * 0.08;
    this.pitch += (this.targetPitch - this.pitch) * 0.08;

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const fg = isLight ? "7,7,7" : "244,244,240";
    ctx.clearRect(0, 0, this.w, this.h);

    // 1. Wide 3D topographic wireframe terrain (spans full viewport width)
    const NX = 34;
    const NZ = 24;
    ctx.lineWidth = 0.8;

    for (let i = 0; i <= NX; i += 1) {
      const u = (i / NX) * 2.5 - 1.25;
      ctx.beginPath();
      for (let j = 0; j <= NZ; j += 1) {
        const v = (j / NZ) * 1.8 - 0.9;
        const p = this._project(u, this._elevation(u, v), v);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = `rgba(${fg}, ${i % 5 === 0 ? 0.28 : 0.095})`;
      ctx.stroke();
    }

    for (let j = 0; j <= NZ; j += 1) {
      const v = (j / NZ) * 1.8 - 0.9;
      ctx.beginPath();
      for (let i = 0; i <= NX; i += 1) {
        const u = (i / NX) * 2.5 - 1.25;
        const p = this._project(u, this._elevation(u, v), v);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = `rgba(${fg}, ${j % 4 === 0 ? 0.28 : 0.095})`;
      ctx.stroke();
    }

    // 2. Relief shuttle corridors on terrain surface (dashed architectural vector paths)
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = `rgba(${fg}, 0.34)`;
    for (const [aId, bId] of this.corridors) {
      const a = this.positions[aId];
      const b = this.positions[bId];
      ctx.beginPath();
      for (let s = 0; s <= 18; s += 1) {
        const k = s / 18;
        const x = a.x + (b.x - a.x) * k;
        const z = a.z + (b.z - a.z) * k;
        const pt = this._project(x, this._elevation(x, z) + 0.015, z);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 3. Static faint sovereign mesh arcs from Hub to all 4 shelters
    for (const id of ["st-jude-gym", "district-triage", "railway-camp", "community-hall"]) {
      const a = this.positions.hub;
      const c = this.positions[id];
      const st = this.shelterStates.get(id) || "IDLE";
      ctx.beginPath();
      for (let s = 0; s <= 24; s += 1) {
        const k = s / 24;
        const x = a.x + (c.x - a.x) * k;
        const z = a.z + (c.z - a.z) * k;
        const arcY = this._elevation(x, z) + Math.sin(k * Math.PI) * 0.28;
        const pt = this._project(x, arcY, z);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = st === "VERIFIED_MATCH" ? `rgba(${fg}, 0.92)` : `rgba(${fg}, 0.2)`;
      ctx.lineWidth = st === "VERIFIED_MATCH" ? 1.8 : 0.9;
      ctx.stroke();
    }

    // 4. Animated live cryptographic packet beams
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
        const arcY = this._elevation(x, z) + Math.sin(k * Math.PI) * 0.36;
        const pt = this._project(x, arcY, z);
        headPt = pt;
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.setLineDash(b.mode === "attack" ? [4, 4] : []);
      ctx.strokeStyle = `rgba(${fg}, 0.98)`;
      ctx.lineWidth = b.mode === "verified" ? 2.4 : 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
      if (headPt) {
        ctx.fillStyle = `rgb(${fg})`;
        ctx.fillRect(headPt.x - 3, headPt.y - 3, 6, 6);
      }
    }

    // 5. Sovereign Shelter Beacons & Hub Seal
    this.projectedBeacons = [];
    for (const [id, pos] of Object.entries(this.positions)) {
      const baseY = this._elevation(pos.x, pos.z);
      const st = this.shelterStates.get(id) || (id === "hub" ? "HUB" : "IDLE");
      const h = id === "hub" ? 0.28 : st === "VERIFIED_MATCH" ? 0.36 : 0.22;
      const pBase = this._project(pos.x, baseY, pos.z);
      const pTop = this._project(pos.x, baseY + h, pos.z);

      // Ground anchor crosshair
      ctx.strokeStyle = `rgba(${fg}, 0.4)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pBase.x - 5, pBase.y);
      ctx.lineTo(pBase.x + 5, pBase.y);
      ctx.moveTo(pBase.x, pBase.y - 5);
      ctx.lineTo(pBase.x, pBase.y + 5);
      ctx.stroke();

      // Vertical beacon mast
      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y);
      ctx.lineTo(pTop.x, pTop.y);
      ctx.strokeStyle = `rgba(${fg}, ${st === "VERIFIED_MATCH" || id === "hub" ? 0.98 : 0.55})`;
      ctx.lineWidth = st === "VERIFIED_MATCH" || id === "hub" ? 2 : 1.2;
      ctx.stroke();

      // Center [LL] monogram on hub, stark architectural squares on shelters
      if (id === "hub") {
        ctx.fillStyle = `rgb(${fg})`;
        ctx.fillRect(pTop.x - 14, pTop.y - 14, 28, 28);
        ctx.fillStyle = isLight ? "#f4f4f0" : "#050505";
        ctx.font = `700 11px ui-monospace, "SF Mono", Menlo, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("LL", pTop.x, pTop.y + 0.5);
      } else {
        const sz = st === "VERIFIED_MATCH" ? 11 : 8;
        ctx.fillStyle = st === "VERIFIED_MATCH" ? `rgb(${fg})` : (isLight ? "#f4f4f0" : "#050505");
        ctx.strokeStyle = `rgb(${fg})`;
        ctx.lineWidth = 1.6;
        ctx.fillRect(pTop.x - sz / 2, pTop.y - sz / 2, sz, sz);
        ctx.strokeRect(pTop.x - sz / 2, pTop.y - sz / 2, sz, sz);
      }

      // Expanding square sonar ring on active / verified nodes
      if (id === "hub" || st === "VERIFIED_MATCH" || st === "CHALLENGE_REQUIRED") {
        const phase = (this.t * 16 + (id.length * 5)) % 26;
        ctx.strokeStyle = `rgba(${fg}, ${(1 - phase / 26) * 0.72})`;
        ctx.lineWidth = 1;
        const r = 10 + phase;
        ctx.strokeRect(pTop.x - r, pTop.y - r, r * 2, r * 2);
      }

      // Crisp bracketed monospace callout
      const alignRight = pos.x < 0;
      const lx = pTop.x + (alignRight ? -14 : 18);
      ctx.textAlign = alignRight ? "right" : "left";
      ctx.textBaseline = "middle";
      ctx.font = `600 10px ui-monospace, "SF Mono", Menlo, monospace`;
      const tag = st === "VERIFIED_MATCH" ? `[ ${pos.label} · VERIFIED ]` : `[ ${pos.label} ]`;
      ctx.fillStyle = `rgba(${fg}, ${st === "VERIFIED_MATCH" || id === "hub" ? 0.98 : 0.78})`;
      ctx.fillText(tag, lx, pTop.y - 5);

      ctx.font = `400 9px ui-monospace, "SF Mono", Menlo, monospace`;
      ctx.fillStyle = `rgba(${fg}, 0.48)`;
      ctx.fillText(pos.sub, lx, pTop.y + 8);

      if (id !== "hub") {
        this.projectedBeacons.push({ id, x: pTop.x, y: pTop.y });
      }
    }
  }
}
