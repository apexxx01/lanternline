// LanternLine 3D Topographic Disaster Relief Map & Sovereign 4-Shelter Mesh
// Full-bleed monochrome architectural 3D relief terrain centered in panoramic front-isometric view,
// coastal storm-surge contours, relief shuttle corridors, interactive drag-to-orbit camera,
// 4 clickable sovereign shelter beacons, and animated parabolic cryptographic packet arcs.

export class TacticalTerrain3D {
  constructor(canvas, shelters, onSelectShelter) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.shelters = shelters;
    this.onSelectShelter = onSelectShelter;

    this.baseYaw = 0.0;
    this.yaw = 0.0;
    this.pitch = 0.64;
    this.targetYaw = 0.0;
    this.targetPitch = 0.64;
    this.autoSway = true;
    this.motion = true;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.shelterStates = new Map();
    this.selectedShelterId = null;
    this.beams = [];
    this.t = 0;

    // Symmetrical panoramic layout across the coastal relief basin — all 4 shelters + Hub cleanly framed
    this.positions = {
      hub: { x: 0.0, z: 0.02, label: "HUB · SLY_DATA", sub: "0 BYTES PII" },
      "st-jude-gym": { x: -0.96, z: -0.32, label: "01 · HARBORVIEW GYM", sub: "ZONE 4 · DESK B" },
      "district-triage": { x: 0.96, z: -0.30, label: "02 · MERCY TRIAGE", sub: "ZONE 3 · PEDIATRIC" },
      "railway-camp": { x: -0.82, z: 0.34, label: "03 · CENTRAL RAIL", sub: "PLATFORM 1" },
      "community-hall": { x: 0.82, z: 0.34, label: "04 · SOUTHGATE HALL", sub: "ZONE 5 · SOUTH" },
    };

    // Relief shuttle corridors connecting shelters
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
    this.w = Math.max(320, rect.width || window.innerWidth);
    this.h = Math.max(240, rect.height || 360);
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
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.targetYaw += dx * 0.0055;
      this.targetPitch = Math.max(0.32, Math.min(1.05, this.targetPitch + dy * 0.0045));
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
    this.targetYaw = 0.0;
    this.targetPitch = 0.64;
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
    const floodBasin = -0.09 * Math.exp(-(x * x * 1.9 + z * z * 2.8));
    const terrain =
      0.085 * Math.sin(x * 2.8) * Math.cos(z * 2.9) +
      0.045 * Math.cos((x - z) * 3.8) +
      0.022 * Math.sin((x + z) * 5.6);
    const surgeWave = 0.01 * Math.sin(x * 9 + this.t * 1.3) * Math.cos(z * 7 - this.t * 0.9);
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

    const camDist = 3.15;
    const scale = Math.min(this.w * 0.66, this.h * 1.68) / (camDist + z2);
    return {
      x: this.w * 0.5 + x1 * scale,
      y: this.h * 0.54 - y2 * scale,
      z: z2,
      scale,
    };
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    if (this.motion) {
      this.t += 0.016;
      if (this.autoSway) {
        this.targetYaw = Math.sin(this.t * 0.28) * 0.11;
      }
    }
    this.yaw += (this.targetYaw - this.yaw) * 0.08;
    this.pitch += (this.targetPitch - this.pitch) * 0.08;

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const fg = isLight ? "7,7,7" : "244,244,240";
    ctx.clearRect(0, 0, this.w, this.h);

    // 1. Centered panoramic 3D topographic wireframe terrain
    const NX = 36;
    const NZ = 20;
    ctx.lineWidth = 0.8;

