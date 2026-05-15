import { z } from 'zod';
import {
  resolveStoreCapabilities,
  type StoreCapabilities,
} from '../utils/fetch-store-capabilities.js';
import { getCandidateApiUrls } from '../utils/fetch-store-info.js';

export const GET_REQUIRED_FEATURES_NAME = 'get-required-features';

export const GET_REQUIRED_FEATURES_DESCRIPTION =
  'Get the functional coverage checklist for a Brainerce store. Returns user-capability-level features (what users must be able to do) rather than pages or file paths. Every feature marked mandatory must exist in the finished build, even when the underlying capability is currently disabled — those features auto-hide and store owners enable them later. Pass a salesChannelId to tune the checklist to the live store; without it, returns the generic complete-store checklist.';

export const GET_REQUIRED_FEATURES_SCHEMA = {
  salesChannelId: z
    .string()
    .optional()
    .describe(
      'Sales channel ID (starts with vc_). Optional — without it, returns the generic checklist.'
    ),
  /** @deprecated alias of salesChannelId */
  connectionId: z
    .string()
    .optional()
    .describe('Deprecated alias of salesChannelId — kept for backwards compat'),
};

type Mandatory = 'mandatory' | 'conditional';

interface Feature {
  id: string;
  title: string;
  description: string;
  sdk: string;
  flowRef?: string;
  mandatory: Mandatory;
  /** Condition name from StoreCapabilities. If unset, always mandatory. */
  capabilityFlag?: keyof StoreCapabilities['features'] | 'i18n' | 'oauth' | 'payment';
  /** Extra note displayed when the feature is currently disabled in this store. */
  whenDisabledNote?: string;
}

