// LanternLine 3D Interactive Tactical Relief Mesh (60-FPS Hardware-Accelerated 3D Projection Canvas)
// Zero external CDN dependencies — works 100% offline during disasters.
// Features:
//  - Drag-to-orbit 3D topographic elevation mesh with animated coastal flood contour waves
//  - 4 Sovereign Shelter 3D Lantern Beacons with vertical light pillars & pulsing radar rings
//  - Animated 3D parabolic packet beams (Stage 1 constant-shape arcs, Stage 2 PBKDF2 proof, Stage 3 emerald lock)
//  - Interactive hover/click shelter selection + smooth camera spring damping

export class TacticalTerrain3D {
  constructor(canvas, shelters, onSelectShelter) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.shelters = shelters;
    this.onSelectShelter = onSelectShelter;

    // 3D world coordinates (normalized -1..1 on X/Z)
    this.shelterCoords = {
      "st-jude-gym": { x: 0.44, z: -0.34, elev: 0.16, color: "#10e5a0" },
      "district-triage": { x: -0.46, z: -0.26, elev: 0.14, color: "#38bdf8" },
      "railway-camp": { x: -0.52, z: 0.42, elev: 0.08, color: "#f59e0b" },
      "community-hall": { x: 0.50, z: 0.44, elev: 0.11, color: "#a78bfa" },
    };
    this.hubCoord = { x: 0.0, z: 0.08, elev: 0.12 };

    // Camera orbit state
    this.yaw = -0.38;
    this.targetYaw = -0.38;
    this.pitch = 0.62;
    this.targetPitch = 0.62;
    this.autoRotate = true;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    // Live simulation state
    this.states = {};
    this.selectedId = null;
    this.beams = []; // { from, to, color, progress, speed, label }
    this.ripples = []; // { x, z, color, radius, alpha }
    this.screenNodes = [];
    this.hoveredId = null;
    this.t = 0;
    this._raf = null;

