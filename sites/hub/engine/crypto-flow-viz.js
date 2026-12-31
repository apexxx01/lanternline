// LanternLine Live Cryptographic Pipeline — Pure Monochrome with Semantic Active States

export function renderCryptoInfographic(container, state) {
  if (!container) return;
  const hasStage1 = state.shelters.some((s) => s.lastResult);
  const hasStage2 = state.shelters.some((s) => s.lastResult?.status === "VERIFIED_MATCH");
  const hasStage3 = Boolean(state.latestCallback);

  const box = (x, title, sub1, sub2, active, color) => `
    <g>
      <rect x="${x}" y="18" width="204" height="156" rx="18"
        fill="${active ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.02)"}"
        stroke="${active ? color : "rgba(255,255,255,0.10)"}"
        stroke-width="${active ? "1.6" : "1"}" />
      <text x="${x + 16}" y="48" class="cf-tag" fill="${active ? color : "rgba(255,255,255,0.5)"}">${title}</text>
      <text x="${x + 16}" y="90" class="cf-main">${sub1}</text>
      <text x="${x + 16}" y="114" class="cf-sub">${sub2}</text>
      <rect x="${x + 16}" y="134" width="108" height="22" rx="11"
        fill="${active ? color : "rgba(255,255,255,0.07)"}" />
      <text x="${x + 70}" y="149" text-anchor="middle"
        fill="${active ? "#07080a" : "currentColor"}"
        class="cf-pill-txt">${active ? "VERIFIED ✓" : "STANDBY"}</text>
    </g>
  `;

  container.innerHTML = `
    <svg viewBox="0 0 920 192" class="crypto-svg" role="img" aria-label="Cryptographic verification pipeline">
      ${box(10, "00 · BROWSER SLY_DATA", "0.00B PII", "Name · Mark · Phone · Key", true, "#ffffff")}
      <line x1="216" y1="96" x2="244" y2="96" stroke="${hasStage1 ? "#3b82f6" : "rgba(255,255,255,0.22)"}" stroke-width="2" stroke-dasharray="4 4"/>
      ${box(246, "01 · STAGE-1 FILTER", "0 BITS LEAKED", "4 Identical Nonces", hasStage1, "#3b82f6")}
      <line x1="452" y1="96" x2="480" y2="96" stroke="${hasStage2 ? "#22c55e" : "rgba(255,255,255,0.22)"}" stroke-width="2" stroke-dasharray="4 4"/>
      ${box(482, "02 · EDGE PBKDF2", "210,000× KDF", "Typo-Tolerant Proof", hasStage2, "#22c55e")}
      <line x1="688" y1="96" x2="716" y2="96" stroke="${hasStage3 ? "#22c55e" : "rgba(255,255,255,0.22)"}" stroke-width="2" stroke-dasharray="4 4"/>
      ${box(718, "03 · SHELTER JWKS", "ES256 P-256", "Physical ID at Desk", hasStage3, "#22c55e")}
    </svg>
  `;
}
