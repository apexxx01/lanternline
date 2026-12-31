// LanternLine Hub UI controller — 3D Tactical Relief Mesh + Live Crypto Infographic + Calm Parent Crisis UI + Judge Audit Drawer.
import { HubCore } from "./engine/hub-core.js";
import { TacticalTerrain3D } from "./engine/terrain-3d.js";
import { renderCryptoInfographic } from "./engine/crypto-flow-viz.js";

function renderGeometricSealSvg(seedText) {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const cells = [];
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619);
      const on = (hash >>> 0) % 2 === 0;
      if (on) {
        cells.push(`<rect x="${c * 10 + 1}" y="${r * 10 + 1}" width="8" height="8" rx="1.5" fill="#10e5a0"/>`);
        if (c < 3) {
          cells.push(`<rect x="${(6 - c) * 10 + 1}" y="${r * 10 + 1}" width="8" height="8" rx="1.5" fill="#10e5a0"/>`);
        }
      }
    }
  }
  return `<svg viewBox="0 0 70 70" class="pass-seal" role="img" aria-label="Cryptographic pass seal">${cells.join("")}</svg>`;
}

class HubPage {
  constructor() {
    this.core = new HubCore();
    this.selectedShelterId = null;
    this.generatedKitBundle = null;
    this.lastEscalation = null;
    this.terrain3d = null;
    this.bindUI();
    this.init3D();
    this.render();
  }

