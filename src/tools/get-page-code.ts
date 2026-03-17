import { z } from 'zod';
import { EMBEDDED_TEMPLATES } from '../content/embedded-templates.js';

export const GET_PAGE_CODE_NAME = 'get-page-code';

export const GET_PAGE_CODE_DESCRIPTION =
  'Get production-ready template code for specific pages. Returns deduplicated code for the requested pages and their components. Use this to drill down into specific pages after calling build-store, or to get code for missing pages.';

export const GET_PAGE_CODE_SCHEMA = {
  pages: z
    .array(
      z.enum([
        'home',
        'products',
        'product-detail',
        'cart',
        'checkout',
        'order-confirmation',
        'login',
        'register',
        'verify-email',
        'forgot-password',
        'reset-password',
        'oauth-callback',
        'account',
        'header',
        'setup',
      ])
    )
    .describe('Pages to get code for (e.g., ["checkout", "login", "account"])'),
};

/**
 * Page name → template files mapping.
 * Each page includes the page file AND its dependent components.
 */
const PAGE_TO_FILES: Record<string, Array<{ path: string; label: string }>> = {
  setup: [
    { path: 'src/lib/brainerce.ts.ejs', label: 'SDK Client' },
    { path: 'src/lib/auth.ts', label: 'Auth Helpers' },
    { path: 'src/lib/utils.ts', label: 'Utilities' },
    { path: 'src/providers/store-provider.tsx.ejs', label: 'Store Provider' },
    { path: 'src/app/layout.tsx.ejs', label: 'Root Layout' },
    { path: 'src/middleware.ts', label: 'Middleware' },
    { path: 'src/app/api/store/[...path]/route.ts', label: 'BFF Proxy' },
  ],
  home: [
    { path: 'src/app/page.tsx', label: 'Home Page' },
    { path: 'src/components/products/product-card.tsx', label: 'Product Card' },
    { path: 'src/components/products/product-grid.tsx', label: 'Product Grid' },
    { path: 'src/components/shared/price-display.tsx', label: 'Price Display' },
  ],
  products: [
    { path: 'src/app/products/page.tsx', label: 'Products Page' },
    { path: 'src/components/products/product-card.tsx', label: 'Product Card' },
    { path: 'src/components/products/product-grid.tsx', label: 'Product Grid' },
    { path: 'src/components/shared/price-display.tsx', label: 'Price Display' },
  ],
  'product-detail': [
    { path: 'src/app/products/[slug]/page.tsx', label: 'Product Detail Page' },
    { path: 'src/components/products/variant-selector.tsx', label: 'Variant Selector' },
    { path: 'src/components/products/stock-badge.tsx', label: 'Stock Badge' },
    { path: 'src/components/products/discount-badge.tsx', label: 'Discount Badge' },
    { path: 'src/components/shared/price-display.tsx', label: 'Price Display' },
  ],
  cart: [
    { path: 'src/app/cart/page.tsx', label: 'Cart Page' },
    { path: 'src/components/cart/cart-item.tsx', label: 'Cart Item' },
    { path: 'src/components/cart/cart-summary.tsx', label: 'Cart Summary' },
    { path: 'src/components/cart/coupon-input.tsx', label: 'Coupon Input' },
    { path: 'src/components/cart/cart-nudges.tsx', label: 'Cart Nudges' },
    { path: 'src/components/cart/reservation-countdown.tsx', label: 'Reservation Countdown' },
  ],
  checkout: [
    { path: 'src/app/checkout/page.tsx', label: 'Checkout Page' },
    { path: 'src/components/checkout/checkout-form.tsx', label: 'Checkout Form' },
    { path: 'src/components/checkout/shipping-step.tsx', label: 'Shipping Step' },
    { path: 'src/components/checkout/payment-step.tsx', label: 'Payment Step' },
    { path: 'src/components/checkout/tax-display.tsx', label: 'Tax Display' },
  ],
  'order-confirmation': [
    { path: 'src/app/order-confirmation/page.tsx', label: 'Order Confirmation Page' },
  ],
  login: [
    { path: 'src/app/login/page.tsx', label: 'Login Page' },
    { path: 'src/components/auth/login-form.tsx', label: 'Login Form' },
    { path: 'src/components/auth/oauth-buttons.tsx', label: 'OAuth Buttons' },
  ],
  register: [
    { path: 'src/app/register/page.tsx', label: 'Register Page' },
    { path: 'src/components/auth/register-form.tsx', label: 'Register Form' },
    { path: 'src/components/auth/oauth-buttons.tsx', label: 'OAuth Buttons' },
  ],
  'verify-email': [{ path: 'src/app/verify-email/page.tsx', label: 'Verify Email Page' }],
  'forgot-password': [{ path: 'src/app/forgot-password/page.tsx', label: 'Forgot Password Page' }],
  'reset-password': [
    { path: 'src/app/reset-password/page.tsx', label: 'Reset Password Page' },
    { path: 'src/app/api/auth/reset-callback/route.ts', label: 'Reset Callback API' },
    { path: 'src/app/api/auth/reset-password/route.ts', label: 'Reset Password API' },
  ],
  'oauth-callback': [
    { path: 'src/app/auth/callback/page.tsx', label: 'OAuth Callback Page' },
    { path: 'src/app/api/auth/oauth-callback/route.ts', label: 'OAuth Callback API' },
  ],
  account: [
    { path: 'src/app/account/page.tsx', label: 'Account Page' },
    { path: 'src/components/account/profile-section.tsx', label: 'Profile Section' },
    { path: 'src/components/account/order-history.tsx', label: 'Order History' },
  ],
  header: [
    { path: 'src/components/layout/header.tsx', label: 'Header' },
    { path: 'src/components/layout/footer.tsx', label: 'Footer' },
    { path: 'src/hooks/use-search.ts', label: 'Search Hook' },
  ],
};

export async function handleGetPageCode(args: { pages: string[] }) {
  const emitted = new Set<string>();
  const results: string[] = [];

  for (const page of args.pages) {
    const files = PAGE_TO_FILES[page];
    if (!files) {
      results.push(
        `# Unknown page: "${page}"\nAvailable: ${Object.keys(PAGE_TO_FILES).join(', ')}`
      );
      continue;
    }

    const pageResults: string[] = [];
    for (const file of files) {
      // Deduplicate — skip files already emitted from a previous page
      if (emitted.has(file.path)) continue;
      emitted.add(file.path);

      const content = EMBEDDED_TEMPLATES[file.path];
      if (!content) continue;

      const displayPath = file.path.replace(/\.ejs$/, '');
      pageResults.push(`// ── ${displayPath} (${file.label}) ──\n${content}`);
    }

    if (pageResults.length > 0) {
      results.push(`# ${page}\n\n${pageResults.join('\n\n')}`);
    }
  }

  if (results.length === 0) {
    return {
      content: [
        {
          type: 'text' as const,
          text: `No files found. Available pages: ${Object.keys(PAGE_TO_FILES).join(', ')}`,
        },
      ],
    };
  }

  return {
    content: [
      {
        type: 'text' as const,
        text: `# Page Code (${args.pages.join(', ')})\n\nProduction-ready template code. Use as-is — customize only the design/styling.\n\n${results.join('\n\n---\n\n')}`,
      },
    ],
  };
}