const FEATURES: Feature[] = [
  {
    id: 'browse-products',
    title: 'Browse, filter, and search products',
    description:
      'Users can list products with pagination, apply category / price / attribute / custom-field filters, sort by name / price / newest, and run a search with autocomplete. Custom-field filters surface metafield definitions whose filterable=true (SELECT, MULTI_SELECT, BOOLEAN). Must handle empty states and loading states.',
    sdk: 'client.getProducts({ page, limit, filters, sort, metafields }), client.getPublicMetafieldDefinitions(), client.getSearchSuggestions(query)',
    mandatory: 'mandatory',
  },
  {
    id: 'product-detail',
    title: 'View a product with variants, stock, price, and recommendations',
    description:
      'Users can open a product, pick a variant (size/color/etc.), see the stock badge, see price + compare-at price, read the description (HTML or plain text via getDescriptionContent), see metafields, and see recommended products. Image switches when the variant changes. Add-to-cart is disabled when the variant cannot be purchased.',
    sdk: 'client.getProductBySlug(slug). Helpers: getProductPriceInfo, getVariantPrice, getStockStatus, getVariantOptions, getProductSwatches, getDescriptionContent, getProductMetafieldValue.',
    mandatory: 'mandatory',
  },
  {
    id: 'product-reviews',
    title: 'Display + collect product reviews (purchaser-only) with stars + JSON-LD',
    description:
      'On the PDP show a Reviews section: list of customer reviews with star rating, author name (from customer profile), verified-purchase badge, body, and date — public, no login needed. Below the list, a form that adapts to the current customer: signed-in + purchased + no review yet → submit form (rating 1-5 + optional body, no name/email — those are derived from the customer profile); signed-in + purchased + already has review → edit form prefilled with rating/body plus a delete button; signed-in but did NOT purchase → "only customers who purchased this product can leave a review"; not signed in → sign-in CTA. Eligibility: physical products require an order in SHIPPED+; downloadable products additionally accept PAID/PROCESSING. On PLP cards show ★ avgRating and (reviewCount). Emit Product JSON-LD with aggregateRating ONLY when product.reviewCount > 0 — this is what unlocks the star rich snippet in Google. Reviews publish immediately; merchants moderate (hide/show) from the admin surface. Rate-limited 3 submits / 60s / IP.',
    sdk: 'client.listProductReviews(productId) for the public list; client.getMyProductReview(productId) for the form-state decision; client.submitProductReview / updateMyProductReview / deleteMyProductReview for the three customer actions. All four customer methods require setCustomerToken(...) after login. Product.avgRating + Product.reviewCount are denormalized rollups returned on every product fetch.',
    mandatory: 'mandatory',
  },
  {
    id: 'product-customization-fields',
    title: 'Render buyer-input customization fields on the product page',
    description:
      "When a product ships with `customizationFields` (engraving text, uploaded photo, picked color, date, select / multi-select), render one control per field sorted by `position`. Enforce required + enumValues + min/max client-side. For IMAGE / GALLERY, upload via client.uploadCustomizationFile() and place the returned URL in the value. Submit all values keyed by `field.key` inside addToCart({ metadata }). Show the metadata on cart / checkout rows so the buyer can verify. Build the UI anyway — it auto-hides when a product has no customization fields. NOTE: merchants can flag a definition with `appliesToAllProducts: true`; the backend folds those into every product's `customizationFields` array automatically — the client never merges or unions anything, just reads `product.customizationFields` as-is.",
    sdk: 'product.customizationFields, client.uploadCustomizationFile(file), client.addToCart({ productId, quantity, metadata })',
    flowRef: 'product-customization',
    mandatory: 'mandatory',
  },
  {
    id: 'cart',
    title: 'Manage a cart with quantity, removal, and totals',
    description:
      'Users can add items, change quantities, remove items, select which items to check out (checkbox-per-item for partial checkout), and see accurate totals (subtotal, tax, shipping, discount, total).',
    sdk: 'client.addToCart, client.updateCartItem, client.removeCartItem, client.getCart, getCartTotals(cart)',
    flowRef: 'cart-persistence',
    mandatory: 'mandatory',
  },
  {
    id: 'cart-coupons',
    title: 'Apply and remove coupon codes',
    description:
      'Users can enter a coupon code, see it applied to the cart, see the discount amount, and remove it. Build the UI even if no coupons are configured today — it auto-hides.',
    sdk: 'client.applyCoupon(cartId, code), client.removeCoupon(cartId) — on cart page. client.applyCheckoutCoupon(checkoutId, code), client.removeCheckoutCoupon(checkoutId) — on checkout page (use when checkoutId exists)',
    mandatory: 'mandatory',
    capabilityFlag: 'hasCoupons',
    whenDisabledNote:
      'Store has no coupons configured today. Build the UI anyway — it auto-hides until the store owner creates a coupon.',
  },
  {
    id: 'reservation-countdown',
    title: 'Display the inventory reservation countdown',
    description:
      'Users see a live countdown showing how long their cart items are held. On expiry, users are shown an "expired" state and prompted to refresh the cart.',
    sdk: 'Reservation timestamps come from the Cart object returned by client.getCart(). Do not implement your own timer logic.',
    flowRef: 'inventory-reservation',
    mandatory: 'mandatory',
  },
  {
    id: 'checkout',
    title: 'Complete a full checkout end-to-end',
    description:
      'Users can enter their address, pick a shipping rate, pick a payment provider, pay, and land on a confirmation page showing the real order. Displays checkout.lineItems (not cart.items) on the summary.',
    sdk: 'client.setShippingAddress (returns { checkout, rates }), client.selectShippingMethod, client.getPaymentProviders(), provider-specific confirm, client.handlePaymentSuccess, client.waitForOrder',
    flowRef: 'checkout',
    mandatory: 'mandatory',
  },
  {
    id: 'order-confirmation',
    title: 'Show an order confirmation that clears the cart and waits for the real order',
    description:
      'On landing, calls handlePaymentSuccess (mandatory) and waitForOrder (mandatory). Displays a loading state while polling. Renders the order number and line items when the order exists. Handles timeout gracefully with a link to order history.',
    sdk: 'client.handlePaymentSuccess(checkoutId), client.waitForOrder(checkoutId)',
    flowRef: 'order-confirmation',
    mandatory: 'mandatory',
  },
  {
    id: 'register',
    title: 'Register a new account with email verification',
    description:
      'Users can create an account (email, password, first + last name). Handles the requiresVerification branch by routing to an email-verification step. Verification step collects a 6-digit code and has a "resend code" action.',
    sdk: 'client.registerCustomer({email, password, firstName, lastName}), client.verifyEmail(code), client.resendVerificationEmail()',
    flowRef: 'auth-register',
    mandatory: 'mandatory',
    capabilityFlag: 'oauth',
    whenDisabledNote:
      'Build the verify-email step EVEN IF the store currently has email verification disabled. It auto-hides until the store owner enables it.',
  },
  {
    id: 'login',
    title: 'Log in with email / password and handle verification branch',
    description:
      'Users can log in. The login form handles the requiresVerification branch by routing to the verify-email step. Specific errors render (bad credentials, rate limited, disabled account).',
    sdk: 'client.loginCustomer(email, password)',
    flowRef: 'auth-login',
    mandatory: 'mandatory',
  },
  {
    id: 'oauth',
    title: 'Sign in with OAuth providers',
    description:
      'Users see OAuth buttons on login and register. Clicking a button redirects to the provider authorization URL. A callback handler (server-side / BFF) extracts the token from the URL, exchanges it for a session cookie, and redirects to the account area. Error params are handled.',
    sdk: 'client.getAvailableOAuthProviders()',
    flowRef: 'oauth',
    mandatory: 'mandatory',
    capabilityFlag: 'oauth',
    whenDisabledNote:
      'No OAuth providers configured today. Render the button region AND wire the callback handler anyway — they auto-hide and must exist for when a provider is enabled.',
  },
  {
    id: 'password-reset',
    title: 'Recover a forgotten password',
    description:
      'Forgot-password UI accepts an email and calls forgotPassword. It always shows a generic success message (no account enumeration). Reset-password UI reads the token from the URL, collects a new password, calls resetPassword, and redirects to login on success. Handles expired/invalid token errors.',
    sdk: 'client.forgotPassword(email), client.resetPassword(token, newPassword)',
    flowRef: 'password-reset',
    mandatory: 'mandatory',
  },
  {
    id: 'account',
    title: 'Show account profile and order history',
    description:
      'A protected area (redirect to login when no session) that shows the customer profile (name, email, contact info) and a paginated order history with status, totals, and line items per order. Logout clears the BFF session.',
    sdk: 'client.getMyProfile(), client.getMyOrders({page, limit}), client.logout()',
    mandatory: 'mandatory',
  },
  {
    id: 'header',
    title: 'Global header with cart count and search',
    description:
      'A header visible across the experience with the store logo, navigation, a cart icon with live item count, a search input with autocomplete (debounced ~300ms, 2-char minimum), and a login / account action. Below the header, discount banners render when active.',
    sdk: 'client.getCart() for the count, client.getSearchSuggestions(query) for autocomplete',
    mandatory: 'mandatory',
  },
  {
    id: 'discount-banners',
    title: 'Show active discount banners and badges',
    description:
      'Active discount rules render as banners (below the header) and as badges on product cards / detail pages. Build the UI even if the store has no active discounts today — it auto-hides.',
    sdk: 'client.getDiscountBanners(), client.getProductDiscountBadge(productId)',
    mandatory: 'mandatory',
    capabilityFlag: 'hasDiscountRules',
    whenDisabledNote:
      'Store has no discount rules active. Build the banner and badge components anyway — they auto-hide.',
  },
  {
    id: 'shipping-zones',
    title: 'Honor store shipping zones during checkout',
    description:
      "Checkout displays only the shipping rates valid for the customer's address. This happens automatically if you call setShippingAddress and render the returned rate list — do not filter or invent rates yourself.",
    sdk: 'setShippingAddress returns shippingRates scoped to the zone',
    mandatory: 'mandatory',
    capabilityFlag: 'hasShippingZones',
    whenDisabledNote:
      'No shipping zones configured. Checkout will return an empty rates list until zones are configured. Display a "no shipping available to this address" state.',
  },
  {
    id: 'downloadable-products',
    title: 'Handle downloadable products',
    description:
      'Downloadable products show a download badge on the product card and detail page. After purchase, order confirmation and order history expose a download action. Build the UI even if no downloadables exist today — it auto-hides.',
    sdk: 'Product type includes a downloadable flag; order includes download URLs.',
    mandatory: 'mandatory',
    capabilityFlag: 'hasDownloadableProducts',
    whenDisabledNote:
      'No downloadable products today. Build the badge + download action anyway — they auto-hide.',
  },
  {
    id: 'checkout-custom-fields',
    title: 'Render store-specific custom checkout fields',
    description:
      'Some stores configure custom checkout fields (e.g., tax ID, delivery notes). The checkout form must render any configured custom fields and include their values in the submission.',
    sdk: 'get-store-capabilities.features.hasCheckoutCustomFields; field definitions come from the checkout payload.',
    mandatory: 'mandatory',
    capabilityFlag: 'hasCheckoutCustomFields',
    whenDisabledNote:
      'No custom checkout fields configured. Render the dynamic-field block anyway — it auto-hides when the list is empty.',
  },
  {
    id: 'i18n',
    title: 'Serve multiple languages with a language switcher',
    description:
      'When i18n is enabled, the experience routes by locale, sets the SDK locale (client.setLocale), includes a language switcher in the header, and renders the correct document direction by reading client.getStoreDirection(locale) — do not hardcode an RTL locale set.',
    sdk: 'client.setLocale(locale). client.getStoreDirection(locale) for <html dir>. Read supported locales from get-store-capabilities.store.i18n.',
    mandatory: 'conditional',
    capabilityFlag: 'i18n',
    whenDisabledNote: 'This store is single-language. Do not build the language switcher.',
  },
  {
    id: 'site-header',
    title: 'Site header from merchant content (logo + nav + CTA)',
    description:
      'Fetch client.content.header.get("main", locale) in the root layout. Returns null when the merchant has not seeded yet — render a hard-coded fallback so the page never crashes. Renders header.data.logo, header.data.navItems[], header.data.cta if present.',
    sdk: 'client.content.header.get("main", locale)',
    flowRef: 'content-bootstrap',
    mandatory: 'mandatory',
  },
  {
    id: 'site-footer',
    title: 'Site footer from merchant content (columns + social + copyright)',
    description:
      'Fetch client.content.footer.get("main", locale) in the root layout. Returns null when unseeded — render a hard-coded fallback. Render footer.data.columns[].links, footer.data.social[], footer.data.copyright.',
    sdk: 'client.content.footer.get("main", locale)',
    flowRef: 'content-bootstrap',
    mandatory: 'mandatory',
  },
  {
    id: 'announcement-bar',
    title: 'Announcement bar at the top of every page',
    description:
      'Fetch client.content.announcement.list(locale) in the root layout. Filter by data.startsAt / data.endsAt client-side. Render a dismissible bar when data.dismissible=true. Build the UI anyway — it auto-hides when no announcements exist.',
    sdk: 'client.content.announcement.list(locale)',
    flowRef: 'content-bootstrap',
    mandatory: 'conditional',
    capabilityFlag: 'hasContent',
    whenDisabledNote:
      'Store has no published Content rows yet. Build the announcement bar anyway — it auto-hides on empty.',
  },
  {
    id: 'faq-page',
    title: 'FAQ page rendered from merchant content',
    description:
      'Build /faq as an accordion fed by client.content.faq.get("main", locale). For topical FAQs, use a key parameter (shipping, returns, ...). Always sanitize answer HTML before injecting via dangerouslySetInnerHTML. Build the page anyway — it auto-hides or 404s when no FAQ rows exist.',
    sdk: 'client.content.faq.get("main", locale), client.content.faq.list(locale)',
    flowRef: 'content-bootstrap',
    mandatory: 'conditional',
    capabilityFlag: 'hasContent',
    whenDisabledNote: 'No FAQ content yet. Build /faq anyway — it auto-hides on empty.',
  },
  {
    id: 'static-pages',
    title: 'Static pages from merchant content (About, Terms, Privacy, …)',
    description:
      'Mount a catch-all app/[slug]/page.tsx route. Inside, call client.content.page.getBySlug(params.slug, locale). On null → notFound(). On hit, sanitize page.data.html before injecting via dangerouslySetInnerHTML. Generate <Metadata> from page.data.seo. Build the route anyway — it 404s on unknown slugs.',
    sdk: 'client.content.page.getBySlug(slug, locale), client.content.page.list(locale)',
    flowRef: 'content-bootstrap',
    mandatory: 'conditional',
    capabilityFlag: 'hasContent',
    whenDisabledNote:
      'No static pages yet. Build the catch-all route anyway — it 404s on unknown slugs.',
  },
];

