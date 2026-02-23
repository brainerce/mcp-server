import { z } from 'zod';
import { getSectionByTopic } from '../content/sections.js';
import { getTypesByDomain } from '../content/types-content.js';

export const ADD_FEATURE_NAME = 'add-feature';

export const ADD_FEATURE_DESCRIPTION =
  'Generate a focused prompt for adding a specific feature to an existing Brainerce store. Returns targeted SDK docs, types, and code examples for just that feature.';

export const ADD_FEATURE_SCHEMA = {
  feature: z
    .enum([
      'products',
      'cart',
      'checkout',
      'payment',
      'auth',
      'order-confirmation',
      'inventory',
      'discounts',
      'recommendations',
      'search',
      'tax',
    ])
    .describe('The feature to add'),
  connectionId: z.string().optional().describe('Vibe-coded connection ID (starts with vc_)'),
  currency: z.string().optional().default('USD').describe('Store currency code'),
};

const FEATURE_TO_TOPICS: Record<string, { topics: string[]; domains: string[] }> = {
  products: { topics: ['products'], domains: ['products'] },
  cart: { topics: ['cart'], domains: ['cart'] },
  checkout: { topics: ['checkout', 'payment'], domains: ['checkout', 'payments'] },
  payment: { topics: ['payment', 'checkout'], domains: ['payments', 'checkout'] },
  auth: { topics: ['auth'], domains: ['customers'] },
  'order-confirmation': { topics: ['order-confirmation'], domains: ['payments', 'orders'] },
  inventory: { topics: ['inventory'], domains: ['products'] },
  discounts: { topics: ['discounts'], domains: ['cart'] },
  recommendations: { topics: ['recommendations'], domains: ['products'] },
  search: { topics: ['products'], domains: ['products'] },
  tax: { topics: ['tax'], domains: ['checkout'] },
};

export function handleAddFeature(args: {
  feature: string;
  connectionId?: string;
  currency?: string;
}) {
  const mapping = FEATURE_TO_TOPICS[args.feature];
  if (!mapping) {
    return {
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: `Unknown feature: "${args.feature}". Available: ${Object.keys(FEATURE_TO_TOPICS).join(', ')}`,
          },
        },
      ],
    };
  }

  const docs = mapping.topics
    .map((topic) => getSectionByTopic(topic, args.connectionId, args.currency))
    .join('\n\n---\n\n');

  const types = mapping.domains.map((domain) => getTypesByDomain(domain)).join('\n\n');

  const prompt = `# Add Feature: ${args.feature}

## SDK Documentation

${docs}

## TypeScript Types

\`\`\`typescript
${types}
\`\`\`

## Critical Rules

- All prices are STRINGS — always parseFloat() before math
- CartItem/CheckoutLineItem = NESTED (item.product.name)
- OrderItem = FLAT (item.name)
- Always handle loading, error, and success states
- Use SDK helpers: formatPrice, getCartTotals, getProductPriceInfo, etc.
- Import types from 'brainerce': \`import type { ... } from 'brainerce'\``;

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
