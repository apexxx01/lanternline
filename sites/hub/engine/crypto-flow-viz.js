// LanternLine Live Cryptographic Pipeline — Smooth Rounded Glass Schematic SVG

export function renderCryptoInfographic(container, state) {
  if (!container) return;
  const hasStage1 = state.shelters.some((s) => s.lastResult);
  const hasStage2 = state.shelters.some((s) => s.lastResult?.status === "VERIFIED_MATCH");
  const hasStage3 = Boolean(state.latestCallback);

  const box = (x, title, sub1, sub2, active, color) => `
    <g>
      <rect x="${x}" y="22" width="202" height="162" rx="22"
        fill="${active ? `url(#grad-${color})` : "rgba(255,255,255,0.025)"}"
        stroke="${active ? color : "rgba(255,255,255,0.10)"}"
        stroke-width="${active ? "1.6" : "1"}" />
      <text x="${x + 18}" y="54" class="cf-tag" fill="${color}">${title}</text>
      <text x="${x + 18}" y="98" class="cf-main">${sub1}</text>
      <text x="${x + 18}" y="124" class="cf-sub">${sub2}</text>
      <rect x="${x + 18}" y="144" width="110" height="24" rx="12"
        fill="${active ? color : "rgba(255,255,255,0.07)"}" />
      <text x="${x + 73}" y="160" text-anchor="middle"
        fill="${active ? "#06070b" : "currentColor"}"
        class="cf-pill-txt">${active ? "VERIFIED ✓" : "STANDBY"}</text>
    </g>
  `;

  container.innerHTML = `
    <svg viewBox="0 0 920 206" class="crypto-svg" role="img" aria-label="Cryptographic verification pipeline">
      <defs>
        <linearGradient id="grad-#ffb020" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffb020" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#ff7a00" stop-opacity="0.04"/>
        </linearGradient>
        <linearGradient id="grad-#38bdf8" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0.04"/>
        </linearGradient>
        <linearGradient id="grad-#34d399" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#34d399" stop-opacity="0.20"/>
          <stop offset="100%" stop-color="#059669" stop-opacity="0.04"/>
        </linearGradient>
      </defs>
      ${box(12, "00 · BROWSER SLY_DATA", "0 BYTES PII", "Name · Mark · Phone · Key", true, "#ffb020")}
      <line x1="216" y1="103" x2="244" y2="103" stroke="#38bdf8" stroke-opacity="${hasStage1 ? "0.9" : "0.35"}" stroke-width="2" stroke-dasharray="4 4"/>
      ${box(246, "01 · STAGE-1 FILTER", "0 BITS LEAKED", "4 Identical Nonces", hasStage1, "#38bdf8")}
      <line x1="450" y1="103" x2="478" y2="103" stroke="#ffb020" stroke-opacity="${hasStage2 ? "0.9" : "0.35"}" stroke-width="2" stroke-dasharray="4 4"/>
      ${box(480, "02 · EDGE PBKDF2", "210,000× KDF", "Typo-Tolerant Proof", hasStage2, "#ffb020")}
      <line x1="684" y1="103" x2="712" y2="103" stroke="#34d399" stroke-opacity="${hasStage3 ? "0.9" : "0.35"}" stroke-width="2" stroke-dasharray="4 4"/>
      ${box(714, "03 · SHELTER JWKS", "ES256 P-256", "Physical ID at Desk", hasStage3, "#34d399")}
    </svg>
  `;
}