function isFeatureActive(feature: Feature, caps: StoreCapabilities | null): 'active' | 'hidden' {
  if (!feature.capabilityFlag || !caps) return 'active';
  const flag = feature.capabilityFlag;
  if (flag === 'i18n') return caps.store.i18n?.enabled ? 'active' : 'hidden';
  if (flag === 'oauth') {
    const any = caps.features.oauthProviders.some((p) => p.isEnabled);
    return any ? 'active' : 'hidden';
  }
  if (flag === 'payment') return caps.features.paymentProviders.length > 0 ? 'active' : 'hidden';
  const v = caps.features[flag as keyof StoreCapabilities['features']];
  return v ? 'active' : 'hidden';
}

function renderFeature(feature: Feature, state: 'active' | 'hidden'): string {
  const mandatoryLabel =
    feature.mandatory === 'mandatory'
      ? 'MANDATORY'
      : state === 'active'
        ? 'BUILD (enabled for this store)'
        : 'SKIP (disabled for this store)';
  const stateLine =
    feature.mandatory === 'mandatory' && state === 'hidden'
      ? `- Status: **${mandatoryLabel}** — currently hidden in this store. ${feature.whenDisabledNote ?? 'Build the UI anyway; it auto-hides.'}`
      : `- Status: **${mandatoryLabel}**`;

  const lines = [
    `### ${feature.title}`,
    '',
    feature.description,
    '',
    `- SDK: ${feature.sdk}`,
    ...(feature.flowRef
      ? [`- Flow: call \`get-business-flows\` with \`'${feature.flowRef}'\``]
      : []),
    stateLine,
  ];
  return lines.join('\n');
}

