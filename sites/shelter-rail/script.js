// Sovereign Shelter Coordinator Console for Central Rail Transit Relief Camp.
// Exports App.page as single source of truth shared by UI and site-actions.js.

import { ShelterData } from "./shelter-data.js";
import { ShelterEngine } from "./shelter-engine.js";

class ShelterPage {
  constructor() {
    this.engine = new ShelterEngine(ShelterData.PRIVATE_ROSTER, ShelterData.SITE_INFO);
    this.lastMatch = null;
    this.bindUI();
    this.render();
  }

  getState() {
    return {
      ...this.engine.getPublicState(),
      lastMatch: this.lastMatch ? { ...this.lastMatch } : null,
    };
  }

  async runBlindMatch(args) {
    this.clearRefusal();
    const res = await this.engine.evaluateBlindMatch(args || {});
    this.lastMatch = res;
    this.render();
    return res;
  }

  checkCallbackHold(args) {
    return this.engine.checkCallbackHold(args);
  }

  async placeCallbackHold(args) {
    this.clearRefusal();
    const res = await this.engine.placeCallbackHold(args || {});
    this.render();
    return res;
  }

  clearRefusal() {
    const el = document.querySelector("#shelter-refusal");
    if (el) el.textContent = "";
  }

  bindUI() {
    if (typeof document === "undefined") return;
    const matchForm = document.querySelector("#blind-match-form");
    if (matchForm) {
      matchForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(matchForm);
        const res = await this.runBlindMatch({
          ageBand: fd.get("ageBand") || "",
          clothingColor: fd.get("clothingColor") || "",
          language: fd.get("language") || "",
          lastSeenZone: fd.get("lastSeenZone") || "",
          firstInitial: fd.get("firstInitial") || "",
        });
        if (!res.ok) {
          const refEl = document.querySelector("#shelter-refusal");
          if (refEl) refEl.textContent = res.reason;
        }
      });
    }

    const attackBtn = document.querySelector("#simulate-attack-btn");
    if (attackBtn) {
      attackBtn.addEventListener("click", async () => {
        await this.runBlindMatch({ ageBand: "", clothingColor: "all", language: "", lastSeenZone: "" });
      });
    }
  }

  render() {
    if (typeof document === "undefined") return;
    const state = this.getState();

    const set = (id, text) => {
      const el = document.querySelector(id);
      if (el) el.textContent = text;
    };

    set("#stat-allowed", String(state.metrics.allowedQueries));
    set("#stat-blocked", String(state.metrics.blockedEnumerationAttempts));
    set("#stat-holds", String(state.metrics.activeCallbackHolds));
    set("#stat-version", `v${state.version}`);

    const resultBox = document.querySelector("#match-result-box");
    if (resultBox) {
      if (!this.lastMatch) {
        resultBox.innerHTML = `<p class="muted">No blind query run yet. Private shelter roster remains sealed (0 rows exposed).</p>`;
      } else if (!this.lastMatch.ok) {
        resultBox.innerHTML = `
          <div class="badge badge-danger">BLOCKED: ${this.lastMatch.code}</div>
          <p>${this.lastMatch.reason}</p>
          <p class="mono">Attestation SHA-256: ${this.lastMatch.attestationHash}</p>
        `;
      } else {
        resultBox.innerHTML = `
          <div class="badge badge-tier-${this.lastMatch.matchTier}">${this.lastMatch.tierLabel}</div>
          <p><strong>Matched Dimensions:</strong> ${this.lastMatch.matchedAttributesCount} | <strong>Roster Exposed:</strong> false</p>
          ${this.lastMatch.matchToken ? `<p class="mono">Match Token: <strong>${this.lastMatch.matchToken}</strong></p>` : ""}
          <p class="mono">Attestation SHA-256: ${this.lastMatch.attestationHash}</p>
        `;
      }
    }

    const auditList = document.querySelector("#audit-log-list");
    if (auditList) {
      auditList.innerHTML = state.recentAudit.length
        ? state.recentAudit
            .map((e) => `<li><span class="mono">${e.ts.slice(11, 19)}</span> <strong>${e.outcome}</strong> — ${e.reason}</li>`)
            .join("")
        : `<li class="muted">Waiting for incoming blind-match or peer queries…</li>`;
    }
  }
}

export class App {
  static page = new ShelterPage();
}
