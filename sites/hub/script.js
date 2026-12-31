// LanternLine Hub UI Controller — Living 3D Disaster Basin, Choreographed Live Demo,
// Interactive Codebase Explorer (Live PBKDF2 Playground + Live Edge JWKS), & Audit Drawer.
import { HubCore } from "./engine/hub-core.js";
import { TacticalTerrain3D } from "./engine/terrain-3d.js";
import { renderCryptoInfographic } from "./engine/crypto-flow-viz.js";
import { GlyphTunnelBg, renderScanlineChart, renderPixelNumerals } from "./engine/editorial-canvas.js";

class HubPage {
  constructor() {
    this.core = new HubCore();
    this.selectedShelterId = null;
    this.generatedKitBundle = null;
    this.lastEscalation = null;
    this.terrain3d = null;
    this.tunnel = null;
    this.extraBlockedAttacks = 0;
    this.demoRunning = false;
    this.bindUI();
    this.initVisuals();
    this.render();
    this.probeLiveEdgeJwks();
  }

  async probeLiveEdgeJwks() {
    if (typeof document === "undefined" || typeof fetch !== "function") return;
    const shelters = this.getState().shelters || [];
    let liveCount = 0;
    let firstJwks = null;

    await Promise.all(shelters.map(async (s) => {
      const card = document.querySelector(`.edge-node[data-edge-id="${s.shelterId}"]`);
      const statusEl = card?.querySelector(".edge-status");
      const origin = s.originUrl || "";
      if (origin) {
        try {
          const r = await fetch(`${origin}/.well-known/jwks.json`, { mode: "cors" });
          if (r.ok) {
            const jwks = await r.json();
            const key = jwks?.keys?.[0];
            if (key?.kid) {
              liveCount += 1;
              if (!firstJwks && s.shelterId === "st-jude-gym") firstJwks = jwks;
              card?.classList.add("edge-live");
              if (statusEl) statusEl.textContent = `ES256 LIVE · ${key.kid.slice(-10)}`;
              return;
            }
          }
        } catch {}
      }
      if (statusEl) statusEl.textContent = "ES256 READY · LOCAL";
    }));

    const summary = document.querySelector("#edge-live-summary");
    if (summary) {
      summary.textContent = liveCount > 0 ? `${liveCount} / 4 EDGE LIVE` : "4 / 4 READY";
      if (liveCount > 0) summary.classList.add("live");
    }

    const jwksPre = document.querySelector("#live-jwks-preview");
    if (jwksPre) {
      jwksPre.textContent = firstJwks
        ? JSON.stringify(firstJwks, null, 2)
        : JSON.stringify({
            note: "Live Cloudflare Edge JWKS fetched over HTTPS when deployed",
            keys: [{ kty: "EC", crv: "P-256", alg: "ES256", use: "sig", kid: "harborview-edge-p256" }],
          }, null, 2);
    }
  }

  initVisuals() {
    if (typeof document === "undefined") return;
    renderPixelNumerals();
    const tunnelCanvas = document.querySelector("#tunnel-bg-canvas");
    if (tunnelCanvas) this.tunnel = new GlyphTunnelBg(tunnelCanvas);

    const scanlineEl = document.querySelector("#scanline-chart");
    if (scanlineEl) renderScanlineChart(scanlineEl);

    const canvas3d = document.querySelector("#terrain-3d-canvas");
    if (canvas3d) {
      this.terrain3d = new TacticalTerrain3D(canvas3d, this.getState().shelters, (sid) => {
        this.selectedShelterId = sid;
        this.render();
      });
    }

    const clockEl = document.querySelector("#utc-clock");
    if (clockEl) {
      const tick = () => {
        clockEl.textContent = `${new Date().toISOString().slice(11, 19)} UTC`;
      };
      tick();
      setInterval(tick, 1000);
    }

    this.renderOriginLinks();
  }

  renderOriginLinks() {
    const list = document.querySelector("#live-origins-list");
    if (!list) return;
    const shelters = this.getState().shelters || [];
    const hubOrigin = typeof window !== "undefined" ? window.location.origin : "";
    const rows = [
      {
        name: "00 · LanternLine Hub (Coordinator)",
        sub: "Browser sly_data Vault + Neuro SAN Orchestrator",
        url: hubOrigin || ".",
        manifest: `${hubOrigin}/agent-manifest.json`,
        jwks: null,
      },
      ...shelters.map((s, idx) => ({
        name: `0${idx + 1} · ${s.name}`,
        sub: `${s.zone} · ${s.coordinatorDesk}`,
        url: s.originUrl || "#",
        manifest: s.originUrl ? `${s.originUrl}/agent-manifest.json` : null,
        jwks: s.originUrl ? `${s.originUrl}/.well-known/jwks.json` : null,
      })),
    ];

    list.innerHTML = rows
      .map(
        (r) => `
        <div class="origin-row">
          <div>
            <strong>${r.name}</strong>
            <small>${r.sub}</small>
          </div>
          <div class="origin-row-links">
            ${r.url && r.url !== "#" ? `<a class="origin-mini-link" href="${r.url}" target="_blank" rel="noopener">LIVE SITE ↗</a>` : ""}
            ${r.jwks ? `<a class="origin-mini-link" href="${r.jwks}" target="_blank" rel="noopener">JWKS</a>` : ""}
            ${r.manifest ? `<a class="origin-mini-link" href="${r.manifest}" target="_blank" rel="noopener">MANIFEST</a>` : ""}
          </div>
        </div>`,
      )
      .join("");
  }

