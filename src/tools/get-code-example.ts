import { z } from 'zod';

export const GET_CODE_EXAMPLE_NAME = 'get-code-example';

export const GET_CODE_EXAMPLE_DESCRIPTION =
  'Get a short, focused TypeScript snippet for a specific Brainerce SDK operation. Framework-neutral — no Next.js file paths, no Tailwind, no framework-specific imports. Use this when you need the exact shape of a tricky SDK call (payment confirmation, reservation countdown, OAuth redirect, variant selection, etc.). For full SDK reference by topic, use get-sdk-docs instead.';

export const GET_CODE_EXAMPLE_SCHEMA = {
  operation: z
    .enum([
      'sdk-init',
      'cart-read-and-mutate',
      'variant-selection',
      'checkout-address-and-shipping',
      'checkout-payment-providers',
      'checkout-stripe-confirm',
      'checkout-paypal-confirm',
      'checkout-sandbox-confirm',
      'order-confirmation-poll',
      'register-and-verify',
      'login-with-verification-branch',
      'password-forgot',
      'password-reset-read-token',
      'oauth-redirect-and-callback',
      'coupon-apply-and-remove',
      'reservation-countdown',
      'search-autocomplete-debounce',
      'i18n-set-locale',
      'order-history-full',
    ])
    .describe('The SDK operation to get a snippet for.'),
};