    for (let i = 0; i <= NX; i += 1) {
      const u = (i / NX) * 2.7 - 1.35;
      ctx.beginPath();
      for (let j = 0; j <= NZ; j += 1) {
        const v = (j / NZ) * 1.32 - 0.66;
        const p = this._project(u, this._elevation(u, v), v);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = `rgba(${fg}, ${i % 6 === 0 ? 0.26 : 0.085})`;
      ctx.stroke();
    }

    for (let j = 0; j <= NZ; j += 1) {
      const v = (j / NZ) * 1.32 - 0.66;
      ctx.beginPath();
      for (let i = 0; i <= NX; i += 1) {
        const u = (i / NX) * 2.7 - 1.35;
        const p = this._project(u, this._elevation(u, v), v);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = `rgba(${fg}, ${j % 5 === 0 ? 0.26 : 0.085})`;
      ctx.stroke();
    }

    // 2. Relief shuttle corridors on terrain surface (dashed architectural vector paths)
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = `rgba(${fg}, 0.3)`;
    for (const [aId, bId] of this.corridors) {
      const a = this.positions[aId];
      const b = this.positions[bId];
      ctx.beginPath();
      for (let s = 0; s <= 18; s += 1) {
        const k = s / 18;
        const x = a.x + (b.x - a.x) * k;
        const z = a.z + (b.z - a.z) * k;
        const pt = this._project(x, this._elevation(x, z) + 0.012, z);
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
        const arcY = this._elevation(x, z) + Math.sin(k * Math.PI) * 0.26;
        const pt = this._project(x, arcY, z);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = st === "VERIFIED_MATCH" ? `rgba(${fg}, 0.92)` : `rgba(${fg}, 0.22)`;
      ctx.lineWidth = st === "VERIFIED_MATCH" ? 1.8 : 0.95;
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
        const arcY = this._elevation(x, z) + Math.sin(k * Math.PI) * 0.34;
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

    // 5. Sovereign Shelter Beacons & Hub Seal (sorted back-to-front by projected depth)
    this.projectedBeacons = [];
    const entries = Object.entries(this.positions).map(([id, pos]) => {
      const baseY = this._elevation(pos.x, pos.z);
      const st = this.shelterStates.get(id) || (id === "hub" ? "HUB" : "IDLE");
      const h = id === "hub" ? 0.28 : st === "VERIFIED_MATCH" ? 0.34 : 0.20;
      const pBase = this._project(pos.x, baseY, pos.z);
      const pTop = this._project(pos.x, baseY + h, pos.z);
      return { id, pos, st, pBase, pTop };
    });
    entries.sort((a, b) => b.pBase.z - a.pBase.z);

    for (const { id, pos, st, pBase, pTop } of entries) {
      // Ground anchor crosshair
      ctx.strokeStyle = `rgba(${fg}, 0.42)`;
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
      ctx.strokeStyle = `rgba(${fg}, ${st === "VERIFIED_MATCH" || id === "hub" ? 0.98 : 0.56})`;
      ctx.lineWidth = st === "VERIFIED_MATCH" || id === "hub" ? 2 : 1.2;
      ctx.stroke();

      // Center [LL] monogram on hub, stark architectural squares on shelters
      if (id === "hub") {
        ctx.fillStyle = `rgb(${fg})`;
        ctx.fillRect(pTop.x - 14, pTop.y - 14, 28, 28);
        ctx.fillStyle = isLight ? "#f4f4f0" : "#050505";
        ctx.font = `600 11px "JetBrains Mono", ui-monospace, monospace`;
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
        const phase = (this.t * 16 + id.length * 5) % 26;
        ctx.strokeStyle = `rgba(${fg}, ${(1 - phase / 26) * 0.72})`;
        ctx.lineWidth = 1;
        const r = 10 + phase;
        ctx.strokeRect(pTop.x - r, pTop.y - r, r * 2, r * 2);
      }

      // Dynamic outward label alignment so labels never collide with center or clip edges
      if (id === "hub") {
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.font = `600 10px "JetBrains Mono", ui-monospace, monospace`;
        ctx.fillStyle = `rgba(${fg}, 0.96)`;
        ctx.fillText(`[ ${pos.label} · ${pos.sub} ]`, pTop.x, pTop.y - 20);
      } else {
        const onLeft = pTop.x < this.w * 0.5;
        const lx = pTop.x + (onLeft ? -14 : 14);
        ctx.textAlign = onLeft ? "right" : "left";
        ctx.textBaseline = "middle";
        ctx.font = `600 10px "JetBrains Mono", ui-monospace, monospace`;
        const tag = st === "VERIFIED_MATCH" ? `[ ${pos.label} · VERIFIED ]` : `[ ${pos.label} ]`;
        ctx.fillStyle = `rgba(${fg}, ${st === "VERIFIED_MATCH" ? 0.98 : 0.84})`;
        ctx.fillText(tag, lx, pTop.y - 5);

        ctx.font = `400 9px "JetBrains Mono", ui-monospace, monospace`;
        ctx.fillStyle = `rgba(${fg}, 0.5)`;
        ctx.fillText(pos.sub, lx, pTop.y + 8);
        this.projectedBeacons.push({ id, x: pTop.x, y: pTop.y });
      }
    }
  }
}
