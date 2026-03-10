/**
 * Production-ready code examples from the Brainerce store template.
 * All template file contents are embedded at build time — no runtime fs reads.
 */

import { EMBEDDED_TEMPLATES } from './embedded-templates.js';

function formatFile(path: string, content: string): string {
  return `// ── ${path} ──\n${content}`;
}

function getMultipleFiles(files: Array<{ path: string; label?: string }>): string {
  const results: string[] = [];

  for (const file of files) {
    const content = EMBEDDED_TEMPLATES[file.path];
    if (content) {
      results.push(formatFile(file.path, content));
    }
  }

  if (results.length === 0) {
    return 'Template files not found for this use case.';
  }

  return results.join('\n\n');
}

/**
 * Use case → template file groups.
 * Each use case returns ALL files needed for that feature.
 */
export const USE_CASE_FILES: Record<string, Array<{ path: string; label?: string }>> = {
  'sdk-setup': [
    { path: 'src/lib/brainerce.ts.ejs', label: 'SDK Client (lib/brainerce.ts)' },
    { path: 'src/lib/utils.ts', label: 'Utilities (lib/utils.ts)' },
  ],
  'store-provider': [
    {
      path: 'src/providers/store-provider.tsx.ejs',
      label: 'Store Provider (providers/store-provider.tsx)',
    },
  ],
  'product-listing': [
    { path: 'src/app/products/page.tsx', label: 'Products Page' },
    { path: 'src/components/products/product-card.tsx', label: 'Product Card Component' },
    { path: 'src/components/products/product-grid.tsx', label: 'Product Grid Component' },
    { path: 'src/components/shared/price-display.tsx', label: 'Price Display Component' },
  ],
  'product-detail': [
    { path: 'src/app/products/[slug]/page.tsx', label: 'Product Detail Page' },
    { path: 'src/components/products/variant-selector.tsx', label: 'Variant Selector' },
    { path: 'src/components/products/stock-badge.tsx', label: 'Stock Badge' },
    { path: 'src/components/products/discount-badge.tsx', label: 'Discount Badge' },
    { path: 'src/components/shared/price-display.tsx', label: 'Price Display' },
  ],
  'cart-page': [
    { path: 'src/app/cart/page.tsx', label: 'Cart Page' },
    { path: 'src/components/cart/cart-item.tsx', label: 'Cart Item Component' },
    { path: 'src/components/cart/cart-summary.tsx', label: 'Cart Summary Component' },
    { path: 'src/components/cart/coupon-input.tsx', label: 'Coupon Input Component' },
    { path: 'src/components/cart/cart-nudges.tsx', label: 'Cart Nudges Component' },
    { path: 'src/components/cart/reservation-countdown.tsx', label: 'Reservation Countdown' },
  ],
  'checkout-page': [
    { path: 'src/app/checkout/page.tsx', label: 'Checkout Page' },
    { path: 'src/components/checkout/checkout-form.tsx', label: 'Checkout Form (Address)' },
    { path: 'src/components/checkout/shipping-step.tsx', label: 'Shipping Step' },
    { path: 'src/components/checkout/payment-step.tsx', label: 'Payment Step' },
    { path: 'src/components/checkout/tax-display.tsx', label: 'Tax Display' },
  ],
  'order-confirmation': [
    { path: 'src/app/order-confirmation/page.tsx', label: 'Order Confirmation Page' },
  ],
  'login-page': [
    { path: 'src/app/login/page.tsx', label: 'Login Page' },
    { path: 'src/components/auth/login-form.tsx', label: 'Login Form Component' },
    { path: 'src/components/auth/oauth-buttons.tsx', label: 'OAuth Buttons Component' },
  ],
  'register-page': [
    { path: 'src/app/register/page.tsx', label: 'Register Page' },
    { path: 'src/components/auth/register-form.tsx', label: 'Register Form Component' },
    { path: 'src/components/auth/oauth-buttons.tsx', label: 'OAuth Buttons Component' },
  ],
  'verify-email': [{ path: 'src/app/verify-email/page.tsx', label: 'Verify Email Page' }],
  'forgot-password': [{ path: 'src/app/forgot-password/page.tsx', label: 'Forgot Password Page' }],
  'reset-password': [
    { path: 'src/app/reset-password/page.tsx', label: 'Reset Password Page' },
    { path: 'src/app/api/auth/reset-callback/route.ts', label: 'Reset Callback API Route' },
    { path: 'src/app/api/auth/reset-password/route.ts', label: 'Reset Password API Route' },
  ],
  'oauth-callback': [{ path: 'src/app/auth/callback/page.tsx', label: 'OAuth Callback Page' }],
  'account-page': [
    { path: 'src/app/account/page.tsx', label: 'Account Page' },
    { path: 'src/components/account/profile-section.tsx', label: 'Profile Section' },
    { path: 'src/components/account/order-history.tsx', label: 'Order History' },
  ],
  header: [
    { path: 'src/components/layout/header.tsx', label: 'Header Component' },
    { path: 'src/hooks/use-search.ts', label: 'Search Hook' },
    { path: 'src/components/layout/footer.tsx', label: 'Footer Component' },
  ],
  'home-page': [{ path: 'src/app/page.tsx', label: 'Home Page' }],
  layout: [
    { path: 'src/app/layout.tsx.ejs', label: 'Root Layout' },
    { path: 'src/providers/store-provider.tsx.ejs', label: 'Store Provider' },
  ],
  'stripe-payment': [
    {
      path: 'src/components/checkout/payment-step.tsx',
      label: 'Payment Step (handles Stripe/Grow/PayPal)',
    },
  ],
  'grow-payment': [
    {
      path: 'src/components/checkout/payment-step.tsx',
      label: 'Payment Step (handles Stripe/Grow/PayPal)',
    },
  ],
  'paypal-payment': [
    {
      path: 'src/components/checkout/payment-step.tsx',
      label: 'Payment Step (handles Stripe/Grow/PayPal)',
    },
  ],
  'coupon-input': [
    { path: 'src/components/cart/coupon-input.tsx', label: 'Coupon Input Component' },
  ],
  'reservation-countdown': [
    { path: 'src/components/cart/reservation-countdown.tsx', label: 'Reservation Countdown' },
  ],
  'stock-badge': [
    { path: 'src/components/products/stock-badge.tsx', label: 'Stock Badge Component' },
  ],
  'discount-badge': [
    { path: 'src/components/products/discount-badge.tsx', label: 'Discount Badge Component' },
  ],
};

/**
 * Get working template code for a use case.
 * Returns actual production-ready files embedded at build time.
 */
export function getTemplateCode(useCase: string): string {
  const files = USE_CASE_FILES[useCase];
  if (!files) {
    return `Unknown use case: "${useCase}". Available: ${Object.keys(USE_CASE_FILES).join(', ')}`;
  }

  const preamble = `# Working Code: ${useCase}\n\nThese are production-ready files from the Brainerce store template.\n**Use this code as-is** — only customize the design/styling. The SDK integration logic is correct.\n\n`;

  return preamble + getMultipleFiles(files);
}

/**
 * Get ALL template files at once (for "give me everything" requests).
 */
export function getAllTemplateFiles(): string {
  const allFiles = new Map<string, { path: string }>();

  // Deduplicate across use cases
  for (const files of Object.values(USE_CASE_FILES)) {
    for (const file of files) {
      allFiles.set(file.path, file);
    }
  }

  const sorted = Array.from(allFiles.values()).sort((a, b) => a.path.localeCompare(b.path));

  return (
    '# Complete Brainerce Store Template\n\nAll template files for a production-ready Next.js e-commerce store.\n\n' +
    getMultipleFiles(sorted)
  );
}
