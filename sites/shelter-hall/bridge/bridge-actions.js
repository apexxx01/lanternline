// Cross-origin Action Bridge actions shared by Southgate Community Relief Hall.
// Any authorized LanternLine Hub or peer site can run scoped blind-match reads
// without ever receiving the shelter's private child roster.

import { ShelterData } from "../shelter-data.js";
import { ShelterEngine } from "../shelter-engine.js";

const bridgeEngine = new ShelterEngine(ShelterData.PRIVATE_ROSTER, ShelterData.SITE_INFO);

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.blindMatchAction());
  }

  static readStateAction() {
    return {
      name: "get_shelter_state",
      description: "Read Southgate Community Relief Hall's public metadata, hours, anti-enumeration policy, and allowed descriptor vocabularies. Never returns any child roster.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => bridgeEngine.getPublicState(),
    };
  }

  static blindMatchAction() {
    return {
      name: "check_blind_match",
      description: "Run a zero-roster-leakage blind match on Southgate Community Relief Hall using at least two coarse non-PII descriptors (ageBand, clothingColor, language, lastSeenZone). Returns only a signed 0-3 confidence tier and a matchToken for Tier 2 or 3.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          ageBand: { type: "string", enum: ShelterData.AGE_BANDS, description: "Coarse age band." },
          clothingColor: { type: "string", enum: ShelterData.CLOTHING_COLORS, description: "Outer clothing color." },
          language: { type: "string", enum: ShelterData.LANGUAGES, description: "Primary spoken language." },
          lastSeenZone: { type: "string", enum: ShelterData.ZONES, description: "Last seen disaster zone." },
          firstInitial: { type: "string", minLength: 1, maxLength: 1, description: "Optional single initial." },
        },
      },
      execute: (args) => bridgeEngine.evaluateBlindMatch(args || {}),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
