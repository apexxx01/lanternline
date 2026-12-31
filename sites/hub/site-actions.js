// Registers LanternLine Hub actions with the Open Agentic Web runtime.
import { App } from "./script.js";
import { HubCore } from "./engine/hub-core.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.saveProfileAction());
    actions.register(SiteActions.scanSheltersAction());
    actions.register(SiteActions.verifyChallengeAction());
    actions.register(SiteActions.issueCallbackAction());
  }

  static readStateAction() {
    return {
      name: "get_hub_state",
      description: "Read the current LanternLine disaster scenario, four sovereign shelter nodes, coarse search draft, privacy vault seal status (never raw direct PII or family secret), current state version, and any confirmed ECDSA callback receipt. Call this before answering about shelters or scan results, and again in the same turn before issuing a reunification callback hold.",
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
      description: "Update the four coarse non-identifying descriptors (ageBand, clothingColor, language, lastSeenZone) and guardianLabel used for Stage 1 blind shelter filtering. Call only when the visitor asks to update search criteria. Direct PII (child_full_name, distinguishing_mark, guardian_phone, family_secret) stays sealed in local sly_data.",
      effect: "write",
      slyData: {
        writes: ["child_full_name", "distinguishing_mark", "guardian_phone", "family_secret"],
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
        },
      },
      execute: (args) => App.page.saveSearchProfile(args),
    };
  }

  static scanSheltersAction() {
    return {
      name: "run_blind_shelter_scan",
      description: "Run Stage 1 coarse blind filter across the four sovereign shelter nodes (or a subset of shelterIds) sending only the 4 coarse bucket fields (ageBand, clothingColor, language, lastSeenZone). Shelters with a candidate return CHALLENGE_REQUIRED with a salted nonce instead of confirming presence outright.",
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

  static verifyChallengeAction() {
    return {
      name: "verify_family_challenge",
      description: "Run Stage 2 Salted Family-Secret Challenge-Response for a shelter that returned CHALLENGE_REQUIRED. Reads the private family_secret strictly from browser sly_data and sends only SHA-256(nonce:secret) to prove family identity without leaking plaintext secrets. Unlocks a matchToken only on exact proof match.",
      effect: "read",
      slyData: {
        reads: ["family_secret"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["shelterId"],
        properties: {
          shelterId: {
            type: "string",
            enum: HubCore.SHELTERS.map((s) => s.shelterId),
            description: "Shelter ID that issued a pending CHALLENGE_REQUIRED nonce.",
          },
        },
      },
      execute: (args) => App.page.verifyFamilyChallenge(args.shelterId),
    };
  }

  static issueCallbackAction() {
    return {
      name: "issue_reunification_callback",
      description: "Stage 3: Issue a WebCrypto ECDSA P-256 (ES256) signed 30-minute coordinator callback hold at a shelter that passed Stage 2 VERIFIED_MATCH. In the same turn you call this, first call website_get_hub_state and pass its current version as expectedVersion. The browser asks the visitor to confirm before issuing the hold.",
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
            description: "Shelter ID that passed Stage 2 VERIFIED_MATCH.",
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
