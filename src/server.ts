import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

// Tools
import {
  GET_SDK_DOCS_NAME,
  GET_SDK_DOCS_DESCRIPTION,
  GET_SDK_DOCS_SCHEMA,
  handleGetSdkDocs,
} from './tools/get-sdk-docs.js';
import {
  GET_TYPE_DEFINITIONS_NAME,
  GET_TYPE_DEFINITIONS_DESCRIPTION,
  GET_TYPE_DEFINITIONS_SCHEMA,
  handleGetTypeDefinitions,
} from './tools/get-type-definitions.js';
import {
  GET_CODE_EXAMPLE_NAME,
  GET_CODE_EXAMPLE_DESCRIPTION,
  GET_CODE_EXAMPLE_SCHEMA,
  handleGetCodeExample,
} from './tools/get-code-example.js';
import {
  GET_STORE_INFO_NAME,
  GET_STORE_INFO_DESCRIPTION,
  GET_STORE_INFO_SCHEMA,
  handleGetStoreInfo,
} from './tools/get-store-info.js';
import {
  GET_STORE_CAPABILITIES_NAME,
  GET_STORE_CAPABILITIES_DESCRIPTION,
  GET_STORE_CAPABILITIES_SCHEMA,
  handleGetStoreCapabilities,
} from './tools/get-store-capabilities.js';
import {
  GET_INTEGRATION_GUIDE_NAME,
  GET_INTEGRATION_GUIDE_DESCRIPTION,
  GET_INTEGRATION_GUIDE_SCHEMA,
  handleGetIntegrationGuide,
} from './tools/get-integration-guide.js';
import {
  GET_CRITICAL_RULES_NAME,
  GET_CRITICAL_RULES_DESCRIPTION,
  GET_CRITICAL_RULES_SCHEMA,
  handleGetCriticalRules,
} from './tools/get-critical-rules.js';
import {
  GET_BUSINESS_FLOWS_NAME,
  GET_BUSINESS_FLOWS_DESCRIPTION,
  GET_BUSINESS_FLOWS_SCHEMA,
  handleGetBusinessFlows,
} from './tools/get-business-flows.js';
import {
  GET_REQUIRED_FEATURES_NAME,
  GET_REQUIRED_FEATURES_DESCRIPTION,
  GET_REQUIRED_FEATURES_SCHEMA,
  handleGetRequiredFeatures,
} from './tools/get-required-features.js';

// Resources
import {
  SDK_TYPES_URI,
  SDK_TYPES_NAME,
  SDK_TYPES_DESCRIPTION,
  handleSdkTypes,
} from './resources/sdk-types.js';
// Prompts
import {
  CREATE_STORE_NAME,
  CREATE_STORE_DESCRIPTION,
  CREATE_STORE_SCHEMA,
  handleCreateStore,
} from './prompts/create-store.js';
import {
  ADD_FEATURE_NAME,
  ADD_FEATURE_DESCRIPTION,
  ADD_FEATURE_SCHEMA,
  handleAddFeature,
} from './prompts/add-feature.js';

/**
 * Server-level instructions injected into every conformant MCP client's system
 * prompt on `initialize`. This is how framework-agnostic guidance reaches
 * constrained clients (Lovable, Bolt, v0) without client-side changes.
 */
