// Registers Southgate Community Relief Hall actions with the Open Agentic Web runtime.
import { App } from "./script.js";
import { ShelterData } from "./shelter-data.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.blindMatchAction());
    actions.register(SiteActions.placeCallbackHoldAction());
  }

  static readStateAction() {
    return {
      name: "get_shelter_state",
      description: "Read Southgate Community Relief Hall's public metadata, anti-enumeration policy, allowed descriptor values, current version, and recent non-PII audit summary. Never returns any child roster. Call it before answering about shelter rules, hours, or capacity, and again in the same turn before requesting a callback hold.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static blindMatchAction() {
    return {
      name: "check_blind_match",
      description: "Run a zero-roster-leakage blind match against Southgate Community Relief Hall's private local intake list using at least two coarse non-PII descriptors (ageBand, clothingColor, language, lastSeenZone). Returns only a signed 0-3 confidence tier and, for Tier 2 or 3, a matchToken. Never returns child names or lists. Broad or wildcard queries are rejected by the anti-enumeration guard.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          ageBand: {
            type: "string",
            enum: ShelterData.AGE_BANDS,
            description: "Coarse age band of the missing child.",
          },
          clothingColor: {
            type: "string",
            enum: ShelterData.CLOTHING_COLORS,
            description: "Primary outer clothing color.",
          },
          language: {
            type: "string",
            enum: ShelterData.LANGUAGES,
            description: "Primary language spoken by the child.",
          },
          lastSeenZone: {
            type: "string",
            enum: ShelterData.ZONES,
            description: "Disaster zone where the child was last seen.",
          },
          firstInitial: {
            type: "string",
            minLength: 1,
            maxLength: 1,
            description: "Optional single first-name initial only (never a full name).",
          },
        },
      },
      execute: (args) => App.page.runBlindMatch(args),
    };
  }

  static placeCallbackHoldAction() {
    return {
      name: "place_callback_hold",
      description: "Place a 30-minute Main Gate Registry coordinator callback hold for a Tier-2 or Tier-3 matchToken. Ask the visitor for a guardianLabel (first name or label) first. In the turn you call it, first call website_get_shelter_state and pass its current version as expectedVersion. The browser asks the visitor to confirm before placing the hold.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["matchToken", "guardianLabel", "expectedVersion"],
        properties: {
          matchToken: {
            type: "string",
            minLength: 16,
            maxLength: 48,
            description: "Match token returned by website_check_blind_match for a Tier-2 or Tier-3 match.",
          },
          guardianLabel: {
            type: "string",
            minLength: 2,
            maxLength: 60,
            description: "Guardian first name or short label for Main Gate Registry verification.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Current state version from website_get_shelter_state in this same turn.",
          },
        },
      },
      execute: (args) => App.page.placeCallbackHold(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
