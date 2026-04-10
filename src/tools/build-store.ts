import { z } from 'zod';
import { buildStoreBundle } from '../content/compressed-bundle.js';
import { resolveStoreCapabilities } from '../utils/fetch-store-capabilities.js';
import { getCandidateApiUrls } from '../utils/fetch-store-info.js';

export const BUILD_STORE_NAME = 'build-store';

export const BUILD_STORE_DESCRIPTION =
  'Get EVERYTHING needed to build a complete Brainerce store in one call. Returns: critical rules, type reference, ALL page templates (13 pages + header), all components, API routes, and a verification checklist. This is the primary tool — call this first, then build all pages.';

export const BUILD_STORE_SCHEMA = {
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

export async function handleBuildStore(args: {
  connectionId: string;
  storeName: string;
  storeType: string;
  currency?: string;
  storeStyle?: string;
}) {
  // Fetch live capabilities across known environments. Graceful fallback if
  // the connection isn't found or the API is unreachable.
  let capabilities = null;
  try {
    const resolved = await resolveStoreCapabilities(args.connectionId, getCandidateApiUrls());
    capabilities = resolved.capabilities;
  } catch {
    // Connection not found in any env — continue without capabilities
  }

  const bundle = buildStoreBundle({
    connectionId: args.connectionId,
    storeName: args.storeName,
    storeType: args.storeType,
    currency: args.currency || capabilities?.store.currency || 'USD',
    storeStyle: args.storeStyle,
    capabilities,
  });

  return {
    content: [{ type: 'text' as const, text: bundle }],
  };
}
