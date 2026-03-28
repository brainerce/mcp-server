/**
 * Compressed store bundle — all templates deduplicated and grouped
 * for the `build-store` tool. Returns everything an AI needs to build
 * a complete Brainerce store in a single response.
 */

import { EMBEDDED_TEMPLATES } from './embedded-templates.js';
import { getCriticalRulesSection, getTypeQuickReference } from './sections.js';
import type { StoreCapabilities } from '../utils/fetch-store-capabilities.js';

// ── Logical grouping of template files ────────────────────────────────────

const SETUP_FILES = [
  'src/lib/brainerce.ts.ejs',
  'src/lib/auth.ts',
  'src/lib/utils.ts',
  'src/providers/store-provider.tsx.ejs',
  'src/app/layout.tsx.ejs',
  'src/middleware.ts',
];

const PAGE_FILES: Array<{ path: string; route: string; label: string }> = [
  { path: 'src/app/page.tsx', route: '/', label: 'Home' },
  { path: 'src/app/products/page.tsx', route: '/products', label: 'Product Listing' },
  { path: 'src/app/products/[slug]/page.tsx', route: '/products/[slug]', label: 'Product Detail' },
  { path: 'src/app/cart/page.tsx', route: '/cart', label: 'Cart' },
  { path: 'src/app/checkout/page.tsx', route: '/checkout', label: 'Checkout' },
  {
    path: 'src/app/order-confirmation/page.tsx',
    route: '/order-confirmation',
    label: 'Order Confirmation',
  },
  { path: 'src/app/login/page.tsx', route: '/login', label: 'Login' },
  { path: 'src/app/register/page.tsx', route: '/register', label: 'Register' },
  { path: 'src/app/verify-email/page.tsx', route: '/verify-email', label: 'Verify Email' },
  { path: 'src/app/forgot-password/page.tsx', route: '/forgot-password', label: 'Forgot Password' },
  { path: 'src/app/reset-password/page.tsx', route: '/reset-password', label: 'Reset Password' },
  { path: 'src/app/auth/callback/page.tsx', route: '/auth/callback', label: 'OAuth Callback' },
  { path: 'src/app/account/page.tsx', route: '/account', label: 'Account' },
];

const COMPONENT_FILES: Array<{ path: string; label: string }> = [
  { path: 'src/components/layout/header.tsx', label: 'Header' },
  { path: 'src/components/layout/footer.tsx', label: 'Footer' },
  { path: 'src/components/products/product-card.tsx', label: 'Product Card' },
  { path: 'src/components/products/product-grid.tsx', label: 'Product Grid' },
  { path: 'src/components/products/variant-selector.tsx', label: 'Variant Selector' },
  { path: 'src/components/products/stock-badge.tsx', label: 'Stock Badge' },
  { path: 'src/components/products/discount-badge.tsx', label: 'Discount Badge' },
  { path: 'src/components/cart/cart-item.tsx', label: 'Cart Item' },
  { path: 'src/components/cart/cart-summary.tsx', label: 'Cart Summary' },
  { path: 'src/components/cart/coupon-input.tsx', label: 'Coupon Input' },
  { path: 'src/components/cart/cart-nudges.tsx', label: 'Cart Nudges' },
  { path: 'src/components/cart/reservation-countdown.tsx', label: 'Reservation Countdown' },
  { path: 'src/components/checkout/checkout-form.tsx', label: 'Checkout Form' },
  { path: 'src/components/checkout/shipping-step.tsx', label: 'Shipping Step' },
  { path: 'src/components/checkout/payment-step.tsx', label: 'Payment Step' },
  { path: 'src/components/checkout/tax-display.tsx', label: 'Tax Display' },
  { path: 'src/components/auth/login-form.tsx', label: 'Login Form' },
  { path: 'src/components/auth/register-form.tsx', label: 'Register Form' },
  { path: 'src/components/auth/oauth-buttons.tsx', label: 'OAuth Buttons' },
  { path: 'src/components/account/profile-section.tsx', label: 'Profile Section' },
  { path: 'src/components/account/order-history.tsx', label: 'Order History' },
  { path: 'src/components/shared/price-display.tsx', label: 'Price Display' },
  { path: 'src/components/shared/loading-spinner.tsx', label: 'Loading Spinner' },
  { path: 'src/hooks/use-search.ts', label: 'Search Hook' },
];

const API_ROUTE_FILES = [
  'src/app/api/store/[...path]/route.ts',
  'src/app/api/auth/oauth-callback/route.ts',
  'src/app/api/auth/me/route.ts',
  'src/app/api/auth/logout/route.ts',
  'src/app/api/auth/reset-callback/route.ts',
  'src/app/api/auth/reset-password/route.ts',
];

// ── EJS replacement ───────────────────────────────────────────────────────