const SNIPPETS: Record<string, string> = {
  'sdk-init': `// SDK client initialization. Do this once per app, export a singleton.
import { BrainerceClient } from 'brainerce';

export const client = new BrainerceClient({
  connectionId: process.env.BRAINERCE_CONNECTION_ID!, // vc_*
});

// If the store has i18n enabled, set the locale at app start based on
// the user's URL or preference:
// client.setLocale(locale);`,

  'cart-read-and-mutate': `// Read the cart, then mutate it. The SDK handles ID persistence between
// reloads — you do NOT need to write cart-to-localStorage code yourself.
import { client } from './brainerce';
import { getCartTotals, getCartItemName, getCartItemImage } from 'brainerce';

// Read
const cart = await client.getCart();

// Totals — NEVER read cart.total directly
const totals = getCartTotals(cart);
// totals = { subtotal, tax, shipping, discount, total }

// Add an item
const updated = await client.addToCart({
  productId,
  variantId, // optional for SIMPLE products
  quantity: 1,
});

// Update quantity
await client.updateCartItem(itemId, { quantity: 2 });

// Remove
await client.removeCartItem(itemId);

// Display each item — cart items are NESTED, use helpers
for (const item of cart.items) {
  const name = getCartItemName(item); // or item.product.name
  const image = getCartItemImage(item);
  const unitPrice = parseFloat(item.unitPrice); // prices are strings!
}`,

  'variant-selection': `// Variant selection with live stock + price updates.
import { getVariantPrice, getStockStatus, getVariantOptions } from 'brainerce';
import type { Product, ProductVariant } from 'brainerce';

function selectVariant(product: Product, selections: Record<string, string>) {
  // selections = { Size: 'M', Color: 'Red' }
  const variant = product.variants.find((v) =>
    v.options.every((o) => selections[o.name] === o.value)
  );
  if (!variant) return null;

  const price = getVariantPrice(product, variant); // handles compare-at, currency
  const stock = getStockStatus(variant); // 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'
  const canPurchase = stock !== 'OUT_OF_STOCK';

  // Switch the main product image to the variant's image if it has one
  const image = variant.image ?? product.images[0];

  return { variant, price, stock, canPurchase, image };
}

// Build the option picker from getVariantOptions(product) — returns
// [{ name: 'Size', values: ['S','M','L'] }, ...]`,

  'checkout-address-and-shipping': `// Step 1-3 of the checkout flow. Never reorder or skip.
import { client } from './brainerce';

// 1. Submit the address + email. Email is REQUIRED on the DTO.
const { shippingRates } = await client.setShippingAddress(checkoutId, {
  email,
  firstName,
  lastName,
  line1,
  line2,
  city,
  region,
  postalCode,
  country,
});

// 2. Let the customer pick one of the returned rates.
const chosen = shippingRates[0]; // user selection
await client.setShippingMethod(checkoutId, chosen.id);

// 3. Re-fetch the checkout to get updated totals (tax may change after address).
const checkout = await client.getCheckout(checkoutId);
// Display checkout.lineItems, checkout.shippingAmount, checkout.taxAmount,
// checkout.totalAmount — NOT cart.items / cart.total.`,

  'checkout-payment-providers': `// Fetch configured payment providers for this checkout.
import { client } from './brainerce';

const { providers, hasPayments, defaultProvider } = await client.getPaymentProviders();
// each provider: { id, provider, name, publicKey, supportedMethods, testMode, isDefault, clientSdk? }
//
// After createPaymentIntent, the response carries a clientSdk.renderType that
// tells your UI how to render the payment step. The 5 possible values:
//
//   'sdk-widget'       — Load the provider's JS SDK (scriptUrl), then mount
//                        into a <div id={containerId}>. Used by Stripe,
//                        PayPal, Grow. The SDK paints its own form inside
//                        your DOM. You control layout/placement.
//
//   'iframe'           — Render <iframe src={clientSecret}>. Two flavors:
//                          a) URL path contains "/embed/" → Brainerce-hosted
//                             embed page. Render INLINE in your checkout
//                             flow. Listen for postMessage:
//                             - 'brainerce:resize' → update iframe height
//                             - 'brainerce:redirect' → validated top-level
//                               navigation (e.g. Bit express-pay)
//                          b) Any other URL → provider-hosted page. Render
//                             inside a modal overlay (it carries its own
//                             branding/chrome).
//
//   'redirect'         — Full-page navigate: window.location.href = URL.
//                        Customer leaves your site, pays on provider page,
//                        returns via SuccessRedirectUrl.
//
//   'sandbox'          — Test mode. Render a "Complete Test Order" button;
//                        call completeGuestCheckout(checkoutId). Orders are
//                        flagged isTestOrder: true. No real charge.
//
//   'embedded-fields'  — (Reserved — not yet shipped in any provider.) PCI
//                        micro-iframes for sensitive fields (card number,
//                        CVV) mounted directly into the merchant form. Full
//                        control of surrounding layout, like Stripe
//                        Elements. Requires the provider to ship a client
//                        SDK that exposes mount points.
//
// Always branch on clientSdk.renderType — NEVER hard-code by provider name.
// New providers can be added without storefront changes.

if (providers.length === 0) {
  throw new Error('No payment provider configured for this store');
}

const active = providers[0];`,

  'checkout-stripe-confirm': `// Stripe confirm flow. Requires @stripe/stripe-js and @stripe/react-stripe-js
// (or the vanilla Stripe.js browser SDK).
import { loadStripe } from '@stripe/stripe-js';
import { client } from './brainerce';

const stripe = await loadStripe(stripePublicKey);
if (!stripe) throw new Error('Stripe failed to load');

// The SDK returns a clientSecret via the provider's config after setPaymentMethod.
const { clientSecret } = await client.setPaymentMethod(checkoutId, {
  providerId: stripeProvider.id,
});

// Use Stripe Elements to collect the card, then confirm:
const result = await stripe.confirmCardPayment(clientSecret, {
  payment_method: { card: cardElement },
});

if (result.error) {
  // Show result.error.message to the user
  return;
}

// Success — redirect to your confirmation page with checkoutId in the URL.
// The confirmation page runs handlePaymentSuccess + waitForOrder.
window.location.assign(\`/order-confirmation?checkoutId=\${checkoutId}\`);`,

  'checkout-paypal-confirm': `// PayPal confirm flow. Use the PayPal JS SDK (render a PayPal button component).
import { client } from './brainerce';

// When the PayPal button's onApprove fires with the PayPal order ID:
async function onPayPalApprove(paypalOrderId: string) {
  await client.setPaymentMethod(checkoutId, {
    providerId: paypalProvider.id,
    providerData: { paypalOrderId },
  });

  // PayPal confirmation — the SDK captures the order server-side.
  // After this resolves, redirect to confirmation.
  window.location.assign(\`/order-confirmation?checkoutId=\${checkoutId}\`);
}`,

  'checkout-sandbox-confirm': `// Sandbox payment — store has sandboxPaymentsEnabled=true. No real charge.
import { client } from './brainerce';

// The sandbox provider renderType is 'sandbox'. Render a "Complete Test Order"
// button. On click:
async function completeSandboxCheckout() {
  const order = await client.completeGuestCheckout(checkoutId);
  // Redirect to confirmation. waitForOrder will return this order immediately.
  window.location.assign(\`/order-confirmation?checkoutId=\${checkoutId}\`);
}`,

  'order-confirmation-poll': `// Order confirmation page. Runs on every landing, regardless of provider.
import { client } from './brainerce';

async function confirmOrder(checkoutId: string) {
  // 1. MANDATORY: clear the cart. Without this the cart still has the
  //    purchased items on the next visit.
  await client.handlePaymentSuccess(checkoutId);

  // 2. MANDATORY: wait for the order record. The payment webhook may fire
  //    after the user lands here. waitForOrder polls until the order exists
  //    or times out.
  try {
    const order = await client.waitForOrder(checkoutId);
    return { status: 'ready', order };
  } catch {
    // Timed out. Tell the user the order is still processing.
    return { status: 'pending' };
  }
}

// Render a loading state while this promise runs.`,

  'register-and-verify': `// Registration + email verification branch.
import { client } from './brainerce';

async function registerAndMaybeVerify(input: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}) {
  const result = await client.register(input);
  if (result.requiresVerification) {
    // Route the user to your verify-email UI. Do NOT treat them as logged in.
    return { state: 'needs-verification' as const };
  }
  // Logged in — persist the session via your BFF.
  return { state: 'logged-in' as const, token: result.token };
}

async function verifyEmail(code: string) {
  await client.verifyEmail(code);
  // Now logged in. Persist session, redirect to account.
}

async function resendCode() {
  await client.resendVerificationEmail();
}`,

  'login-with-verification-branch': `// Login with verification branching.
import { client } from './brainerce';

async function login(email: string, password: string) {
  const result = await client.login({ email, password });
  if (result.requiresVerification) {
    return { state: 'needs-verification' as const };
  }
  return { state: 'logged-in' as const, token: result.token };
}`,

  'password-forgot': `// Forgot password. Always shows a generic success message to avoid
// account enumeration.
import { client } from './brainerce';

async function submitForgot(email: string) {
  await client.forgotPassword(email);
  // ALWAYS render the same message regardless of whether the account exists:
  // "If that email is registered, you'll receive a reset link."
}`,

  'password-reset-read-token': `// Reset password. The user arrives from an email link with ?token=XYZ.
import { client } from './brainerce';

async function submitReset(token: string, newPassword: string) {
  // Enforce strong password: 8+ chars, upper, lower, number, special.
  try {
    await client.resetPassword(token, newPassword);
    // Success — redirect to login with a "password updated" flash.
  } catch (err) {
    // Expired or invalid token. Show the error and a link back to
    // forgot-password so the user can request a fresh link.
    throw err;
  }
}

// Read the token from the URL query string at page load.
// Framework-neutral: new URL(window.location.href).searchParams.get('token')`,

  'oauth-redirect-and-callback': `// OAuth sign-in. Redirect flow, NOT popup.
import { client } from './brainerce';

// On your login / register UI:
const providers = await client.getAvailableOAuthProviders();
// Render one button per provider. On click, redirect the browser:
for (const p of providers) {
  // button.onclick = () => window.location.assign(p.authorizationUrl)
}

// On your OAuth callback route (SERVER-SIDE / BFF):
// 1. Read token + oauth_success (or oauth_error) from query params.
// 2. If oauth_error: redirect to login with the error message.
// 3. If oauth_success: exchange the token for a session cookie (your BFF),
//    then redirect the browser to /account or wherever.
// Do NOT allow the token to land in browser history as a query param.`,

  'coupon-apply-and-remove': `// Coupon input. Build the UI even if no coupons exist today — it auto-hides.
import { client } from './brainerce';

async function applyCoupon(code: string) {
  try {
    const cart = await client.applyCoupon(code);
    return { ok: true, cart };
  } catch (err) {
    // Invalid / expired / minimum not met. Surface the specific error.
    return { ok: false, error: (err as Error).message };
  }
}

async function removeCoupon() {
  const cart = await client.removeCoupon();
  return cart;
}`,

  'reservation-countdown': `// Reservation countdown. Use the SDK's expiry timestamp — do NOT invent
// your own timer state.
import { client } from './brainerce';

function getRemainingMs(cart: { reservationExpiresAt?: string | null }): number {
  if (!cart.reservationExpiresAt) return 0;
  const expiry = new Date(cart.reservationExpiresAt).getTime();
  return Math.max(0, expiry - Date.now());
}

// Update once per second in your UI layer:
// setInterval(() => { setRemainingMs(getRemainingMs(cart)); }, 1000)

// On expiry (remainingMs === 0), refresh the cart to see which items are
// still available:
async function onExpiry() {
  const fresh = await client.getCart();
  // Items that lost their reservation are flagged by the server. Render
  // them with an "out of stock" state and disable proceed-to-checkout until
  // they are removed.
}`,

  'search-autocomplete-debounce': `// Search autocomplete with a 2-character minimum and 300ms debounce.
import { client } from './brainerce';

let searchTimer: ReturnType<typeof setTimeout> | undefined;

function onSearchChange(query: string, onResults: (items: unknown[]) => void) {
  if (searchTimer) clearTimeout(searchTimer);
  if (query.trim().length < 2) {
    onResults([]);
    return;
  }
  searchTimer = setTimeout(async () => {
    const results = await client.searchProducts(query);
    onResults(results);
  }, 300);
}`,

  'i18n-set-locale': `// i18n — only if get-store-capabilities reports i18n.enabled.
import { client } from './brainerce';

// Call setLocale() once at client creation — the SDK sends an
// Accept-Language header on every subsequent request automatically.
// No per-call { locale } params needed.
const locale = 'he'; // e.g., from the /[locale] route segment
client.setLocale(locale);

// ALL content comes back translated: products, categories, brands,
// tags, variants (name + attributes keys/values), metafields,
// cart items, checkout line items, recommendations, bundles,
// order bumps, search suggestions, discount banners, nudges,
// badges, order history.

// For RTL locales (he, ar), set the document direction.
// Framework-neutral: document.documentElement.setAttribute('dir', 'rtl');`,

  'order-history-full': `// Full "My Orders" account page. Render every piece of data the server
// already returns — not just order number / total / status.
//
// Data you get from client.getMyOrders() (already on the wire today):
//   - items[].customizations          — buyer's custom-field entries
//   - statusHistory                   — status timeline
//   - shippingAddress                 — name + address lines + country
//   - trackingNumber / trackingUrl / carrier / shippedAt / deliveredAt
//   - paymentMethod / financialStatus / fulfillmentStatus
//   - appliedDiscounts                — shaped buyer-facing view
//   - hasDownloads                    — call /orders/:id/downloads to fetch
//
// Do NOT render: accountId, storeId, customerId, notes, customFieldValues
// (merchant-internal, order-level), appliedRuleIds, appliedSurcharges,
// surchargeAmount, downloadMeta (raw), pickupLocationData. The backend
// does not return these to buyers — if you see them in a type, they're
// an oversight; still skip them.
import { client } from './brainerce';
import type { Order, OrderItem, OrderStatusChange } from 'brainerce';

const { data: orders } = await client.getMyOrders({ page: 1, limit: 10 });

for (const order of orders) {
  // Line items + per-item customizations
  for (const item of order.items) {
    // item.image, item.productName, item.quantity, item.price
    if (item.customizations) {
      for (const [fieldId, entry] of Object.entries(item.customizations)) {
        // entry = { label, value, type }
        // Type-aware render (see account-page section in get-sdk-docs):
        //   TEXT / TEXTAREA / URL / NUMBER / SELECT        — plain text
        //   BOOLEAN                                         — ✓ / ✗
        //   MULTI_SELECT                                    — comma-separated
        //   IMAGE                                           — <img src={value}>
        //   GALLERY                                         — wrap grid of <img>
        //   COLOR                                           — swatch + hex
        //   DATE / DATETIME                                 — localized format
      }
    }
  }

  // Status timeline — skip silently when null/empty
  if (order.statusHistory?.length) {
    for (const entry of order.statusHistory as OrderStatusChange[]) {
      // entry = { status, at, note? }
      // Render a dot + localized status label + new Date(entry.at).toLocaleString()
    }
  }

  // Shipping + tracking
  if (order.shippingAddress) {
    // Render firstName lastName · line1 · line2 · city, region · postalCode · country
  }
  if (order.trackingNumber) {
    // Render carrier · trackingNumber, shippedAt/deliveredAt dates,
    // and an anchor to order.trackingUrl when present.
  }

  // Payment
  if (order.paymentMethod || order.financialStatus) {
    // paymentMethod: 'card' | 'paypal' | 'bank_transfer' | 'cash_on_delivery' | ...
    // financialStatus: 'pending' | 'paid' | 'refunded' | 'partially_refunded' | 'voided'
    // Map financialStatus → a colored badge.
  }
}

// All sections above are conditional. Absent data = section not rendered —
// never show empty placeholders. The create-brainerce-store template's
// src/components/account/order-history.tsx is the reference implementation.`,
};

export async function handleGetCodeExample(args: { operation: string }) {
  const snippet = SNIPPETS[args.operation];
  if (!snippet) {
    return {
      content: [
        {
          type: 'text' as const,
          text: `Unknown operation: "${args.operation}". Available: ${Object.keys(SNIPPETS).join(', ')}`,
        },
      ],
    };
  }

  return {
    content: [
      {
        type: 'text' as const,
        text: `# ${args.operation}\n\nFramework-neutral snippet for the Brainerce SDK. Adapt to your framework of choice.\n\n\`\`\`typescript\n${snippet}\n\`\`\``,
      },
    ],
  };
}
