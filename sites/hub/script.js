// LanternLine Hub UI controller — single source of truth shared with site-actions.js.
import { HubCore } from "./engine/hub-core.js";

class HubPage {
  constructor() {
    this.core = new HubCore();
    this.bindUI();
    this.render();
  }

  getState() {
    return this.core.getPublicState();
  }

  saveSearchProfile(args) {
    this.clearRefusal();
    const res = this.core.saveSearchProfile(args || {});
    this.render();
    return res;
  }

  async runBlindShelterScan(args) {
    this.clearRefusal();
    const ids = args && Array.isArray(args.shelterIds) ? args.shelterIds : null;
    const res = await this.core.runBlindShelterScan(ids);
    this.render();
    return res;
  }

  async simulateAttack() {
    this.clearRefusal();
    const res = await this.core.simulateEnumerationAttack();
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

  bindUI() {
    if (typeof document === "undefined") return;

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
          firstInitial: fd.get("firstInitial"),
          childFullName: fd.get("childFullName"),
          distinguishingMark: fd.get("distinguishingMark"),
          guardianPhone: fd.get("guardianPhone"),
        });
        if (!saved.ok) {
          const refEl = document.querySelector("#hub-refusal");
          if (refEl) refEl.textContent = saved.reason;
          return;
        }
        await this.runBlindShelterScan({});
      });
    }

    const attackBtn = document.querySelector("#trap-attack-btn");
    if (attackBtn) {
      attackBtn.addEventListener("click", async () => {
        await this.simulateAttack();
      });
    }

    const cbBtn = document.querySelector("#confirm-callback-btn");
    if (cbBtn) {
      cbBtn.addEventListener("click", async () => {
        const state = this.getState();
        const best = state.shelters.find((s) => s.lastResult && s.lastResult.matchTier >= 2);
        if (!best) {
          const refEl = document.querySelector("#hub-refusal");
          if (refEl) refEl.textContent = "Run a blind shelter scan first to obtain a Tier-2 or Tier-3 match token.";
          return;
        }
        const ok = window.confirm(
          `Confirm 30-minute coordinator callback hold at ${best.name} (${best.coordinatorDesk})?\nMatch Token: ${best.lastResult.matchToken}\nZero child PII will be sent.`
        );
        if (!ok) return;
        await this.issueCallbackToken({
          shelterId: best.shelterId,
          guardianLabel: state.searchDraft.guardianLabel,
          expectedVersion: state.version,
        });
      });
    }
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
    set("#metric-blocked", String(state.blockedEnumerationProbes));

    const shelterCards = document.querySelector("#shelter-grid");
    if (shelterCards) {
      shelterCards.innerHTML = state.shelters
        .map((s) => {
          const r = s.lastResult;
          const badge = !r
            ? `<span class="badge badge-idle">Not Scanned</span>`
            : `<span class="badge badge-tier-${r.matchTier}">Tier ${r.matchTier} Match</span>`;
          return `
            <article class="shelter-card ${r && r.matchTier >= 3 ? "shelter-hit" : ""}">
              <div class="shelter-head">
                <h3>${s.name}</h3>
                ${badge}
              </div>
              <p class="muted">${s.zone} · ${s.distanceKm} km · ${s.coordinatorDesk}</p>
              ${r
                ? `<p class="mono">Token: ${r.matchToken || "None (below Tier 2)"} · Roster Exposed: false</p>
                   <p class="mono">SHA-256: ${r.attestationHash}</p>`
                : `<p class="muted">${s.status}</p>`}
            </article>
          `;
        })
        .join("");
    }

    const vaultBox = document.querySelector("#sly-vault-box");
    if (vaultBox) {
      vaultBox.innerHTML = `
        <div><strong>Sealed in Browser <code>sly_data</code> (0 bytes sent):</strong></div>
        <div class="mono">child_full_name: ${vault.child_full_name}</div>
        <div class="mono">distinguishing_mark: ${vault.distinguishing_mark}</div>
        <div class="mono">guardian_phone: ${vault.guardian_phone}</div>
      `;
    }

    const wireBox = document.querySelector("#wire-log-list");
    if (wireBox) {
      wireBox.innerHTML = this.core.wireLog.length
        ? this.core.wireLog
            .slice(0, 8)
            .map(
              (w) => `
              <li>
                <div class="wire-top"><span class="mono">${w.ts.slice(11, 19)}</span> <strong>${w.target}</strong></div>
                <div class="mono">Sent: ${JSON.stringify(w.sentPayload)}</div>
                <div class="mono wire-resp">Reply: ${w.responseSummary}</div>
              </li>`
            )
            .join("")
        : `<li class="muted">Click "Scan 4 Sovereign Shelters" to inspect live zero-PII wire payloads.</li>`;
    }

    const cbBox = document.querySelector("#callback-receipt-box");
    if (cbBox) {
      const cb = state.latestCallback;
      cbBox.innerHTML = cb
        ? `
          <div class="badge badge-tier-3">CONFIRMED HOLD: ${cb.callbackCode}</div>
          <p><strong>${cb.shelterName}</strong> — ${cb.coordinatorDesk}</p>
          <p class="mono">Match Token: ${cb.matchToken} · Expires: ${cb.expiresAt.slice(11, 19)} UTC</p>
          <p class="mono">SHA-256 Receipt: ${cb.sha256Receipt.slice(0, 32)}…</p>
        `
        : `<p class="muted">No coordinator callback hold issued yet. Run a blind scan to unlock a confirmed hold.</p>`;
    }
  }
}

export class App {
  static page = new HubPage();
}
