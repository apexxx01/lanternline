// Live Interactive Cryptographic Pipeline Infographic for LanternLine.
// Animates stage-by-stage as the user progresses from Step 1 -> Step 2 -> Step 3.

export function renderCryptoInfographic(container, state) {
  if (!container) return;
  const shelters = state.shelters || [];
  const hasStage1 = shelters.some((s) => s.lastResult);
  const hasStage2 = shelters.some((s) => s.lastResult && s.lastResult.status === "VERIFIED_MATCH");
  const hasStage3 = Boolean(state.latestCallback);

  const c1 = hasStage1 ? "#ff9f1c" : "#334155";
  const c2 = hasStage2 ? "#10e5a0" : hasStage1 ? "#38bdf8" : "#334155";
  const c3 = hasStage3 ? "#10e5a0" : hasStage2 ? "#ff9f1c" : "#334155";

  container.innerHTML = `
    <svg viewBox="0 0 920 290" class="crypto-svg" role="img" aria-label="Live LanternLine Cryptographic Protocol Flow">
      <defs>
        <linearGradient id="pipeGrad1" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ff9f1c"/>
          <stop offset="100%" stop-color="#38bdf8"/>
        </linearGradient>
        <linearGradient id="pipeGrad2" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#10e5a0"/>
        </linearGradient>
      </defs>

      <!-- Connecting Animated Pipes -->
      <path d="M 215 145 L 285 145" stroke="${c1}" stroke-width="3" stroke-dasharray="6 5" class="${hasStage1 ? "flow-dash" : ""}"/>
      <path d="M 485 145 L 555 145" stroke="${c2}" stroke-width="3" stroke-dasharray="6 5" class="${hasStage2 ? "flow-dash" : ""}"/>
      <path d="M 735 145 L 775 145" stroke="${c3}" stroke-width="3" stroke-dasharray="6 5" class="${hasStage3 ? "flow-dash" : ""}"/>

      <!-- Node 1: Sealed Browser sly_data -->
      <g transform="translate(20, 42)">
        <rect width="195" height="206" rx="14" fill="rgba(12, 18, 30, 0.9)" stroke="#10e5a0" stroke-width="1.5"/>
        <text x="16" y="28" fill="#10e5a0" font-size="10" font-weight="700" font-family="ui-monospace, monospace">LOCAL BROWSER VAULT</text>
        <text x="16" y="48" fill="#f8fafc" font-size="14" font-weight="700">sly_data Sealed</text>
        <text x="16" y="74" fill="#94a3b8" font-size="11">• Child Full Name</text>
        <text x="16" y="94" fill="#94a3b8" font-size="11">• Distinguishing Mark</text>
        <text x="16" y="114" fill="#94a3b8" font-size="11">• Guardian Phone</text>
        <text x="16" y="134" fill="#94a3b8" font-size="11">• Plaintext Nickname</text>
        <rect x="16" y="156" width="163" height="32" rx="8" fill="rgba(16, 229, 160, 0.14)" stroke="rgba(16, 229, 160, 0.4)"/>
        <text x="97" y="176" text-anchor="middle" fill="#10e5a0" font-size="11" font-weight="700" font-family="ui-monospace, monospace">0 BYTES DIRECT PII SENT</text>
      </g>

      <!-- Node 2: Stage 1 Constant-Shape Filter -->
      <g transform="translate(285, 42)">
        <rect width="200" height="206" rx="14" fill="rgba(12, 18, 30, 0.9)" stroke="${c1}" stroke-width="1.5"/>
        <text x="16" y="28" fill="${c1}" font-size="10" font-weight="700" font-family="ui-monospace, monospace">STAGE 1 · ANTI-ORACLE</text>
        <text x="16" y="48" fill="#f8fafc" font-size="14" font-weight="700">4 Coarse Buckets</text>
        <text x="16" y="74" fill="#94a3b8" font-size="11">ageBand · clothingColor</text>
        <text x="16" y="92" fill="#94a3b8" font-size="11">language · lastSeenZone</text>
        <text x="16" y="122" fill="#cbd5e1" font-size="11">All 4 shelters return</text>
        <text x="16" y="138" fill="#cbd5e1" font-size="11">identical decoy/real nonces.</text>
        <rect x="16" y="156" width="168" height="32" rx="8" fill="rgba(255, 159, 28, 0.14)" stroke="rgba(255, 159, 28, 0.4)"/>
        <text x="100" y="176" text-anchor="middle" fill="#ff9f1c" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace">0 BITS PRESENCE LEAKED</text>
      </g>

      <!-- Node 3: Stage 2 PBKDF2 Edge Verify -->
      <g transform="translate(555, 42)">
        <rect width="180" height="206" rx="14" fill="rgba(12, 18, 30, 0.9)" stroke="${c2}" stroke-width="1.5"/>
        <text x="16" y="28" fill="${c2}" font-size="10" font-weight="700" font-family="ui-monospace, monospace">STAGE 2 · EDGE WORKER</text>
        <text x="16" y="48" fill="#f8fafc" font-size="14" font-weight="700">PBKDF2 210,000×</text>
        <text x="16" y="74" fill="#94a3b8" font-size="11">Phonetic typo-tolerant</text>
        <text x="16" y="92" fill="#94a3b8" font-size="11">salted challenge-response.</text>
        <text x="16" y="122" fill="#cbd5e1" font-size="11">Server-side CF-IP 429</text>
        <text x="16" y="138" fill="#cbd5e1" font-size="11">+ Desk Escalation fallback.</text>
        <rect x="16" y="156" width="148" height="32" rx="8" fill="rgba(56, 189, 248, 0.14)" stroke="rgba(56, 189, 248, 0.4)"/>
        <text x="90" y="176" text-anchor="middle" fill="#38bdf8" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace">${hasStage2 ? "VERIFIED ON EDGE ✓" : "AWAITING PROOF"}</text>
      </g>

      <!-- Node 4: Stage 3 Server ES256 JWKS Pass -->
      <g transform="translate(775, 42)">
        <rect width="130" height="206" rx="14" fill="rgba(12, 18, 30, 0.9)" stroke="${c3}" stroke-width="1.5"/>
        <text x="12" y="28" fill="${c3}" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace">STAGE 3 · ES256</text>
        <text x="12" y="48" fill="#f8fafc" font-size="13.5" font-weight="700">Desk Pass</text>
        <text x="12" y="76" fill="#94a3b8" font-size="10.5">Signed by shelter</text>
        <text x="12" y="93" fill="#94a3b8" font-size="10.5">Edge P-256 key.</text>
        <text x="12" y="118" fill="#cbd5e1" font-size="10.5">Verified via live</text>
        <text x="12" y="135" fill="#cbd5e1" font-size="10.5">/.well-known/jwks</text>
        <rect x="12" y="156" width="106" height="32" rx="8" fill="${hasStage3 ? "rgba(16, 229, 160, 0.18)" : "rgba(100, 116, 139, 0.15)"}" stroke="${c3}"/>
        <text x="65" y="176" text-anchor="middle" fill="${c3}" font-size="10" font-weight="700" font-family="ui-monospace, monospace">${hasStage3 ? "SIGNED ✓" : "ID AT DESK"}</text>
      </g>
    </svg>
  `;
}
