// LanternLine Live Cryptographic Pipeline — Monochrome Architectural Schematic SVG

export function renderCryptoInfographic(container, state) {
  if (!container) return;
  const hasStage1 = state.shelters.some((s) => s.lastResult);
  const hasStage2 = state.shelters.some((s) => s.lastResult?.status === "VERIFIED_MATCH");
  const hasStage3 = Boolean(state.latestCallback);

  const box = (x, title, sub1, sub2, active) => `
    <g>
      <rect x="${x}" y="44" width="196" height="148"
        fill="${active ? "currentColor" : "none"}"
        fill-opacity="${active ? "0.09" : "0"}"
        stroke="currentColor"
        stroke-width="${active ? "1.8" : "0.9"}"
        stroke-opacity="${active ? "0.95" : "0.35"}" />
      <text x="${x + 14}" y="72" class="cf-tag">[ ${title} ]</text>
      <text x="${x + 14}" y="112" class="cf-main">${sub1}</text>
      <text x="${x + 14}" y="138" class="cf-sub">${sub2}</text>
      <text x="${x + 14}" y="172" class="cf-status">${active ? "■ VERIFIED" : "□ STANDBY"}</text>
    </g>
  `;

  container.innerHTML = `
    <svg viewBox="0 0 920 236" class="crypto-svg" role="img" aria-label="Cryptographic verification pipeline">
      ${box(16, "00 · BROWSER SLY_DATA", "0 BYTES PII", "Name · Mark · Phone · Key", true)}
      <line x1="212" y1="118" x2="246" y2="118" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 3"/>
      ${box(246, "01 · STAGE-1 FILTER", "0 BITS LEAKED", "4 Decoy/Real Nonces", hasStage1)}
      <line x1="442" y1="118" x2="476" y2="118" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 3"/>
      ${box(476, "02 · EDGE PBKDF2", "210,000× KDF", "Phonetic Typo-Tolerant", hasStage2)}
      <line x1="672" y1="118" x2="706" y2="118" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 3"/>
      ${box(706, "03 · SHELTER JWKS", "ES256 P-256", "Physical ID at Desk", hasStage3)}
    </svg>
  `;
}