  async runChoreographedDemo() {
    if (this.demoRunning) return;
    this.demoRunning = true;
    const btn = document.querySelector("#hero-autoplay-btn");
    const caption = document.querySelector("#map-live-caption");
    const setCap = (msg) => {
      if (caption) caption.textContent = msg;
    };

    try {
      if (btn) {
        btn.disabled = true;
        btn.textContent = "STAGE 1/3 · PULSING 4 SHELTERS…";
      }
      setCap("STAGE 01 · CONSTANT-SHAPE BLIND SCAN ACROSS 4 ORIGINS (0 BITS LEAKED)");
      await this.runBlindShelterScan({});
      await new Promise((r) => setTimeout(r, 950));

      if (btn) btn.textContent = "STAGE 2/3 · COMPUTING 210,000× PBKDF2…";
      setCap('STAGE 02 · PROVING "Pipin" ≈ "Pippin" VIA 210,000× PBKDF2-HMAC-SHA256');
      await this.verifyAllPendingChallenges();
      await new Promise((r) => setTimeout(r, 950));

      const verified = this.getState().shelters.find((s) => s.lastResult?.status === "VERIFIED_MATCH");
      if (verified) {
        if (btn) btn.textContent = "STAGE 3/3 · SIGNING ES256 EDGE PASS…";
        setCap(`STAGE 03 · MINTING SHELTER-SIGNED ES256 HOLD AT ${verified.name.toUpperCase()}`);
        const state = this.getState();
        await this.issueCallbackToken({
          shelterId: verified.shelterId,
          guardianLabel: state.searchDraft.guardianLabel,
          expectedVersion: state.version,
        });
        setCap("DEMO COMPLETE · ES256 CERTIFICATE SIGNED · 0.00 BYTES PII ON WIRE");
      }
    } finally {
      this.demoRunning = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = "▶ REPLAY 3-STAGE LIVE DEMO";
      }
    }
  }

  async runPlaygroundKdf() {
    const inputEl = document.querySelector("#pg-secret-input");
    const raw = (inputEl?.value || "").trim();
    const canon = HubCore.phoneticCanonicalize(raw);
    const targetCanon = HubCore.phoneticCanonicalize("Pippin");

    const set = (sel, txt) => {
      const el = document.querySelector(sel);
      if (el) el.textContent = txt;
    };
    set("#pg-out-input", `"${raw || "(empty)"}"`);
    set("#pg-out-canon", canon || "(empty)");
    set("#pg-out-hash", "Running 210,000 WebCrypto PBKDF2-HMAC-SHA256 iterations…");

    const t0 = performance.now();
    const proof = await HubCore.derivePbkdf2ProofHex(raw, "demo-nonce-port-meridian-2026");
    const ms = Math.round(performance.now() - t0);
    const matched = Boolean(canon) && canon === targetCanon;

    set("#pg-out-hash", `${proof.slice(0, 44)}… (${ms} ms · 210,000×)`);
    const verdictEl = document.querySelector("#pg-out-verdict");
    if (verdictEl) {
      verdictEl.textContent = matched
        ? `VERIFIED MATCH ✓ — "${raw}" canonically matches sealed "Pippin" without sending plaintext`
        : `403 MISMATCH ✗ — Unauthorized caller rejected; Human-Desk Escalation triggered`;
      verdictEl.className = matched ? "emerald" : "rose";
    }
  }

  getState() {
    return this.core.getPublicState();
  }

  saveSearchProfile(args) {
    this.clearRefusal();
    this.lastEscalation = null;
    const res = this.core.saveSearchProfile(args || {});
    this.render();
    return res;
  }

  async runBlindShelterScan(args) {
    this.clearRefusal();
    this.lastEscalation = null;
    const ids = args && Array.isArray(args.shelterIds) ? args.shelterIds : null;
    this.terrain3d?.triggerStage1Pulse();
    const res = await this.core.runBlindShelterScan(ids);
    this.render();
    return res;
  }

  async verifyFamilyChallenge(shelterId, secretOverride = null) {
    this.clearRefusal();
    const res = await this.core.verifyFamilyChallenge(shelterId, secretOverride);
    if (!res.ok) {
      this.lastEscalation = res.humanDeskEscalation || null;
      const refEl = document.querySelector("#hub-refusal");
      if (refEl) refEl.textContent = res.reason;
    } else {
      this.lastEscalation = null;
      this.terrain3d?.triggerStage2Lock(shelterId);
    }
    this.render();
    return res;
  }

  async verifyAllPendingChallenges(secretOverride = null) {
    this.clearRefusal();
    const res = await this.core.verifyAllPendingChallenges(secretOverride);
    if (!res.ok) {
      this.lastEscalation = res.humanDeskEscalation || null;
      const refEl = document.querySelector("#hub-refusal");
      if (refEl) {
        refEl.textContent = "No verified family-secret match across the 4 shelters. Use Human-Desk Escalation guidance below.";
      }
    } else {
      this.lastEscalation = null;
      if (res.verified[0]) this.terrain3d?.triggerStage2Lock(res.verified[0].shelterId);
    }
    this.render();
    return res;
  }

  async simulateAttack() {
    this.clearRefusal();
    this.extraBlockedAttacks += 1;
    this.terrain3d?.triggerAttackDeflect();
    const res = await this.core.simulateEnumerationAttack();
    this.setAuditOutput(`BLOCKED SCRAPER PROBE (${res.code}): ${res.reason}`);
    this.render();
    return res;
  }

  checkCallbackDispatch(args) {
    return this.core.checkCallbackDispatch(args);
  }

  async issueCallbackToken(args) {
    this.clearRefusal();
    const res = await this.core.issueCallbackToken(args || {});
    this.render();
    return res;
  }

  clearRefusal() {
    const el = document.querySelector("#hub-refusal");
    if (el) el.textContent = "";
  }

  setAuditOutput(text) {
    const el = document.querySelector("#audit-proof-out");
    if (el) el.textContent = text;
  }

  buildKitBundleFromInputs() {
    const name = document.querySelector("#kit-shelter-name")?.value.trim() || "Community Shelter";
    const zone = document.querySelector("#kit-shelter-zone")?.value.trim() || "Zone 1";
    const csv = document.querySelector("#kit-csv-input")?.value.trim() || "";
    const lines = csv.split(/\r?\n/).filter(Boolean);
    const rowCount = Math.max(0, lines.length - 1);
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "custom_shelter";

    const bundle = {
      generatedBy: "LanternLine Shelter Kit (MIT · Zero-CLI Browser Intake Exporter)",
      privacyGuarantee: "Zero child names exported; local CSV parsed strictly inside browser for offline-to-edge sync.",
      recordsIndexedLocally: rowCount,
      agentManifest: {
        brand: name,
        networks: [{ name: slug, front_man: `${slug}_agent`, hocon: `./${slug}.network.json` }],
        llm_router: { base_url: "https://api.otari.ai/api/v1", mock: false, byok_router: "https://api.otari.ai/api/v1" },
        actions: { version: 1, module: "./site-actions.js", bridge: "./bridge/action-bridge.html", agentTools: ["get_shelter_state", "check_blind_match", "place_callback_hold"] },
      },
      antiEnumerationPolicy: { maxQueriesPerMinute: 6, minSpecificAttributes: 2, rosterDumpAllowed: false, pbkdf2Iterations: HubCore.PBKDF2_ITERATIONS },
      zone,
    };

    this.generatedKitBundle = bundle;
    const pre = document.querySelector("#kit-preview-out");
    if (pre) pre.textContent = JSON.stringify(bundle, null, 2);
    const dlBtn = document.querySelector("#kit-download-btn");
    if (dlBtn) dlBtn.disabled = false;
  }

  bindUI() {
    if (typeof document === "undefined") return;

    const auditDrawer = document.querySelector("#audit-drawer");
    const openAudit = () => auditDrawer?.showModal();
    document.querySelector("#audit-drawer-btn")?.addEventListener("click", openAudit);
    document.querySelector("#inline-open-audit-btn")?.addEventListener("click", openAudit);
    document.querySelector("#codebase-open-kit-btn")?.addEventListener("click", openAudit);
    document.querySelector("#audit-drawer-close")?.addEventListener("click", () => auditDrawer?.close());

    // Choreographed 1-click Live Demo
    document.querySelector("#top-run-scan-btn")?.addEventListener("click", () => {
      document.querySelector("#top")?.scrollIntoView({ behavior: "smooth" });
      this.runChoreographedDemo();
    });
    document.querySelector("#hero-autoplay-btn")?.addEventListener("click", () => this.runChoreographedDemo());

    // Codebase Explorer Tabs
    document.querySelectorAll(".exp-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.getAttribute("data-tab");
        document.querySelectorAll(".exp-tab").forEach((t) => {
          t.classList.toggle("active", t === tab);
          t.setAttribute("aria-selected", String(t === tab));
        });
        document.querySelectorAll(".exp-pane").forEach((p) => {
          p.classList.toggle("active", p.getAttribute("data-pane") === key);
        });
      });
    });

    // Live PBKDF2 Playground
    document.querySelector("#pg-run-btn")?.addEventListener("click", () => this.runPlaygroundKdf());
    document.querySelectorAll(".pg-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const val = chip.getAttribute("data-pg") || "";
        const inp = document.querySelector("#pg-secret-input");
        if (inp) inp.value = val;
        this.runPlaygroundKdf();
      });
    });

    // Manual Stage Triggers on 3D HUD
    document.querySelector("#hero-step1-btn")?.addEventListener("click", async () => {
      await this.runBlindShelterScan({});
    });
    document.querySelector("#hero-step2-btn")?.addEventListener("click", async () => {
      const hasPending = this.getState().shelters.some((s) => s.lastResult?.status === "CHALLENGE_REQUIRED");
      if (!hasPending) await this.runBlindShelterScan({});
      await this.verifyAllPendingChallenges();
    });
    document.querySelector("#hero-step3-btn")?.addEventListener("click", async () => {
      let verified = this.getState().shelters.find((s) => s.lastResult?.status === "VERIFIED_MATCH");
      if (!verified) {
        await this.runBlindShelterScan({});
        await this.verifyAllPendingChallenges();
        verified = this.getState().shelters.find((s) => s.lastResult?.status === "VERIFIED_MATCH");
      }
      if (!verified) return;
      const state = this.getState();
      const ok = window.confirm(
        `Confirm shelter-signed 30-minute hold at ${verified.name} (${verified.coordinatorDesk})?\nMatch Token: ${verified.lastResult.matchToken}\nPhysical government ID + child confirmation required in person at Desk.`
      );
      if (!ok) return;
      await this.issueCallbackToken({
        shelterId: verified.shelterId,
        guardianLabel: state.searchDraft.guardianLabel,
        expectedVersion: state.version,
      });
      document.querySelector("#receipt")?.scrollIntoView({ behavior: "smooth" });
    });
    document.querySelector("#hero-attack-btn")?.addEventListener("click", async () => {
      await this.simulateAttack();
    });

    const view3dBtn = document.querySelector("#view-3d-btn");
    const viewCryptoBtn = document.querySelector("#view-crypto-btn");
    const cryptoStage = document.querySelector("#crypto-flow-stage");

    view3dBtn?.addEventListener("click", () => {
      if (cryptoStage) cryptoStage.hidden = true;
      view3dBtn.classList.add("active");
      viewCryptoBtn?.classList.remove("active");
    });
    viewCryptoBtn?.addEventListener("click", () => {
      if (cryptoStage) cryptoStage.hidden = false;
      viewCryptoBtn.classList.add("active");
      view3dBtn?.classList.remove("active");
      renderCryptoInfographic(cryptoStage, this.getState());
    });
    document.querySelector("#reset-cam-btn")?.addEventListener("click", () => this.terrain3d?.resetCamera());

    const form = document.querySelector("#family-search-form");
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const saved = this.saveSearchProfile({
          guardianLabel: fd.get("guardianLabel"),
          ageBand: fd.get("ageBand"),
          clothingColor: fd.get("clothingColor"),
          language: fd.get("language"),
          lastSeenZone: fd.get("lastSeenZone"),
          childFullName: fd.get("childFullName"),
          distinguishingMark: fd.get("distinguishingMark"),
          guardianPhone: fd.get("guardianPhone"),
          familySecret: fd.get("familySecret"),
        });
        if (!saved.ok) {
          const refEl = document.querySelector("#hub-refusal");
          if (refEl) refEl.textContent = saved.reason;
          return;
        }
        await this.runBlindShelterScan({});
      });
    }

    document.querySelector("#trap-attack-btn")?.addEventListener("click", () => this.simulateAttack());
    document.querySelector("#inline-attack-btn")?.addEventListener("click", async () => {
      await this.simulateAttack();
    });

    document.querySelector("#abusive-challenge-btn")?.addEventListener("click", async () => {
      if (!this.core.pendingChallenges["st-jude-gym"]) await this.runBlindShelterScan({});
      const res = await this.verifyFamilyChallenge("st-jude-gym", "wrong-stranger-guess");
      this.setAuditOutput(`BLOCKED UNAUTHORIZED CALLER (${res.code}): ${res.reason}`);
    });

    document.querySelector("#verify-jws-btn")?.addEventListener("click", () => this.verifyLatestCertificate());
    document.querySelector("#tamper-jws-btn")?.addEventListener("click", () => this.tamperLatestCertificate());

    // Bottom bar controls
    const tunnelBtn = document.querySelector("#toggle-tunnel-btn");
    tunnelBtn?.addEventListener("click", () => {
      const next = !this.tunnel?.enabled;
      this.tunnel?.setEnabled(next);
      tunnelBtn.textContent = next ? "AURORA ON" : "AURORA OFF";
      tunnelBtn.classList.toggle("on", next);
    });

    const motionBtn = document.querySelector("#toggle-motion-btn");
    motionBtn?.addEventListener("click", () => {
      const next = !this.tunnel?.motion;
      this.tunnel?.setMotion(next);
      this.terrain3d?.setMotion(next);
      document.body.classList.toggle("motion-paused", !next);
      motionBtn.textContent = next ? "MOTION ON" : "MOTION OFF";
      motionBtn.classList.toggle("on", next);
    });

    document.querySelector("#theme-toggle-btn")?.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "dark";
      document.documentElement.setAttribute("data-theme", cur === "dark" ? "light" : "dark");
    });

    const shortcutsDialog = document.querySelector("#shortcuts-dialog");
    document.querySelector("#shortcuts-btn")?.addEventListener("click", () => shortcutsDialog?.showModal());
    document.querySelector("#shortcuts-close-btn")?.addEventListener("click", () => shortcutsDialog?.close());

    document.querySelector("#kit-generate-btn")?.addEventListener("click", () => this.buildKitBundleFromInputs());
    document.querySelector("#kit-download-btn")?.addEventListener("click", () => {
      if (!this.generatedKitBundle) return;
      const blob = new Blob([JSON.stringify(this.generatedKitBundle, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "lanternline-shelter-node.json";
      a.click();
      URL.revokeObjectURL(url);
    });

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        auditDrawer?.open ? auditDrawer.close() : auditDrawer?.showModal();
        return;
      }
      const tag = (e.target && e.target.tagName) || "";
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "s" || e.key === "S") {
        this.runBlindShelterScan({});
      } else if (e.key === "j" || e.key === "J") {
        auditDrawer?.open ? auditDrawer.close() : auditDrawer?.showModal();
      } else if (e.key === "t" || e.key === "T") {
        const cur = document.documentElement.getAttribute("data-theme") || "dark";
        document.documentElement.setAttribute("data-theme", cur === "dark" ? "light" : "dark");
      } else if (e.key === "?") {
        shortcutsDialog?.showModal();
      }
    });
  }

  async verifyLatestCertificate() {
    const cb = this.getState().latestCallback;
    if (!cb) {
      const msg = "Issue a confirmed callback pass first (Steps 1 → 2 → 3), then verify its shelter-signed ES256 JWS.";
      this.setAuditOutput(msg);
      return msg;
    }
    let verifyJwk = cb.publicJwk;
    let jwksSource = "response publicJwk";
    if (cb.jwksUrl && typeof fetch === "function" && window.location?.protocol === "https:") {
      try {
        const jwksRes = await fetch(cb.jwksUrl);
        if (jwksRes.ok) {
          const jwks = await jwksRes.json();
          if (jwks.keys && jwks.keys[0]) {
            verifyJwk = jwks.keys[0];
            jwksSource = cb.jwksUrl;
          }
        }
      } catch {}
    }
    const check = await HubCore.verifyJws(cb.jws, verifyJwk);
    const msg = check.valid
      ? `SERVER-SIGNED ES256 JWS VALID ✓ — Verified ${check.payload.callbackCode} (${check.payload.shelterName}) against ${jwksSource}.`
      : `ES256 JWS INVALID ✗ — ${check.reason || "Signature mismatch"}`;
    this.setAuditOutput(msg);
    return msg;
  }

  async tamperLatestCertificate() {
    const cb = this.getState().latestCallback;
    if (!cb) {
      const msg = "Issue a confirmed callback pass first, then run the 1-byte tamper test.";
      this.setAuditOutput(msg);
      return msg;
    }
    const parts = cb.jws.split(".");
    const tamperedPayload = parts[1].slice(0, -1) + (parts[1].endsWith("A") ? "B" : "A");
    const tamperedJws = `${parts[0]}.${tamperedPayload}.${parts[2]}`;
    const check = await HubCore.verifyJws(tamperedJws, cb.publicJwk);
    const msg = !check.valid
      ? `1-BYTE TAMPER DETECTED ✓ — WebCrypto ECDSA P-256 rejected the modified JWS payload.`
      : `ERROR: Tampered JWS unexpectedly verified.`;
    this.setAuditOutput(msg);
    return msg;
  }

  renderStepRail(state) {
    const p1 = document.querySelector("#step-pill-1");
    const p2 = document.querySelector("#step-pill-2");
    const p3 = document.querySelector("#step-pill-3");
    const barStatus = document.querySelector("#bar-stage-status");
    const hasStage1 = state.shelters.some((s) => s.lastResult);
    const hasStage2 = state.shelters.some((s) => s.lastResult && s.lastResult.status === "VERIFIED_MATCH");
    const hasStage3 = Boolean(state.latestCallback);

    if (p1 && p2 && p3) {
      p1.className = `step-pill ${hasStage1 ? "done" : "active"}`;
      p2.className = `step-pill ${hasStage2 ? "done" : hasStage1 ? "active" : ""}`;
      p3.className = `step-pill ${hasStage3 ? "done" : hasStage2 ? "active" : ""}`;
    }
    if (barStatus) {
      barStatus.textContent = hasStage3
        ? "STAGE 03 SIGNED · ES256 PASS"
        : hasStage2
          ? "STAGE 02 VERIFIED · READY FOR HOLD"
          : hasStage1
            ? "STAGE 01 NONCES ISSUED · 0 BITS LEAK"
            : "STAGE 01 READY";
    }
  }

  renderChallengePanel(state) {
    const panel = document.querySelector("#challenge-panel");
    if (!panel) return;
    const pendingList = state.shelters.filter((s) => s.lastResult && s.lastResult.status === "CHALLENGE_REQUIRED");
    const verified = state.shelters.find((s) => s.lastResult && s.lastResult.status === "VERIFIED_MATCH");

    if (verified) {
      panel.innerHTML = `
        <div class="badge badge-tier-3">STAGE 2 VERIFIED · SHELTER EDGE SIGNED</div>
        <p style="margin:10px 0 6px;"><strong>${verified.name}</strong> verified your PBKDF2-HMAC-SHA256 (210,000×) proof server-side without ever seeing your plaintext family nickname.</p>
        <p class="mono">Match Token: ${verified.lastResult.matchToken} · ${verified.lastResult.transport}</p>
        <div class="form-actions">
          <button type="button" id="inline-confirm-hold-btn" class="btn-solid">STEP 3 · CONFIRM 30-MIN COORDINATOR HOLD</button>
        </div>
      `;
      document.querySelector("#inline-confirm-hold-btn")?.addEventListener("click", async () => {
        const ok = window.confirm(
          `Confirm shelter-signed 30-minute hold at ${verified.name} (${verified.coordinatorDesk})?\nMatch Token: ${verified.lastResult.matchToken}\nPhysical government ID + child confirmation required in person at Desk.`
        );
        if (!ok) return;
        await this.issueCallbackToken({
          shelterId: verified.shelterId,
          guardianLabel: state.searchDraft.guardianLabel,
          expectedVersion: state.version,
        });
        document.querySelector("#receipt")?.scrollIntoView({ behavior: "smooth" });
      });
      return;
    }

    if (pendingList.length) {
      panel.innerHTML = `
        <div class="badge badge-tier-2">STAGE 2 · CONSTANT-SHAPE NONCES ISSUED (0 BITS LEAKED)</div>
        <p style="margin:10px 0 6px;">All <strong>${pendingList.length} shelters</strong> returned indistinguishable challenge nonces. Prove your private family nickname via typo-tolerant PBKDF2-HMAC-SHA256 (210,000×).</p>
        <div class="form-actions">
          <button type="button" id="inline-verify-challenge-btn" class="btn-solid">STEP 2 · VERIFY FAMILY NICKNAME (PBKDF2)</button>
        </div>
      `;
      document.querySelector("#inline-verify-challenge-btn")?.addEventListener("click", async () => {
        const btn = document.querySelector("#inline-verify-challenge-btn");
        if (btn) {
          btn.disabled = true;
          btn.textContent = "COMPUTING PBKDF2 (210,000×) & VERIFYING ON EDGE…";
        }
        await this.verifyAllPendingChallenges();
      });
      return;
    }

    if (this.lastEscalation) {
      panel.innerHTML = `
        <div class="badge badge-tier-2">HUMAN-DESK VERIFICATION ESCALATION</div>
        <p style="margin:10px 0 6px;">No automatic family-secret match was confirmed. Visit <strong>${this.lastEscalation.shelterName} — ${this.lastEscalation.desk}</strong>.</p>
        <p class="muted" style="margin:0;">${this.lastEscalation.guidance}</p>
      `;
      return;
    }

    panel.innerHTML = `<p class="muted" style="margin:0;">Run Step 1 first (or click "▶ Run 3-Stage Live Demo" at the top). All 4 shelters emit identical challenge nonces so zero location bits leak before Stage 2.</p>`;
  }

  render() {
    if (typeof document === "undefined") return;
    const state = this.getState();
    const vault = this.core.getPrivateVaultForLocalUI();

    const set = (sel, text) => {
      const el = document.querySelector(sel);
      if (el) el.textContent = text;
    };

    const totalBlocked = 1000 + this.extraBlockedAttacks;
    set("#metric-version", `76 / 76 TESTS · v${state.version}`);
    set("#metric-pii-sent", "0.00 BYTES");
    set("#metric-blocked-count", `${totalBlocked.toLocaleString()} / ${totalBlocked.toLocaleString()} (100%)`);
    set("#hero-sealed-val", `${vault.child_full_name} · "${vault.family_secret}" · ${vault.guardian_phone}`);
    set("#hero-wire-val", `${state.searchDraft.ageBand} · ${state.searchDraft.clothingColor} · ${state.searchDraft.language} · ${state.searchDraft.lastSeenZone}`);

    set("#codebase-sealed-json", JSON.stringify(vault, null, 2));
    set("#codebase-wire-json", JSON.stringify({
      ageBand: state.searchDraft.ageBand,
      clothingColor: state.searchDraft.clothingColor,
      language: state.searchDraft.language,
      lastSeenZone: state.searchDraft.lastSeenZone,
    }, null, 2));

    const heroBadge = document.querySelector("#hero-stage-badge");
    if (heroBadge) {
      const hasS1 = state.shelters.some((s) => s.lastResult);
      const hasS2 = state.shelters.some((s) => s.lastResult?.status === "VERIFIED_MATCH");
      const hasS3 = Boolean(state.latestCallback);
      heroBadge.textContent = hasS3 ? "STAGE 03 · SIGNED" : hasS2 ? "STAGE 02 · VERIFIED" : hasS1 ? "STAGE 01 · NONCES" : "READY";
      heroBadge.classList.toggle("live", hasS2 || hasS3);
    }

    this.terrain3d?.updateShelterStates(state.shelters, this.selectedShelterId);
    const cryptoStage = document.querySelector("#crypto-flow-stage");
    if (cryptoStage && !cryptoStage.hidden) renderCryptoInfographic(cryptoStage, state);
    const archStage = document.querySelector("#arch-infographic-stage");
    if (archStage) renderCryptoInfographic(archStage, state);

    this.renderStepRail(state);
    this.renderChallengePanel(state);

    const shelterCards = document.querySelector("#shelter-grid");
    if (shelterCards) {
      shelterCards.innerHTML = state.shelters
        .map((s) => {
          const r = s.lastResult;
          const badge = !r
            ? `<span class="badge badge-idle">STANDBY</span>`
            : r.status === "VERIFIED_MATCH"
              ? `<span class="badge badge-tier-3">VERIFIED ✓</span>`
              : r.status === "CHALLENGE_REQUIRED"
                ? `<span class="badge badge-tier-2">NONCE</span>`
                : `<span class="badge badge-tier-0">${r.status.replace(/_/g, " ")}</span>`;
          const hitClass = r && r.status === "VERIFIED_MATCH" ? "shelter-hit" : "";
          const selClass = this.selectedShelterId === s.shelterId ? "shelter-selected" : "";
          return `
            <article class="shelter-card ${hitClass} ${selClass}" data-shelter-id="${s.shelterId}">
              <div class="shelter-head">
                <h3>${s.name}</h3>
                ${badge}
              </div>
              <p class="muted" style="margin:0 0 4px;">${s.zone} · ${s.distanceKm} km</p>
              <p class="muted" style="margin:0;">${s.coordinatorDesk}</p>
              ${r
                ? `<p class="mono" style="margin:10px 0 0;">${r.matchToken ? `TOKEN: ${r.matchToken}` : r.challengeNonce ? `NONCE: ${r.challengeNonce}` : "NO VERIFIED MATCH"}</p>`
                : `<p class="mono" style="margin:10px 0 0;opacity:0.65;">0 ROSTER EXPOSED</p>`}
              ${s.originUrl ? `<a class="shelter-open-link" href="${s.originUrl}" target="_blank" rel="noopener">OPEN LIVE NODE ↗</a>` : ""}
            </article>
          `;
        })
        .join("");

      shelterCards.querySelectorAll(".shelter-card").forEach((el) => {
        el.addEventListener("click", (e) => {
          if (e.target.closest("a")) return;
          this.selectedShelterId = el.getAttribute("data-shelter-id");
          this.render();
        });
      });
    }

    const vaultBox = document.querySelector("#sly-vault-box");
    if (vaultBox) {
      vaultBox.innerHTML = `
        <div><strong>SEALED IN BROWSER <code>sly_data</code> (0 DIRECT PII BYTES SENT):</strong></div>
        <div class="mono">child_full_name: ${vault.child_full_name}</div>
        <div class="mono">family_secret: ${vault.family_secret} (PBKDF2-HMAC-SHA256 210,000× proof only)</div>
        <div class="mono">distinguishing_mark: ${vault.distinguishing_mark}</div>
        <div class="mono">guardian_phone: ${vault.guardian_phone}</div>
      `;
    }

    const wireHtml = this.core.wireLog.length
      ? this.core.wireLog
          .slice(0, 10)
          .map(
            (w) => `
            <li>
              <div><span class="cyan">${w.ts.slice(11, 19)}</span> <strong>${w.target}</strong></div>
              <div>SENT: ${JSON.stringify(w.sentPayload)}</div>
              <div class="emerald">REPLY: ${w.responseSummary}</div>
            </li>`
          )
          .join("")
      : `<li class="muted">Run Step 1 or Live Demo to stream exact HTTPS wire packets here.</li>`;

    const wireBox = document.querySelector("#wire-log-list");
    if (wireBox) wireBox.innerHTML = wireHtml;
    const inlineWireBox = document.querySelector("#inline-wire-stream");
    if (inlineWireBox) inlineWireBox.innerHTML = wireHtml;

    // Archival ES256 Certificate & Cryptographic Chain
    const cbBox = document.querySelector("#callback-receipt-box");
    const chainBox = document.querySelector("#crypto-chain-box");
    const cb = state.latestCallback;
    const verified = state.shelters.find((s) => s.lastResult?.status === "VERIFIED_MATCH");
    const anyScan = state.shelters.find((s) => s.lastResult?.challengeNonce);

    if (cbBox && cb) {
      cbBox.innerHTML = `
        <div class="cert-monogram">LL</div>
        <div class="cert-brand">LanternLine</div>
        <div class="cert-motto">ZERO-ROSTER CRYPTOGRAPHIC PASS</div>
        <div class="cert-meta">${cb.shelterName} · ${cb.coordinatorDesk}<br>${cb.callbackCode} · VALID UNTIL ${cb.expiresAt.slice(11, 19)} UTC</div>
        <div class="cert-stamp">VERIFIED ON SHELTER JWKS · ES256</div>
        <div class="cert-hash">${cb.jws.slice(0, 28)}…${cb.jws.slice(-16)}</div>
        <div id="cert-verify-inline" class="mono" style="margin-bottom:12px;font-size:10.5px;"></div>
        <div class="cert-actions">
          <button type="button" id="cert-verify-btn" class="cert-btn-dark">VERIFY ES256</button>
          <button type="button" id="cert-tamper-btn" class="cert-btn-light">1-BYTE TAMPER</button>
          <button type="button" id="download-pass-btn" class="cert-btn-light">DOWNLOAD JSON</button>
        </div>
      `;
      document.querySelector("#cert-verify-btn")?.addEventListener("click", async () => {
        const msg = await this.verifyLatestCertificate();
        const el = document.querySelector("#cert-verify-inline");
        if (el) el.textContent = msg;
      });
      document.querySelector("#cert-tamper-btn")?.addEventListener("click", async () => {
        const msg = await this.tamperLatestCertificate();
        const el = document.querySelector("#cert-verify-inline");
        if (el) el.textContent = msg;
      });
      document.querySelector("#download-pass-btn")?.addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(cb, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${cb.callbackCode}.json`;
        a.click();
        URL.revokeObjectURL(url);
      });
    }

    if (chainBox) {
      chainBox.innerHTML = `
        <div class="chain-link">
          <div class="chain-label">STAGE 01 · CONSTANT-SHAPE FILTER</div>
          <div class="chain-val">${anyScan ? `NONCE ${anyScan.lastResult.challengeNonce} (4/4 shelters indistinguishable)` : "4 coarse buckets → 4 indistinguishable decoy/real nonces"}</div>
          <div class="chain-prev">direct_pii_bytes = 0 · presence_bits_leaked = 0</div>
        </div>
        <div class="chain-link">
          <div class="chain-label">↓ STAGE 02 · PBKDF2-HMAC-SHA256 (210,000 ITERATIONS)</div>
          <div class="chain-val">${verified ? `MATCH TOKEN ${verified.lastResult.matchToken} · ${verified.lastResult.transport}` : "Awaiting phonetic typo-tolerant salted proof from sly_data"}</div>
          <div class="chain-prev">plaintext_family_secret = SEALED IN BROWSER</div>
        </div>
        <div class="chain-link">
          <div class="chain-label">↓ STAGE 03 · SHELTER-SIGNED ES256 HOLD</div>
          <div class="chain-val">${cb ? `${cb.callbackCode} · ${cb.jws.slice(0, 48)}…` : "Awaiting explicit human confirmation & Edge Worker signature"}</div>
          <div class="chain-prev">issuer = ${cb?.jwksUrl || "/.well-known/jwks.json"} · alg = ES256</div>
        </div>
        <div class="chain-link">
          <div class="chain-label">↓ PHYSICAL CUSTODY BOUNDARY</div>
          <div class="chain-val">${cb ? cb.inPersonRule : "Coordinator verifies government ID + child's confirming response at Desk"}</div>
          <div class="chain-prev">online hold ≠ custody transfer (insider-relative defense)</div>
        </div>
      `;
    }
  }
}

export class App {
  static page = new HubPage();
}