function replaceEjsVars(content: string, vars: Record<string, string>): string {
  let result = content;
  for (const [key, value] of Object.entries(vars)) {
    // Replace both <%= key %> and <%- key %> patterns
    result = result.replace(new RegExp(`<%[=-]\\s*${key}\\s*%>`, 'g'), value);
  }
  return result;
}

// ── File rendering ────────────────────────────────────────────────────────

function renderFile(path: string, ejsVars: Record<string, string>): string | null {
  const content = EMBEDDED_TEMPLATES[path];
  if (!content) return null;

  // Replace EJS variables if file is .ejs
  const rendered = path.endsWith('.ejs') ? replaceEjsVars(content, ejsVars) : content;

  // Clean path for display (remove .ejs extension)
  const displayPath = path.replace(/\.ejs$/, '');

  return `// ── ${displayPath} ──\n${rendered}`;
}

// ── Capabilities summary ──────────────────────────────────────────────────

function formatCapabilitiesSummary(caps: StoreCapabilities): string {
  const lines: string[] = [];

  lines.push(`## Store: ${caps.store.name}`);
  lines.push(`Currency: ${caps.store.currency} | Language: ${caps.store.language}`);
  if (caps.store.i18n?.enabled && caps.store.i18n.supportedLocales.length > 1) {
    lines.push(
      `Multi-language: ${caps.store.i18n.supportedLocales.join(', ')} (default: ${caps.store.i18n.defaultLocale})`
    );
    lines.push('');
    lines.push('### i18n Implementation');
    lines.push(
      '- Call `client.setLocale(locale)` at app init based on URL prefix or user preference'
    );
    lines.push('- All getProducts/getCategories/getBrands calls auto-include the locale');
    lines.push('- Use locale-prefixed routes: `/[locale]/products`, `/[locale]/products/[slug]`');
    lines.push('- Add a language switcher component in the header');
    lines.push('- RTL locales (he, ar): set `<html dir="rtl">` — flexbox reversal is automatic');
  }
  lines.push('');
  lines.push('### Configured Features');

  // Payment
  if (caps.features.paymentProviders.length > 0) {
    const providers = caps.features.paymentProviders
      .map((p) => `${p.name} (${p.provider})`)
      .join(', ');
    lines.push(`- Payment: ${providers}`);
  } else {
    lines.push(
      '- Payment: NONE configured — customers cannot pay! Tell the store owner to configure a payment provider.'
    );
  }

  // OAuth
  const enabledOAuth = caps.features.oauthProviders
    .filter((o) => o.isEnabled)
    .map((o) => o.provider);
  if (enabledOAuth.length > 0) {
    lines.push(`- OAuth: ${enabledOAuth.join(', ')} — show OAuth buttons on login/register`);
  } else {
    lines.push(
      '- OAuth: None currently configured — STILL include the OAuthButtons component on login/register pages (it auto-hides when empty, but store owner may enable providers later)'
    );
  }

  // Other features
  lines.push(
    caps.features.hasShippingZones ? '- Shipping: configured' : '- Shipping: no zones configured'
  );
  lines.push(
    caps.features.hasDiscountRules
      ? '- Discounts: active — show banners and badges'
      : '- Discounts: none active'
  );
  lines.push(
    caps.features.hasDownloadableProducts
      ? '- Downloadable products: yes — show download badges'
      : '- Downloadable products: no'
  );
  lines.push(
    caps.features.hasCoupons ? '- Coupons: active — show coupon input on cart' : '- Coupons: none'
  );

  // Connection settings
  lines.push('');
  lines.push('### Connection Settings');
  lines.push(
    `- Email verification: ${caps.connection.requireEmailVerification ? 'REQUIRED — verify-email page is critical' : 'not required (still build the page)'}`
  );
  lines.push(
    `- Inventory reservation: ${caps.connection.reservationStrategy} (${caps.connection.reservationTimeout} min)`
  );
  lines.push(
    `- Guest checkout tracking: ${caps.connection.guestCheckoutTracking ? 'enabled' : 'disabled'}`
  );
  lines.push(
    `- Sandbox payments: ${caps.connection.sandboxPaymentsEnabled ? 'ENABLED — payment step shows test order button (no real charges)' : 'disabled'}`
  );

  return lines.join('\n');
}

// ── Main bundle builder ───────────────────────────────────────────────────

export interface BuildBundleOptions {
  connectionId: string;
  storeName: string;
  storeType: string;
  currency: string;
  storeStyle?: string;
  capabilities?: StoreCapabilities | null;
}