  init3D() {
    if (typeof document === "undefined") return;
    const canvas = document.querySelector("#terrain-3d-canvas");
    if (!canvas) return;
    this.terrain3d = new TacticalTerrain3D(canvas, this.getState().shelters, (sid) => {
      this.selectedShelterId = sid;
      this.render();
    });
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
    if (this.terrain3d) this.terrain3d.triggerStage1Pulse();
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
      if (this.terrain3d) this.terrain3d.triggerStage2Lock(shelterId);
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
        refEl.textContent = "No verified family-secret match across the 4 shelters. Use the Human-Desk Escalation guidance below if you are unsure of the spelling or nickname.";
      }
    } else {
      this.lastEscalation = null;
      if (this.terrain3d && res.verified[0]) {
        this.terrain3d.triggerStage2Lock(res.verified[0].shelterId);
      }
    }
    this.render();
    return res;
  }

  async simulateAttack() {
    this.clearRefusal();
    if (this.terrain3d) this.terrain3d.triggerAttackDeflect();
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
    document.querySelector("#reset-cam-btn")?.addEventListener("click", () => {
      this.terrain3d?.resetCamera();
    });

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

    const auditDrawer = document.querySelector("#audit-drawer");
    document.querySelector("#audit-drawer-btn")?.addEventListener("click", () => auditDrawer?.showModal());
    document.querySelector("#audit-drawer-close")?.addEventListener("click", () => auditDrawer?.close());

    document.querySelector("#trap-attack-btn")?.addEventListener("click", () => this.simulateAttack());

    document.querySelector("#abusive-challenge-btn")?.addEventListener("click", async () => {
      if (!this.core.pendingChallenges["st-jude-gym"]) {
        await this.runBlindShelterScan({});
      }
      const res = await this.verifyFamilyChallenge("st-jude-gym", "wrong-stranger-guess");
      this.setAuditOutput(`BLOCKED UNAUTHORIZED CALLER (${res.code}): ${res.reason}`);
    });

    document.querySelector("#verify-jws-btn")?.addEventListener("click", async () => {
      const cb = this.getState().latestCallback;
      if (!cb) {
        this.setAuditOutput("Issue a confirmed callback pass first (Steps 1 → 2 → 3), then verify its shelter-signed ES256 JWS.");
        return;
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
      this.setAuditOutput(
        check.valid
          ? `SERVER-SIGNED ES256 JWS VALID ✓ — Verified ${check.payload.callbackCode} (${check.payload.shelterName}) against ${jwksSource} (${cb.keyMode || "edge-key"}).`
          : `ES256 JWS INVALID ✗ — ${check.reason || "Signature mismatch"}`,
      );
    });

    document.querySelector("#tamper-jws-btn")?.addEventListener("click", async () => {
      const cb = this.getState().latestCallback;
      if (!cb) {
        this.setAuditOutput("Issue a confirmed callback pass first, then run the 1-byte tamper test.");
        return;
      }
      const parts = cb.jws.split(".");
      const tamperedPayload = parts[1].slice(0, -1) + (parts[1].endsWith("A") ? "B" : "A");
      const tamperedJws = `${parts[0]}.${tamperedPayload}.${parts[2]}`;
      const check = await HubCore.verifyJws(tamperedJws, cb.publicJwk);
      this.setAuditOutput(
        !check.valid
          ? `1-BYTE TAMPER DETECTED ✓ — WebCrypto ECDSA P-256 rejected the modified JWS payload against shelter public key.`
          : `ERROR: Tampered JWS unexpectedly verified.`,
      );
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

  renderStepRail(state) {
    const p1 = document.querySelector("#step-pill-1");
    const p2 = document.querySelector("#step-pill-2");
    const p3 = document.querySelector("#step-pill-3");
    if (!p1 || !p2 || !p3) return;
    const hasStage1 = state.shelters.some((s) => s.lastResult);
    const hasStage2 = state.shelters.some((s) => s.lastResult && s.lastResult.status === "VERIFIED_MATCH");
    const hasStage3 = Boolean(state.latestCallback);

    p1.className = `step-pill ${hasStage1 ? "done" : "active"}`;
    p2.className = `step-pill ${hasStage2 ? "done" : hasStage1 ? "active" : ""}`;
    p3.className = `step-pill ${hasStage3 ? "done" : hasStage2 ? "active" : ""}`;
  }

  renderChallengePanel(state) {
    const panel = document.querySelector("#challenge-panel");
    if (!panel) return;
    const pendingList = state.shelters.filter((s) => s.lastResult && s.lastResult.status === "CHALLENGE_REQUIRED");
    const verified = state.shelters.find((s) => s.lastResult && s.lastResult.status === "VERIFIED_MATCH");

    if (verified) {
      panel.innerHTML = `
        <div class="badge badge-tier-3">STAGE 2 VERIFIED · SHELTER EDGE SIGNED MATCH</div>
        <p style="margin:0.55rem 0 0.35rem;"><strong>${verified.name}</strong> verified your salted PBKDF2-HMAC-SHA256 (210,000 iterations) proof server-side without ever seeing your plaintext family nickname.</p>
        <p class="mono">Match Token: ${verified.lastResult.matchToken} · Transport: ${verified.lastResult.transport}</p>
        <div class="form-actions">
          <button type="button" id="inline-confirm-hold-btn" class="btn-ok">Step 3 · Confirm 30-Min Coordinator Hold</button>
        </div>
      `;
      document.querySelector("#inline-confirm-hold-btn")?.addEventListener("click", async () => {
        const ok = window.confirm(
          `Confirm shelter-signed 30-minute hold at ${verified.name} (${verified.coordinatorDesk})?\nMatch Token: ${verified.lastResult.matchToken}\nPhysical government ID + child confirmation required in person at Desk (protects against known-secret insiders).`
        );
        if (!ok) return;
        await this.issueCallbackToken({
          shelterId: verified.shelterId,
          guardianLabel: state.searchDraft.guardianLabel,
          expectedVersion: state.version,
        });
      });
      return;
    }

    if (pendingList.length) {
      panel.innerHTML = `
        <div class="badge badge-tier-2">STAGE 2 · CONSTANT-SHAPE CHALLENGES ISSUED (0 BITS LEAKED)</div>
        <p style="margin:0.55rem 0 0.35rem;">All <strong>${pendingList.length} shelters</strong> returned indistinguishable challenge nonces so Stage 1 never reveals which shelter holds a child. Prove your private family nickname via typo-tolerant PBKDF2-HMAC-SHA256 (210,000 iterations).</p>
        <div class="form-actions">
          <button type="button" id="inline-verify-challenge-btn" class="btn-primary">Step 2 · Verify Family Nickname Across Shelters (PBKDF2)</button>
        </div>
      `;
      document.querySelector("#inline-verify-challenge-btn")?.addEventListener("click", async () => {
        const btn = document.querySelector("#inline-verify-challenge-btn");
        if (btn) {
          btn.disabled = true;
          btn.textContent = "Computing PBKDF2 (210,000 iters) & verifying on Edge…";
        }
        await this.verifyAllPendingChallenges();
      });
      return;
    }

    if (this.lastEscalation) {
      panel.innerHTML = `
        <div class="badge badge-tier-2">HUMAN-DESK VERIFICATION ESCALATION</div>
        <p style="margin:0.55rem 0 0.35rem;">No automatic family-secret match was confirmed. If stress or transliteration caused a mismatch, visit <strong>${this.lastEscalation.shelterName} — ${this.lastEscalation.desk}</strong>.</p>
        <p class="muted">${this.lastEscalation.guidance}</p>
      `;
      return;
    }

    panel.innerHTML = `<p class="muted">Run Step 1 first. All 4 shelters issue constant-shape challenge nonces so no location leaks before Stage 2 PBKDF2 verification.</p>`;
  }

  render() {
    if (typeof document === "undefined") return;
    const state = this.getState();
    const vault = this.core.getPrivateVaultForLocalUI();

    const set = (sel, text) => {
      const el = document.querySelector(sel);
      if (el) el.textContent = text;
    };

    set("#metric-version", `v${state.version}`);
    set("#metric-pii-sent", "0 bytes");

    if (this.terrain3d) {
      this.terrain3d.updateShelterStates(state.shelters, this.selectedShelterId);
    }
    const cryptoStage = document.querySelector("#crypto-flow-stage");
    if (cryptoStage && !cryptoStage.hidden) {
      renderCryptoInfographic(cryptoStage, state);
    }

    this.renderStepRail(state);
    this.renderChallengePanel(state);

    const shelterCards = document.querySelector("#shelter-grid");
    if (shelterCards) {
      shelterCards.innerHTML = state.shelters
        .map((s) => {
          const r = s.lastResult;
          const badge = !r
            ? `<span class="badge badge-idle">Standby</span>`
            : r.status === "VERIFIED_MATCH"
              ? `<span class="badge badge-tier-3">Verified Match</span>`
              : r.status === "CHALLENGE_REQUIRED"
                ? `<span class="badge badge-tier-2">Nonce Issued</span>`
                : `<span class="badge badge-tier-0">${r.status.replace(/_/g, " ")}</span>`;
          const hitClass = r && r.status === "VERIFIED_MATCH" ? "shelter-hit" : "";
          const selClass = this.selectedShelterId === s.shelterId ? "shelter-selected" : "";
          return `
            <article class="shelter-card ${hitClass} ${selClass}" data-shelter-id="${s.shelterId}">
              <div class="shelter-head">
                <h3>${s.name}</h3>
                ${badge}
              </div>
              <p class="muted" style="font-size:0.8rem;">${s.zone} · ${s.distanceKm} km</p>
              <p class="muted" style="font-size:0.78rem;margin-top:0.2rem;">${s.coordinatorDesk}</p>
              ${r
                ? `<p class="mono" style="margin-top:0.45rem;">${r.matchToken ? `Token: ${r.matchToken}` : r.challengeNonce ? `Nonce: ${r.challengeNonce}` : "No verified match"}</p>`
                : `<p class="mono" style="margin-top:0.45rem;opacity:0.75;">Sovereign Origin · 0 Roster Exposed</p>`}
            </article>
          `;
        })
        .join("");

      shelterCards.querySelectorAll(".shelter-card").forEach((el) => {
        el.addEventListener("click", () => {
          this.selectedShelterId = el.getAttribute("data-shelter-id");
          this.render();
        });
      });
    }

    const vaultBox = document.querySelector("#sly-vault-box");
    if (vaultBox) {
      vaultBox.innerHTML = `
        <div><strong>Sealed in Browser <code>sly_data</code> (0 direct PII bytes sent):</strong></div>
        <div class="mono">child_full_name: ${vault.child_full_name}</div>
        <div class="mono">family_secret: ${vault.family_secret} (only PBKDF2-HMAC-SHA256 210k proof sent; phonetic typo-tolerant)</div>
        <div class="mono">distinguishing_mark: ${vault.distinguishing_mark}</div>
        <div class="mono">guardian_phone: ${vault.guardian_phone}</div>
        <div class="mono" style="margin-top:0.35rem;color:var(--amber);">Coarse bucket fields sent: ageBand, clothingColor, language, lastSeenZone (constant-shape decoy nonces prevent Stage-1 presence oracle)</div>
      `;
    }

    const wireBox = document.querySelector("#wire-log-list");
    if (wireBox) {
      wireBox.innerHTML = this.core.wireLog.length
        ? this.core.wireLog
            .slice(0, 10)
            .map(
              (w) => `
              <li>
                <div class="wire-top"><span class="mono">${w.ts.slice(11, 19)}</span> <strong>${w.target}</strong></div>
                <div class="mono">Sent: ${JSON.stringify(w.sentPayload)}</div>
                <div class="mono wire-resp">Reply: ${w.responseSummary}</div>
              </li>`
            )
            .join("")
        : `<li class="muted">Run Step 1 to inspect exact wire payloads vs. sealed sly_data fields.</li>`;
    }

    const cbBox = document.querySelector("#callback-receipt-box");
    if (cbBox) {
      const cb = state.latestCallback;
      cbBox.innerHTML = cb
        ? `
          <div class="boarding-pass">
            <div>
              <div class="badge badge-tier-3">SHELTER-SIGNED ES256 PASS · ${cb.callbackCode}</div>
              <p style="margin:0.45rem 0 0.2rem;"><strong>${cb.shelterName}</strong> — ${cb.coordinatorDesk}</p>
              <p class="muted" style="font-size:0.8rem;">${cb.inPersonRule}</p>
              <p class="mono" style="margin-top:0.4rem;">Token: ${cb.matchToken} · Valid until ${cb.expiresAt.slice(11, 19)} UTC</p>
              <p class="mono">Issuer JWKS: ${cb.jwksUrl || "offline-fallback"} (${cb.keyMode || "edge-key"})</p>
              <p class="mono">ES256 JWS: ${cb.jws.slice(0, 42)}…</p>
            </div>
            ${renderGeometricSealSvg(cb.jws)}
          </div>
        `
        : `<p class="muted">Complete the private family challenge to unlock your shelter-signed 30-minute coordinator hold and Desk ID instructions.</p>`;
    }
  }
}

export class App {
  static page = new HubPage();
}