function renderCapabilitiesSummary(caps: StoreCapabilities): string {
  const lines: string[] = ['## Live store capabilities', ''];
  lines.push(`- Currency: ${caps.store.currency}`);
  lines.push(`- Language: ${caps.store.language}`);
  if (caps.store.i18n?.enabled) {
    lines.push(`- i18n: enabled (${caps.store.i18n.supportedLocales.join(', ')})`);
  } else {
    lines.push('- i18n: disabled');
  }
  const paymentList =
    caps.features.paymentProviders.length > 0
      ? caps.features.paymentProviders.map((p) => `${p.name} (${p.provider})`).join(', ')
      : 'NONE configured — customers cannot pay until a provider is added';
  lines.push(`- Payment providers: ${paymentList}`);
  const oauthList = caps.features.oauthProviders.filter((p) => p.isEnabled).map((p) => p.provider);
  lines.push(
    `- OAuth: ${oauthList.length > 0 ? oauthList.join(', ') : 'none enabled (still build the UI)'}`
  );
  lines.push(`- Discount rules: ${caps.features.hasDiscountRules ? 'active' : 'none active'}`);
  lines.push(`- Coupons: ${caps.features.hasCoupons ? 'active' : 'none'}`);
  lines.push(
    `- Shipping zones: ${caps.features.hasShippingZones ? 'configured' : 'none configured'}`
  );
  lines.push(`- Downloadable products: ${caps.features.hasDownloadableProducts ? 'yes' : 'no'}`);
  lines.push(`- Checkout custom fields: ${caps.features.hasCheckoutCustomFields ? 'yes' : 'no'}`);
  lines.push(
    `- Content (FAQ/footer/header/announcements/pages): ${caps.features.hasContent ? 'seeded' : 'none — build chrome UI with fallbacks'}`
  );
  lines.push(
    `- Email verification: ${caps.connection.requireEmailVerification ? 'required' : 'not required (still build the verify-email flow)'}`
  );
  lines.push(
    `- Reservation: ${caps.connection.reservationStrategy} (${caps.connection.reservationTimeout} min)`
  );
  lines.push(
    `- Sandbox payments: ${caps.connection.sandboxPaymentsEnabled ? 'enabled — a sandbox provider appears in getPaymentProviders with renderType "sandbox"' : 'disabled'}`
  );
  return lines.join('\n');
}