    this._bindEvents();
    this._resize();
    this.start();
  }

  _bindEvents() {
    window.addEventListener("resize", () => this._resize());
    this.canvas.addEventListener("pointerdown", (e) => {
      this.dragging = true;
      this.autoRotate = false;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener("pointermove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (this.dragging) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.targetYaw += dx * 0.0065;
        this.targetPitch = Math.max(0.32, Math.min(1.08, this.targetPitch + dy * 0.005));
        return;
      }

      let found = null;
      for (const n of this.screenNodes) {
        const d = Math.hypot(mx - n.sx, my - n.sy);
        if (d < 26) {
          found = n.id;
          break;
        }
      }
      this.hoveredId = found;
      this.canvas.style.cursor = found ? "pointer" : "grab";
    });
    this.canvas.addEventListener("pointerup", (e) => {
      if (this.dragging) {
        this.dragging = false;
        this.canvas.releasePointerCapture(e.pointerId);
      }
      if (this.hoveredId && this.onSelectShelter) {
        this.selectedId = this.hoveredId;
        this.onSelectShelter(this.hoveredId);
      }
    });
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width || 960);
    const h = Math.max(280, rect.height || 420);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
  }

  resetCamera() {
    this.targetYaw = -0.38;
    this.targetPitch = 0.62;
    this.autoRotate = true;
  }

  updateShelterStates(shelterList, selectedId = null) {
    this.shelters = shelterList;
    this.selectedId = selectedId;
    for (const s of shelterList) {
      this.states[s.shelterId] = s.lastResult ? s.lastResult.status : "IDLE";
    }
  }

  triggerStage1Pulse() {
    for (const s of this.shelters) {
      const coord = this.shelterCoords[s.shelterId];
      if (!coord) continue;
      this.beams.push({
        from: this.hubCoord,
        to: coord,
        color: "#ff9f1c",
        progress: 0,
        speed: 0.022,
        reverse: false,
      });
      setTimeout(() => {
        this.beams.push({
          from: coord,
          to: this.hubCoord,
          color: "#38bdf8",
          progress: 0,
          speed: 0.024,
          reverse: true,
        });
        this.ripples.push({ x: coord.x, z: coord.z, color: "#ff9f1c", radius: 0.02, alpha: 0.9 });
      }, 420);
    }
  }

  triggerStage2Lock(verifiedShelterId) {
    for (const s of this.shelters) {
      const coord = this.shelterCoords[s.shelterId];
      if (!coord) continue;
      const isHit = s.shelterId === verifiedShelterId;
      this.beams.push({
        from: this.hubCoord,
        to: coord,
        color: isHit ? "#10e5a0" : "#64748b",
        progress: 0,
        speed: 0.018,
      });
      if (isHit) {
        this.ripples.push({ x: coord.x, z: coord.z, color: "#10e5a0", radius: 0.02, alpha: 1.0 });
        this.targetYaw = -0.18;
        this.targetPitch = 0.56;
      }
    }
  }

  triggerAttackDeflect() {
    const coord = this.shelterCoords["st-jude-gym"];
    this.beams.push({
      from: { x: 0.92, z: -0.78, elev: 0.25 },
      to: coord,
      color: "#ff4d6d",
      progress: 0,
      speed: 0.032,
    });
    this.ripples.push({ x: coord.x, z: coord.z, color: "#ff4d6d", radius: 0.03, alpha: 1.0 });
  }

  _terrainHeight(x, z, t) {
    // Coastal basin with floodwater wave modulation
    const r = Math.hypot(x * 1.1, z * 1.25);
    const basin = Math.exp(-r * r * 2.2) * -0.10;
    const ridge = Math.sin(x * 3.2 + 0.6) * Math.cos(z * 2.8) * 0.075;
    const wave = Math.sin(x * 6.5 - t * 1.6) * Math.cos(z * 5.2 + t * 1.1) * 0.012;
    return basin + ridge + wave;
  }

  _project(x, y, z) {
    // Rotate around Y (yaw) then X (pitch)
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);

    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;

    const fov = Math.min(this.width, this.height) * 0.96;
    const camDist = 2.45;
    const scale = fov / (camDist + z2);
    return {
      sx: this.width * 0.5 + x1 * scale,
      sy: this.height * 0.56 - y2 * scale,
      scale,
      depth: z2,
    };
  }

  start() {
    const loop = () => {
      this.t += 0.016;
      if (this.autoRotate && !this.dragging) {
        this.targetYaw += 0.0014;
      }
      this.yaw += (this.targetYaw - this.yaw) * 0.08;
      this.pitch += (this.targetPitch - this.pitch) * 0.08;
      this._render();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  _render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (!w || !h) return;

    // Deep obsidian atmospheric backdrop
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.42, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bgGrad.addColorStop(0, "#101b2e");
    bgGrad.addColorStop(0.55, "#090e18");
    bgGrad.addColorStop(1, "#05070c");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 1. 3D Topographic Wireframe Grid + Floodwater Glow
    const gridN = 18;
    const pts = [];
    for (let i = 0; i <= gridN; i += 1) {
      const row = [];
      const gx = (i / gridN) * 2 - 1;
      for (let j = 0; j <= gridN; j += 1) {
        const gz = (j / gridN) * 2 - 1;
        const gy = this._terrainHeight(gx, gz, this.t);
        const p = this._project(gx, gy, gz);
        row.push({ ...p, gy, gx, gz });
      }
      pts.push(row);
    }

    ctx.lineWidth = 1;
    for (let i = 0; i <= gridN; i += 1) {
      ctx.beginPath();
      for (let j = 0; j <= gridN; j += 1) {
        const p = pts[i][j];
        if (j === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = "rgba(56, 189, 248, 0.13)";
      ctx.stroke();

      ctx.beginPath();
      for (let j = 0; j <= gridN; j += 1) {
        const p = pts[j][i];
        if (j === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = "rgba(56, 189, 248, 0.11)";
      ctx.stroke();
    }

    // Flood zone translucent ellipse in the basin
    ctx.save();
    ctx.beginPath();
    for (let a = 0; a <= 48; a += 1) {
      const ang = (a / 48) * Math.PI * 2;
      const fx = Math.cos(ang) * 0.56;
      const fz = Math.sin(ang) * 0.42;
      const fy = -0.02 + Math.sin(ang * 3 + this.t * 2) * 0.008;
      const fp = this._project(fx, fy, fz);
      if (a === 0) ctx.moveTo(fp.sx, fp.sy);
      else ctx.lineTo(fp.sx, fp.sy);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(14, 165, 233, 0.12)";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.36)";
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Relief Shuttle 3D corridor arc (Railway Camp -> Harborview Gym)
    const railC = this.shelterCoords["railway-camp"];
    const gymC = this.shelterCoords["st-jude-gym"];
    ctx.beginPath();
    for (let s = 0; s <= 24; s += 1) {
      const u = s / 24;
      const lx = railC.x + (gymC.x - railC.x) * u;
      const lz = railC.z + (gymC.z - railC.z) * u;
      const ly = this._terrainHeight(lx, lz, this.t) + 0.03 + Math.sin(u * Math.PI) * 0.04;
      const lp = this._project(lx, ly, lz);
      if (s === 0) ctx.moveTo(lp.sx, lp.sy);
      else ctx.lineTo(lp.sx, lp.sy);
    }
    ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Expanding 3D Radar Ripples
    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      const rip = this.ripples[i];
      rip.radius += 0.008;
      rip.alpha -= 0.015;
      if (rip.alpha <= 0) {
        this.ripples.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      for (let a = 0; a <= 32; a += 1) {
        const ang = (a / 32) * Math.PI * 2;
        const rx = rip.x + Math.cos(ang) * rip.radius;
        const rz = rip.z + Math.sin(ang) * rip.radius;
        const ry = this._terrainHeight(rx, rz, this.t) + 0.03;
        const rp = this._project(rx, ry, rz);
        if (a === 0) ctx.moveTo(rp.sx, rp.sy);
        else ctx.lineTo(rp.sx, rp.sy);
      }
      ctx.closePath();
      ctx.strokeStyle = rip.color;
      ctx.globalAlpha = rip.alpha;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 3. Animated 3D Parabolic Packet Beams
    for (let i = this.beams.length - 1; i >= 0; i -= 1) {
      const b = this.beams[i];
      b.progress += b.speed;
      if (b.progress >= 1.15) {
        this.beams.splice(i, 1);
        continue;
      }
      const head = Math.min(1, b.progress);
      const tail = Math.max(0, b.progress - 0.32);
      ctx.beginPath();
      for (let s = 0; s <= 18; s += 1) {
        const u = tail + ((head - tail) * s) / 18;
        const bx = b.from.x + (b.to.x - b.from.x) * u;
        const bz = b.from.z + (b.to.z - b.from.z) * u;
        const arc = Math.sin(u * Math.PI) * 0.42;
        const by = 0.08 + arc;
        const bp = this._project(bx, by, bz);
        if (s === 0) ctx.moveTo(bp.sx, bp.sy);
        else ctx.lineTo(bp.sx, bp.sy);
      }
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // 4. Central Parent Browser Vault (sly_data Shield)
    const hubBase = this._project(this.hubCoord.x, this._terrainHeight(0, 0.08, this.t) + 0.02, this.hubCoord.z);
    const hubTop = this._project(this.hubCoord.x, 0.24, this.hubCoord.z);
    ctx.beginPath();
    ctx.moveTo(hubBase.sx, hubBase.sy);
    ctx.lineTo(hubTop.sx, hubTop.sy);
    ctx.strokeStyle = "rgba(255, 159, 28, 0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(hubTop.sx, hubTop.sy, 11 + Math.sin(this.t * 3) * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 159, 28, 0.22)";
    ctx.fill();
    ctx.strokeStyle = "#ff9f1c";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(hubTop.sx, hubTop.sy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#ff9f1c";
    ctx.fill();

    ctx.font = "700 10px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "#ffcf7d";
    ctx.textAlign = "center";
    ctx.fillText("BROWSER sly_data VAULT", hubTop.sx, hubTop.sy - 17);

    // 5. Sovereign Shelter 3D Lantern Beacons (depth-sorted)
    const renderNodes = this.shelters
      .map((s) => {
        const c = this.shelterCoords[s.shelterId] || { x: 0, z: 0, elev: 0.1 };
        const st = this.states[s.shelterId] || "IDLE";
        const baseY = this._terrainHeight(c.x, c.z, this.t);
        const pillarH = st === "VERIFIED_MATCH" ? 0.42 : st === "CHALLENGE_REQUIRED" ? 0.28 : 0.18;
        const base = this._project(c.x, baseY, c.z);
        const top = this._project(c.x, baseY + pillarH, c.z);
        return { s, c, st, base, top };
      })
      .sort((a, b) => b.base.depth - a.base.depth);

    this.screenNodes = [];
    for (const item of renderNodes) {
      const { s, st, base, top } = item;
      const isVerified = st === "VERIFIED_MATCH";
      const isChallenge = st === "CHALLENGE_REQUIRED";
      const isHovered = this.hoveredId === s.shelterId || this.selectedId === s.shelterId;
      const accent = isVerified ? "#10e5a0" : isChallenge ? "#ff9f1c" : "#64748b";

      // Glowing vertical lantern pillar
      const grad = ctx.createLinearGradient(base.sx, base.sy, top.sx, top.sy);
      grad.addColorStop(0, "rgba(255,255,255,0.04)");
      grad.addColorStop(1, accent);
      ctx.beginPath();
      ctx.moveTo(base.sx, base.sy);
      ctx.lineTo(top.sx, top.sy);
      ctx.strokeStyle = grad;
      ctx.lineWidth = isVerified ? 4 : 2.2;
      ctx.stroke();

      // Base ring
      ctx.beginPath();
      ctx.ellipse(base.sx, base.sy, isVerified ? 18 : 11, isVerified ? 8 : 5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = isVerified ? 0.85 : 0.4;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Beacon orb
      const pulse = isVerified ? 3.5 * Math.sin(this.t * 4.5) : isChallenge ? 2 * Math.sin(this.t * 3) : 0;
      ctx.beginPath();
      ctx.arc(top.sx, top.sy, (isVerified ? 13 : 9) + pulse, 0, Math.PI * 2);
      ctx.fillStyle = isVerified ? "rgba(16, 229, 160, 0.22)" : isChallenge ? "rgba(255, 159, 28, 0.18)" : "rgba(100, 116, 139, 0.16)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(top.sx, top.sy, isVerified ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = isVerified ? 18 : 8;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Floating glass label
      const tag = isVerified ? "VERIFIED MATCH · ES256" : isChallenge ? "CONSTANT-SHAPE NONCE" : `${s.distanceKm} km · SOVEREIGN`;
      ctx.font = isHovered || isVerified ? "700 11.5px -apple-system, BlinkMacSystemFont, sans-serif" : "600 10.5px -apple-system, BlinkMacSystemFont, sans-serif";
      const tw = Math.max(ctx.measureText(s.name).width, ctx.measureText(tag).width) + 18;
      const bx = top.sx - tw / 2;
      const by = top.sy - 44;

      ctx.fillStyle = "rgba(8, 13, 23, 0.84)";
      ctx.strokeStyle = isVerified ? "rgba(16, 229, 160, 0.7)" : isHovered ? "rgba(255, 159, 28, 0.65)" : "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 31, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.fillText(s.name, top.sx, by + 13);
      ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = accent;
      ctx.fillText(tag, top.sx, by + 25);

      this.screenNodes.push({ id: s.shelterId, sx: top.sx, sy: top.sy });
    }
  }
}
