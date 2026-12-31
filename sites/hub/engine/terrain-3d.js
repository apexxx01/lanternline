// LanternLine Monochrome 3D Wireframe Relief Mesh (Zero External CDNs)
// Pure stark black & white architectural wireframe terrain with drag-to-orbit camera,
// 4 sovereign shelter beacons, and animated parabolic cryptographic packet arcs.

export class TacticalTerrain3D {
  constructor(canvas, shelters, onSelectShelter) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.shelters = shelters;
    this.onSelectShelter = onSelectShelter;

    this.yaw = -0.44;
    this.pitch = 0.62;
    this.targetYaw = -0.44;
    this.targetPitch = 0.62;
    this.autoRotate = true;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.shelterStates = new Map();
    this.selectedShelterId = null;
    this.beams = [];
    this.t = 0;

    this.positions = {
      hub: { x: 0, z: 0.14, label: "HUB · SLY_DATA" },
      "st-jude-gym": { x: 0.44, z: -0.42, label: "01 · HARBORVIEW" },
      "district-triage": { x: -0.48, z: -0.26, label: "02 · MERCY TRIAGE" },
      "railway-camp": { x: -0.52, z: 0.48, label: "03 · CENTRAL RAIL" },
      "community-hall": { x: 0.54, z: 0.46, label: "04 · SOUTHGATE" },
    };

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
    this.h = Math.max(280, rect.height || 380);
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
      this.targetYaw += dx * 0.0065;
      this.targetPitch = Math.max(0.32, Math.min(1.05, this.targetPitch + dy * 0.005));
    });
    window.addEventListener("pointerup", () => {
      this.dragging = false;
    });
    this.canvas.addEventListener("click", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      for (const b of this.projectedBeacons) {
        if (Math.hypot(mx - b.x, my - b.y) < 26) {
          this.selectedShelterId = b.id;
          this.onSelectShelter?.(b.id);
          return;
        }
      }
    });
  }

  resetCamera() {
    this.targetYaw = -0.44;
    this.targetPitch = 0.62;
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
      this.beams.push({ from: "hub", to: id, p: 0, speed: 0.022, mode: "stage1" });
    }
  }

  triggerStage2Lock(shelterId) {
    this.beams.push({ from: "hub", to: shelterId, p: 0, speed: 0.018, mode: "verified" });
  }

  triggerAttackDeflect() {
    this.beams.push({ from: "st-jude-gym", to: "hub", p: 0, speed: 0.032, mode: "attack" });
  }

  _elevation(x, z) {
    const basin = -0.1 * Math.exp(-(x * x * 3 + (z - 0.1) * (z - 0.1) * 3));
    const ridges = 0.09 * Math.sin(x * 3.4) * Math.cos(z * 2.9) + 0.045 * Math.cos((x + z) * 4.5);
    const wave = 0.012 * Math.sin(x * 9 + this.t * 1.4) * Math.cos(z * 8 - this.t);
    return basin + ridges + wave;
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

    const camDist = 2.65;
    const scale = Math.min(this.w, this.h) * 1.02 / (camDist + z2);
    return {
      x: this.w * 0.5 + x1 * scale,
      y: this.h * 0.54 - y2 * scale,
      z: z2,
      scale,
    };
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    this.t += 0.016;
    if (this.autoRotate) this.targetYaw += 0.0018;
    this.yaw += (this.targetYaw - this.yaw) * 0.08;
    this.pitch += (this.targetPitch - this.pitch) * 0.08;

    const ctx = this.ctx;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const fg = isLight ? "10,10,10" : "244,244,240";
    ctx.clearRect(0, 0, this.w, this.h);

    // Wireframe topographic grid
    const N = 22;
    ctx.lineWidth = 0.8;
    for (let i = 0; i <= N; i += 1) {
      const u = (i / N) * 1.8 - 0.9;
      ctx.beginPath();
      for (let j = 0; j <= N; j += 1) {
        const v = (j / N) * 1.8 - 0.9;
        const p = this._project(u, this._elevation(u, v), v);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = `rgba(${fg}, ${i % 4 === 0 ? 0.28 : 0.11})`;
      ctx.stroke();

      ctx.beginPath();
      for (let j = 0; j <= N; j += 1) {
        const v = (j / N) * 1.8 - 0.9;
        const p = this._project(v, this._elevation(v, u), u);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = `rgba(${fg}, ${i % 4 === 0 ? 0.28 : 0.11})`;
      ctx.stroke();
    }

    // Animated parabolic packet arcs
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
      for (let s = 0; s <= 24; s += 1) {
        const k = (s / 24) * b.p;
        const x = a.x + (c.x - a.x) * k;
        const z = a.z + (c.z - a.z) * k;
        const arcY = this._elevation(x, z) + Math.sin(k * Math.PI) * 0.42;
        const pt = this._project(x, arcY, z);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.setLineDash(b.mode === "attack" ? [4, 4] : []);
      ctx.strokeStyle = `rgba(${fg}, ${b.mode === "verified" ? 0.98 : 0.72})`;
      ctx.lineWidth = b.mode === "verified" ? 2.2 : 1.4;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Beacons
    this.projectedBeacons = [];
    for (const [id, pos] of Object.entries(this.positions)) {
      const baseY = this._elevation(pos.x, pos.z);
      const st = this.shelterStates.get(id) || (id === "hub" ? "HUB" : "IDLE");
      const h = id === "hub" ? 0.28 : st === "VERIFIED_MATCH" ? 0.36 : 0.2;
      const pBase = this._project(pos.x, baseY, pos.z);
      const pTop = this._project(pos.x, baseY + h, pos.z);

      // Vertical beacon pillar
      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y);
      ctx.lineTo(pTop.x, pTop.y);
      ctx.strokeStyle = `rgba(${fg}, ${st === "VERIFIED_MATCH" || id === "hub" ? 0.95 : 0.45})`;
      ctx.lineWidth = st === "VERIFIED_MATCH" ? 2.4 : 1.2;
      ctx.stroke();

      // Square architectural marker
      const sz = st === "VERIFIED_MATCH" || id === "hub" ? 9 : 6;
      ctx.fillStyle = st === "VERIFIED_MATCH" || id === "hub" ? `rgb(${fg})` : (isLight ? "#f5f5f2" : "#050505");
      ctx.strokeStyle = `rgb(${fg})`;
      ctx.lineWidth = 1.4;
      ctx.fillRect(pTop.x - sz / 2, pTop.y - sz / 2, sz, sz);
      ctx.strokeRect(pTop.x - sz / 2, pTop.y - sz / 2, sz, sz);

      // Expanding square pulse on verified match
      if (st === "VERIFIED_MATCH" || st === "CHALLENGE_REQUIRED") {
        const pulse = (this.t * 18) % 22;
        ctx.strokeStyle = `rgba(${fg}, ${1 - pulse / 22})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(pTop.x - (sz / 2 + pulse), pTop.y - (sz / 2 + pulse), sz + pulse * 2, sz + pulse * 2);
      }

      // Crisp bracketed monospace label
      ctx.font = `500 10px "IBM Plex Mono", ui-monospace, monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const tag = st === "VERIFIED_MATCH" ? `[ ${pos.label} · VERIFIED ]` : `[ ${pos.label} ]`;
      ctx.fillStyle = `rgba(${fg}, ${st === "VERIFIED_MATCH" || id === "hub" ? 0.98 : 0.65})`;
      ctx.fillText(tag, pTop.x + 12, pTop.y);

      if (id !== "hub") {
        this.projectedBeacons.push({ id, x: pTop.x, y: pTop.y });
      }
    }
  }
}