export async function handleGetRequiredFeatures(args: {
  salesChannelId?: string;
  connectionId?: string;
}) {
  const id = args.salesChannelId ?? args.connectionId;
  if (!args.salesChannelId && args.connectionId) {
    console.warn(
      'get-required-features: `connectionId` is deprecated — use `salesChannelId` instead'
    );
  }
  let caps: StoreCapabilities | null = null;
  if (id) {
    try {
      const resolved = await resolveStoreCapabilities(id, getCandidateApiUrls());
      caps = resolved.capabilities;
    } catch {
      caps = null;
    }
  }

  const sections: string[] = [];
  sections.push(
    '# Brainerce Required Features\n\nThis is a FUNCTIONAL coverage checklist — user capabilities your build must support. It is NOT a page list or file tree. How you lay these features out (pages, modals, routes, components) is up to you and your framework.\n\n**Build every feature marked MANDATORY, even when the underlying capability is currently disabled.** Those features auto-hide when not configured — zero visual impact — and exist so the store works the moment a store owner enables them. Features marked CONDITIONAL depend on a store setting and can be skipped when that setting is off.'
  );

  if (caps) {
    sections.push(renderCapabilitiesSummary(caps));
  } else if (id) {
    sections.push(
      `## Live store capabilities\n\nCould not fetch live capabilities for \`${id}\`. Proceeding with the generic checklist. Call \`get-store-capabilities\` separately if you want a targeted checklist.`
    );
  }

  sections.push('## Features');

  for (const feature of FEATURES) {
    const state = isFeatureActive(feature, caps);
    sections.push(renderFeature(feature, state));
  }

  sections.push(
    '## Self-verification\n\nBefore you report the build complete, walk the list above and confirm each MANDATORY feature is reachable in your finished experience. Call `get-business-flows` if you need to double-check a sequence. If anything is missing, go build it.'
  );

  return {
    content: [{ type: 'text' as const, text: sections.join('\n\n') }],
  };
}