export function buildStoreBundle(options: BuildBundleOptions): string {
  const { connectionId, storeName, storeType, currency, storeStyle, capabilities } = options;
  const styleDesc = storeStyle ? ` with a ${storeStyle} aesthetic` : '';

  const ejsVars: Record<string, string> = {
    connectionId,
    storeName,
    currency,
    language: capabilities?.store.language || 'en',
    apiUrl: 'https://api.brainerce.com',
  };

  const sections: string[] = [];

  // ── Header ──────────────────────────────────────────────────────────────
  sections.push(`# Build: ${storeName} — ${storeType}${styleDesc}
Connection ID: \`${connectionId}\` | Currency: ${currency}

Install the SDK first: \`npm install brainerce @stripe/stripe-js @stripe/react-stripe-js\`

## MANDATORY: Every page and component below MUST be built

**Do NOT skip any page or component.** Even features that appear unused (OAuth buttons, coupon input, discount badges, verify-email) MUST be included because:
- They auto-hide when not configured — zero visual impact
- Store owners can enable them at any time from the dashboard
- A store without these is incomplete and will break when features are enabled

**Every file in this bundle is required. Build them ALL.**`);

  // ── Capabilities (if available) ─────────────────────────────────────────
  if (capabilities) {
    sections.push(formatCapabilitiesSummary(capabilities));
  }

  // ── Critical Rules ──────────────────────────────────────────────────────
  sections.push(getCriticalRulesSection());

  // ── Type Quick Reference ────────────────────────────────────────────────
  sections.push(getTypeQuickReference());

  // ── Setup Files ─────────────────────────────────────────────────────────
  const setupSection: string[] = ['## Setup Files\n'];
  for (const path of SETUP_FILES) {
    const rendered = renderFile(path, ejsVars);
    if (rendered) setupSection.push(rendered);
  }
  sections.push(setupSection.join('\n\n'));

  // ── Pages ───────────────────────────────────────────────────────────────
  const pagesSection: string[] = ['## Pages (ALL 13 required — build every single one!)\n'];
  for (const page of PAGE_FILES) {
    const rendered = renderFile(page.path, ejsVars);
    if (rendered) {
      pagesSection.push(`### ${page.route} — ${page.label}\n\n${rendered}`);
    }
  }
  sections.push(pagesSection.join('\n\n'));

  // ── Components ──────────────────────────────────────────────────────────
  const componentsSection: string[] = ['## Components\n'];
  for (const comp of COMPONENT_FILES) {
    const rendered = renderFile(comp.path, ejsVars);
    if (rendered) componentsSection.push(rendered);
  }
  sections.push(componentsSection.join('\n\n'));

  // ── API Routes ──────────────────────────────────────────────────────────
  const apiSection: string[] = ['## API Routes (BFF Proxy + Auth)\n'];
  for (const path of API_ROUTE_FILES) {
    const rendered = renderFile(path, ejsVars);
    if (rendered) apiSection.push(rendered);
  }
  sections.push(apiSection.join('\n\n'));

  // ── Verification Checklist ──────────────────────────────────────────────
  sections.push(`## Verification Checklist

After building, verify you created ALL of these files:

### Setup
- [ ] \`lib/brainerce.ts\` — SDK client singleton
- [ ] \`lib/auth.ts\` — Auth helpers (BFF pattern)
- [ ] \`providers/store-provider.tsx\` — Global store context
- [ ] \`app/layout.tsx\` — Root layout with StoreProvider
- [ ] \`middleware.ts\` — Auth middleware

### Pages (ALL 13 required!)
- [ ] \`app/page.tsx\` — Home (hero, featured products)
- [ ] \`app/products/page.tsx\` — Product listing with filters
- [ ] \`app/products/[slug]/page.tsx\` — Product detail
- [ ] \`app/cart/page.tsx\` — Cart with checkboxes, coupon
- [ ] \`app/checkout/page.tsx\` — Address → Shipping → Payment
- [ ] \`app/order-confirmation/page.tsx\` — waitForOrder() + handlePaymentSuccess()
- [ ] \`app/login/page.tsx\` — Login
- [ ] \`app/register/page.tsx\` — Register
- [ ] \`app/verify-email/page.tsx\` — Email verification
- [ ] \`app/forgot-password/page.tsx\` — Forgot password
- [ ] \`app/reset-password/page.tsx\` — Reset password
- [ ] \`app/auth/callback/page.tsx\` — OAuth callback
- [ ] \`app/account/page.tsx\` — Account dashboard

### Components
- [ ] Header with cart count + search autocomplete
- [ ] Product card, grid, variant selector
- [ ] Cart item, summary, coupon input
- [ ] Checkout form, shipping step, payment step
- [ ] Auth forms (login, register, OAuth buttons)

### API Routes
- [ ] \`api/store/[...path]/route.ts\` — BFF proxy
- [ ] \`api/auth/\` routes — OAuth callback, me, logout, reset

DO NOT STOP until every item is checked. A store with missing pages is broken.`);

  return sections.join('\n\n---\n\n');
}
