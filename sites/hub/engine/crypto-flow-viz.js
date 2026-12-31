// LanternLine Live Cryptographic Pipeline — Smooth Rounded Glass Schematic SVG

export function renderCryptoInfographic(container, state) {
  if (!container) return;
  const hasStage1 = state.shelters.some((s) => s.lastResult);
  const hasStage2 = state.shelters.some((s) => s.lastResult?.status === "VERIFIED_MATCH");
  const hasStage3 = Boolean(state.latestCallback);

  const box = (x, title, sub1, sub2, active) => `
    <g>
      <rect x="${x}" y="30" width="200" height="162" rx="20"
        fill="${active ? "url(#active-card-grad)" : "rgba(255,255,255,0.03)"}"
        stroke="${active ? "#e9b8ff" : "rgba(255,255,255,0.12)"}"
        stroke-width="${active ? "1.6" : "1"}" />
      <text x="${x + 18}" y="62" class="cf-tag">${title}</text>
      <text x="${x + 18}" y="106" class="cf-main">${sub1}</text>
      <text x="${x + 18}" y="132" class="cf-sub">${sub2}</text>
      <rect x="${x + 18}" y="152" width="104" height="24" rx="12"
        fill="${active ? "#e9b8ff" : "rgba(255,255,255,0.07)"}" />
      <text x="${x + 70}" y="168" text-anchor="middle"
        fill="${active ? "#090612" : "currentColor"}"
        class="cf-pill-txt">${active ? "VERIFIED" : "STANDBY"}</text>
    </g>
  `;

  container.innerHTML = `
    <svg viewBox="0 0 920 222" class="crypto-svg" role="img" aria-label="Cryptographic verification pipeline">
      <defs>
        <linearGradient id="active-card-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e9b8ff" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#6366f1" stop-opacity="0.06"/>
        </linearGradient>
      </defs>
      ${box(14, "00 · BROWSER SLY_DATA", "0 BYTES PII", "Name · Mark · Phone · Key", true)}
      <line x1="216" y1="111" x2="244" y2="111" stroke="#e9b8ff" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="4 4"/>
      ${box(246, "01 · STAGE-1 FILTER", "0 BITS LEAKED", "4 Identical Nonces", hasStage1)}
      <line x1="448" y1="111" x2="476" y2="111" stroke="#e9b8ff" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="4 4"/>
      ${box(478, "02 · EDGE PBKDF2", "210,000× KDF", "Typo-Tolerant Proof", hasStage2)}
      <line x1="680" y1="111" x2="708" y2="111" stroke="#e9b8ff" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="4 4"/>
      ${box(710, "03 · SHELTER JWKS", "ES256 P-256", "Physical ID at Desk", hasStage3)}
    </svg>
  `;
}
