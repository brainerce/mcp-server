import { z } from 'zod';

export const CREATE_STORE_NAME = 'create-store';

export const CREATE_STORE_DESCRIPTION =
  'Generate a framework-agnostic brief for building a Brainerce-powered store. Instructs the AI to call knowledge tools (capabilities, rules, flows, features) and build in whatever framework fits — the server does not provide boilerplate.';

export const CREATE_STORE_SCHEMA = {
  connectionId: z.string().describe('Vibe-coded connection ID (starts with vc_)'),
  storeName: z.string().describe('Name of the store (e.g., "Urban Threads")'),
  storeType: z
    .string()
    .describe('Type of store (e.g., "Clothing store", "Electronics shop", "Bakery")'),
  currency: z
    .string()
    .optional()
    .default('USD')
    .describe('Store currency code (e.g., USD, ILS, EUR)'),
  storeStyle: z
    .string()
    .optional()
    .describe('Design style hint (e.g., "minimalist", "luxury", "playful", "dark mode")'),
};

export function handleCreateStore(args: {
  connectionId: string;
  storeName: string;
  storeType: string;
  currency?: string;
  storeStyle?: string;
}) {
  const styleHint = args.storeStyle
    ? `"${args.storeStyle}"`
    : '(use your best judgment for the store type)';

  const prompt = `# Build a Brainerce-powered ${args.storeType}: ${args.storeName}

You are building an e-commerce experience in whatever framework fits this project. The brainerce MCP server gives you the domain knowledge you need — SDK reference, data types, business flows, critical rules, and the live store's capabilities. It does NOT give you framework code, and does NOT require a specific file layout.

Connection ID: \`${args.connectionId}\`
Currency: ${args.currency || 'USD'}
Style hint: ${styleHint}

## Step 1 — Learn the store
Call \`get-store-capabilities\` with connectionId \`${args.connectionId}\`. This tells you what payment providers, OAuth providers, discount rules, and i18n settings are live. You'll build conditional features based on what comes back.

## Step 2 — Absorb the rules and flows
Call \`get-critical-rules\` (read all topics) and \`get-business-flows\` with \`'all'\`. These are the non-negotiable invariants for any Brainerce store in any framework — violating them causes production incidents.

## Step 3 — Get the feature checklist
Call \`get-required-features\` with connectionId \`${args.connectionId}\`. Every feature marked mandatory must be reachable in the finished experience, even if its underlying capability is currently disabled in the store (features auto-hide when not configured; store owners can enable them later).

## Step 4 — Build
Build the experience in your framework of choice. Call \`get-sdk-docs\` for topic-level references as you implement each flow. Use \`get-code-example\` for runnable snippets when you hit specifics (variant selector logic, checkout step state machine, reservation countdown, etc.). Use \`get-type-definitions\` when you need the exact TypeScript shapes.

Customize the design and copy to match **${args.storeType}**${args.storeStyle ? ` with a ${args.storeStyle} aesthetic` : ''}. Do not customize the SDK calls, business flows, or auth sequences — those are load-bearing.

## Step 5 — Self-verify
Before reporting done, re-read the feature checklist from Step 3 and confirm every mandatory item is reachable in your build. If anything is missing, go build it.

Do not assume a page structure. Do not assume Next.js or any other framework. Use what fits the project you're in. Start with Step 1.`;

  return {
    messages: [
      {
        role: 'user' as const,
        content: {
          type: 'text' as const,
          text: prompt,
        },
      },
    ],
  };
}
