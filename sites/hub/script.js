// LanternLine Hub UI controller — single source of truth shared with site-actions.js.
import { HubCore } from "./engine/hub-core.js";

class HubPage {
  constructor() {
    this.core = new HubCore();
    this.selectedShelterId = null;
    this.generatedKitBundle = null;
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

  buildKitBundleFromInputs() {
    const name = document.querySelector("#kit-shelter-name")?.value.trim() || "Community Shelter";
    const zone = document.querySelector("#kit-shelter-zone")?.value.trim() || "Sector 1";
    const csv = document.querySelector("#kit-csv-input")?.value.trim() || "";
    const lines = csv.split(/\r?\n/).filter(Boolean);
    const rowCount = Math.max(0, lines.length - 1);
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "custom_shelter";

    const bundle = {
      generatedBy: "LanternLine Shelter Kit (MIT)",
      privacyGuarantee: "Zero child names exported; local CSV parsed strictly inside browser.",
      recordsIndexedLocally: rowCount,
      agentManifest: {
        brand: name,
        networks: [{ name: slug, front_man: `${slug}_agent`, hocon: `./${slug}.network.json` }],
        llm_router: { base_url: "https://api.otari.ai/api/v1", mock: false, byok_router: "https://api.otari.ai/api/v1" },
        actions: { version: 1, module: "./site-actions.js", bridge: "./bridge/action-bridge.html", agentTools: ["get_shelter_state", "check_blind_match", "place_callback_hold"] },
      },
      antiEnumerationPolicy: { maxQueriesPerMinute: 6, minSpecificAttributes: 2, rosterDumpAllowed: false },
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

    document.querySelector("#trap-attack-btn")?.addEventListener("click", () => this.simulateAttack());

    document.querySelector("#confirm-callback-btn")?.addEventListener("click", async () => {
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
      } else if (e.key === "a" || e.key === "A") {
        this.simulateAttack();
      } else if (e.key === "t" || e.key === "T") {
        const cur = document.documentElement.getAttribute("data-theme") || "dark";
        document.documentElement.setAttribute("data-theme", cur === "dark" ? "light" : "dark");
      } else if (e.key === "?") {
        shortcutsDialog?.showModal();
      }
    });
  }

  renderMap(state) {
    const layer = document.querySelector("#map-pins-layer");
    if (!layer) return;
    layer.innerHTML = "";
    const ns = "http://www.w3.org/2000/svg";

    for (const s of state.shelters) {
      const cx = Math.round((s.mapX / 100) * 800);
      const cy = Math.round((s.mapY / 100) * 300);
      const tier = s.lastResult ? s.lastResult.matchTier : -1;
      const fill = tier >= 3 ? "#10b981" : tier >= 1 ? "#f59e0b" : tier === 0 ? "#64748b" : "#94a3b8";

      const g = document.createElementNS(ns, "g");
      g.setAttribute("class", "map-pin");
      g.addEventListener("click", () => {
        this.selectedShelterId = s.shelterId;
        this.render();
      });

      if (tier >= 3) {
        const ring = document.createElementNS(ns, "circle");
        ring.setAttribute("cx", cx);
        ring.setAttribute("cy", cy);
        ring.setAttribute("r", "22");
        ring.setAttribute("fill", fill);
        ring.setAttribute("fill-opacity", "0.22");
        ring.setAttribute("stroke", fill);
        ring.setAttribute("stroke-width", "1.5");
        g.appendChild(ring);
      }

      const dot = document.createElementNS(ns, "circle");
      dot.setAttribute("cx", cx);
      dot.setAttribute("cy", cy);
      dot.setAttribute("r", "10");
      dot.setAttribute("fill", fill);
      dot.setAttribute("stroke", "#0b0f17");
      dot.setAttribute("stroke-width", "2.5");
      g.appendChild(dot);

      const label = document.createElementNS(ns, "text");
      label.setAttribute("x", cx + 16);
      label.setAttribute("y", cy - 2);
      label.textContent = s.name;
      g.appendChild(label);

      const sub = document.createElementNS(ns, "text");
      sub.setAttribute("x", cx + 16);
      sub.setAttribute("y", cy + 12);
      sub.setAttribute("class", "pin-sub");
      sub.textContent = tier >= 0 ? `Tier ${tier} · ${s.distanceKm} km` : `Ready · ${s.distanceKm} km`;
      g.appendChild(sub);

      layer.appendChild(g);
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

    this.renderMap(state);

    const shelterCards = document.querySelector("#shelter-grid");
    if (shelterCards) {
      shelterCards.innerHTML = state.shelters
        .map((s) => {
          const r = s.lastResult;
          const badge = !r
            ? `<span class="badge badge-idle">Not Scanned</span>`
            : `<span class="badge badge-tier-${r.matchTier}">Tier ${r.matchTier} Match</span>`;
          const hitClass = r && r.matchTier >= 3 ? "shelter-hit" : "";
          const selClass = this.selectedShelterId === s.shelterId ? "shelter-selected" : "";
          return `
            <article class="shelter-card ${hitClass} ${selClass}">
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
        : `<li class="muted">Click "Scan 4 Sovereign Shelters" (or press S) to inspect live zero-PII wire payloads.</li>`;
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
