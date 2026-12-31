// Registers LanternLine Hub actions with the Open Agentic Web runtime.
import { App } from "./script.js";
import { HubCore } from "./engine/hub-core.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.saveProfileAction());
    actions.register(SiteActions.scanSheltersAction());
    actions.register(SiteActions.issueCallbackAction());
  }

  static readStateAction() {
    return {
      name: "get_hub_state",
      description: "Read the current LanternLine disaster scenario, four sovereign shelter nodes, coarse search draft, privacy vault seal status (never raw PII), current state version, and any confirmed callback receipt. Call this before answering about shelters or scan results, and again in the same turn before issuing a reunification callback hold.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static saveProfileAction() {
    return {
      name: "save_search_profile",
      description: "Update the coarse non-identifying descriptors (ageBand, clothingColor, language, lastSeenZone, firstInitial, guardianLabel) used for blind shelter matching. Call only when the visitor asks to update the search criteria. Private child name, birthmark, and phone stay sealed in local sly_data and never leave the browser.",
      effect: "write",
      slyData: {
        writes: ["child_full_name", "distinguishing_mark", "guardian_phone"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          guardianLabel: { type: "string", minLength: 2, maxLength: 60, description: "Guardian first name or short label." },
          ageBand: { type: "string", enum: HubCore.AGE_BANDS, description: "Coarse age band." },
          clothingColor: { type: "string", enum: HubCore.CLOTHING_COLORS, description: "Primary outer clothing color." },
          language: { type: "string", enum: HubCore.LANGUAGES, description: "Primary language spoken." },
          lastSeenZone: { type: "string", enum: HubCore.ZONES, description: "Disaster zone where last seen." },
          firstInitial: { type: "string", minLength: 1, maxLength: 1, description: "Single first-name initial only." },
        },
      },
      execute: (args) => App.page.saveSearchProfile(args),
    };
  }

  static scanSheltersAction() {
    return {
      name: "run_blind_shelter_scan",
      description: "Run a zero-PII blind match across the four sovereign shelter nodes (or a subset of shelterIds) using only the current coarse descriptors. Returns signed 0-3 confidence tiers and matchTokens for Tier 2 or 3 hits without exposing any shelter roster.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          shelterIds: {
            type: "array",
            items: {
              type: "string",
              enum: HubCore.SHELTERS.map((s) => s.shelterId),
            },
            minItems: 1,
            maxItems: 4,
            description: "Optional list of specific shelter IDs to scan. Omit to scan all four shelters.",
          },
        },
      },
      execute: (args) => App.page.runBlindShelterScan(args),
    };
  }

  static issueCallbackAction() {
    return {
      name: "issue_reunification_callback",
      description: "Issue a signed 30-minute coordinator callback hold at a shelter that returned a Tier-2 or Tier-3 matchToken. In the same turn you call this, first call website_get_hub_state and pass its current version as expectedVersion. The browser asks the visitor to confirm before issuing the hold. Private guardian phone stays sealed in sly_data.",
      effect: "irreversible",
      slyData: {
        reads: ["guardian_phone"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["shelterId", "guardianLabel", "expectedVersion"],
        properties: {
          shelterId: {
            type: "string",
            enum: HubCore.SHELTERS.map((s) => s.shelterId),
            description: "Shelter ID that returned a Tier-2 or Tier-3 matchToken.",
          },
          guardianLabel: {
            type: "string",
            minLength: 2,
            maxLength: 60,
            description: "Guardian first name or short label for Desk verification.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Current state version from website_get_hub_state in this same turn.",
          },
        },
      },
      execute: (args) => App.page.issueCallbackToken(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