const BRAINERCE_SERVER_INSTRUCTIONS = `You are building a Brainerce-powered e-commerce experience. This server provides DOMAIN KNOWLEDGE about the Brainerce SDK, data types, business flows, critical rules, and the specific store's capabilities. It does NOT provide or require any specific framework — use Next.js, Remix, Vite + React, Vue, Svelte, Astro, SolidStart, or whatever fits the user's existing project.

Your job: use the Brainerce SDK correctly, follow the non-negotiable business flows, respect the critical rules, and cover every required feature. How you lay that out in pages, routes, components, and files is your call.

## Knowledge tools — call these as needed

- \`get-store-capabilities\` — what features are configured for THIS store (payment providers, OAuth providers, discounts, shipping, i18n). Call this FIRST; it tells you which conditional features to build.
- \`get-required-features\` — functional coverage checklist. Every feature here must be reachable in the finished experience. Features marked mandatory must exist even when currently disabled in the store — they auto-hide and store owners enable them later.
- \`get-critical-rules\` — do's and don'ts that cause production incidents if violated. Read this before writing SDK code.
- \`get-business-flows\` — the non-negotiable sequences. Checkout, auth, password reset, order confirmation, OAuth, cart persistence, inventory reservation. These must happen in the specified order regardless of framework.
- \`get-sdk-docs\` — SDK method reference by topic.
- \`get-type-definitions\` — TypeScript types.
- \`get-store-info\` — live store metadata (name, currency, language).
- \`get-integration-guide\` — integration walkthrough.
- \`get-code-example\` — runnable snippets for specific operations.

## Mandatory features (never skip)

Even when the store currently has email verification, OAuth, discounts, or coupons disabled, you MUST build the corresponding UI. These features auto-hide when not configured — there is zero visual impact — and store owners enable them later. A store missing them is broken the moment a setting flips.

Capabilities that MUST exist in every store:
- Browse / filter / search products; product detail with variants
- Cart with item management, coupon input, and reservation countdown
- Full checkout: address → shipping selection → payment → confirmation
- Order confirmation with handlePaymentSuccess + waitForOrder
- Register + email verification (6-digit code)
- Login with email/password AND OAuth button area
- Forgot password + reset password (token from URL)
- OAuth callback handling (token from URL params, via BFF)
- Account area: profile + order history
- Global header with cart count and search

## Recommended build order

1. Call \`get-store-capabilities\` with the user's connectionId.
2. Call \`get-critical-rules\`.
3. Call \`get-required-features\` with the connectionId.
4. Call \`get-business-flows\` with \`'all'\` (or individual flows as needed).
5. Call \`get-sdk-docs\` for topics relevant to what you're about to build.
6. Build. Use your own framework, file structure, and design system.
7. Before claiming "done", re-read \`get-required-features\` and confirm every mandatory feature is reachable in your build.

Do NOT invent SDK methods. Do NOT hardcode currency, locale, or store ID. Do NOT store auth tokens in the browser without a BFF proxy. Do NOT skip \`waitForOrder\` on the confirmation page. Do NOT batch partial requests that break reservation guarantees.

This server has NO tool that returns a Next.js (or any other) boilerplate. If you want opinionated scaffolding, run the \`create-brainerce-store\` CLI separately. This server exists to give you the information to build correctly in your own framework.`;

/**
 * Create and configure a Brainerce MCP server with all tools, resources, and prompts.
 */
export function createServer(): McpServer {
  const server = new McpServer(
    {
      name: 'brainerce',
      version: '3.0.0',
    },
    {
      instructions: BRAINERCE_SERVER_INSTRUCTIONS,
    }
  );

  // ── Tools ─────────────────────────────────────────────────────────────

  server.tool(GET_SDK_DOCS_NAME, GET_SDK_DOCS_DESCRIPTION, GET_SDK_DOCS_SCHEMA, handleGetSdkDocs);

  server.tool(
    GET_TYPE_DEFINITIONS_NAME,
    GET_TYPE_DEFINITIONS_DESCRIPTION,
    GET_TYPE_DEFINITIONS_SCHEMA,
    handleGetTypeDefinitions
  );

  server.tool(
    GET_CODE_EXAMPLE_NAME,
    GET_CODE_EXAMPLE_DESCRIPTION,
    GET_CODE_EXAMPLE_SCHEMA,
    handleGetCodeExample
  );

  server.tool(
    GET_STORE_INFO_NAME,
    GET_STORE_INFO_DESCRIPTION,
    GET_STORE_INFO_SCHEMA,
    handleGetStoreInfo
  );

  server.tool(
    GET_STORE_CAPABILITIES_NAME,
    GET_STORE_CAPABILITIES_DESCRIPTION,
    GET_STORE_CAPABILITIES_SCHEMA,
    handleGetStoreCapabilities
  );

  server.tool(
    GET_INTEGRATION_GUIDE_NAME,
    GET_INTEGRATION_GUIDE_DESCRIPTION,
    GET_INTEGRATION_GUIDE_SCHEMA,
    handleGetIntegrationGuide
  );

  server.tool(
    GET_CRITICAL_RULES_NAME,
    GET_CRITICAL_RULES_DESCRIPTION,
    GET_CRITICAL_RULES_SCHEMA,
    handleGetCriticalRules
  );

  server.tool(
    GET_BUSINESS_FLOWS_NAME,
    GET_BUSINESS_FLOWS_DESCRIPTION,
    GET_BUSINESS_FLOWS_SCHEMA,
    handleGetBusinessFlows
  );

  server.tool(
    GET_REQUIRED_FEATURES_NAME,
    GET_REQUIRED_FEATURES_DESCRIPTION,
    GET_REQUIRED_FEATURES_SCHEMA,
    handleGetRequiredFeatures
  );

  // ── Resources ─────────────────────────────────────────────────────────

  server.resource(
    SDK_TYPES_NAME,
    SDK_TYPES_URI,
    { description: SDK_TYPES_DESCRIPTION, mimeType: 'text/plain' },
    handleSdkTypes
  );

  // ── Prompts ───────────────────────────────────────────────────────────

  server.prompt(
    CREATE_STORE_NAME,
    CREATE_STORE_DESCRIPTION,
    CREATE_STORE_SCHEMA,
    handleCreateStore
  );

  server.prompt(ADD_FEATURE_NAME, ADD_FEATURE_DESCRIPTION, ADD_FEATURE_SCHEMA, handleAddFeature);

  return server;
}
