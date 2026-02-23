import { z } from 'zod';
import { buildFullStorePrompt } from '../content/sections.js';

export const CREATE_STORE_NAME = 'create-store';

export const CREATE_STORE_DESCRIPTION =
  'Generate a personalized prompt for building a complete Brainerce e-commerce store. Returns all SDK docs, code examples, and the required pages checklist customized with the store details.';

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
  const prompt = buildFullStorePrompt({
    connectionId: args.connectionId,
    storeName: args.storeName,
    storeType: args.storeType,
    currency: args.currency || 'USD',
    storeStyle: args.storeStyle,
  });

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
