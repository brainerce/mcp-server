import { z } from 'zod';
import { getTypesByDomain } from '../content/types-content.js';

export const GET_TYPE_DEFINITIONS_NAME = 'get-type-definitions';

export const GET_TYPE_DEFINITIONS_DESCRIPTION =
  'Get TypeScript type definitions from the Brainerce SDK, segmented by domain. Use this when you need to understand the exact shape of objects like Product, Cart, Checkout, Order, etc.';

export const GET_TYPE_DEFINITIONS_SCHEMA = {
  domain: z
    .enum([
      'products',
      'cart',
      'checkout',
      'orders',
      'customers',
      'payments',
      'helpers',
      'inquiries',
      'reviews',
      'modifier-groups',
      'content',
      'regions',
      'loyalty',
      'all',
    ])
    .describe(
      'The domain of types to retrieve. Use "helpers" for helper function signatures and common types like StoreInfo, PaginatedResponse. Use "content" for FAQ / Footer / Header / Announcement / RichText / Page. Use "regions" for Region / TaxClass admin types.'
    ),
};

export async function handleGetTypeDefinitions(args: { domain: string }) {
  const content = getTypesByDomain(args.domain);
  return {
    content: [{ type: 'text' as const, text: content }],
  };
}
