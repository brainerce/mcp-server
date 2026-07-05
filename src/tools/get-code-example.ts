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
      'variant-selector-swatches',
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
      'modifier-groups-render',
      'cart-add-with-selections',
      'modifier-validation-error-handling',
      'checkout-price-drift',
      'cart-item-modifier-display',
    ])
    .describe('The SDK operation to get a snippet for.'),
};

const SNIPPETS: Record<string, string> = {
  'sdk-init': `// SDK client initialization. Do this once per app, export a singleton.
import { BrainerceClient } from 'brainerce';

export const client = new BrainerceClient({
  // Read either env var name (the new one is preferred; the old one is a soft
  // alias kept for backwards compatibility — both are accepted by the SDK).
  salesChannelId:
    process.env.BRAINERCE_SALES_CHANNEL_ID! ?? process.env.BRAINERCE_CONNECTION_ID!, // vc_*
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
// Variants expose attributes as a flat object: { color: 'Red', size: 'M' }.
// NOT 'options' — that field does not exist on ProductVariant.
import { getVariantPrice, getStockStatus, getVariantOptions } from 'brainerce';
import type { Product, ProductVariant } from 'brainerce';

function selectVariant(product: Product, selections: Record<string, string>) {
  // selections = { size: 'M', color: 'Red' }  (keys match variant.attributes keys)
  const variant = product.variants?.find((v) =>
    Object.entries(selections).every(([k, val]) => v.attributes?.[k] === val)
  );
  if (!variant) return null;

  const price = getVariantPrice(variant, product.basePrice); // string, fallback-aware
  const stock = getStockStatus(variant.inventory); // 'in-stock' | 'low-stock' | 'out-of-stock' | 'unavailable'
  const canPurchase = variant.inventory?.canPurchase !== false;

  // Switch the main product image to the variant's image if it has one
  const image = variant.image ?? product.images?.[0];

  return { variant, price, stock, canPurchase, image };
}

// Build the option picker by iterating product.variants and grouping
// variant.attributes into { color: ['Red', 'Blue'], size: ['S','M','L'] }.
// For each variant you can also call getVariantOptions(variant) which returns
// the same key/value pairs as an array with translated names when setLocale() is active.
// For swatch metadata (color hex, dual-color, image), use the
// 'variant-selector-swatches' operation instead.`,

  'variant-selector-swatches': `// Variant picker that mixes color swatches and text buttons in one product.
// Uses product.productAttributeOptions[] — the merchant-configured swatch
// metadata. displayType is the AttributeDisplayType Prisma enum, one of:
//   'DEFAULT'       — plain text button
//   'COLOR_SWATCH'  — swatchColor (+ optional swatchColor2 dual-color gradient)
//   'IMAGE_SWATCH'  — swatchImageUrl thumbnail
//   'MIXED_SWATCH'  — per-option hybrid: image if swatchImageUrl is set,
//                     otherwise fall back to swatchColor
// getProductSwatches() groups options by attribute name so you can render each
// attribute with its own displayType — a single product can have Color as
// swatches AND Size as text buttons.
import { getProductSwatches } from 'brainerce';
import type { Product } from 'brainerce';

function VariantPicker({
  product,
  selections,
  onSelect,
}: {
  product: Product;
  selections: Record<string, string>;
  onSelect: (attrName: string, value: string) => void;
}) {
  const groups = getProductSwatches(product);
  // groups: [{ attributeName, displayType, options: [{ name, swatchColor, swatchColor2, swatchImageUrl }] }]

  return (
    <>
      {groups.map((group) => (
        <div key={group.attributeName}>
          <label>{group.attributeName}: {selections[group.attributeName] ?? ''}</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {group.options.map((opt) => {
              const selected = selections[group.attributeName] === opt.name;
              const onClick = () => onSelect(group.attributeName, opt.name);

              // COLOR_SWATCH: round button. swatchColor2 = dual-color gradient.
              if (group.displayType === 'COLOR_SWATCH' && opt.swatchColor) {
                const bg = opt.swatchColor2
                  ? \`linear-gradient(135deg, \${opt.swatchColor} 50%, \${opt.swatchColor2} 50%)\`
                  : opt.swatchColor;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    title={opt.name}
                    aria-pressed={selected}
                    onClick={onClick}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      background: bg,
                      outline: selected ? '2px solid black' : 'none',
                    }}
                  />
                );
              }

              // IMAGE_SWATCH: square thumbnail.
              if (group.displayType === 'IMAGE_SWATCH' && opt.swatchImageUrl) {
                return (
                  <button key={opt.name} type="button" onClick={onClick} aria-pressed={selected}>
                    <img src={opt.swatchImageUrl} alt={opt.name} width={40} height={40} />
                  </button>
                );
              }

              // MIXED_SWATCH: per-option hybrid (image wins if present).
              if (group.displayType === 'MIXED_SWATCH') {
                if (opt.swatchImageUrl) {
                  return (
                    <button key={opt.name} type="button" onClick={onClick} aria-pressed={selected}>
                      <img src={opt.swatchImageUrl} alt={opt.name} width={40} height={40} />
                    </button>
                  );
                }
                if (opt.swatchColor) {
                  const bg = opt.swatchColor2
                    ? \`linear-gradient(135deg, \${opt.swatchColor} 50%, \${opt.swatchColor2} 50%)\`
                    : opt.swatchColor;
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      title={opt.name}
                      aria-pressed={selected}
                      onClick={onClick}
                      style={{ width: 36, height: 36, borderRadius: '50%', background: bg }}
                    />
                  );
                }
              }

              // DEFAULT (or any swatch type missing its data): text button.
              return (
                <button key={opt.name} type="button" onClick={onClick} aria-pressed={selected}>
                  {opt.name}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}

// After the user picks a value, find the matching ProductVariant:
//   product.variants?.find((v) =>
//     Object.entries(selections).every(([k, val]) => v.attributes?.[k] === val)
//   )
// Then read variant.price, variant.image, variant.inventory.canPurchase
// to update the rest of the PDP.`,

  'checkout-address-and-shipping': `// Step 1-3 of the checkout flow. Never reorder or skip.
import { client } from './brainerce';

// 1. Submit the address + email. Email is REQUIRED on the DTO.
const { checkout, rates } = await client.setShippingAddress(checkoutId, {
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
// rates = available shipping rates; checkout = updated checkout object

// 2. Let the customer pick one of the returned rates.
const chosen = rates[0]; // user selection
await client.selectShippingMethod(checkoutId, chosen.id);

// 3. Re-fetch the checkout to get updated totals (tax may change after address).
const checkout = await client.getCheckout(checkoutId);
// Display checkout.lineItems, checkout.shippingAmount, checkout.taxAmount,
// checkout.totalAmount — NOT cart.items / cart.total.`,

  'checkout-payment-providers': `// Fetch configured payment providers for this checkout.
import { client } from './brainerce';

const { providers, hasPayments, defaultProvider } = await client.getPaymentProviders();
// each provider: { id, provider, name, publicKey, supportedMethods, testMode,
//                  isDefault, methodType, presentation, isAdditive, clientSdk? }
//
// methodType splits providers into ONE primary card processor (CREDIT_CARD, the
// defaultProvider that settles the order) and additive methods (isAdditive:true,
// e.g. PayPal as a WALLET). Render additive methods as express buttons ABOVE the
// card form — they sit alongside the primary, never replace it. Call
// createPaymentIntent({ providerId }) with the tapped provider's id. (Wallet-only
// store: with no card processor, the wallet becomes defaultProvider and stands alone.)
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

  'checkout-stripe-confirm': `// Stripe confirm flow. Requires @stripe/stripe-js.
import { loadStripe } from '@stripe/stripe-js';
import { client } from './brainerce';

const stripe = await loadStripe(stripePublicKey);
if (!stripe) throw new Error('Stripe failed to load');

// Create a payment intent — returns clientSecret for Stripe Elements.
const intent = await client.createPaymentIntent(checkoutId, {
  successUrl: \`\${window.location.origin}/order-confirmation?checkoutId=\${checkoutId}\`,
  cancelUrl: \`\${window.location.origin}/checkout?error=cancelled\`,
});

// Use Stripe Elements to confirm:
const result = await stripe.confirmCardPayment(intent.clientSecret, {
  payment_method: { card: cardElement },
});

if (result.error) {
  // Show result.error.message to the user
  return;
}

// Success — redirect to confirmation page.
// The confirmation page runs handlePaymentSuccess + waitForOrder.
window.location.assign(\`/order-confirmation?checkoutId=\${checkoutId}\`);`,

  'checkout-paypal-confirm': `// PayPal confirm flow. Use the PayPal JS SDK (render a PayPal button component).
import { client } from './brainerce';

// Create a payment intent first — for PayPal this returns the PayPal order ID.
const intent = await client.createPaymentIntent(checkoutId, {
  successUrl: \`\${window.location.origin}/order-confirmation?checkoutId=\${checkoutId}\`,
  cancelUrl: \`\${window.location.origin}/checkout?error=cancelled\`,
});

// Render a PayPal button using intent.clientSdk (provider SDK config).
// When the PayPal button's onApprove fires, redirect to confirmation:
function onPayPalApprove() {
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
  const result = await client.registerCustomer(input);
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
  const result = await client.loginCustomer(email, password);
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

// Step 1: Get available provider names (strings: 'GOOGLE', 'FACEBOOK', 'GITHUB')
const { providers } = await client.getAvailableOAuthProviders();

// Step 2: For each provider, fetch the authorization URL, then redirect.
// Call this when the user clicks a provider button:
async function redirectToOAuth(provider: string) {
  const { authorizationUrl } = await client.getOAuthAuthorizeUrl(provider, {
    redirectUrl: \`\${window.location.origin}/auth/callback\`,
  });
  window.location.href = authorizationUrl; // full-page redirect, NOT a popup
}

// Step 3: On your /auth/callback route, read token from URL params:
const params = new URLSearchParams(window.location.search);
const oauthError = params.get('oauth_error');
const token = params.get('token');
if (oauthError) {
  window.location.href = '/login?error=' + encodeURIComponent(oauthError);
} else if (token) {
  client.setCustomerToken(token);
  window.location.href = '/account';
}`,

  'coupon-apply-and-remove': `// Coupon input. Build the UI even if no coupons exist today — it auto-hides.
// IMPORTANT: use applyCheckoutCoupon when a checkoutId is available (checkout page).
// Using applyCoupon after checkout creation does NOT update the checkout total.
import { client } from './brainerce';

// On cart page (no checkout session yet)
async function applyCouponToCart(cartId: string, code: string) {
  try {
    const cart = await client.applyCoupon(cartId, code);
    return { ok: true, cart };
  } catch (err) {
    // Invalid / expired / minimum not met. Surface the specific error.
    return { ok: false, error: (err as Error).message };
  }
}

async function removeCouponFromCart(cartId: string) {
  return client.removeCoupon(cartId);
}

// On checkout page (checkout session already exists — always prefer this)
async function applyCouponToCheckout(checkoutId: string, code: string) {
  try {
    const checkout = await client.applyCheckoutCoupon(checkoutId, code);
    return { ok: true, checkout }; // checkout.total is already updated
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

async function removeCouponFromCheckout(checkoutId: string) {
  return client.removeCheckoutCoupon(checkoutId);
}`,

  'reservation-countdown': `// Reservation countdown. Use the SDK's expiry timestamp — do NOT invent
// your own timer state.
import { client } from './brainerce';

function getRemainingMs(cart: { reservation?: { expiresAt?: string } }): number {
  if (!cart.reservation?.expiresAt) return 0;
  const expiry = new Date(cart.reservation.expiresAt).getTime();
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
    const { products } = await client.getSearchSuggestions(query);
    onResults(products);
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

// For RTL direction, do not hardcode the locale list. Ask the SDK:
//   const dir = client.getStoreDirection(currentLocale); // 'ltr' | 'rtl'
//   document.documentElement.setAttribute('dir', dir);
// (Or in React: <html dir={dir}>...</html>.)`,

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

  'modifier-groups-render': `// Render modifier groups on the product detail page (toppings / sauce /
// build-your-own). The data lives on product.modifierGroups — only present
// for restaurant / customizable products.
import { useState } from 'react';
import type { ModifierGroup, Product } from 'brainerce';

function ModifierGroups({ product }: { product: Product }) {
  const groups: ModifierGroup[] = product.modifierGroups ?? [];
  if (groups.length === 0) return null; // not a customizable product

  // Local state: selected modifier IDs per group, in click-order.
  const [selections, setSelections] = useState<Record<string, string[]>>(() =>
    buildInitialSelections(groups)
  );

  return (
    <>
      {groups.map((group) => {
        // PRD §7.2.2: max === 0 means "hidden for this variant" — skip entirely.
        if (group.max === 0) return null;

        const isSingle = group.selectionType === 'SINGLE';
        const inputType = isSingle ? 'radio' : 'checkbox';
        const sorted = [...group.modifiers].sort((a, b) => a.position - b.position);
        const picks = selections[group.id] ?? [];
        const usedFree = Math.min(picks.length, group.freeQuantity);

        const toggle = (modifierId: string, checked: boolean) => {
          setSelections((prev) => {
            const cur = prev[group.id] ?? [];
            if (isSingle) return { ...prev, [group.id]: checked ? [modifierId] : [] };
            if (checked) {
              if (group.max != null && cur.length >= group.max) return prev; // at cap
              return { ...prev, [group.id]: [...cur, modifierId] };
            }
            return { ...prev, [group.id]: cur.filter((id) => id !== modifierId) };
          });
        };

        return (
          <fieldset key={group.id}>
            <legend>
              {group.name}{group.required && ' *'}
            </legend>
            {group.freeQuantity > 0 && (
              <p>{usedFree} of {group.freeQuantity} free</p>
            )}
            {sorted.map((m) => (
              <label key={m.id}>
                <input
                  type={inputType}
                  name={\`mg-\${group.id}\`}
                  value={m.id}
                  checked={picks.includes(m.id)}
                  disabled={!m.available}
                  onChange={(e) => toggle(m.id, e.target.checked)}
                />
                {m.name}
                {parseFloat(m.priceDelta) !== 0 && (
                  <span> {parseFloat(m.priceDelta) > 0 ? '+' : ''}{m.priceDelta}</span>
                )}
                {!m.available && <span> (Sold out)</span>}
              </label>
            ))}
          </fieldset>
        );
      })}
    </>
  );
}

// Initial state: prefer per-attach defaultModifierIds; fall back to
// modifier.isDefault flags. Filter sold-out modifiers.
function buildInitialSelections(groups: ModifierGroup[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const group of groups) {
    if (group.max === 0) continue;
    const fromAttach = group.defaultModifierIds ?? [];
    const fromIsDefault = group.modifiers
      .filter((m) => m.isDefault && m.available)
      .map((m) => m.id);
    const merged =
      fromAttach.length > 0
        ? fromAttach.filter((id) => group.modifiers.some((m) => m.id === id && m.available))
        : fromIsDefault;
    const capped = group.selectionType === 'SINGLE' ? merged.slice(0, 1) : merged;
    if (capped.length > 0) out[group.id] = capped;
  }
  return out;
}

// PRICE-DELTA RULES:
// - "5.00"  → +$5 added to unit price
// - "-2.00" → downsell: subtracts $2; never consumes a free slot
// - "0.00"  → free option; render no price label
// Server enforces unitPrice >= 0; rejects negative deltas combined with
// referencedProductId. Do NOT compute the line total client-side — the
// server runs free-allocation and returns cart.items[i].unitPrice.

`,

  'cart-add-with-selections': `// Pass modifier-group selections on add-to-cart. The server validates
// against the effective rules and computes the final unitPrice (base +
// paid modifiers, after the free-allocation policy runs).
import { client } from './brainerce';
import type { ModifierSelection } from 'brainerce';

async function addPizzaToCart(
  productId: string,
  variantId: string,
  selectionsByGroup: Record<string, string[]>
) {
  // Adapter: shape used in component state → wire format the SDK accepts.
  const selections: ModifierSelection[] = Object.entries(selectionsByGroup)
    .filter(([, modifierIds]) => modifierIds.length > 0)
    .map(([modifierGroupId, modifierIds]) => ({ modifierGroupId, modifierIds }));

  // modifierIds is in CLICK-ORDER — used by the SELECTION_ORDER free-allocation
  // policy. Don't sort it; preserve the order the customer clicked.

  const cart = await client.smartAddToCart({
    productId,
    variantId,
    quantity: 1,
    selections,
  });

  // Read the snapshot back off the new cart line.
  const line = cart.items[cart.items.length - 1];
  // line.modifiers  → CartItemModifierLine[] with { modifierId, name, priceDelta, freeApplied }
  // line.modifiersTotal → decimal string of paid (non-free) deltas
  // line.unitPrice  → final unit price including all paid modifiers
  console.log('Free applied:', line.modifiers?.filter((m) => m.freeApplied).map((m) => m.name));
}

// EDITING SELECTIONS LATER (PRD §7.2.3 — idempotent replacement):
// PATCH the cart item with a fresh selections array. The server deletes ALL
// existing CartItemModifier rows and recreates them in the same transaction.
// To leave selections untouched (e.g., quantity-only update), omit them.
async function changeToppings(cartId: string, itemId: string, newToppingIds: string[]) {
  await client.updateCartItem(cartId, itemId, {
    quantity: 1,
    selections: [{ modifierGroupId: 'mg_toppings', modifierIds: newToppingIds }],
  });
}

// NESTED COMBOS (depth ≤ 3): when a picked modifier carries
// referencedProductId, fetch that product's own modifierGroups, collect the
// nested selections, and pass them keyed by the PARENT modifier id.
async function addCombo(productId: string, mainBurger: string) {
  await client.smartAddToCart({
    productId,
    quantity: 1,
    selections: [
      { modifierGroupId: 'mg_main',  modifierIds: [mainBurger] }, // the burger
      { modifierGroupId: 'mg_drink', modifierIds: ['m_cola'] },
    ],
    nestedByModifierId: {
      [mainBurger]: [
        { modifierGroupId: 'mg_doneness', modifierIds: ['m_medium'] },
        { modifierGroupId: 'mg_cheese',   modifierIds: ['m_cheddar'] },
      ],
    },
  });
}`,

  'modifier-validation-error-handling': `// Surface MODIFIER_VALIDATION_FAILED to the user. The SDK throws
// BrainerceError on HTTP 400; the structured envelope is on .details.
import { client } from './brainerce';
import type { ModifierSelection } from 'brainerce';

interface ModifierValidationError {
  code:
    | 'REQUIRED_GROUP_MISSING'
    | 'MIN_SELECTIONS_NOT_MET'
    | 'MAX_SELECTIONS_EXCEEDED'
    | 'SINGLE_GROUP_MULTIPLE_PICKS'
    | 'UNKNOWN_MODIFIER'
    | 'UNKNOWN_GROUP'
    | 'MODIFIER_DISABLED_FOR_VARIANT'
    | 'MODIFIER_NOT_AVAILABLE'
    | 'NESTED_DEPTH_EXCEEDED'
    | 'NESTED_REQUIRES_PRODUCT_REF'
    | 'INVALID_PRICE_DELTA'
    | 'MODIFIER_PRICE_FLOOR_VIOLATED';
  message: string;
  modifierGroupId?: string;
  modifierId?: string;
}

async function tryAddToCart(productId: string, selections: ModifierSelection[]) {
  try {
    await client.smartAddToCart({ productId, quantity: 1, selections });
    return { ok: true as const };
  } catch (err) {
    const e = err as {
      statusCode?: number;
      details?: { code?: string; errors?: ModifierValidationError[] };
    };

    if (e.statusCode === 400 && e.details?.code === 'MODIFIER_VALIDATION_FAILED') {
      // Surface each issue inline. groupId / modifierId let you highlight the
      // specific control the customer needs to fix.
      const issues = e.details.errors ?? [];
      const messages = issues.map((i) => formatIssue(i));
      return { ok: false as const, issues, messages };
    }

    // Some other error (network, 500, etc.) — re-throw to a generic handler.
    throw err;
  }
}

function formatIssue(issue: ModifierValidationError): string {
  switch (issue.code) {
    case 'REQUIRED_GROUP_MISSING':
      return 'Please pick at least one option from this group.';
    case 'MIN_SELECTIONS_NOT_MET':
    case 'MAX_SELECTIONS_EXCEEDED':
    case 'SINGLE_GROUP_MULTIPLE_PICKS':
      return issue.message; // server's message already says "Pick at least N" / "Pick at most N"
    case 'UNKNOWN_MODIFIER':
    case 'UNKNOWN_GROUP':
    case 'MODIFIER_DISABLED_FOR_VARIANT':
    case 'MODIFIER_NOT_AVAILABLE':
      // The catalog moved under us — refetch the product and ask the customer
      // to re-pick. These codes mean the option simply isn't valid anymore.
      return 'This option is no longer available — please refresh.';
    case 'NESTED_DEPTH_EXCEEDED':
    case 'NESTED_REQUIRES_PRODUCT_REF':
      return issue.message; // bug in your renderer — never go past 3 levels
    case 'INVALID_PRICE_DELTA':
      return issue.message; // shouldn't happen for SDK callers — server-validated on save
    case 'MODIFIER_PRICE_FLOOR_VIOLATED':
      // The server reports a generic message — internals never leak. Show a
      // friendly error and let the customer remove a downsell.
      return 'Cannot apply more discounts on this item.';
  }
}

// CLIENT-SIDE PRE-FLIGHT (UX):
// You can mirror these checks before calling addToCart to give faster
// feedback, but the SERVER is authoritative. Always treat the 400 envelope
// as the source of truth.
function preflightSelections(
  groups: { id: string; name: string; min: number; max?: number | null; required: boolean; selectionType: 'SINGLE' | 'MULTIPLE'; }[],
  selections: Record<string, string[]>
): string | null {
  for (const g of groups) {
    if (g.max === 0) continue; // disabled-for-variant
    const picks = selections[g.id] ?? [];
    if (g.required && picks.length === 0) return \`\${g.name} is required\`;
    if (picks.length < g.min) return \`Pick at least \${g.min} from \${g.name}\`;
    if (g.max != null && picks.length > g.max) return \`Pick at most \${g.max} from \${g.name}\`;
    if (g.selectionType === 'SINGLE' && picks.length > 1) return \`Only one option allowed in \${g.name}\`;
  }
  return null;
}`,

  'checkout-price-drift': `// PRICE_DRIFT — a product's price changed between add-to-cart and checkout.
// The server returns HTTP 400 with code "PRICE_DRIFT" when it detects that
// the stored unitPrice no longer matches the live price.
//
// Strategy: catch the error → show "prices updated" dialog →
// call refreshCartSnapshots() to re-snapshot all live prices →
// retry createCheckout once.

import { client } from './brainerce-client';

interface CheckoutOptions {
  cartId: string;
}

async function createCheckoutSafe(opts: CheckoutOptions) {
  try {
    // createCheckout only takes cartId (+ optional customerId, selectedItemIds).
    // Shipping address, shipping method, and payment are set via separate calls.
    return await client.createCheckout({ cartId: opts.cartId });
  } catch (err: unknown) {
    if (!isApiError(err, 'PRICE_DRIFT')) throw err;

    // Prices changed — refresh snapshots then retry once.
    // refreshCartSnapshots updates every cart item's unitPrice to the current
    // live price (base price + any modifier deltas) so the next checkout call
    // will pass the drift guard.
    await client.refreshCartSnapshots(opts.cartId);

    // After refreshing, re-fetch the cart so your UI shows the updated prices
    // before you retry, giving the customer a chance to review.
    const updatedCart = await client.getCart(opts.cartId);

    // Signal to the UI layer that prices changed so it can show a dialog.
    throw Object.assign(new Error('PRICES_UPDATED'), {
      code: 'PRICES_UPDATED',
      updatedCart,
    });
  }
}

function isApiError(err: unknown, code: string): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: string }).code === code
  );
}

// --- UI integration example (framework-neutral) ---
//
// async function handlePlaceOrder() {
//   try {
//     const checkout = await createCheckoutSafe({ cartId, ... });
//     router.push(\`/order-confirmation?checkoutId=\${checkout.id}\`);
//   } catch (err: unknown) {
//     if (isApiError(err, 'PRICES_UPDATED')) {
//       const { updatedCart } = err as { updatedCart: Cart };
//       showPricesUpdatedDialog(updatedCart); // show diff, let user confirm
//       return;
//     }
//     showGenericError(err);
//   }
// }
//
// The dialog should:
//   1. Show which items changed price (compare old vs new unitPrice)
//   2. Offer "Continue with new prices" (calls createCheckoutSafe again)
//      and "Go back to cart" (returns to cart page)
//   3. NOT silently retry — the customer must acknowledge the price change.`,

  'cart-item-modifier-display': `// Rendering cart items that have modifier selections.
// Each cart item has a \`modifiers\` array — each entry records the modifier
// name, the price delta at time of add-to-cart, and whether it was free
// (inside the group's freeQuantity allowance).
//
// Typical display:
//   Margherita                         ₪45.00
//     Extra cheese +₪5.00
//     Mushrooms     free
//     No onions     —
//   ─────────────────────────────────────────
//   Base ₪45.00 + Modifiers ₪5.00 = ₪50.00

import { formatPrice } from 'brainerce';

interface CartItemModifier {
  modifierId: string;
  name: string;
  priceDeltaAtTime: number; // in store currency units, e.g. 5.00
  freeApplied: boolean;     // true when inside the group's freeQuantity
}

interface CartItem {
  id: string;
  name: string;
  unitPrice: number;        // base + all chargeable modifier deltas, as stored
  quantity: number;
  modifiers?: CartItemModifier[];
  currency: string;         // e.g. 'ILS', 'USD'
}

function renderCartItem(item: CartItem): string {
  const currency = item.currency;
  const lines: string[] = [];

  lines.push(\`\${item.name}  \${formatPrice(item.unitPrice, { currency })}\`);

  const chargeableModifiers = (item.modifiers ?? []).filter(
    (m) => !m.freeApplied && m.priceDeltaAtTime !== 0
  );
  const freeModifiers = (item.modifiers ?? []).filter((m) => m.freeApplied);
  const zeroModifiers = (item.modifiers ?? []).filter(
    (m) => !m.freeApplied && m.priceDeltaAtTime === 0
  );

  for (const m of chargeableModifiers) {
    const sign = m.priceDeltaAtTime > 0 ? '+' : '';
    lines.push(\`  \${m.name}  \${sign}\${formatPrice(m.priceDeltaAtTime, { currency })}\`);
  }
  for (const m of freeModifiers) {
    lines.push(\`  \${m.name}  free\`);
  }
  for (const m of zeroModifiers) {
    lines.push(\`  \${m.name}  —\`);
  }

  // Price breakdown: only show when there are chargeable modifiers
  const modifiersTotal = chargeableModifiers.reduce(
    (sum, m) => sum + m.priceDeltaAtTime,
    0
  );
  if (modifiersTotal !== 0) {
    // unitPrice already includes modifiers — derive base for display only
    const basePrice = item.unitPrice - modifiersTotal;
    const base = formatPrice(basePrice, { currency }) as string;
    const mods = formatPrice(modifiersTotal, { currency }) as string;
    const total = formatPrice(item.unitPrice, { currency }) as string;
    lines.push(\`Base \${base} + Modifiers \${mods} = \${total}\`);
  }

  return lines.join('\\n');
}

// IMPORTANT: unitPrice already includes all chargeable modifier deltas.
// Do NOT add modifier prices on top of unitPrice when computing line totals —
// multiply unitPrice × quantity directly.
function lineTotal(item: CartItem): number {
  return item.unitPrice * item.quantity;
}`,

  'product-reviews': `// Purchaser-only reviews. Customer must be logged in AND have purchased
// the product. The component switches between sign-in CTA / not-eligible /
// submit form / edit form based on getMyProductReview().
import { getClient, getServerClient } from '@/lib/brainerce';
import { checkAuthStatus } from '@/lib/auth';
import type { Product, ProductReview, MyProductReview } from 'brainerce';

// Server component — fetches existing reviews + emits JSON-LD aggregateRating.
export async function ProductReviewsSection({ product }: { product: Product }) {
  const { data } = await getServerClient().listProductReviews(product.id, { page: 1, limit: 20 });

  return (
    <section>
      <h2>Reviews ({product.reviewCount ?? 0})</h2>
      {data.length === 0 && <p>No reviews yet.</p>}
      {data.map((r) => (
        <article key={r.id}>
          <strong>{r.authorName}</strong>
          {r.verifiedPurchase && <span> · Verified purchase</span>}
          <div>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
          {r.body && <p>{r.body}</p>}
        </article>
      ))}
      <ReviewForm productId={product.id} />
    </section>
  );
}

// JSON-LD — emit aggregateRating only when there is data
function productJsonLd(product: Product, url: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.images?.[0]?.url,
    url,
    sku: product.sku ?? product.id,
    ...(product.reviewCount && product.reviewCount > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.avgRating,
        reviewCount: product.reviewCount,
        bestRating: 5,
        worstRating: 1,
      },
    }),
  };
}

// Client-side form
'use client';
import { useEffect, useState } from 'react';

type Stage =
  | { kind: 'loading' }
  | { kind: 'signed_out' }
  | { kind: 'not_eligible'; reason: MyProductReview['reason'] }
  | { kind: 'submit' }
  | { kind: 'edit'; review: ProductReview };

function ReviewForm({ productId }: { productId: string }) {
  const [stage, setStage] = useState<Stage>({ kind: 'loading' });
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const auth = await checkAuthStatus();
      if (!auth.isLoggedIn) return setStage({ kind: 'signed_out' });
      const me = await getClient().getMyProductReview(productId);
      if (!me.eligible) return setStage({ kind: 'not_eligible', reason: me.reason });
      if (me.myReview) {
        setRating(me.myReview.rating);
        setBody(me.myReview.body ?? '');
        return setStage({ kind: 'edit', review: me.myReview });
      }
      setStage({ kind: 'submit' });
    })();
  }, [productId]);

  if (stage.kind === 'loading') return <p>Loading…</p>;
  if (stage.kind === 'signed_out')
    return <p><a href="/account/login">Sign in</a> to leave a review.</p>;
  if (stage.kind === 'not_eligible')
    return <p>Only customers who purchased this product can leave a review.</p>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const client = getClient();
    const input = { rating, body: body || undefined };
    try {
      if (stage.kind === 'edit') {
        await client.updateMyProductReview(productId, input);
      } else {
        await client.submitProductReview(productId, input);
      }
      window.location.reload();
    } catch (err: any) {
      if (err?.status === 403) setError('Only customers who purchased this product can leave a review.');
      else if (err?.status === 409) setError('You already reviewed this product.');
      else if (err?.status === 429) setError('Too many submissions. Please wait a moment.');
      else setError('Could not save your review. Please try again.');
    }
  }

  async function remove() {
    if (!confirm('Delete your review?')) return;
    await getClient().deleteMyProductReview(productId);
    window.location.reload();
  }

  return (
    <form onSubmit={submit}>
      <h3>{stage.kind === 'edit' ? 'Edit your review' : 'Write a review'}</h3>
      <div>
        {[1,2,3,4,5].map(n => (
          <button type="button" key={n} onClick={() => setRating(n)}>
            {n <= rating ? '★' : '☆'}
          </button>
        ))}
      </div>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} />
      <button type="submit">{stage.kind === 'edit' ? 'Save changes' : 'Submit review'}</button>
      {stage.kind === 'edit' && (
        <button type="button" onClick={remove}>Delete review</button>
      )}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}`,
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
