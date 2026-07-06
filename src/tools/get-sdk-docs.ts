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
      'loyalty',
      'recommendations',
      'reviews',
      'product-customization-fields',
      'tax',
      'critical-rules',
      'type-reference',
      'i18n',
      'admin',
      'inquiries',
      'content',
      'storefront-bot',
      'analytics',
      'all',
    ])
    .describe('The SDK documentation topic to retrieve'),
  salesChannelId: z
    .string()
    .optional()
    .describe('Sales channel ID (starts with vc_). Used to personalize setup code.'),
  /** @deprecated alias of salesChannelId */
  connectionId: z
    .string()
    .optional()
    .describe('Deprecated alias of salesChannelId — kept for backwards compat'),
  currency: z
    .string()
    .optional()
    .describe('Store currency code (e.g., USD, ILS, EUR). Used in price formatting examples.'),
};

export async function handleGetSdkDocs(args: {
  topic: string;
  salesChannelId?: string;
  connectionId?: string;
  currency?: string;
}) {
  const id = args.salesChannelId ?? args.connectionId;
  if (!args.salesChannelId && args.connectionId) {
    console.warn('get-sdk-docs: `connectionId` is deprecated — use `salesChannelId` instead');
  }
  const content = getSectionByTopic(args.topic, id, args.currency);
  return {
    content: [{ type: 'text' as const, text: content }],
  };
}
