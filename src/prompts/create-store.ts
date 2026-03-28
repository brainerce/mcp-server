import { z } from 'zod';

export const CREATE_STORE_NAME = 'create-store';

export const CREATE_STORE_DESCRIPTION =
  'Generate a personalized prompt for building a complete Brainerce e-commerce store. Instructs the AI to call build-store for all templates and validate-store when done.';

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
    .describe('Design style (e.g., "minimalist", "luxury", "playful", "dark mode")'),
};

export function handleCreateStore(args: {
  connectionId: string;
  storeName: string;
  storeType: string;
  currency?: string;
  storeStyle?: string;
}) {
  const styleDesc = args.storeStyle ? ` with a ${args.storeStyle} design style` : '';

  const prompt = `# Build a Brainerce E-Commerce Store

## Task
Build a complete **${args.storeType}** called **${args.storeName}**${styleDesc}.
Connection ID: \`${args.connectionId}\` | Currency: ${args.currency || 'USD'}

## Step 1: Get Everything You Need (ONE call)
Call the \`build-store\` tool with:
- connectionId: "${args.connectionId}"
- storeName: "${args.storeName}"
- storeType: "${args.storeType}"
- currency: "${args.currency || 'USD'}"${args.storeStyle ? `\n- storeStyle: "${args.storeStyle}"` : ''}

This returns ALL the code templates, critical rules, type reference, and component code you need.

## Step 2: Build ALL 13 Pages + Header
Using the templates from build-store, create every page listed. Customize the design and styling to match the store type, but keep the SDK integration logic exactly as shown.

DO NOT STOP until all 13 pages + header are implemented:
1. \`/\` — Home
2. \`/products\` — Product listing
3. \`/products/[slug]\` — Product detail
4. \`/cart\` — Cart
5. \`/checkout\` — Checkout
6. \`/order-confirmation\` — Order confirmation
7. \`/login\` — Login
8. \`/register\` — Register
9. \`/verify-email\` — Email verification
10. \`/forgot-password\` — Forgot password
11. \`/reset-password\` — Reset password
12. \`/auth/callback\` — OAuth callback
13. \`/account\` — Account dashboard
14. Header component with cart count + search

## Multi-Language
If the store has multi-language enabled (check build-store output), implement:
- Locale-prefixed routes: /[locale]/products instead of /products
- Call client.setLocale(locale) based on URL prefix
- Language switcher in header
- dir="rtl" on <html> for RTL locales (he, ar)

## Step 3: Validate
After building all pages, call \`validate-store\` with the list of files you created to verify nothing is missing.

**Start now — call \`build-store\` to get all the templates.**`;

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
