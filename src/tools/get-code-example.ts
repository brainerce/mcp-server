import { z } from 'zod';
import { getTemplateCode } from '../content/code-examples.js';
import { getSectionByTopic } from '../content/sections.js';

export const GET_CODE_EXAMPLE_NAME = 'get-code-example';

export const GET_CODE_EXAMPLE_DESCRIPTION =
  'Get production-ready working code for a specific use case. Returns ACTUAL template files from a working Brainerce store — use as-is, only customize the design/styling. The SDK integration logic is already correct.';

export const GET_CODE_EXAMPLE_SCHEMA = {
  useCase: z
    .enum([
      'sdk-setup',
      'store-provider',
      'product-listing',
      'product-detail',
      'cart-page',
      'checkout-page',
      'order-confirmation',
      'login-page',
      'register-page',
      'verify-email',
      'forgot-password',
      'reset-password',
      'oauth-callback',
      'account-page',
      'header',
      'home-page',
      'layout',
      'stripe-payment',
      'grow-payment',
      'paypal-payment',
      'coupon-input',
      'reservation-countdown',
      'stock-badge',
      'discount-badge',
    ])
    .describe('The use case to get working code for. Returns complete, production-ready files.'),
};

export async function handleGetCodeExample(args: { useCase: string }) {
  const content = getTemplateCode(args.useCase);

  // All templates are embedded — this should always succeed
  if (!content.includes('Template files not found')) {
    return {
      content: [{ type: 'text' as const, text: content }],
    };
  }

  // Fallback to docs if a use case has no embedded templates
  const topic = TOPIC_MAP[args.useCase] || 'setup';
  const fallback = getSectionByTopic(topic);

  return {
    content: [{ type: 'text' as const, text: `# Documentation: ${args.useCase}\n\n${fallback}` }],
  };
}

const TOPIC_MAP: Record<string, string> = {
  'sdk-setup': 'setup',
  'store-provider': 'setup',
  'product-listing': 'products',
  'product-detail': 'products',
  'cart-page': 'cart',
  'checkout-page': 'checkout',
  'order-confirmation': 'order-confirmation',
  'login-page': 'auth',
  'register-page': 'auth',
  'verify-email': 'auth',
  'forgot-password': 'auth',
  'reset-password': 'auth',
  'oauth-callback': 'auth',
  'account-page': 'auth',
  header: 'products',
  'home-page': 'products',
  layout: 'setup',
  'stripe-payment': 'payment',
  'grow-payment': 'payment',
  'paypal-payment': 'payment',
  'coupon-input': 'cart',
  'reservation-countdown': 'inventory',
  'stock-badge': 'inventory',
  'discount-badge': 'discounts',
};
