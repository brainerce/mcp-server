import { z } from 'zod';
import { getSectionByTopic } from '../content/sections.js';

export const GET_SDK_DOCS_NAME = 'get-sdk-docs';

export const GET_SDK_DOCS_DESCRIPTION =
  'Get Brainerce SDK documentation for a specific topic. Returns setup instructions, API usage, code examples, and best practices. Start with "setup" or "critical-rules", then request specific topics as needed.';

export const GET_SDK_DOCS_SCHEMA = {
  topic: z
    .enum([
      'setup',
      'products',
      'cart',
      'checkout',
      'checkout-custom-fields',
      'payment',
      'auth',
      'order-confirmation',
      'inventory',
      'discounts',
      'recommendations',
      'product-customization-fields',
      'tax',
      'critical-rules',
      'type-reference',
      'i18n',
      'admin',
      'inquiries',
      'all',
    ])
    .describe('The SDK documentation topic to retrieve'),
  connectionId: z
    .string()
    .optional()
    .describe('Vibe-coded connection ID (starts with vc_). Used to personalize setup code.'),
  currency: z
    .string()
    .optional()
    .describe('Store currency code (e.g., USD, ILS, EUR). Used in price formatting examples.'),
};

export async function handleGetSdkDocs(args: {
  topic: string;
  connectionId?: string;
  currency?: string;
}) {
  const content = getSectionByTopic(args.topic, args.connectionId, args.currency);
  return {
    content: [{ type: 'text' as const, text: content }],
  };
}
