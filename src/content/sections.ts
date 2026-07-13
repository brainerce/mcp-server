/**
 * SDK documentation sections — pure functions returning prompt text.
 * Copied from apps/backend/src/modules/ai-assistant/prompts/store-prompt-sections.ts
 * No NestJS dependencies — takes connectionId/currency and returns strings.
 */

// ---------------------------------------------------------------------------
// 1. Critical Rules
// ---------------------------------------------------------------------------
export function getCriticalRulesSection(): string {
  return `## ⚠️ CRITICAL RULES

❌ **NEVER:**
- Hardcode product data — \`const products = [{…}]\` will break everything
- Store products in localStorage — Brainerce IS the database
- Use \`as any\` or \`as unknown as\` — fix the type, don't hide it
- Create your own interfaces/types — ONLY use \`import type { … } from 'brainerce'\`
- Use \`submitGuestOrder()\` or \`createOrder()\` — these bypass payment
- Skip error/loading states — API calls CAN fail
- Use \`fetch()\` directly instead of SDK methods
- Use \`@apply group\` in CSS — add \`className="group"\` on the element instead
- Assume type structures — the SDK types ARE correct

✅ **ALWAYS:**
- Install SDK first: \`npm install brainerce\`
- Create \`lib/brainerce.ts\` as your data layer (setup code below)
- Use SDK types: \`import type { Product, Cart, Checkout } from 'brainerce'\`
- Use SDK helpers: \`getCartTotals\`, \`formatPrice\`, \`getProductPriceInfo\`, etc.
- Handle ALL states: loading, error, success for EVERY API call
- Persist cart ID in localStorage — users lose their cart otherwise
- Persist customer token after login — users get logged out otherwise
- Implement ALL pages listed in the checklist
- Implement payment with \`getPaymentProviders()\` — without this, customers cannot pay!`;
}

// ---------------------------------------------------------------------------
// 2. Type Quick Reference Table
// ---------------------------------------------------------------------------
export function getTypeQuickReference(): string {
  return `## TYPE QUICK REFERENCE (DO NOT SKIP!)

| Object | WRONG | CORRECT | Fix |
|--------|-------|---------|-----|
| Cart | \`cart.total\` | N/A | \`getCartTotals(cart).total\` |
| Cart | \`cart.discount\` | \`cart.discountAmount\` | string, use \`parseFloat()\` |
| CartItem | \`item.name\` | \`item.product.name\` | or \`getCartItemName(item)\` |
| CartItem | \`item.price\` | \`item.unitPrice\` | string, use \`parseFloat()\` |
| CartItem | \`item.image\` | N/A | \`getCartItemImage(item)\` |
| OrderItem | \`item.id\` | N/A | use \`productId\` + index as React key |
| OrderItem | \`item.product\` | \`item.name\` | OrderItem has NO \`.product\` |
| OrderItem | \`item.total\` | \`item.totalPrice\` | or \`parseFloat(item.price) * item.quantity\` |
| Order | \`order.trackingNumber\` | N/A | not on Order type; only on \`FulfillOrderDto\` |
| Order | \`order.total\` | \`order.totalAmount\` | \`total\` is optional alias, always use \`totalAmount\` |
| CheckoutLineItem | \`item.name\` | \`item.product.name\` | nested like CartItem |
| CheckoutLineItem | \`item.price\` | \`item.unitPrice\` | string |
| Product | \`product.categories[0]\` (string) | \`product.categories[0].name\` | array of \`{id, name}\` objects |
| Product | \`product.currency\` | N/A | use \`storeInfo.currency\` |
| Product | \`product.productType\` | \`product.type\` | \`"SIMPLE"\` or \`"VARIABLE"\` |
| Product | \`product.compareAtPrice\` | N/A | \`getProductPriceInfo(product).originalPrice\` |
| Address | \`address.state\` | \`address.region\` | |
| Address | \`address.address1\` | \`address.line1\` | |
| SetShippingAddress | no \`email\` | \`email\` is **required** | \`SetShippingAddressDto.email\` must be provided |
| ShippingRate | \`rate.estimatedDelivery\` | \`rate.estimatedDays\` | number, not string |
| PaginatedResponse | \`.orders\` | \`.data\` | \`.meta.total\` for count |
| OAuth | \`provider.name\` | \`provider\` | it IS the string: \`'GOOGLE' | 'FACEBOOK' | 'GITHUB'\` |
| OAuth | \`oauth.url\` | \`oauth.authorizationUrl\` | |
| Description | \`getDescriptionContent()\` | \`{ html } | { text } | null\` | check \`'html' in content\` before use |
| \`smartGetCart()\` | N/A | \`cart.id\` | returns \`CartWithIncludes\` (extends \`Cart\`); pass \`{ include: [...] }\` for extras |
| \`startGuestCheckout()\` | always use \`.checkoutId\` | check \`result.tracked\` | discriminated union |

**Rules:**
- All prices are **STRINGS** — always \`parseFloat()\` before math/comparison
- CartItem/CheckoutLineItem = **NESTED** (\`item.product.name\`, \`item.unitPrice\`)
- OrderItem = **FLAT** (\`item.name\`, \`item.price\`, \`item.totalPrice\`, \`item.image\`)
- Cart has NO \`.total\` — use \`getCartTotals(cart)\`
- \`getCartTotals()\` works with server \`Cart\` (all carts are server-side now)
- \`smartGetCart()\` returns \`CartWithIncludes\` — always a server cart; pass \`{ include: ['recommendations', 'upgrades', 'bundles'] }\` for extras
- \`startGuestCheckout()\` returns discriminated union — check \`result.tracked\` before \`.checkoutId\`
- \`SetShippingAddressDto.email\` is **required** — always include email

**Mandatory helpers (import from \`'brainerce'\`):**
\`getCartTotals\`, \`getCartItemName\`, \`getCartItemImage\`, \`formatPrice\`, \`getProductPriceInfo\`, \`getVariantPrice\`, \`getStockStatus\`, \`getVariantOptions\`, \`getProductSwatches\`, \`getDescriptionContent\`, \`getProductMetafieldValue\``;
}

// ---------------------------------------------------------------------------
// 3. SDK Setup
// ---------------------------------------------------------------------------
export function getSdkSetupSection(connectionId: string): string {
  return `## SDK Setup

\`\`\`bash
npm install brainerce
\`\`\`

\`\`\`typescript
// lib/brainerce.ts — create this file FIRST
import { BrainerceClient } from 'brainerce';

export const client = new BrainerceClient({
  salesChannelId: '${connectionId}',
});

// Cart helpers — save cart ID to localStorage
export function getCartId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('cartId');
}
export function setCartId(id: string): void { localStorage.setItem('cartId', id); }
export function clearCartId(): void { localStorage.removeItem('cartId'); }

// Customer token helpers — persist auth across page loads
export function setCustomerToken(token: string | null): void {
  if (token) {
    localStorage.setItem('customerToken', token);
    client.setCustomerToken(token);
  } else {
    localStorage.removeItem('customerToken');
    client.clearCustomerToken();
  }
}
export function restoreCustomerToken(): string | null {
  const token = localStorage.getItem('customerToken');
  if (token) client.setCustomerToken(token);
  return token;
}
export function isLoggedIn(): boolean {
  return !!localStorage.getItem('customerToken');
}
\`\`\`

### Get Store Info (ALWAYS call on app initialization)

\`\`\`typescript
import type { StoreInfo } from 'brainerce';

const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);

useEffect(() => {
  client.getStoreInfo().then(setStoreInfo).catch(console.error);
}, []);
// storeInfo.currency → use for all formatPrice() calls
// storeInfo.name, storeInfo.language, storeInfo.requireEmailVerification
\`\`\`

### Imports — Types & Helpers

\`\`\`typescript
import {
  BrainerceClient,
  // Types
  type Product, type ProductVariant, type Cart, type CartItem,
  type Checkout, type CheckoutLineItem, type Order, type OrderItem,
  type CustomerProfile, type CustomerAddress, type ShippingRate,
  type PaymentProvider, type PaymentIntent, type PaymentStatus,
  type SearchSuggestions, type ProductSuggestion, type CategorySuggestion,
  type OAuthAuthorizeResponse, type CustomerOAuthProvider,
  type ReservationInfo, type StoreInfo,
  type DiscountBanner, type ProductDiscountBadge, type CartNudge,
  type ProductRecommendation, type ProductRecommendationsResponse, type CartRecommendationsResponse,
  // Helpers (USE THESE!)
  formatPrice, getCartTotals, getProductPrice, getProductPriceInfo,
  getVariantPrice, getVariantOptions, getStockStatus,
  getCartItemName, getCartItemImage,
  getDescriptionContent, isHtmlDescription,
  getProductMetafieldValue, getProductCustomizationFields,
} from 'brainerce';
\`\`\`

### Available features — request each topic for full docs

| Topic | What it covers |
|-------|----------------|
| \`products\` | Catalog listing, search, PDP, variants, swatches, stock, attributes |
| \`cart\` | Guest + logged-in cart, add/remove/update, reservations |
| \`checkout\` | Guest + customer checkout, shipping, address |
| \`payment\` | Payment providers, intents, status polling, confirmation |
| \`auth\` | Customer sign-up, login, OAuth, email verification |
| \`discounts\` | Coupons, banners, nudges |
| \`recommendations\` | Cross-sell / upsell grids |
| \`reviews\` | Product reviews & ratings |
| \`inventory\` | Stock badges, reservation countdown |
| \`inquiries\` | Contact / custom forms |
| \`i18n\` | Multi-language, RTL |
| \`admin\` | Server-to-server admin API (products, orders, customers) |
| \`storefront-bot\` | **AI chat widget** — add Brainerce's AI shopping assistant to any page with one script tag or \`BrainerceBot.mount()\`. Answers product questions, shows recommendation cards, handles cart adds, opens escalation form. |
| \`content\` | Blog, articles, static pages |`;
}

// ---------------------------------------------------------------------------
// 4. Checkout Flow
// ---------------------------------------------------------------------------
export function getCheckoutFlowSection(_currency: string): string {
  return `## ⚠️ CHECKOUT FLOW (CRITICAL — READ CAREFULLY!)

### Guest vs Logged-In — THE #1 cause of "Cart not found" errors!

| User Type | Cart Location | Checkout Method | Get Checkout ID |
|-----------|---------------|-----------------|-----------------|
| **Guest** | localStorage | \`startGuestCheckout()\` | \`result.checkoutId\` (check \`result.tracked\` first!) |
| **Logged-in** | Server | \`createCheckout({ cartId })\` | \`checkout.id\` |

\`\`\`typescript
// ❌ THIS WILL FAIL for guest users — "Cart not found" error!
const cart = await client.smartGetCart();
await client.createCheckout({ cartId: cart.id }); // 💥 "__local__" doesn't exist on server!

// ✅ CORRECT — check user type first!
async function startCheckout() {
  const cart = await client.smartGetCart();

  if (client.isCustomerLoggedIn()) {
    const checkout = await client.createCheckout({ cartId: cart.id });
    return checkout.id;
  } else {
    const result = await client.startGuestCheckout();
    if (!result.tracked) throw new Error('Checkout tracking not enabled');
    return result.checkoutId;
  }
}
\`\`\`

### Full Checkout Flow (Multi-Provider)

1. Customer fills cart
2. Customer optionally applies coupon on cart page → \`applyCoupon(cartId, code)\`
3. Detect payment providers → \`getPaymentProviders()\`
4. Start checkout session (\`startGuestCheckout()\` or \`createCheckout()\`)
5. Set shipping address (includes required email) → \`setShippingAddress()\` — also pass \`notes\` from the **"Order notes" textarea that every checkout page should include by default** (optional field, max 2000 chars; lands on the order for the merchant)
6. Select shipping method → \`selectShippingMethod()\`
6b. (Optional) Set checkout custom fields → \`setCheckoutCustomFields()\` — surcharges auto-calculated
7. Create payment intent → \`createPaymentIntent()\` → returns \`{ clientSecret, provider }\`
8. Branch on the **\`clientSdk.renderType\`** returned by \`createPaymentIntent()\` — NEVER hard-code by provider name. Values: \`'sdk-widget'\` (Stripe, PayPal, Grow), \`'iframe'\` (Cardcom hosted or Brainerce-hosted embed — detect via URL path), \`'redirect'\`, \`'sandbox'\`, \`'embedded-fields'\` (reserved).
9. **Order is created AUTOMATICALLY after payment succeeds (via webhook) — for ALL providers!**

### Checkout Page Component

\`\`\`typescript
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

function CheckoutPage() {
  const [paymentData, setPaymentData] = useState<{
    clientSecret: string; provider: string; checkoutId: string; clientSdk?: { renderType: string };
  } | null>(null);
  const [stripePromise, setStripePromise] = useState<ReturnType<typeof loadStripe> | null>(null);
  const [paypalClientId, setPaypalClientId] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  // Optional "Order notes" textarea — render it on the checkout page by default
  const [orderNotes, setOrderNotes] = useState('');

  useEffect(() => { startCheckout(); }, []);

  async function startCheckout() {
    try {
      const cart = client.getLocalCart();
      if (!cart.customer?.email) { window.location.href = '/cart?error=email_required'; return; }
      if (!cart.shippingAddress) { window.location.href = '/cart?error=address_required'; return; }
      if (cart.items.length === 0) { window.location.href = '/cart?error=cart_empty'; return; }

      // Step 1: Detect available payment providers
      const { hasPayments, providers } = await client.getPaymentProviders();
      if (!hasPayments) { setError('Payment not configured. Contact the store owner.'); return; }
      const stripeProvider = providers.find(p => p.provider === 'stripe');
      const growProvider = providers.find(p => p.provider === 'grow');
      const paypalProvider = providers.find(p => p.provider === 'paypal');

      // Step 2: Start tracked checkout
      const checkoutResult = await client.startGuestCheckout();
      if (!checkoutResult.tracked) { setError('Checkout tracking not enabled'); return; }
      const checkoutId = checkoutResult.checkoutId;

      // Step 3: Set shipping address (email is REQUIRED) — returns available shipping rates!
      const { checkout: checkoutData, rates } = await client.setShippingAddress(checkoutId, {
        email: cart.customer.email,
        firstName: cart.shippingAddress.firstName,
        lastName: cart.shippingAddress.lastName,
        line1: cart.shippingAddress.line1,
        line2: cart.shippingAddress.line2,
        city: cart.shippingAddress.city,
        region: cart.shippingAddress.region,  // NOT "state"!
        postalCode: cart.shippingAddress.postalCode,
        country: cart.shippingAddress.country,
        phone: cart.shippingAddress.phone,
        notes: orderNotes || undefined,  // from the "Order notes" textarea — include one by default
      });
      setCheckout(checkoutData);

      // Step 3b: Let customer pick a shipping method from the returned rates
      if (rates && rates.length > 0) {
        // Display rates to customer (each rate has: id, name, price, estimatedDays)
        // For simplicity, auto-select first — in your UI, show a radio/select list
        await client.selectShippingMethod(checkoutId, rates[0].id);
      }

      // Step 4: Create payment intent — returns provider type!
      // Pass saveCard: true when the customer ticked "save my card for next time" —
      // only honored for logged-in customers (not guests). The vaulted card then
      // appears in client.listSavedPaymentMethods(storeId, customerId) and can be
      // charged off-session via subscription / one-click checkout flows.
      const paymentIntent = await client.createPaymentIntent(checkoutId, {
        successUrl: \`\${window.location.origin}/order-confirmation?checkout_id=\${checkoutId}\`,
        cancelUrl: \`\${window.location.origin}/checkout?error=payment_cancelled\`,
        // saveCard: customerOptedIn,  // optional opt-in
      });

      setPaymentData({ clientSecret: paymentIntent.clientSecret, provider: paymentIntent.provider, checkoutId, clientSdk: paymentIntent.clientSdk });

      // Step 5: Initialize the correct payment provider
      if (paymentIntent.provider === 'stripe' && stripeProvider) {
        setStripePromise(loadStripe(stripeProvider.publicKey, { stripeAccount: stripeProvider.stripeAccountId }));
      } else if (paymentIntent.provider === 'paypal' && paypalProvider) {
        setPaypalClientId(paypalProvider.publicKey);
      }
      // Grow needs no client-side initialization — uses iframe
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start checkout');
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div>Loading checkout...</div>;
  if (error) return <div className="text-red-600">{error}</div>;
  if (!paymentData) return <div>Unable to initialize payment</div>;

  // Render payment UI based on provider
  if (paymentData.provider === 'sandbox') {
    return (
      <div className="text-center p-6 bg-amber-50 border border-amber-200 rounded-lg">
        <h3 className="font-semibold mb-2">Test Mode</h3>
        <p className="text-sm text-gray-600 mb-4">No real payment will be charged.</p>
        <button onClick={async () => {
          await client.completeGuestCheckout(checkoutId);
          window.location.href = \\\`/order-confirmation?checkout_id=\\\${checkoutId}\\\`;
        }} className="bg-amber-500 text-white px-6 py-2 rounded">
          Complete Test Order
        </button>
      </div>
    );
  }
  if (paymentData.clientSdk?.renderType === 'iframe') {
    return <PaymentIframe clientSecret={paymentData.clientSecret} checkoutId={paymentData.checkoutId} />;
  }
  if (paymentData.provider === 'paypal' && paypalClientId) {
    return <PayPalPaymentForm clientId={paypalClientId} orderId={paymentData.clientSecret} checkoutId={paymentData.checkoutId} />;
  }
  if (paymentData.provider === 'stripe' && stripePromise) {
    return (
      <Elements stripe={stripePromise} options={{ clientSecret: paymentData.clientSecret }}>
        <StripePaymentForm checkoutId={paymentData.checkoutId} />
      </Elements>
    );
  }
  return <div>Unable to initialize payment provider</div>;
}
\`\`\`

### Stripe Payment Form

\`\`\`typescript
// npm install @stripe/stripe-js @stripe/react-stripe-js
function StripePaymentForm({ checkoutId }: { checkoutId: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true);
    setError(null);

    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: \`\${window.location.origin}/order-confirmation?checkout_id=\${checkoutId}\`,
      },
      redirect: 'if_required',
    });

    if (stripeError) { setError(stripeError.message || 'Payment failed'); setLoading(false); return; }
    window.location.href = \`/order-confirmation?checkout_id=\${checkoutId}\`;
  }

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      {error && <div className="text-red-600 mt-4 p-3 bg-red-50 rounded">{error}</div>}
      <button type="submit" disabled={!stripe || loading} className="w-full mt-4 bg-blue-600 text-white py-3 rounded disabled:opacity-50">
        {loading ? 'Processing...' : 'Pay Now'}
      </button>
    </form>
  );
}
\`\`\`

### Iframe-Based Providers (Cardcom, legacy Grow, etc.)

When \`clientSdk.renderType === 'iframe'\`, the payment intent returns a \`clientSecret\` which is a URL to load in an iframe. There are TWO flavors of iframe rendering you must handle:

**Flavor A — Brainerce-hosted embed (URL path contains \`/embed/\`):** The iframe loads a Brainerce-branded compact form (e.g. Cardcom OpenFields). Render it **INLINE** inside your checkout flow (next to the order summary) — NO modal, NO dark overlay. The embed page posts messages to resize itself and to request top-level navigation (e.g. for Bit express-pay buttons).

**Flavor B — Provider-hosted page (any other URL):** The iframe loads a full provider-branded page with its own header/chrome. Render inside a **modal overlay** so it doesn't fight your checkout layout.

Detect flavor by URL path — works across localhost/staging/prod without a domain list:

\`\`\`typescript
function PaymentIframe({ clientSecret, checkoutId }: { clientSecret: string; checkoutId: string }) {
  const [height, setHeight] = useState(540); // default before resize message arrives
  const isBrainerceEmbed = (() => {
    try { return new URL(clientSecret).pathname.includes('/embed/'); }
    catch { return false; }
  })();

  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      const data = e.data as { type?: string; height?: number; url?: string };
      if (data?.type === 'brainerce:resize' && typeof data.height === 'number') {
        setHeight(data.height);
      }
      if (data?.type === 'brainerce:redirect' && typeof data.url === 'string') {
        // Top-level navigation (e.g. Bit). ALWAYS validate against an allowlist
        // before navigating — never trust the URL blindly. The SDK ships with
        // a maintained list of payment-provider hosts; prefer it over a local
        // copy so 'npm update brainerce' picks up new providers automatically.
        if (isAllowedPaymentUrl(data.url)) { window.top!.location.href = data.url; }
      }
      if (data?.type === 'brainerce:payment-complete') {
        // Payment done — redirect to confirmation page which verifies server-side
        window.location.href = \`/order-confirmation?checkout_id=\${checkoutId}\`;
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [checkoutId]);

  if (isBrainerceEmbed) {
    // Inline: part of the checkout flow, no overlay
    return (
      <div className="w-full">
        <iframe
          src={clientSecret}
          style={{ width: '100%', height, border: 0, transition: 'height 0.2s ease-out' }}
          title="Payment"
          allow="payment"
        />
      </div>
    );
  }

  // Provider-hosted page: modal overlay
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 py-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl mx-4">
        <iframe
          src={clientSecret}
          style={{ width: '100%', height: '90vh', minHeight: 700, border: 0 }}
          title="Payment"
          allow="payment"
        />
      </div>
    </div>
  );
}

// Allowlist check is provided by the SDK — covers Stripe, PayPal, Cardcom,
// Meshulam, Grow, CreditGuard, plus Brainerce-hosted embed shells. To extend
// for a self-hosted PSP, pass { extraHosts: ['my-psp.example.com'] }.
import { isAllowedPaymentUrl } from 'brainerce';
\`\`\`

### PayPal Payment Form

\`\`\`typescript
// npm install @paypal/react-paypal-js
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';

function PayPalPaymentForm({ clientId, orderId, checkoutId }: { clientId: string; orderId: string; checkoutId: string }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      {error && <div className="text-red-600 mb-4">{error}</div>}
      <PayPalScriptProvider options={{ clientId, intent: 'capture' }}>
        <PayPalButtons
          style={{ layout: 'vertical', label: 'pay' }}
          createOrder={() => orderId}
          onApprove={async () => { window.location.href = \`/order-confirmation?checkout_id=\${checkoutId}\`; }}
          onError={(err) => { console.error('PayPal error:', err); setError('Payment failed.'); }}
          onCancel={() => setError('Payment was cancelled.')}
        />
      </PayPalScriptProvider>
    </div>
  );
}
\`\`\``;
}

// ---------------------------------------------------------------------------
// 4b. Checkout Custom Fields (optional surcharges step)
// ---------------------------------------------------------------------------
export function getCheckoutCustomFieldsSection(): string {
  return `## Checkout Custom Fields (Optional Step Between Shipping & Payment)

Some stores configure **custom fields** at checkout — e.g., gift wrapping, floor number for delivery, installation date, custom engraving. Each field can add a **surcharge** to the order total. The server filters by visibility (always / shipping-only / pickup-only / cart-products) and calculates surcharges automatically.

### When to Build This

Check capabilities first:
\`\`\`typescript
const caps = await fetch(\`/api/vc/\${connectionId}/capabilities\`).then(r => r.json());
if (caps.features.hasCheckoutCustomFields) {
  // Build the step described below
}
\`\`\`

If \`hasCheckoutCustomFields\` is true, you MUST build this step or customers will be charged surcharges they never saw.

### Where to Place It

After \`selectShippingMethod()\` (or pickup confirmation), BEFORE \`createPaymentIntent()\`. Pseudocode:

\`\`\`
address → shipping/pickup → custom-fields (NEW) → payment
\`\`\`

If the loaded fields array is empty for this checkout (visibility filters can hide all fields), **skip the step entirely** — go straight to payment with no UI flicker.

### Loading Field Definitions

\`\`\`typescript
import type { CheckoutCustomFieldDefinition } from 'brainerce';

const fields = await client.getCheckoutCustomFields(checkoutId);
if (fields.length === 0) {
  setStep('payment');  // Nothing to collect
  return;
}
\`\`\`

Each \`CheckoutCustomFieldDefinition\` has:
- \`key\` — the form field name to use in your state
- \`name\` — display label
- \`description\` — helper text (render below the input)
- \`type\` — \`'TEXT' | 'TEXTAREA' | 'NUMBER' | 'BOOLEAN' | 'SELECT' | 'DATE'\`
- \`required\` — boolean
- \`minLength\` / \`maxLength\` — for TEXT/TEXTAREA
- \`minValue\` / \`maxValue\` — for NUMBER
- \`options\` — \`Array<{value, label}>\` for SELECT
- \`pricing\` — never render this; the server uses it to compute surcharges

### Rendering All 6 Field Types

\`\`\`typescript
function CustomFieldsStep({ fields, values, onChange, onApply, loading }: {
  fields: CheckoutCustomFieldDefinition[];
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  onApply: () => void;
  loading?: boolean;
}) {
  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const value = values[field.key] ?? '';
        const label = (
          <label className="block text-sm font-medium">
            {field.name}{field.required && <span className="text-red-500"> *</span>}
          </label>
        );
        const help = field.description && (
          <p className="text-xs text-gray-500 mt-1">{field.description}</p>
        );

        switch (field.type) {
          case 'TEXT':
            return (
              <div key={field.key}>
                {label}
                <input
                  type="text"
                  value={value as string}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  required={field.required}
                  minLength={field.minLength ?? undefined}
                  maxLength={field.maxLength ?? undefined}
                  className="w-full border rounded px-3 py-2"
                />
                {help}
              </div>
            );
          case 'TEXTAREA':
            return (
              <div key={field.key}>
                {label}
                <textarea
                  value={value as string}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  required={field.required}
                  minLength={field.minLength ?? undefined}
                  maxLength={field.maxLength ?? undefined}
                  rows={3}
                  className="w-full border rounded px-3 py-2"
                />
                {help}
              </div>
            );
          case 'NUMBER':
            return (
              <div key={field.key}>
                {label}
                <input
                  type="number"
                  value={value as number}
                  onChange={(e) => onChange(field.key, e.target.valueAsNumber)}
                  required={field.required}
                  min={field.minValue ?? undefined}
                  max={field.maxValue ?? undefined}
                  className="w-full border rounded px-3 py-2"
                />
                {help}
              </div>
            );
          case 'BOOLEAN':
            return (
              <div key={field.key} className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={value === true}
                  onChange={(e) => onChange(field.key, e.target.checked)}
                  className="mt-1"
                />
                <div>{label}{help}</div>
              </div>
            );
          case 'SELECT':
            return (
              <div key={field.key}>
                {label}
                <select
                  value={value as string}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  required={field.required}
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="">— Select —</option>
                  {field.options?.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                {help}
              </div>
            );
          case 'DATE':
            return (
              <div key={field.key}>
                {label}
                <input
                  type="date"
                  value={value as string}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  required={field.required}
                  className="w-full border rounded px-3 py-2"
                />
                {help}
              </div>
            );
          default:
            return null;
        }
      })}

      <button
        type="button"
        onClick={onApply}
        disabled={loading}
        className="w-full bg-black text-white py-3 rounded"
      >
        {loading ? 'Updating…' : 'Continue to Payment'}
      </button>
    </div>
  );
}
\`\`\`

### Submitting Values & Recalculating Surcharges

\`\`\`typescript
async function applyCustomFields() {
  setLoading(true);
  try {
    // Server validates required + min/max + coerces types + recalculates totals
    const updated = await client.setCheckoutCustomFields(checkoutId, customFieldValues);
    setCheckout(updated);  // updated.surchargeAmount and updated.appliedSurcharges are now fresh
    setStep('payment');
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to save selections');
  } finally {
    setLoading(false);
  }
}
\`\`\`

### Order Summary — Show the Surcharges

**Critical:** if you don't render \`appliedSurcharges\`, customers will see a higher total with no explanation. Add this to your order summary above the total row:

\`\`\`typescript
{checkout.appliedSurcharges?.length > 0 && (
  <>
    {checkout.appliedSurcharges.map((s) => (
      <div key={s.key} className="flex justify-between text-sm text-gray-600">
        <span>{s.name}</span>
        <span>{formatPrice(s.amount, { currency })}</span>
      </div>
    ))}
  </>
)}
\`\`\`

\`checkout.surchargeAmount\` is a string (use \`parseFloat()\`); \`checkout.totalAmount\` already includes it.

### Notes

- The server filters fields by \`visibility\` (\`always\` / \`shipping\` / \`pickup\` / \`products\`) — your client just renders what \`getCheckoutCustomFields()\` returns.
- The server validates \`required\`, \`minLength\`/\`maxLength\`, \`minValue\`/\`maxValue\`, and SELECT options. Don't rely on client validation alone — surface server errors with a toast.
- If \`getCheckoutCustomFields()\` returns 0 fields, skip the step entirely. Don't render an empty UI.
`;
}

// ---------------------------------------------------------------------------
// 5. Payment Provider Detection
// ---------------------------------------------------------------------------
export function getPaymentProvidersSection(): string {
  return `## Payment Provider Detection (DO THIS FIRST on checkout page!)

\`\`\`typescript
const { hasPayments, providers, defaultProvider } = await client.getPaymentProviders();
if (!hasPayments) {
  // Show error: "Payment is not configured for this store"
  return;
}
// Primary vs additive (Shopify-parity): render wallets as express buttons ABOVE the card form.
const expressMethods = providers.filter(p => p.isAdditive);           // e.g. PayPal (WALLET)
const primary = defaultProvider && !defaultProvider.isAdditive ? defaultProvider : undefined;
\`\`\`

Each provider has: \`id\`, \`provider\` (flexible string — \`'stripe'\`, \`'grow'\`, \`'paypal'\`, \`'cardcom'\`, \`'morning'\`, \`'takbull'\`, \`'sandbox'\`, and future providers), \`name\`, \`publicKey\`, \`stripeAccountId\` (Stripe only), \`supportedMethods\`, \`testMode\`, \`isDefault\`, plus the taxonomy fields \`methodType\` (\`'CREDIT_CARD'\` = the single primary card processor that settles the order; \`'WALLET'\`/other = additive), \`isAdditive\`, and \`presentation\` (\`'card_form'\` | \`'express_button'\` | …).

**Primary vs. additive:** there is one primary card processor (the \`defaultProvider\`, \`isAdditive: false\`) plus any additive methods (\`isAdditive: true\`, e.g. PayPal). Render additive methods as accelerated-checkout **express buttons above** the card form — they sit alongside the primary, never replace it. Create the intent with the tapped provider's \`id\`. (Exception: a wallet-only store has no card processor, so its wallet becomes the \`defaultProvider\` and stands alone.)

The payment intent returned from \`createPaymentIntent()\` includes a \`clientSdk\` object whose \`renderType\` tells you exactly how to render — **branch on THAT, not on the provider name**:

- \`renderType: 'sdk-widget'\` — load \`clientSdk.scriptUrl\`, mount into \`<div id={clientSdk.containerId}>\`. Used by Stripe, PayPal, Grow. The SDK paints its own form in your DOM.
- \`renderType: 'iframe'\` — render \`<iframe src={clientSecret}>\`. Two flavors detected by URL path:
  - Path contains \`/embed/\` → Brainerce-hosted embed. Render **INLINE** (no modal). Listen for \`brainerce:resize\` / \`brainerce:redirect\` postMessages. Used by Cardcom (embedded mode).
  - Any other URL → provider-hosted page. Render inside a **modal**. Used by Cardcom (hosted mode), legacy Grow iframe.
- \`renderType: 'redirect'\` — \`window.location.href = URL\`. Customer completes payment off-site and returns via SuccessRedirectUrl.
- \`renderType: 'sandbox'\` — show a "Complete Test Order" button; call \`completeGuestCheckout(checkoutId)\`. Orders are \`isTestOrder: true\`. Appears when \`sandboxPaymentsEnabled\` is true.
- \`renderType: 'embedded-fields'\` — reserved for future Stripe-Elements-style pattern (PCI micro-iframes for card/CVV mounted directly into the merchant form). **No provider ships this today** — handle via a "not supported yet" fallback.

Provider-specific install notes:
- **Stripe:** \`npm install @stripe/stripe-js @stripe/react-stripe-js\` — \`loadStripe(publicKey, { stripeAccount })\`
- **PayPal:** \`npm install @paypal/react-paypal-js\` — \`PayPalScriptProvider\` + \`PayPalButtons\`
- **Grow:** No SDK needed — JS SDK loaded via \`clientSdk.scriptUrl\`. Supports credit cards, Bit, Apple Pay, Google Pay.
- **Cardcom:** No SDK needed — rendering driven by \`renderType: 'iframe'\` + the inline/modal branch above. Supports credit cards, Bit (when terminal provisions it), installments, 3D Secure.`;
}

// ---------------------------------------------------------------------------
// 5b. Saved Payment Methods (vaulted cards / off-session reuse)
// ---------------------------------------------------------------------------
export function getSavedPaymentMethodsSection(): string {
  return `## Saved Payment Methods (vaulted cards)

When a logged-in customer ticks "save my card for next time", the platform vaults the
card with the underlying provider and stores a reference. Vaulted cards can later be
charged off-session — typically via subscription / one-click checkout features built
on top of this foundation.

### Opt-in at checkout

Pass \`saveCard: true\` to \`createPaymentIntent\` when the customer chose to save.
**Only honored for logged-in customers** — anonymous (guest) checkouts silently
skip vaulting because there's no Customer record to attach the resulting saved
method to.

\`\`\`typescript
const intent = await client.createPaymentIntent(checkoutId, {
  successUrl,
  cancelUrl,
  saveCard: true,  // optional — only when customer ticked the box AND is logged in
});
\`\`\`

After a successful charge, the saved card appears in the customer's profile.

### Listing saved cards (storefront / customer account page)

Show the customer their saved cards on a "Manage Payment Methods" page in their
account. The platform returns display-only metadata — last4, brand, expiry,
default flag, status. The underlying provider token is encrypted at rest and
NEVER returned through the SDK.

\`\`\`typescript
const methods = await client.listSavedPaymentMethods(storeId, customerId);

methods.forEach((m) => {
  console.log(\`\${m.brand} ending in \${m.last4} (expires \${m.expMonth}/\${m.expYear})\`);
  if (m.isDefault) console.log('  ↳ default');
  if (m.status === 'expired') console.log('  ↳ expired — please add a new card');
});
\`\`\`

### Removing a saved card

\`\`\`typescript
await client.removeSavedPaymentMethod(storeId, customerId, methodId);
\`\`\`

Hard-deletes the row from the platform DB. The provider may still hold the
underlying token internally — we don't issue a delete-at-provider call because
not every provider supports it. From the platform's perspective the token is
gone; subsequent charges fail.

### Provider support matrix

| Provider | Save card on first charge | Charge saved card off-session |
|---|---|---|
| Cardcom  | ✅ (Operation: ChargeAndCreateToken) | ✅ |
| PayPal   | ✅ (Vault API: store_in_vault) | ✅ |
| Stripe   | (separate workstream — Brainerce doesn't ship a Stripe payment app yet) | — |
| Grow     | ❌ — returns 501 \`token_storage_unavailable\` | ❌ |

When a provider doesn't support tokenization, the platform surfaces a 409 with
\`code: 'token_storage_unavailable'\`. Storefronts should hide the "save card"
checkbox when the active provider doesn't support it.

### Charging off-session

Charging a saved card from the storefront is **not** part of this foundation —
that's the job of the Subscription / one-click checkout features built on top.
For now, charges run through the standard \`createPaymentIntent\` flow. The
saved-method foundation makes those features possible without further platform
changes.`;
}

// ---------------------------------------------------------------------------
// 6. Products & Variants
// ---------------------------------------------------------------------------
export function getProductsSection(_currency: string): string {
  return `## Products & Variants

### Fetching Products

\`\`\`typescript
const { data: products, meta } = await client.getProducts({ page: 1, limit: 20 });
const product = await client.getProductBySlug('product-slug'); // USE THIS for product detail pages
const product = await client.getProduct(productId);

// Search autocomplete (min 2 chars, 300ms debounce)
const suggestions = await client.getSearchSuggestions(query);
// Returns: { products: ProductSuggestion[], categories: CategorySuggestion[] }
// ⚠️ ProductSuggestion.slug can be null — use id as fallback key

// Filter products
const filtered = await client.getProducts({
  categories: ['cat_123'], minPrice: 10, maxPrice: 100,
  sortBy: 'price', sortOrder: 'asc',
});

// Filter by custom fields (metafields). Only fields the merchant marked
// \`filterable: true\` are honored; supported types are SELECT, MULTI_SELECT,
// BOOLEAN. AND across keys, OR within a key.
const byCustom = await client.getProducts({
  metafields: { color: ['red', 'blue'], in_stock: ['true'] },
});

// Discover which custom fields are filterable for the current store:
const { definitions } = await client.getPublicMetafieldDefinitions();
const facets = definitions.filter(d => d.filterable);
// Render a checkbox group per SELECT/MULTI_SELECT, a switch per BOOLEAN.
\`\`\`

### i18n — translated fields come back on every request

When \`storeInfo.i18n.enabled\` is true, call \`client.setLocale(locale)\` once
— all SDK calls return translated content automatically. No per-call
\`{ locale }\` params needed. Translated fields include: \`name\`,
\`description\`, \`slug\`, \`seoTitle\`, \`seoDescription\`, plus
\`categories[].name\`, \`brands[].name\`, \`tags[].name\`, \`variants[].name\`,
\`variant.attributes\` keys and values (so \`getVariantOptions()\` returns
translated attribute/option names), \`productAttributeOptions[].attribute.name\`/
\`attributeOption.name\`, \`metafields[].value\`, cart item product/variant names,
and recommendation/bundle/bump product names. No client-side overlay. See the
full \`i18n\` section (\`get-sdk-docs\` topic \`i18n\`) for the \`[locale]\` route
pattern, SDK setup, and the brand/tag badge examples.

### Price Display (Use SDK Helper!)

\`\`\`typescript
const { price, originalPrice, isOnSale, discountPercent } = getProductPriceInfo(product);

if (isOnSale) {
  return <><span className="text-red-600">{formatPrice(price.toString(), { currency: storeInfo.currency })}</span> <s>{formatPrice(originalPrice.toString(), { currency: storeInfo.currency })}</s> -{discountPercent}%</>;
}
return <span>{formatPrice(price.toString(), { currency: storeInfo.currency })}</span>;
\`\`\`

### Variable Products — MUST switch image & price on variant change!

\`\`\`typescript
import { getVariantOptions, getVariantPrice, formatPrice } from 'brainerce';
import type { Product, ProductVariant, StoreInfo } from 'brainerce';

function ProductPage({ product, storeInfo }: { product: Product; storeInfo: StoreInfo }) {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    product.type === 'VARIABLE' && product.variants?.length ? product.variants[0] : null
  );

  // ✅ Image MUST update when variant changes!
  const displayImage = (() => {
    if (selectedVariant?.image) {
      const img = selectedVariant.image;
      return typeof img === 'string' ? img : img.url; // variant.image can be string OR {url, thumbnailUrl?}
    }
    return product.images?.[0]?.url || '/placeholder.jpg';
  })();

  // ✅ Price MUST update when variant changes!
  const displayPrice = selectedVariant
    ? getVariantPrice(selectedVariant, product.basePrice).toString()
    : product.salePrice || product.basePrice;

  // ✅ For catalog cards: use pre-computed priceMin/priceMax instead of iterating variants
  // product.priceMin / product.priceMax are always set for VARIABLE products with explicit variant prices.
  // product.priceVaries is true when the range should be shown as "₪49 – ₪199".

  // Build attribute buttons (size, color, etc.)
  const allOptions = product.variants?.map(v => getVariantOptions(v)) || [];
  const attrNames = [...new Set(allOptions.flatMap(opts => opts.map(o => o.name)))];

  return (
    <div>
      <img src={displayImage} alt={product.name} />
      <p>{formatPrice(displayPrice, { currency: storeInfo.currency })}</p>

      {product.type === 'VARIABLE' && attrNames.map(attrName => {
        const uniqueValues = [...new Set(allOptions.flatMap(opts => opts.filter(o => o.name === attrName).map(o => o.value)))];
        const currentValue = selectedVariant ? getVariantOptions(selectedVariant).find(o => o.name === attrName)?.value : undefined;
        return (
          <div key={attrName}>
            <label>{attrName}: {currentValue}</label>
            <div className="flex gap-2">
              {uniqueValues.map(value => (
                <button key={value} onClick={() => {
                  const match = product.variants?.find(v => getVariantOptions(v).some(o => o.name === attrName && o.value === value));
                  if (match) setSelectedVariant(match);
                }} className={currentValue === value ? 'bg-black text-white' : 'border'}>
                  {value}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
\`\`\`

### Variant Attribute Selector with Swatches (color + size **mix**)

The simple text-button picker above works, but loses the merchant-configured
**swatch metadata**. A single product often mixes one attribute that should
render as **color swatches** (e.g. \`Color\`) and another that should render
as **text buttons** (e.g. \`Size\`). The product response includes everything
you need:

- \`product.productAttributeOptions[]\` — the swatch definitions: \`attribute.name\`,
  \`attribute.displayType\` (the \`AttributeDisplayType\` enum: \`DEFAULT\` | \`COLOR_SWATCH\` | \`IMAGE_SWATCH\` | \`MIXED_SWATCH\`),
  \`attributeOption.name\`, \`swatchColor\` (hex), \`swatchColor2\` (hex — used for dual-color swatches
  like Black & White), \`swatchImageUrl\` (for fabric / pattern thumbnails).
  \`MIXED_SWATCH\` means each option in the group can independently pick image OR color
  (the merchant decides per option). Treat any unrecognized value as \`DEFAULT\`.
- \`variant.attributes\` — the selected value per attribute on each variant.

Use \`getProductSwatches(product)\` to get a render-ready, grouped structure:

\`\`\`typescript
import { getProductSwatches } from 'brainerce';

const groups = getProductSwatches(product);
// [
//   { attributeName: 'color', displayType: 'COLOR_SWATCH', options: [
//     { name: 'Full Color',    swatchColor: '#1D9435', swatchColor2: null,       swatchImageUrl: null },
//     { name: 'Black & White', swatchColor: '#000000', swatchColor2: '#FFFFFF',  swatchImageUrl: null },
//   ]},
//   { attributeName: 'size', displayType: 'DEFAULT', options: [
//     { name: '16" × 20"' }, { name: '24" × 32"' }, { name: '36" × 48"' },
//   ]},
// ]
\`\`\`

Render one branch per \`displayType\`. The same loop handles all-swatch, all-text,
and the mix case:

\`\`\`typescript
function VariantPicker({
  product,
  selections,
  onSelect,
}: {
  product: Product;
  selections: Record<string, string>;          // { color: 'Full Color', size: '24" × 32"' }
  onSelect: (attrName: string, value: string) => void;
}) {
  const groups = getProductSwatches(product);
  if (groups.length === 0) return null;

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <div key={group.attributeName}>
          <label className="block mb-2 text-sm font-medium">
            {group.attributeName}: <span className="text-gray-500">{selections[group.attributeName] ?? ''}</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {group.options.map((opt) => {
              const isSelected = selections[group.attributeName] === opt.name;

              // COLOR_SWATCH — round button; dual-color uses a 50/50 gradient.
              if (group.displayType === 'COLOR_SWATCH' && opt.swatchColor) {
                const bg = opt.swatchColor2
                  ? \`linear-gradient(135deg, \${opt.swatchColor} 50%, \${opt.swatchColor2} 50%)\`
                  : opt.swatchColor;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    title={opt.name}
                    aria-pressed={isSelected}
                    onClick={() => onSelect(group.attributeName, opt.name)}
                    className={\`h-9 w-9 rounded-full border-2 \${isSelected ? 'border-black ring-2 ring-black/30' : 'border-gray-300 hover:border-black'}\`}
                    style={{ background: bg }}
                  />
                );
              }

              // IMAGE_SWATCH — square thumbnail (fabric/pattern preview).
              if (group.displayType === 'IMAGE_SWATCH' && opt.swatchImageUrl) {
                return (
                  <button
                    key={opt.name}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelect(group.attributeName, opt.name)}
                    className={\`h-10 w-10 overflow-hidden rounded border-2 \${isSelected ? 'border-black' : 'border-gray-300'}\`}
                  >
                    <img src={opt.swatchImageUrl} alt={opt.name} className="h-full w-full object-cover" />
                  </button>
                );
              }

              // MIXED_SWATCH — each option is independently image OR color (image wins if present).
              if (group.displayType === 'MIXED_SWATCH') {
                if (opt.swatchImageUrl) {
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelect(group.attributeName, opt.name)}
                      className={\`h-10 w-10 overflow-hidden rounded border-2 \${isSelected ? 'border-black' : 'border-gray-300'}\`}
                    >
                      <img src={opt.swatchImageUrl} alt={opt.name} className="h-full w-full object-cover" />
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
                      aria-pressed={isSelected}
                      onClick={() => onSelect(group.attributeName, opt.name)}
                      className={\`h-9 w-9 rounded-full border-2 \${isSelected ? 'border-black ring-2 ring-black/30' : 'border-gray-300 hover:border-black'}\`}
                      style={{ background: bg }}
                    />
                  );
                }
                // option has neither image nor color → fall through to text button below.
              }

              // DEFAULT (or any swatch type missing its data) — plain text button.
              return (
                <button
                  key={opt.name}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(group.attributeName, opt.name)}
                  className={\`rounded border px-3 py-1.5 text-sm \${isSelected ? 'bg-black text-white border-black' : 'border-gray-300 hover:border-black'}\`}
                >
                  {opt.name}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
\`\`\`

Wire it up in the product page: keep \`selections\` in state, find the matching
variant after each pick, and update price / image / stock from it.

\`\`\`typescript
const [selections, setSelections] = useState<Record<string, string>>({});

const matchedVariant = useMemo(() => (
  product.variants?.find((v) =>
    Object.entries(selections).every(([k, val]) => v.attributes?.[k] === val)
  ) ?? null
), [product.variants, selections]);

// Greying-out unavailable combinations: for each candidate value, run
// the same find() and check \`inventory.canPurchase\`. Disable the button
// if no purchasable variant exists under that selection.
\`\`\`

**i18n:** \`getProductSwatches\` returns translated \`attributeName\` and
\`option.name\` automatically when \`client.setLocale()\` is active. No
client-side overlay needed. Swatch colors are language-agnostic.

### Description Rendering (handles HTML vs text)

\`\`\`typescript
function ProductDescription({ product }: { product: Product }) {
  const content = getDescriptionContent(product);
  if (!content) return null;
  // Descriptions are merchant HTML and may contain <video> + host-locked
  // YouTube/Vimeo <iframe> embeds. NEVER render unsanitized — sanitize and
  // allowlist video/source + iframe (restricted to youtube/vimeo hosts).
  if ('html' in content) {
    return <div dangerouslySetInnerHTML={{ __html: sanitizeProductHtml(content.html) }} />;
  }
  return <p>{content.text}</p>;
}
\`\`\`

**Sanitize descriptions.** \`sanitizeProductHtml\` is the host-locked sanitizer the
\`create-brainerce-store\` scaffold ships at \`src/lib/sanitize-html.ts\`. If you roll
your own, allow \`video\`/\`source\` and \`iframe\` **restricted** to \`www.youtube.com\`,
\`www.youtube-nocookie.com\`, \`player.vimeo.com\` (never arbitrary iframes), and add
those hosts to your CSP \`frame-src\` or embeds render blank.

### Metafields (Custom Product Fields) — display on product detail!

**IMPORTANT: Render metafield values based on \`mf.type\`!** Don't just display \`mf.value\` as text for all types.

\`\`\`typescript
import { getProductMetafieldValue } from 'brainerce';
import type { ProductMetafield } from 'brainerce';

// Type-aware renderer — MUST switch on mf.type!
function MetafieldValue({ field }: { field: ProductMetafield }) {
  switch (field.type) {
    case 'IMAGE':
      return field.value ? <img src={field.value} alt={field.definitionName} className="h-16 w-16 rounded object-cover" /> : <>-</>;
    case 'GALLERY': {
      let urls: string[] = [];
      try { urls = JSON.parse(field.value); } catch { urls = field.value ? [field.value] : []; }
      return urls.length > 0 ? <div className="flex gap-2">{urls.map((url, i) => <img key={i} src={url} alt={\`\${field.definitionName} \${i+1}\`} className="h-16 w-16 rounded object-cover" />)}</div> : <>-</>;
    }
    case 'URL':
      return field.value ? <a href={field.value} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{field.value}</a> : <>-</>;
    case 'COLOR':
      return field.value ? <span className="inline-flex items-center gap-2"><span className="inline-block h-4 w-4 rounded-full border" style={{ backgroundColor: field.value }} />{field.value}</span> : <>-</>;
    case 'BOOLEAN':
      return <>{field.value === 'true' ? 'Yes' : 'No'}</>;
    case 'DATE':
      return field.value ? <>{new Date(field.value).toLocaleDateString()}</> : <>-</>;
    case 'DATETIME':
      return field.value ? <>{new Date(field.value).toLocaleString()}</> : <>-</>;
    default: // TEXT, TEXTAREA, NUMBER, DIMENSION, WEIGHT, JSON
      return <>{field.value || '-'}</>;
  }
}

// Display all custom fields as a spec table
{product.metafields?.length > 0 && (
  <table>
    {product.metafields.map(mf => (
      <tr key={mf.id}>
        <td className="font-medium">{mf.definitionName}</td>
        <td><MetafieldValue field={mf} /></td>
      </tr>
    ))}
  </table>
)}

// Or get a specific field by key
const material = getProductMetafieldValue(product, 'material');
\`\`\`

**Metafield fields:** \`definitionName\` (display label), \`definitionKey\` (lookup key), \`value\`, \`type\` (IMAGE, GALLERY, URL, COLOR, BOOLEAN, DATE, DATETIME, TEXT, TEXTAREA, NUMBER, DIMENSION, WEIGHT, JSON)

**Translations:** When the store has i18n enabled and \`client.setLocale()\` is active, both the \`definitionName\` (the merchant-authored label like "Warranty Info" / "מידע אחריות") **and** free-text \`value\` come back already translated. No per-call locale param needed.

### Product Customization Fields (Customer Input)

Some products allow customers to provide input at purchase time (e.g., text on a cake, upload a logo). Check \`product.customizationFields\` and render input fields accordingly.

Merchants can also flag a \`MetafieldDefinition\` as \`appliesToAllProducts: true\` — those fields are folded into every product's \`customizationFields\` array automatically by the backend. Client code does not need to merge or union anything: always render exactly what's in \`product.customizationFields\`.

\`\`\`typescript
import { getProductCustomizationFields } from 'brainerce';
import type { ProductCustomizationField } from 'brainerce';

const fields = getProductCustomizationFields(product);

// Render input for each field based on field.type:
// TEXT/TEXTAREA → text input, NUMBER → number input, BOOLEAN → checkbox,
// COLOR → color picker, DATE → date picker, IMAGE → file upload, etc.
// Check field.required, field.minLength, field.maxLength, field.enumValues for validation.

// Pass customer values in metadata when adding to cart:
await client.addToCart(cartId, {
  productId: product.id,
  quantity: 1,
  metadata: { cake_text: 'Happy Birthday!' },
});

// For IMAGE fields, upload first:
const { url } = await client.uploadCustomizationFile(file);
// Then use the URL in metadata: metadata: { logo: url }
\`\`\`

**Customization field properties:** \`key\`, \`name\` (display label), \`type\`, \`required\`, \`minLength\`, \`maxLength\`, \`minValue\`, \`maxValue\`, \`enumValues\` (array of \`{label, value, swatchColor?, swatchImageUrl?}\`), \`defaultValue\`, \`position\`

**SELECT / MULTI_SELECT — use \`option.value\` to submit, \`option.label\` to display:**

\`\`\`typescript
for (const option of field.enumValues ?? []) {
  // option.value → what to submit in metadata
  // option.label → what to show the customer
  // option.swatchColor → optional hex color for color swatches
}
\`\`\`

**Display customizations in cart / checkout — no extra API call needed:**

CartItem and CheckoutLineItem both include a \`customizations\` object alongside \`metadata\`. Use \`customizations\` for display — it contains resolved labels, not raw keys.

\`\`\`typescript
// Works for CartItem, CheckoutLineItem, and OrderItem — same shape
const lines = Object.values(item.customizations ?? {})
  .map(c => \`\${c.label}: \${Array.isArray(c.value) ? c.value.join(', ') : c.value}\`);
// e.g. ["Frame color: Gold", "Add-ons: Gift wrap"]
\`\`\`

### Downloadable / Digital Products

Products with \`isDownloadable: true\` are digital products. Show a digital badge instead of stock badge, list included files, and note that download links appear after purchase.

\`\`\`typescript
import type { DownloadFile } from 'brainerce';

// Check if product is digital
if (product.isDownloadable) {
  // Show "Instant Download" badge instead of StockBadge
  // List files: product.downloads?.map((file: DownloadFile) => file.name)
  // Show "Download available after purchase" note
}

// After purchase — get download links from order
const downloads = await client.getOrderDownloads(orderId);
// downloads[]: { fileName, downloadUrl, downloadsUsed, downloadLimit, expiresAt }
\`\`\`

### Categories

\`\`\`typescript
const { categories } = await client.getCategories();
// Product.categories is Array<{id, name}> — NOT string[]
product.categories?.map(cat => cat.name);
\`\`\``;
}

// ---------------------------------------------------------------------------
// 7. Cart
// ---------------------------------------------------------------------------
export function getCartSection(_currency: string): string {
  return `## Cart (Smart Methods — Guest & Logged-in)

### Smart Cart Methods (RECOMMENDED)

\`\`\`typescript
const cart = await client.smartGetCart();  // Returns CartWithIncludes (extends Cart)
await client.smartAddToCart({
  productId: product.id,
  variantId: selectedVariant?.id,
  quantity: 1,
  name: product.name,                              // REQUIRED for guest display
  price: getVariantPrice(selectedVariant, product.basePrice), // REQUIRED for guest display
  image: product.images?.[0]?.url,                  // REQUIRED for guest display
});
await client.smartUpdateCartItem(productId, quantity, variantId?);
await client.smartRemoveFromCart(productId, variantId?);
\`\`\`

### ⚠️ LocalCart vs Server Cart — Key Differences

- Server \`Cart\` has: \`id\`, \`itemCount\`, \`subtotal\`, \`discountAmount\`, \`reservation\`
- Guest \`LocalCart\` has NONE of these! Only: \`items\`, \`couponCode\`, \`customer\`
- To check type: \`if ('id' in cart) { /* server Cart */ } else { /* LocalCart */ }\`
- Item count for both: \`cart.items.length\`
- \`getCartTotals()\` only works with server \`Cart\`, NOT \`LocalCart\`
- \`cart.reservation\` only exists on server \`Cart\` and \`Checkout\` — NOT on \`LocalCart\`
- For LocalCart totals: \`cart.items.reduce((sum, item) => sum + parseFloat(item.price || '0') * item.quantity, 0)\`

### Partial Checkout (AliExpress Style) — REQUIRED

Cart page MUST have checkboxes to select items for checkout:

\`\`\`typescript
const [selectedIndices, setSelectedIndices] = useState<number[]>(
  cart.items.map((_, i) => i) // All selected by default
);

// Checkbox for each item
<input type="checkbox" checked={selectedIndices.includes(index)} onChange={() => toggleItem(index)} />

// "Select All" checkbox
<input type="checkbox" checked={selectedIndices.length === cart.items.length} onChange={toggleAll} />

// On checkout — pass selected items
const result = await client.startGuestCheckout({ selectedIndices });
// Only selected items will be in checkout, others stay in cart!
\`\`\`

### Cart Total (Use SDK Helper!)

\`\`\`typescript
// ✅ CORRECT — use getCartTotals helper (server Cart only!)
const { subtotal, discount, shipping, total } = getCartTotals(cart, shippingRate?.price);

// ❌ WRONG — cart.total doesn't exist!
const total = cart.total;
\`\`\`

### Coupons

**On the cart page** (before checkout is created):
\`\`\`typescript
// Apply coupon — returns updated Cart with discountAmount
const updatedCart = await client.applyCoupon(cartId, 'SAVE20');
console.log(updatedCart.discountAmount); // "10.00"
console.log(updatedCart.couponCode);     // "SAVE20"

// Remove coupon
await client.removeCoupon(cartId);

// Calculate totals including discount
const totals = getCartTotals(cart); // { subtotal, discount, shipping, total }
\`\`\`

> **Region-restricted coupons:** a coupon may carry \`regionIds\`. If the buyer's checkout region isn't in that list, \`applyCoupon\` / \`applyCheckoutCoupon\` reject the code even when everything else matches. Empty/omitted \`regionIds\` = valid in all regions.

**On the checkout page** (after checkout session exists — ALWAYS use this when checkoutId is available):
\`\`\`typescript
// Applies to cart AND updates checkout totals in one call
const checkout = await client.applyCheckoutCoupon(checkoutId, 'SAVE20');
console.log(checkout.discountAmount); // "10.00"
console.log(checkout.total);          // correctly updated total

// Remove coupon from checkout
await client.removeCheckoutCoupon(checkoutId);
\`\`\`

> ⚠️ **Critical:** if a checkout session already exists, ALWAYS use \`applyCheckoutCoupon(checkoutId, code)\`. Using \`applyCoupon(cartId, code)\` after checkout creation does NOT update the checkout total — payment will charge the original amount. Show \`checkout.discountAmount\` and \`checkout.couponCode\` in the order summary.

### ⚠️ Checkout Order Summary — Use checkout.lineItems, NOT cart.items!

\`\`\`typescript
// ❌ WRONG — shows ALL cart items (not just selected ones!)
{cart.items.map(item => <div>{item.product.name}</div>)}

// ✅ CORRECT — shows only items in this checkout
{checkout.lineItems.map(item => <div>{item.product.name}</div>)}
\`\`\``;
}

// ---------------------------------------------------------------------------
// 8. Discounts
// ---------------------------------------------------------------------------
export function getDiscountsSection(): string {
  return `## Automatic Discount Rules (Banners, Badges, Nudges)

Discount rules apply automatically — no code needed from customer.

\`\`\`typescript
import type { DiscountBanner, ProductDiscountBadge, CartNudge } from 'brainerce';

// 1. Promotional banners (header/homepage)
const banners: DiscountBanner[] = await client.getDiscountBanners();

// 2. Product discount badge (product card/detail)
const badge: ProductDiscountBadge | null = await client.getProductDiscountBadge(productId);
// badge = { badgeText: "20% OFF", originalPrice: "49.99", discountedPrice: "39.99" }

// 3. Cart nudges (near totals — encourages adding more)
const nudges: CartNudge[] = await client.getCartNudges(cartId);
// nudges = [{ text: "Add $12.50 more for free shipping!", type: "AMOUNT_NEEDED" }]

// 4. Applied discounts already on Cart response:
// cart.appliedDiscounts = [{ ruleName, type, discountAmount, description }]
// cart.ruleDiscountAmount = "10.00" (rule discounts only)
// cart.discountAmount = "15.00" (total: rules + coupon)
\`\`\`

Display: banners in header, badges on product cards (strikethrough + discounted price), nudges below cart totals, applied discounts as line items in order summary.`;
}

// ---------------------------------------------------------------------------
// 9. Recommendations
// ---------------------------------------------------------------------------
export function getRecommendationsSection(): string {
  return `## Product Recommendations & Upsell Features

### Relation Types
- **Cross-sell**: Complementary products ("Bought a phone? Add a case") — shown on product page + cart
- **Upsell**: Premium alternatives ("Upgrade to Pro for $20 more") — shown on product page + cart upgrade banner
- **Related**: Similar products ("Other shirts in this collection") — shown on product page

### Product Page Recommendations
Recommendations come **embedded in the product response** — no extra API call needed.

\`\`\`typescript
import type { ProductRecommendation, ProductRecommendationsResponse } from 'brainerce';

const product = await client.getProductBySlug('some-slug');
const recs = (product as any).recommendations as ProductRecommendationsResponse | undefined;

// recs?.crossSells — complementary products → "Frequently Bought Together" section
// recs?.upsells — premium alternatives → "Upgrade Your Choice" section
// recs?.related — similar products → "Similar Products" section
\`\`\`

### Cart Page Features

**Consolidated include** (fetch recommendations, upgrades, and bundles in one request):
\`\`\`typescript
import type { CartWithIncludes } from 'brainerce';
const cart = await client.getCart(cartId, {
  include: ['recommendations', 'upgrades', 'bundles'],
});
// cart.recommendations — cross-sell recommendations
// cart.upgrades — upgrade suggestions keyed by source product ID
// cart.bundles — bundle offers
// Also works with smartGetCart: client.smartGetCart({ include: ['recommendations', 'upgrades', 'bundles'] })
\`\`\`

**Cross-sell recommendations** (or fetch individually for targeted refresh):
\`\`\`typescript
import type { CartRecommendationsResponse } from 'brainerce';
const cartRecs = await client.getCartRecommendations(cartId, 4);
// cartRecs.recommendations — deduplicated cross-sells (excludes items already in cart)
\`\`\`

**Cart upgrade banner** (upsell relations with small price delta — "Upgrade to X for +$Y"):
\`\`\`typescript
import type { CartUpgradesResponse } from 'brainerce';
const { upgrades } = await client.getCartUpgrades(cartId);
// upgrades is a Record<sourceProductId, { targetProduct, priceDelta, deltaPercent }>
// Show inline banner per cart item if upgrade exists
\`\`\`

**Bundle offers** (N-product bundles configured by the store owner — productIds[0] triggers the offer, productIds[1..] are offered together at a discount):
\`\`\`typescript
import type { CartBundlesResponse } from 'brainerce';
const { bundles } = await client.getCartBundles(cartId);
// bundles[].triggerProductId — already in cart, activates the offer
// bundles[].productIds — full bundle composition (length >= 2)
// bundles[].offeredProducts[] — products customer hasn't added yet
//   each with originalPrice + discountedPrice
// bundles[].totalOriginalPrice / totalDiscountedPrice — sums across offeredProducts
// bundles[].discountType ('PERCENTAGE' | 'FIXED_AMOUNT') + discountValue

// Accept a bundle (adds every offered product not yet in cart at the discount):
await client.addBundleToCart(cartId, bundleOfferId);
// If some offered products have variants, pass per-product variant selections:
await client.addBundleToCart(cartId, bundleOfferId, {
  [variantProductId]: selectedVariantId,
});
// Remove an accepted bundle (removes every cart item linked to that bundle):
await client.removeBundleFromCart(cartId, bundleOfferId);
// Detect already-added bundles: check cart.items for metadata?.isBundleItem === true
\`\`\`

**Free shipping progress bar** (configured threshold in channel settings):
\`\`\`typescript
const { storeInfo } = useStoreInfo(); // from store provider
const threshold = storeInfo?.upsell?.freeShippingThreshold;
const subtotal = parseFloat(cart.subtotal);
const remaining = threshold ? threshold - subtotal : 0;
const qualified = threshold ? subtotal >= threshold : false;
// Show progress bar: remaining > 0 ? "You're $X away from free shipping!" : "You've got free shipping!"
\`\`\`

### Checkout Features

**Order bumps** (one-click add-ons at checkout):
\`\`\`typescript
import type { CheckoutBumpsResponse } from 'brainerce';
const { bumps } = await client.getCheckoutBumps(checkoutId);
// bumps[].bumpProduct — product to offer
// bumps[].originalPrice / discountedPrice — with optional discount
// bumps[].title / description — display text
// bumps[].requiresVariantSelection — true if customer must pick a variant
// bumps[].lockedVariant — set if admin pre-selected a specific variant
// bumps[].bumpProduct.variants — available variants (only when requiresVariantSelection)

// Add a bump to cart:
await client.addOrderBump(cartId, bumpId);
// For products with variants — pass the selected variantId:
await client.addOrderBump(cartId, bumpId, selectedVariantId);
// Remove a bump:
await client.removeOrderBump(cartId, bumpId);
// Detect already-added bumps: check cart.items for metadata?.isOrderBump === true
\`\`\`

### Feature Flags (per-channel)
All upsell features are controlled by \`storeInfo.upsell.*\`:
- \`freeShippingBarEnabled\` — free shipping progress bar in cart
- \`frequentlyBoughtTogetherEnabled\` — cross-sell section on product page
- \`cartUpgradeBannerEnabled\` — upgrade banner per cart item
- \`cartBundleEnabled\` — bundle offers in cart
- \`checkoutOrderBumpEnabled\` — order bumps at checkout
- \`freeShippingThreshold\` — threshold amount for free shipping bar

Always check the flag before rendering: \`if (storeInfo?.upsell?.featureName !== false)\`

### Components Reference
| Component | Location | Purpose |
|-----------|----------|---------|
| FrequentlyBoughtTogether | products/ | Cross-sells with "Add all to cart" on product page |
| RecommendationSection | products/ | Grid of upsells or related products on product page |
| CartRecommendationSection | products/ | Cross-sell grid at bottom of cart page |
| FreeShippingBar | cart/ | Progress bar toward free shipping threshold |
| CartUpgradeBanner | cart/ | Inline "Upgrade to X for +$Y" per cart item |
| CartBundleOfferCard | cart/ | N-product bundle offer card in cart — lists every offered product with its discounted price and an "Add bundle" button |
| OrderBumpCard | checkout/ | Checkbox add-on card in checkout sidebar (with inline variant selector for variable products) |

ProductRecommendation: \`id\`, \`name\`, \`slug\`, \`basePrice\`, \`salePrice\`, \`images\`, \`type\`, \`inventory\`, \`relationType\`, \`variants?\` (when variant selection needed).
OrderBump: includes \`requiresVariantSelection\` (boolean) and \`lockedVariant?\` (\`{ id, name, attributes }\`).
CartBundleOffer: \`productIds\` (length \\>= 2; index 0 = trigger), \`offeredProducts\` (per-product discounted prices), \`totalOriginalPrice\` / \`totalDiscountedPrice\`. Variant selection for offered products is passed per-call via \`variantSelections\` on \`addBundleToCart\`.`;
}

// ---------------------------------------------------------------------------
// 9b. Product Customization Fields (buyer input)
// ---------------------------------------------------------------------------
export function getProductCustomizationFieldsSection(): string {
  return `## Product Customization Fields (buyer input on product page)

Some products let the buyer personalize them before adding to cart — engraving text, a photo upload, a color pick, a multi-select add-on list. The merchant defines these fields in the Brainerce dashboard; the storefront renders them, collects values, uploads any images, and passes everything as \`metadata\` on add-to-cart.

### Where the fields come from

They arrive **embedded on the product response** — no extra API call:

\`\`\`typescript
import type { Product, ProductCustomizationField, MetafieldType } from 'brainerce';

const product = await client.getProductBySlug(slug);
const fields: ProductCustomizationField[] = product.customizationFields ?? [];
// fields is sorted by position. If empty, render the product page normally.
\`\`\`

Each field has:
\`\`\`typescript
{
  definitionId: string;
  key: string;              // stable identifier — use this as the metadata key
  name: string;             // display label (may be localized)
  description?: string | null;
  type: MetafieldType;      // 'TEXT' | 'TEXTAREA' | 'NUMBER' | 'BOOLEAN' | 'DATE' | 'DATETIME' |
                            // 'JSON' | 'URL' | 'COLOR' | 'DIMENSION' | 'WEIGHT' |
                            // 'IMAGE' | 'GALLERY' | 'SELECT' | 'MULTI_SELECT'
  required: boolean;
  minLength?: number | null;       // chars for TEXT/TEXTAREA; array size for MULTI_SELECT
  maxLength?: number | null;
  minValue?: number | null;        // NUMBER / DIMENSION / WEIGHT
  maxValue?: number | null;
  enumValues?: string[];           // required for SELECT / MULTI_SELECT
  defaultValue?: string | null;
  position: number;
}
\`\`\`

### Render one control per type

| type            | Render as                                                  | Collected value              |
| --------------- | ---------------------------------------------------------- | ---------------------------- |
| \`TEXT\`        | \`<input type="text">\`                                    | \`string\`                   |
| \`TEXTAREA\`    | \`<textarea>\`                                             | \`string\`                   |
| \`NUMBER\`      | \`<input type="number">\`                                  | \`number\`                   |
| \`BOOLEAN\`     | checkbox / switch                                          | \`boolean\`                  |
| \`DATE\`        | \`<input type="date">\`                                    | \`string\` (YYYY-MM-DD)      |
| \`DATETIME\`    | \`<input type="datetime-local">\`                          | \`string\` (ISO 8601)        |
| \`URL\`         | \`<input type="url">\`                                     | \`string\`                   |
| \`COLOR\`       | \`<input type="color">\`                                   | \`string\` (#RRGGBB)         |
| \`SELECT\`      | \`<select>\` or radio group (use \`enumValues\`)           | \`string\` (in enumValues)   |
| \`MULTI_SELECT\`| checkbox group (use \`enumValues\`)                        | \`string[]\` (every in enum) |
| \`IMAGE\`       | file input + upload via \`uploadCustomizationFile\`        | \`string\` (URL)             |
| \`GALLERY\`     | multi-file input + one upload per file                     | \`string[]\` (URLs)          |
| \`JSON\`        | textarea; validate is parseable                            | \`string\` (JSON)            |

### Upload buyer-submitted images

\`IMAGE\` and \`GALLERY\` require uploading before add-to-cart:

\`\`\`typescript
const { url } = await client.uploadCustomizationFile(file);
// Server rules: image/* only, max 5 MB, 10 uploads/min per IP.
// Files are retained for at least 7 days; after that, if the cart never
// became an order, they are automatically deleted.
\`\`\`

### Add to cart with customization metadata

\`\`\`typescript
// Collect values keyed by field.key — NOT by field.name or field.definitionId.
const metadata: Record<string, unknown> = {
  engraving_text: 'Happy Birthday!',       // TEXT
  frame_color: 'Gold',                     // SELECT (must be in enumValues)
  upload_photo: url,                       // IMAGE (URL from uploadCustomizationFile)
  addons: ['Gift wrap'],                   // MULTI_SELECT (always an array)
};

await client.addToCart(cart.id, {
  productId: product.id,
  quantity: 1,
  metadata,
});
\`\`\`

Server validation (rejected with HTTP 400 on failure):
- \`required: true\` → must be present and non-empty
- \`TEXT\` / \`TEXTAREA\` → string; \`minLength\` / \`maxLength\` enforced as character count
- \`NUMBER\` → \`minValue\` / \`maxValue\` enforced
- \`SELECT\` → value must be one of \`enumValues\`
- \`MULTI_SELECT\` → array; each element in \`enumValues\`; duplicates removed; \`minLength\` / \`maxLength\` enforced as array size
- \`IMAGE\` / \`GALLERY\` → URL(s) must be from \`/customization-upload\` on this store

### Order snapshot

When the order is created, each line's customization values are snapshotted onto the order item with \`{ key, name, type, value }\` — so later edits to the field definition don't orphan old orders. The merchant dashboard shows the values on the order detail page.

### Common mistakes

- Passing values keyed by \`field.name\` instead of \`field.key\` → silently ignored (unknown key)
- Sending a \`MULTI_SELECT\` as a string instead of \`string[]\` → HTTP 400
- Using a raw external URL (not from \`/customization-upload\`) for \`IMAGE\` / \`GALLERY\` → HTTP 400
- Assuming \`enumValues\` is present for all types — only \`SELECT\` / \`MULTI_SELECT\` require it`;
}

// ---------------------------------------------------------------------------
// 9b. Modifier Groups (Restaurant / Build-Your-Own)
// ---------------------------------------------------------------------------
export function getModifierGroupsSection(): string {
  return `## Modifier Groups (toppings, sauce, build-your-own)

Modifier groups are merchant-defined option blocks attached to a product — the canonical example is "Toppings" on a pizza, where the customer picks 0–8 options with the first 3 free. They differ from \`customizationFields\` (which are arbitrary buyer input — text, photos, color picks): modifier groups are a **structured selection with priced options**, validated and priced server-side.

If \`product.modifierGroups\` is empty or missing, render the product page normally and skip everything below.

### Wire shape on \`GET /products/:id\`

\`\`\`typescript
import type { Product, ModifierGroup, Modifier, ModifierSelection } from 'brainerce';

const product = await client.getProductBySlug(slug);
const groups: ModifierGroup[] = product.modifierGroups ?? [];

// Each group looks like:
// {
//   id: 'mg_toppings',
//   attachmentId: 'pmg_01',           // ProductModifierGroup row — used for attach updates
//   name: 'Toppings',                 // customer-facing
//   internalName?: string,            // ADMIN ONLY — never present in storefront responses
//   selectionType: 'SINGLE' | 'MULTIPLE',
//   min: number,                      // effective (overrides already applied)
//   max: number | null,               // null = unlimited; **0 = group hidden for this variant**
//   freeQuantity: number,             // first N picks at no extra cost
//   required: boolean,
//   freeAllocationPolicy: 'EXPENSIVE_FREE' | 'CHEAPEST_FREE' | 'SELECTION_ORDER',
//   defaultModifierIds: string[],     // pre-checked on first render
//   modifiers: Array<{
//     id: 'm_olive',
//     name: 'Olives',
//     priceDelta: '5.00',             // DECIMAL STRING — never JSON Number
//     position: 0,
//     isDefault: false,               // pre-check this option even if not in defaultModifierIds
//     available: true,                // false → "sold out", disabled in UI
//     referencedProductId?: string,   // nested-combo target (depth ≤ 3)
//   }>,
// }
\`\`\`

**Money fields are strings.** \`priceDelta\` is \`"5.00"\` (or \`"-2.00"\` for downsell modifiers — see below). Use \`parseFloat()\` for display arithmetic; never compute the line total client-side — the server runs the free-allocation policy and returns the final \`unitPrice\` snapshot on the cart line.

**Translations are automatic.** Both \`group.name\`/\`group.description\` and each \`modifier.name\`/\`modifier.description\` are overlay-resolved by the server on every read. Call \`client.setLocale('he')\` once and the modifier picker renders in Hebrew with no extra code (\`"תוספות"\` / \`"זיתים"\`). See the \`i18n\` topic for the full multi-language flow.

### Render: SINGLE → radio, MULTIPLE → checkbox

Walk \`groups\` and pick the input type by \`selectionType\`. Sort modifiers by \`position\`.

\`\`\`typescript
for (const group of groups) {
  if (group.max === 0) continue; // disabled-for-variant convention — skip entirely
  const inputType = group.selectionType === 'SINGLE' ? 'radio' : 'checkbox';
  const sorted = [...group.modifiers].sort((a, b) => a.position - b.position);
  // Render fieldset → legend with name + " *" if required → list of sorted options.
  // Each option: input(type=inputType, name=group.id, value=modifier.id),
  // disabled when modifier.available === false, with a "Sold out" badge.
}
\`\`\`

When \`group.freeQuantity > 0\`, show a running counter so the customer understands the rule:
\`\`\`
{Math.min(picks.length, group.freeQuantity)} of {group.freeQuantity} free
\`\`\`

Note: individual modifiers may have \`excludeFromFree: true\` — these are "premium" options that always charge their \`priceDelta\` and are never consumed by a free slot. Render them with a label like "premium" so customers know they are not eligible for the free allocation.

### Initial state

Honor \`defaultModifierIds\` first (per-attach defaults set by the merchant for this product/variant), falling back to \`modifier.isDefault\` flags when the group has no per-attach defaults. Filter sold-out modifiers out of the initial picks. For SINGLE groups, cap to one.

### Pass selections on add-to-cart

\`\`\`typescript
const selections: ModifierSelection[] = [
  { modifierGroupId: 'mg_bread',    modifierIds: ['m_thick'] },
  { modifierGroupId: 'mg_toppings', modifierIds: ['m_olive', 'm_mushroom', 'm_bacon', 'm_egg'] },
];

await client.smartAddToCart({
  productId: product.id,
  variantId: selectedVariant?.id,
  quantity: 1,
  selections,
});
\`\`\`

\`modifierIds\` is in **click-order** — the server uses this for the \`SELECTION_ORDER\` free-allocation policy. The cart response surfaces a per-line snapshot:

\`\`\`typescript
// cart.items[i].modifiers — same shape as ModifierSelection but with snapshot data
[
  { modifierId: 'm_olive',    name: 'Olives',     priceDelta: '5.00', freeApplied: true  },
  { modifierId: 'm_mushroom', name: 'Mushrooms',  priceDelta: '5.00', freeApplied: true  },
  { modifierId: 'm_bacon',    name: 'Bacon',      priceDelta: '7.00', freeApplied: true  },
  { modifierId: 'm_egg',      name: 'Egg',        priceDelta: '6.00', freeApplied: false },
]
// + cart.items[i].modifiersTotal — sum of paid (non-free) deltas as a decimal string
\`\`\`

\`freeApplied: true\` means the modifier consumed a free slot — render with a "free" badge in the cart UI.

### Editing selections after add-to-cart (idempotent)

\`PATCH /cart/items/:id\` with a fresh \`selections\` array **replaces** the line's modifiers atomically — the server deletes old \`CartItemModifier\` rows and recreates them inside the same transaction. Omit \`selections\` from the body to leave them unchanged (e.g., quantity-only update).

\`\`\`typescript
await client.updateCartItem(cart.id, itemId, {
  quantity: 1,
  selections: [{ modifierGroupId: 'mg_toppings', modifierIds: ['m_olive', 'm_mushroom'] }],
});
\`\`\`

### Validation envelope

When the payload is invalid the server returns HTTP 400 with a structured envelope. The SDK exposes it on \`BrainerceError.details\`:

\`\`\`typescript
try {
  await client.smartAddToCart({ productId, quantity: 1, selections });
} catch (err) {
  const e = err as { statusCode?: number; details?: { code?: string; errors?: Array<{ code: string; message: string; modifierGroupId?: string; modifierId?: string }> } };
  if (e.statusCode === 400 && e.details?.code === 'MODIFIER_VALIDATION_FAILED') {
    for (const issue of e.details.errors ?? []) {
      // issue.code is one of: REQUIRED_GROUP_MISSING | MIN_SELECTIONS_NOT_MET |
      // MAX_SELECTIONS_EXCEEDED | SINGLE_GROUP_MULTIPLE_PICKS | UNKNOWN_MODIFIER |
      // UNKNOWN_GROUP | MODIFIER_DISABLED_FOR_VARIANT | MODIFIER_NOT_AVAILABLE |
      // NESTED_DEPTH_EXCEEDED | NESTED_REQUIRES_PRODUCT_REF | INVALID_PRICE_DELTA |
      // MODIFIER_PRICE_FLOOR_VIOLATED
      console.error(issue.message);
    }
  }
}
\`\`\`

Special case: \`MODIFIER_PRICE_FLOOR_VIOLATED\` fires when downsell modifiers (negative \`priceDelta\`) would push \`unitPrice\` below \`0\`. The server reports a generic message — internals never leak — so show a friendly "Cannot apply more discounts on this item" and let the customer remove a downsell.

### Disable-for-variant convention (PRD §7.2.2)

The merchant can hide a group entirely for one variant by setting \`maxOverride: 0\` on a per-variant attachment. The product response then returns the group with \`max: 0\` for that variant. **Skip it entirely** — do not render, do not include in selections. The validator silently skips groups with \`effectiveMax === 0\` on the cart side.

### Common mistakes

- Treating \`priceDelta\` as a number → arithmetic precision bugs. Always strings; use \`parseFloat\` only at display time.
- Computing the line total client-side → diverges from the server's free-allocation. Render the server's \`unitPrice\` / \`modifiers[]\` / \`modifiersTotal\` instead.
- Rendering a group with \`max: 0\` → it's the variant-disable signal; treat as absent.
- Showing \`internalName\` on a public storefront → it is **never** present in storefront responses; if your code is reading it, you're using an admin endpoint by accident.
- Building \`selections\` keyed by \`modifier.name\` → must be \`modifierGroupId\` + \`modifierIds[]\` (the IDs, not names).
- Sending \`modifiers\` instead of \`selections\` on add-to-cart → \`modifiers\` is the response field; the request key is \`selections\`.

### Restaurant features (advanced)

Scheduled availability windows, nested combos (depth ≤ 3 via \`nestedByModifierId\`), and downsell modifiers (negative \`priceDelta\`) are all built on the same data model. See INTEGRATION-OPTIONAL.md "Restaurant / build-your-own products" for those flows.`;
}

// ---------------------------------------------------------------------------
// 9b. Product Reviews
// ---------------------------------------------------------------------------
export function getProductReviewsSection(): string {
  return `## Product Reviews (★ ratings + JSON-LD for SEO)

**Purchaser-only.** Only authenticated customers who purchased the product can submit. Each customer writes one review per product and can edit/delete it. Reviews publish immediately — no PENDING queue.

\`\`\`typescript
// PDP — list visible reviews (public)
const { data } = await getClient().listProductReviews(productId, { page: 1, limit: 20 });

// Decide which UI to render for the current customer
getClient().setCustomerToken(authToken); // after login
const { eligible, reason, myReview } = await getClient().getMyProductReview(productId);

if (!eligible) {
  // reason: 'no_eligible_order' | 'reviews_disabled' | 'product_not_found'
  // → "only customers who purchased this product can leave a review"
} else if (myReview) {
  // → edit form prefilled with myReview.rating + myReview.body
} else {
  // → submit form (rating + body only — name/email come from customer profile)
}

await getClient().submitProductReview(productId, { rating: 5, body: 'Loved it!' });
await getClient().updateMyProductReview(productId, { rating: 4, body: 'Updated.' });
await getClient().deleteMyProductReview(productId); // can submit a new one after
\`\`\`

Each \`Product\` carries denormalized rollups: \`product.avgRating\`, \`product.reviewCount\`. Use these on PLP cards.

### JSON-LD (mandatory for SEO stars in Google)

Emit \`aggregateRating\` ONLY when \`product.reviewCount > 0\`:

\`\`\`typescript
const productJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: product.name,
  // …existing fields
  ...(product.reviewCount > 0 && {
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: product.avgRating,
      reviewCount: product.reviewCount,
      bestRating: 5,
      worstRating: 1,
    },
  }),
};
\`\`\`

### Rules
- Rating must be an integer 1-5 (DB constraint).
- Customer must be logged in AND have purchased the product (\`SHIPPED+\` for physical, \`PAID+\` for downloadable).
- One review per (productId, customerId). Duplicate submit → 409 — use updateMyProductReview instead.
- Submit throttled 3 / 60s / IP; edit/delete 5 / 60s / IP.
- \`verifiedPurchase\` is always true for customer-submitted reviews.
- Stores with \`reviewsEnabled = false\` return 403 on storefront endpoints.`;
}

// ---------------------------------------------------------------------------
// 10. Inventory & Reservations
// ---------------------------------------------------------------------------
export function getInventorySection(): string {
  return `## Inventory, Stock Display & Reservation Countdown

### Stock Status

\`\`\`typescript
// ✅ CORRECT — use SDK helper
const status = getStockStatus(product.inventory);
// Returns: "In Stock", "Out of Stock", or "Unavailable"
// With low stock: getStockStatus(product.inventory, { lowStockThreshold: 5 })
// Returns: "Low Stock" if available <= 5

const inStock = product.inventory?.inStock ?? true;
const canAddToCart = product.inventory?.canPurchase ?? false;

// ❌ WRONG — quantity doesn't exist!
const inStock = product.inventory?.quantity > 0;
\`\`\`

### StockBadge Component (include on ProductCard & ProductDetail)

\`\`\`typescript
function StockBadge({ product }: { product: Product }) {
  const inv = product.inventory;
  if (!inv || !inv.inStock) return null;
  if (inv.trackingMode === 'TRACKED' && inv.available > 0 && inv.available <= 5) {
    return <span className="text-orange-600 text-sm font-medium">Only {inv.available} left!</span>;
  }
  return null;
}
\`\`\`

### ReservationCountdown Component (ALWAYS include in Cart & Checkout pages)

The cart/checkout response includes a \`reservation\` field when reservations are active.
**Always build this component** — it only renders when \`reservation.hasReservation\` is true.

\`\`\`typescript
import type { ReservationInfo } from 'brainerce';

function ReservationCountdown({ reservation }: { reservation?: ReservationInfo }) {
  const [remaining, setRemaining] = useState(reservation?.remainingSeconds || 0);

  useEffect(() => {
    if (!reservation?.hasReservation) return;
    setRemaining(reservation.remainingSeconds || 0);
  }, [reservation]);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setInterval(() => setRemaining(r => Math.max(0, r - 1)), 1000);
    return () => clearInterval(timer);
  }, [remaining]);

  if (!reservation?.hasReservation || remaining <= 0) return null;

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const timeDisplay = \`\${minutes}:\${seconds.toString().padStart(2, '0')}\`;
  const message = reservation.countdownMessage
    ? reservation.countdownMessage.replace('{time}', timeDisplay)
    : \`Items reserved for \${timeDisplay}\`;

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-800">
      ⏱️ {message}
    </div>
  );
}

// Usage (only server Cart and Checkout have reservation — LocalCart does NOT):
// Guard: check 'id' in cart before accessing reservation
{'id' in cart && <ReservationCountdown reservation={cart.reservation} />}

// Extend reservation when customer is active
const { success, reservation } = await client.extendReservation({ cartId });

// Release reservation on abandon
await client.releaseReservation({ cartId });

// Real-time availability (considers other customers' reservations)
const availability = await client.getAvailability(['prod_123', 'prod_456']);
// item.available, item.lowStock, item.canPurchase
\`\`\``;
}

// ---------------------------------------------------------------------------
// 11. Tax Display
// ---------------------------------------------------------------------------
export function getTaxDisplaySection(_currency: string): string {
  return `## Tax Display — Where & How to Show Tax

**Tax is calculated ONLY after shipping address is entered (depends on location).**

| Location | Tax Display | Note |
|----------|-------------|------|
| Product Page | ❌ No | "Price excludes tax" (optional note) |
| Cart Page | ⚠️ "Calculated at checkout" | No address yet |
| Checkout (before address) | ⚠️ "Enter address to calculate" | Waiting for location |
| Checkout (after address) | ✅ **REQUIRED** | \`checkout.taxAmount\` (0 in VAT mode → \`checkout.taxBreakdown.totalTax\`) |
| Order Confirmation | ✅ **REQUIRED** | \`order.taxAmount\` (0 in VAT mode → \`order.taxBreakdown.totalTax\`) |

### Cart Page — Partial Display

\`\`\`typescript
const totals = getCartTotals(cart);
<div className="space-y-2 text-sm">
  <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(totals.subtotal, { currency })}</span></div>
  {totals.discount > 0 && (
    <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatPrice(totals.discount, { currency })}</span></div>
  )}
  <div className="flex justify-between text-muted-foreground"><span>Shipping</span><span>Calculated at checkout</span></div>
  <div className="flex justify-between text-muted-foreground"><span>Tax</span><span>Calculated at checkout</span></div>
  <div className="flex justify-between font-bold border-t pt-2"><span>Estimated Total</span><span>{formatPrice(totals.total, { currency })}+</span></div>
</div>
\`\`\`

### Checkout — After Address Entry ✅ REQUIRED

\`\`\`typescript
{checkout.shippingAddress && (
  <div className="space-y-2">
    <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(checkout.subtotal, { currency })}</span></div>
    {parseFloat(checkout.discountAmount) > 0 && (
      <div className="flex justify-between text-green-600">
        <span>Discount{checkout.couponCode ? \` (\${checkout.couponCode})\` : ''}</span>
        <span>-{formatPrice(checkout.discountAmount, { currency })}</span>
      </div>
    )}
    <div className="flex justify-between"><span>Shipping</span><span>{formatPrice(checkout.shippingAmount, { currency })}</span></div>
    <div className="flex justify-between"><span>Tax</span><span>{formatPrice(checkout.taxAmount, { currency })}</span></div>
    {checkout.taxBreakdown?.breakdown?.length > 0 && (
      <div className="text-xs text-muted-foreground pl-4">
        {checkout.taxBreakdown.breakdown.map((tax, i) => (
          <div key={i}>{tax.name}: {formatPrice(tax.amount.toString(), { currency })} ({(tax.rate * 100).toFixed(1)}%)</div>
        ))}
      </div>
    )}
    <div className="flex justify-between text-xl font-bold border-t pt-3"><span>Total</span><span>{formatPrice(checkout.total, { currency })}</span></div>
  </div>
)}
\`\`\`

### Order Confirmation — Full Display ✅ REQUIRED

\`\`\`typescript
<div className="space-y-2">
  <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(order.subtotal, { currency: order.currency })}</span></div>
  {parseFloat(order.discountAmount) > 0 && (
    <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatPrice(order.discountAmount, { currency: order.currency })}</span></div>
  )}
  <div className="flex justify-between"><span>Shipping</span><span>{formatPrice(order.shippingAmount, { currency: order.currency })}</span></div>
  {/* Inclusive (VAT) stores keep taxAmount="0" — the real VAT is on taxBreakdown.totalTax. */}
  {(() => {
    const tax = parseFloat(order.taxAmount || '0') || order.taxBreakdown?.totalTax || 0;
    if (tax <= 0) return null;
    const incl = order.taxBreakdown?.pricesIncludeTax;
    return <div className="flex justify-between"><span>{incl ? 'Tax (incl.)' : 'Tax'}</span><span>{formatPrice(tax, { currency: order.currency })}</span></div>;
  })()}
  <div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total Paid</span><span>{formatPrice(order.totalAmount, { currency: order.currency })}</span></div>
</div>
\`\`\``;
}

// ---------------------------------------------------------------------------
// 12. Customer Auth
// ---------------------------------------------------------------------------
export function getCustomerAuthSection(): string {
  return `## Customer Authentication

### Register

\`\`\`typescript
const auth = await client.registerCustomer({ email, password, firstName, lastName });
// Password: min 8 chars, uppercase, lowercase, number, special char

if (auth.requiresVerification) {
  localStorage.setItem('verificationToken', auth.token);
  localStorage.setItem('verificationEmail', email);
  window.location.href = '/verify-email';
} else {
  client.setCustomerToken(auth.token);
  localStorage.setItem('customerToken', auth.token);
  window.location.href = '/account';
}
\`\`\`

### Login

\`\`\`typescript
const auth = await client.loginCustomer({ email, password });
// Same requiresVerification check as register!
\`\`\`

### Forgot Password (/forgot-password) — ALWAYS CREATE THIS PAGE

\`\`\`typescript
await client.forgotPassword(email);
// Always shows success message (prevents email enumeration)
// Email with reset link sent if account exists
\`\`\`

### Reset Password (/reset-password) — ALWAYS CREATE THIS PAGE

\`\`\`typescript
const token = new URLSearchParams(window.location.search).get('token');
await client.resetPassword(token!, newPassword);
// On success: redirect to /login
\`\`\`

### Verify Email (/verify-email) — ALWAYS CREATE THIS PAGE

Even if verification is currently disabled, the store owner can enable it at any time.

\`\`\`typescript
const result = await client.verifyEmail(code, token);
if (result.verified) {
  const activeToken = result.token || token; // Use new token if returned
  client.setCustomerToken(activeToken);
  localStorage.setItem('customerToken', activeToken);
  localStorage.removeItem('verificationToken');
  window.location.href = '/account';
}

// Resend code
const result = await client.resendVerificationEmail(token);
if (result.token) localStorage.setItem('verificationToken', result.token); // Update token if new one returned
\`\`\`

### Social Login (OAuth)

\`\`\`typescript
// Get available providers (returns [] when none configured — buttons just don't render)
const { providers } = await client.getAvailableOAuthProviders();

// Redirect to OAuth provider
const { authorizationUrl } = await client.getOAuthAuthorizeUrl('GOOGLE', {
  redirectUrl: window.location.origin + '/auth/callback', // MUST be full absolute URL
});
window.location.href = authorizationUrl;
\`\`\`

### OAuth Callback Page (/auth/callback)

\`\`\`typescript
const params = new URLSearchParams(window.location.search);
if (params.get('oauth_success') === 'true') {
  // Single-use auth_code is exchanged for the JWT via POST — keeps the JWT
  // out of the URL (browser history, CDN logs, Referer header).
  const code = params.get('auth_code');
  if (code) {
    const result = await client.exchangeOAuthCode(code);
    client.setCustomerToken(result.token);
    localStorage.setItem('customerToken', result.token);
    // Optional: result.customer, result.isNewCustomer, result.redirectUrl
    // Link guest cart: await client.linkCart(cartId);
    window.location.href = result.redirectUrl || '/account';
  }
} else if (params.get('oauth_error')) {
  // Show error: params.get('oauth_error')
}
\`\`\`

> The legacy redirect format placed the JWT directly in the URL as \`?token=\`. That format is still emitted for backward compatibility, but it will be removed in the next major release — migrate to \`auth_code\` + \`exchangeOAuthCode()\` now.

### Account Page (/account) — uses getMyProfile() and getMyOrders()

\`\`\`typescript
// ✅ CORRECT — use getMyProfile() and getMyOrders()
const profile = await client.getMyProfile(); // Returns CustomerProfile
const { data: orders } = await client.getMyOrders({ page: 1, limit: 10 }); // Returns PaginatedResponse<Order>

// ❌ WRONG — these methods don't exist!
client.getCustomerProfile();
client.getCustomerOrders();
\`\`\`

### Order history should show more than just totals

A useful order card includes ALL of the following when the data is present. Each section is conditional — render nothing if the field is empty.

| Section | Source field | Notes |
|---|---|---|
| Header (number, status badge, date, total) | \`order.orderNumber\`, \`order.status\`, \`order.createdAt\`, \`order.totalAmount\` | Always present. |
| Line items | \`order.items[]\` | Render image, name, qty, price. |
| **Per-item customizations** | \`order.items[i].customizations\` | Map of { label, value, type }. Render by \`type\` — see table below. |
| **Status timeline** | \`order.statusHistory\` | \`OrderStatusChange[]\`: \`{ status, at, note? }\`. Render as a vertical list. |
| **Shipping address** | \`order.shippingAddress\` | Standard \`OrderAddress\` shape. |
| **Tracking** | \`order.trackingNumber\`, \`order.trackingUrl\`, \`order.carrier\`, \`order.shippedAt\`, \`order.deliveredAt\` | Link out to \`trackingUrl\` when set. |
| **Payment** | \`order.paymentMethod\`, \`order.financialStatus\` | Badge \`financialStatus\` (paid / pending / refunded / partially_refunded). |
| Downloads | \`order.hasDownloads\` → \`client.getOrderDownloads(id)\` | Separate call; returns \`OrderDownloadLink[]\`. |
| **Order note** | \`order.notes\` | The shopper's own checkout note, echoed back read-only. Render when present ("Your order note"). |
| Financial summary | \`order.subtotal\`, \`order.appliedDiscounts\`, \`order.couponCode\` + \`couponDiscount\`, \`order.shippingAmount\`, \`order.taxAmount\`, \`order.totalAmount\` | Breakdown rows + final total. In VAT-inclusive mode \`taxAmount\` is 0 — read \`order.taxBreakdown.totalTax\` and label "Tax (incl.)". |

#### Rendering \`order.items[i].customizations\` by type

The map key is the metafield slug; the value is \`{ label, value, type }\`. Dispatch by \`type\`:

| Type | Value | Render |
|---|---|---|
| \`TEXT\`, \`TEXTAREA\`, \`URL\`, \`NUMBER\`, \`SELECT\` | string | Plain text (\`URL\` → anchor). |
| \`BOOLEAN\` | \`"yes"\` / \`"no"\` | ✓ / ✗ |
| \`MULTI_SELECT\` | \`string[]\` | Comma-separated. |
| \`IMAGE\` | asset URL (string) | Thumbnail linking to full-size asset. |
| \`GALLERY\` | \`string[]\` of URLs | Grid of thumbnails. |
| \`COLOR\` | hex string | Swatch + hex text. |
| \`DATE\` | ISO-8601 | \`toLocaleDateString()\` |
| \`DATETIME\` | ISO-8601 | \`toLocaleString()\` |
| Unknown | any | Plain text (defensive default). |

The storefront scaffolded by \`create-brainerce-store\` already implements this. See \`src/components/account/order-history.tsx\` + the sibling \`order-customizations.tsx\`, \`order-status-timeline.tsx\`, \`order-shipping-block.tsx\`, \`order-payment-block.tsx\` — mirror that structure.

### Do NOT render

These fields are NOT returned to buyers by \`/customers/me/orders\`. If you see them in older examples, ignore them — they are for merchant/admin views only.

- \`order.accountId\`, \`order.storeId\`, \`order.customerId\` (already known on the request)
- \`order.customFieldValues\` (order-level checkout fields — merchant concept; buyers see \`items[i].customizations\`)
- \`order.appliedSurcharges\`, \`order.surchargeAmount\`, \`order.appliedRuleIds\`, \`order.downloadMeta\`, \`order.pickupLocationData\``;
}

// ---------------------------------------------------------------------------
// 13. Order Confirmation
// ---------------------------------------------------------------------------
export function getOrderConfirmationSection(): string {
  return `## Order Confirmation Page (/order-confirmation) — REQUIRED!

**MUST use \`waitForOrder()\` to poll for order creation!**

\`\`\`typescript
function OrderConfirmation() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  useEffect(() => {
    // Break out of iframe if redirected from Grow payment page
    if (window.top !== window.self) { window.top!.location.href = window.location.href; return; }

    const checkoutId = new URLSearchParams(window.location.search).get('checkout_id');
    if (!checkoutId) { setStatus('error'); return; }

    // Step 1: Clear purchased items from cart
    client.handlePaymentSuccess(checkoutId);

    // Step 2: Poll for order creation (created automatically by webhook)
    client.waitForOrder(checkoutId, { maxWaitMs: 60000 })
      .then((result) => {
        if (result.success) setOrderNumber(result.status.orderNumber || null);
        setStatus(result.status.status === 'failed' ? 'error' : 'success');
      })
      .catch(() => setStatus('success')); // Network error — still show success
  }, []);

  if (status === 'loading') return <div>Confirming your order...</div>;
  if (status === 'error') return <div>Payment issue. Please contact support.</div>;

  return (
    <div>
      <h1>Thank you for your order!</h1>
      {orderNumber && <p>Order #{orderNumber}</p>}
      <p>You will receive a confirmation email shortly.</p>
    </div>
  );
}
\`\`\`

**Common mistake:** Don't just check URL params and show success immediately!
You MUST call \`waitForOrder(checkoutId)\` to verify the order was created.
Also call \`handlePaymentSuccess(checkoutId)\` to clear purchased items from the cart.

### Optional: render full order details on the confirmation page

Want a richer thank-you page (items, shipping address, totals, the shopper's
order note)? After \`waitForOrder\` succeeds, fetch the full buyer-safe order —
works for guests too (possession of the checkout id is the credential):

\`\`\`typescript
const order = await client.getOrderByCheckout(checkoutId);
// order.items, order.shippingAddress, order.notes, order.subtotal,
// order.shippingAmount, order.taxAmount / order.taxBreakdown, order.totalAmount
\`\`\`

Render whatever subset fits your design — same field shapes as the buyer
order-history view (see "Buyer order view" section).`;
}

// ---------------------------------------------------------------------------
// 14. Internationalization (i18n)
// ---------------------------------------------------------------------------
export function getI18nSection(): string {
  return `## Internationalization (i18n)

When a store has i18n enabled, the SDK sends an \`Accept-Language\` header on
every request after you call \`client.setLocale(locale)\` once. All content
comes back translated automatically — no per-call \`{ locale }\` params, no
client-side translation overlay.

### Detecting i18n support

\`\`\`typescript
const store = await client.getStoreInfo();
if (store.i18n?.enabled) {
  // Multi-locale store — wire the flow below.
  // store.i18n.defaultLocale    → e.g. 'he'
  // store.i18n.supportedLocales → e.g. ['he', 'en']
}
\`\`\`

### Routing: \`[locale]\` segment

Next 15 App Router, "as-needed" locale prefixes:
- \`/\` and \`/products\` → clean URLs for the store's default locale
- \`/en/\` and \`/en/products\` → secondary locales get a prefix

\`\`\`
src/app/[locale]/
  layout.tsx
  page.tsx
  products/page.tsx
  products/[slug]/page.tsx
  cart/page.tsx
  checkout/page.tsx
\`\`\`

A middleware.ts canonicalizes \`/{defaultLocale}/X\` → \`/X\` (308), and rewrites
clean URLs internally to \`/{defaultLocale}/...\` so the \`[locale]\` segment
always resolves. The middleware also sets an \`x-locale\` response header so
Server Components can read it via \`headers()\`.

### SDK setup: call \`setLocale\` once

\`setLocale()\` is a synchronous property setter. Call it once and every
subsequent SDK call sends the \`Accept-Language\` header automatically:

\`\`\`typescript
import { BrainerceClient } from 'brainerce';

const client = new BrainerceClient({ salesChannelId: 'vc_...' });
client.setLocale('he'); // done — all calls are now in Hebrew
\`\`\`

No per-call \`{ locale }\` params. No React effect race conditions.

### Server Components

Read the locale from route params or the \`x-locale\` header, then pass it to
\`getServerClient()\`:

\`\`\`typescript
import { headers } from 'next/headers';

async function getRequestLocale(): Promise<string | undefined> {
  return (await headers()).get('x-locale') ?? undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getRequestLocale();
  const client = getServerClient();
  client.setLocale(locale);
  const product = await client.getProductBySlug(slug);
  // NEVER feed raw HTML into <meta name="description"> — product.description
  // is often rich-text HTML. Strip tags first, then truncate on a word
  // boundary. See buildMetaDescription() in lib/seo.ts.
  return {
    title: product.seoTitle || product.name,
    description: product.seoDescription || buildMetaDescription(product.description) || product.name,
  };
}
\`\`\`

### Client Components

The StoreProvider already calls \`client.setLocale(locale)\` with the locale
from route params. Components just use the client normally — no per-call
locale needed:

\`\`\`typescript
'use client';
import { useParams } from 'next/navigation';

function ProductsPage() {
  const { locale } = useParams<{ locale?: string }>();

  useEffect(() => {
    (async () => {
      const client = getClient();
      // No { locale } param — StoreProvider already called setLocale
      const [cats, brands, tags] = await Promise.all([
        client.getCategories(),
        client.getBrands(),
        client.getTags(),
      ]);
      // …setState
    })();
  }, [locale]); // re-fetch when the user switches language

  const result = await client.getProducts({ page: 1, limit: 20 });
  // All fields come back translated automatically.
}
\`\`\`

### Translated fields (complete list)

Every SDK call returns these fields in the active language — no client-side
overlay needed:

**Product:**
- \`name\`, \`description\`, \`slug\`
- \`seoTitle\`, \`seoDescription\` (merchant can author SEO copy per locale)
- \`categories[].name\`
- \`brands[].name\`
- \`tags[].name\`
- \`variants[].name\`
- \`variant.attributes\` keys and values — \`getVariantOptions(variant)\` returns translated attribute names and option values automatically
- \`productAttributeOptions[].attribute.name\`, \`attributeOption.name\`
- \`metafields[].value\` (the free-text values customers submit)
- \`metafields[].definition.name\`, \`metafields[].definition.description\` (the merchant-authored custom-field labels — "Warranty Info" / "מידע אחריות")
- \`modifierGroups[].name\`, \`modifierGroups[].description\` (the group label shown on the PDP — e.g. "Toppings" / "תוספות")
- \`modifierGroups[].modifiers[].name\`, \`modifierGroups[].modifiers[].description\` (each individual modifier — e.g. "Olives" / "זיתים")

**Promotional surfaces:**
- \`cart.bundles[].name\`, \`cart.bundles[].description\` (the bundle's own merchant-typed label, e.g. "Lunch Combo" / "ארוחת צהריים")
- \`cart.bundles[].offeredProducts[].name\`, \`.slug\` (each product inside the bundle — fetched fresh from \`Product.translations\`)
- \`checkout.bumps[].title\`, \`checkout.bumps[].description\` (the bump headline shown at checkout — falls back to the translated product name when merchant didn't override)
- \`checkout.bumps[].bumpProduct.name\`, \`.slug\` (the underlying product)
- Discount-rule names/descriptions (when surfaced as banner text via \`displayConfig\`)

**Taxonomy (\`getCategories\`, \`getBrands\`, \`getTags\`):**
- \`name\` on each item

**Cart:**
- \`items[].product.name\`, \`items[].variant.name\`

**Bundles & Order Bumps:**
- \`bundleProduct.name\`, \`bundleProduct.slug\`, \`bumpProduct.name\`, \`bumpProduct.slug\`
- Variant names inside bundles/bumps

**Checkout:**
- Line items: \`items[].product.name\`, \`items[].variant.name\`
- Discount banners, nudges, badges

**Recommendations (\`getProductBySlug\` response, \`getCartRecommendations\`,
\`getCartUpgradeSuggestions\`):**
- \`name\`, \`slug\` on every suggested product

**Search suggestions:**
- \`name\` on products and categories
- Cross-locale matching: a query typed in the active language matches both
  the base \`name\` column AND \`translations[locale].name\`.

**Order history:**
- \`items[].product.name\`, \`items[].variant.name\`

### Checkout locale persistence

The locale is persisted when a checkout is created. Every subsequent GET on
that checkout returns line items in the original language, regardless of the
client's current locale setting. This ensures a consistent checkout
experience even if the user switches languages mid-session.

### Rendering the translated fields

Because the backend already overlays everything, UI code is just:

\`\`\`typescript
// Product detail — brand badge + tag chips + category pills are all localized.
<div className="flex flex-wrap gap-2">
  {product.categories?.map(cat => (
    <span key={cat.id} className="rounded bg-muted px-2 py-1 text-xs">{cat.name}</span>
  ))}
</div>

{product.brands?.length ? (
  <div className="text-muted-foreground text-sm">
    {t('by')} <span className="font-medium">{product.brands.map(b => b.name).join(', ')}</span>
  </div>
) : null}

<h1>{product.name}</h1>

{product.tags?.length ? (
  <div className="flex flex-wrap gap-1.5">
    {product.tags.map(tag => (
      <span key={tag.id} className="rounded-full border px-2.5 py-0.5 text-xs">#{tag.name}</span>
    ))}
  </div>
) : null}
\`\`\`

### RTL handling

Resolve direction with \`client.getStoreDirection(locale)\` — it returns
\`'ltr' | 'rtl'\` for any BCP-47 tag (Arabic, Hebrew, Persian, Urdu, Yiddish
today; future RTL locales added by the platform are picked up automatically).
Do NOT maintain your own RTL locale set.

\`\`\`tsx
// app/[locale]/layout.tsx
const dir = client.getStoreDirection(locale);
return <html lang={locale} dir={dir}>...</html>;
\`\`\`

For static rendering, \`storeInfo.i18n.defaultDirection\` carries the store's
default direction, and each entry in \`storeInfo.i18n.supportedLocaleObjects\`
includes its own \`direction\`.

Let flexbox reverse automatically once \`<html dir="rtl">\` is set. Do NOT add
\`flex-row-reverse\` on top — that's a double-swap. DO swap directional icons
(chevrons, arrows) manually. Use logical CSS properties (\`ms-*\`/\`me-*\`)
instead of \`ml-*\`/\`mr-*\`.

### Language switcher

Read \`storeInfo.i18n.supportedLocales\` and render a switcher in the header
that navigates to \`/{otherLocale}/{currentPathWithoutLocale}\`. The middleware
handles the canonical redirect when the user picks the default locale.`;
}

// ---------------------------------------------------------------------------
// 14b. Multilingual SEO (hreflang, slugs, sitemap)
// ---------------------------------------------------------------------------
export function getMultilingualSeoSection(): string {
  return `## Multilingual SEO

### Slugs per locale (IMPORTANT)

Brainerce stores per-locale slugs in \`Product.translations[locale].slug\`.
The API exposes them as \`product.localeSlugs\` — a flat \`Record<string, string>\`.

\`\`\`typescript
// product.localeSlugs = { he: 'מזרן-יוגה', en: 'yoga-mattress', ar: 'حصيرة-يوغا' }
const locSlug = product.localeSlugs?.[locale] ?? product.slug;
\`\`\`

Use AI translation (\`translateEntities\` / the AI Translate button in the admin) to populate
locale-specific slugs automatically. Until translated, all locales fall back to the base slug
(which Google still accepts — it resolves to the correct locale content via Accept-Language).

### hreflang tags

Every product page in a multi-locale store MUST emit bidirectional hreflang tags or Google
ignores them entirely. The scaffolded template generates them automatically when
\`NEXT_PUBLIC_BRAINERCE_LOCALES=he,en\` is set.

\`\`\`html
<!-- Example output for /en/products/yoga-mattress -->
<link rel="alternate" hreflang="he"      href="https://store.com/products/מזרן-יוגה" />
<link rel="alternate" hreflang="en"      href="https://store.com/en/products/yoga-mattress" />
<link rel="alternate" hreflang="x-default" href="https://store.com/products/מזרן-יוגה" />
\`\`\`

If building a custom storefront, add to \`generateMetadata()\`:
\`\`\`typescript
alternates: {
  canonical: locale === defaultLoc ? \`/products/\${slug}\` : \`/\${locale}/products/\${slug}\`,
  languages: {
    he: \`\${baseUrl}/products/\${localeSlugs.he ?? baseSlug}\`,
    en: \`\${baseUrl}/en/products/\${localeSlugs.en ?? baseSlug}\`,
    'x-default': \`\${baseUrl}/products/\${localeSlugs[defaultLoc] ?? baseSlug}\`,
  },
},
\`\`\`

### URL structure

Google-recommended for headless storefronts:
- Default locale: \`/products/מזרן-יוגה\` (no prefix)
- Other locales:  \`/en/products/yoga-mattress\` (prefixed)
- ❌ Never: \`?locale=he\` query params (Google rates these as "Not recommended")

### Sitemap

The scaffolded \`sitemap.ts\` generates per-locale entries automatically:
\`\`\`
/products/מזרן-יוגה         (he — default, no prefix)
/en/products/yoga-mattress  (en)
/ar/products/حصيرة-يوغا    (ar)
\`\`\`

Hebrew, Arabic, and other non-Latin slugs are fully supported — Google recommends
using the audience's language in URLs and indexes non-ASCII characters correctly.`;
}

// ---------------------------------------------------------------------------
// 15. Admin API
// ---------------------------------------------------------------------------
export function getAdminApiSection(): string {
  return `## Admin API (v0.19.0+)

For management dashboards, use the Admin API with an API key:

\`\`\`typescript
const admin = new BrainerceClient({ apiKey: 'brainerce_...' });

// Taxonomy: listCategories(), listBrands(), listTags(), listAttributes()
// Shipping: listShippingZones(), createZoneShippingRate()
// Tax: getTaxRates(), createTaxRate() — a rate may target a tax class via taxClassId
// Tax classes: getTaxClasses(), createTaxClass(), assignTaxClass(), mergeTaxClasses() (scope tax-classes:*)
// Regions: getRegions(), createRegion(), setDefaultRegion(), updateRegionPaymentProviders() (scope regions:*)
// Metafields: getMetafieldDefinitions(), setProductMetafield()
// Team: getTeamMembers(), inviteTeamMember()
// Email: getEmailTemplates(), createEmailTemplate()
// Conflicts: getSyncConflicts(), resolveSyncConflict()
// OAuth: getOAuthProviders(), configureOAuthProvider()
\`\`\`

Store-level team management (\`inviteStoreMember\`, \`updateStoreMember\`) is the
canonical replacement for the deprecated account-level helpers above. The
invite accepts an optional \`salesChannelIds\` (vibe-coded \`connectionId\`s,
\`vc_*\`) to restrict a member to specific channels — omit or pass \`[]\` for all
channels. Use \`updateStoreMemberSalesChannels(storeId, memberId, { salesChannelIds })\`
to change that scope later.

### Per-Channel Publishing

Categories, tags, brands, and metafield definitions are gated to specific
vibe-coded sites — same control already exposed for products and coupons.
**Explicit opt-in:** an entity is visible to a vibe-coded site only if it
has been explicitly published to that connection. Entities with no publish
rows are invisible to every site (the merchant must publish them via the
dashboard or the admin SDK).

\`\`\`typescript
// Publish to a specific vibe-coded site (admin mode):
await admin.publishProductToSalesChannel('prod_id', 'vc_conn_id');
await admin.publishCouponToSalesChannel('coupon_id', 'vc_conn_id');
await admin.publishCategoryToVibeCodedSite('cat_id', 'conn_id');
await admin.publishTagToVibeCodedSite('tag_id', 'conn_id');
await admin.publishBrandToVibeCodedSite('brand_id', 'conn_id');
await admin.publishMetafieldDefinitionToVibeCodedSite('def_id', 'conn_id');

// Unpublish (entity stays visible to other sites unless they also have publishes):
await admin.unpublishCategoryFromVibeCodedSite('cat_id', 'conn_id');
// ...same for tag/brand/metafield definition.

// Read which sites an entity is published to via list/get responses:
const cat = await admin.getCategory('cat_id');
cat.vibeCodedPublishes; // [{ connection: { id, name, connectionId } }, ...]
\`\`\`

Cross-account isolation is enforced server-side: a publish call only
succeeds when entity and connection belong to the same account. Cross-account
calls fail with \`404 Not Found\`.

The vibe-coded read endpoints (used by storefront SDK calls in \`connectionId\`
mode) automatically filter by these junction tables, so storefronts never see
entities that weren't published to their site.

### Tax classes (differential tax rates)

Charge different rates for different product types. A \`TaxRate\` may target a
class via \`taxClassId\`; a rate with \`taxClassId: null\` is the **Standard
fallback**. Checkout resolves each line's class **variant → product → category
→ store default → null**, then picks the matching rate (Standard if none).
\`rate\` is a whole percentage (\`7.25\` = 7.25%). Requires the
\`tax-classes:read\` / \`tax-classes:write\` scopes.

\`\`\`typescript
const food = await admin.createTaxClass({ name: 'Food', slug: 'food' });
await admin.assignTaxClass(food.id, { productIds: ['prod_1'], categoryIds: ['cat_food'] });

// class-specific rate — only food lines use it; everything else uses Standard
await admin.createTaxRate({ name: 'VAT (Food)', rate: 0, country: 'GB', taxClassId: food.id });

// delete is blocked (409) while dependents exist — merge moves FKs then deletes:
await admin.mergeTaxClasses(food.id, standardClassId);
\`\`\`

Storefront (public, no apiKey — \`storeId\` mode OR vibe-coded mode \`vc_*\`, gated
on the \`products:read\` scope every connection already has): \`getStoreTaxClasses()\`
lists the store's classes (storefront-safe fields only) for a transparency badge.

For a buyer-facing tax preview on PDP / PLP / cart, \`estimateTax({ country,
subtotal })\` returns the tax portion at the Standard rate for the buyer's
country. **Non-binding** — the authoritative tax still runs at checkout with
the full shipping address (state / postal / per-class). Always render with an
"Estimate" affordance.

\`\`\`typescript
const { estimatedTax, rate, currency, note } = await store.estimateTax({
  country: 'IT', subtotal: 100,
});
// → { appliesTax: true, rate: 22, estimatedTax: 22, currency: 'EUR',
//     note: 'Estimate — final tax calculated at checkout…' }
\`\`\`

### Regions (multi-currency / per-region providers)

A region binds countries → currency + tax-display mode + enabled payment
providers. Manage them via the SDK (scopes \`regions:read\` / \`regions:write\`).
\`detectRegion\` is a pure client-side helper to map a buyer's country to a
region; pass the resolved \`regionId\` to \`createCheckout\` to associate the
checkout with a region (recorded for reporting + provider scoping). FX-at-checkout:
presentment-enabled regions (Stripe today) charge in the region currency and the
checkout response carries a \`presentment\` overlay with the charged amounts;
otherwise the checkout is charged in the store base currency.

\`\`\`typescript
const eu = await admin.createRegion({
  name: 'EU', currency: 'EUR', countries: ['DE', 'FR'],
  taxInclusive: true, paymentProviderIds: ['app_inst_stripe'],
});
await admin.setDefaultRegion(eu.id);

const { data: regions } = await admin.getRegions();
const region = admin.detectRegion('DE', regions); // → eu, else default, else null
\`\`\`

Storefront (public, no apiKey — \`storeId\` mode OR vibe-coded mode \`vc_*\`, gated
on the \`products:read\` scope every connection already has): \`getStoreRegions()\`
lists active regions, \`getStoreRegion(id)\` returns one region + its payment
providers. \`getAutoRegion(country)\` and \`estimateTax({ country, subtotal })\` work
in both modes too. Pair with \`detectRegion\` to pick the buyer's region for
currency display.

\`\`\`typescript
const store = new BrainerceClient({ storeId: 'store_123' });
const { data: regions } = await store.getStoreRegions();
const region = await store.getStoreRegion(regions[0].id);
\`\`\`

For a single round trip, \`getAutoRegion(country)\` resolves a buyer's country
to a region server-side. Brainerce does NOT derive the country from the request
IP (the storefront server is what reaches the backend, not the end-customer) —
your storefront extracts the country from its edge runtime (Cloudflare
\`CF-IPCountry\`, Vercel \`request.geo?.country\`, Fastly \`client-geo-country\`,
etc.) and forwards it. Returns \`matched=true\` on explicit country hit, \`false\`
when falling back to the default region.

\`\`\`typescript
const country = headers.get('cf-ipcountry') ?? 'US';
const { region, matched } = await store.getAutoRegion(country);
\`\`\`

A shipping zone can be limited to regions via \`regionIds\` — the zone is then
only offered to checkouts that resolved to one of those regions. Empty/omitted =
available for any region (default); each id must belong to the same store.

\`\`\`typescript
await admin.createShippingZone({
  name: 'EU Express', countries: ['DE', 'FR', 'IT'], regionIds: [eu.id],
});
\`\`\``;
}

// ---------------------------------------------------------------------------
// 16. Contact Inquiries
// ---------------------------------------------------------------------------
export function getContactInquiriesSection(): string {
  return `## Contact Inquiries & Forms (optional)

Accept messages from one or more contact forms on your storefront. The merchant
configures everything in the Brainerce dashboard under **Customers → Contact
Forms**; submissions land in **Customers → Inquiries** and both sides receive
email notifications.

**IMPORTANT for AI code generators:** the merchant OWNS the form shape. Do not
hardcode labels, placeholders, help text, the submit button, or the success
message. Render from the schema returned by \`contactForms.get()\` so the
storefront reflects whatever the merchant configures — including new fields
they add later, translations they add later, and the success message they
write. This is the difference between "a contact form" and "THE merchant's
contact form."

### Two integration paths

1. **Simple (legacy)** — pass \`{ name, email, subject, message }\` and submit.
   Works out of the box, no dashboard setup needed. Backed by a lazily-seeded
   default form keyed \`"main"\` with five built-in fields (\`name\`, \`email\`,
   \`phone\`, \`subject\`, \`message\`). Choose this only for throwaway demos.
2. **Flexible (recommended, default in \`npx create-brainerce-store\`)** —
   merchants can configure multiple forms per store (e.g. \`main\`,
   \`newsletter\`, \`whatsapp_prechat\`), add custom fields (TEXT, TEXTAREA,
   EMAIL, PHONE, NUMBER, SELECT, MULTI_SELECT, CHECKBOX, URL, DATE), translate
   everything per locale, hide any non-essential built-in. Fetch the schema
   with \`contactForms.get(formKey, locale)\` and render dynamically.

### Simple path (legacy shape)

\`\`\`typescript
import type { CreateInquiryInput, CreateInquiryResponse } from 'brainerce';

const result = await brainerce.createInquiry({
  name: 'Jane Doe',
  email: 'jane@example.com',
  subject: 'Question about shipping',
  message: 'Hi, do you ship internationally?',
  phone: '+1-555-0100',           // optional
  customerId: customer?.id,        // optional — link to logged-in customer
  metadata: { page: '/contact' },  // optional
});
// → { id, status: 'NEW', createdAt }
\`\`\`

### Flexible path — end-to-end contract

**Endpoints:**

| Method | Path                                                              | Returns                        |
| ------ | ----------------------------------------------------------------- | ------------------------------ |
| GET    | \`/stores/:storeId/contact-forms\`                                 | \`ContactFormSummary[]\`         |
| GET    | \`/stores/:storeId/contact-forms/:formKey?locale=xx\`              | \`ContactFormPublic\`            |
| POST   | \`/stores/:storeId/inquiries\`                                     | \`CreateInquiryResponse\`        |

All three are public (no API key). The SDK wraps them so you never call them
directly — use \`brainerce.contactForms.list()\`, \`brainerce.contactForms.get()\`,
and \`brainerce.createInquiry()\`.

\`\`\`typescript
import type { ContactFormPublic } from 'brainerce';

// List active forms (optional — if you want a form picker or route-per-form setup)
const forms = await brainerce.contactForms.list();
// → [{ key: 'main', name: 'Contact us', isDefault: true }, ...]

// Fetch one form's schema — server pre-resolves translations for the locale
// and strips every field the merchant marked isVisible=false.
const form = await brainerce.contactForms.get('main', 'en');
// → {
//     id, key, name, description?, submitButton, successMessage,
//     fields: [{ key, type, label, placeholder?, helpText?, isRequired,
//                enumValues?, validation?, defaultValue?, width? }, ...]
//   }

// Submit a keyed payload. Unknown keys are stripped, required fields are
// enforced, and every value is validated against \`validation\` server-side.
await brainerce.createInquiry({
  formKey: 'main',
  fields: {
    email: 'jane@example.com',       // built-in keys
    message: 'Hi...',
    // ...any custom keys the merchant added via the dashboard
  },
  locale: 'en',                          // stored on the inquiry — lets staff filter by language
  sourceMetadata: { page: '/contact' },  // arbitrary provenance (UTM, referrer, etc.)
});
\`\`\`

Both shapes go to the same POST endpoint and may be mixed; \`fields\` wins when
both provide the same key. Unknown keys (not defined on the form schema) are
stripped server-side.

### Dynamic rendering — reference implementation

Render every field type the merchant can pick. Keep this as a \`<DynamicField>\`
component so the form is fully driven by \`schema.fields\`.

**Layout.** Each field carries an optional \`width\` hint:

| \`field.width\` | Meaning | Grid style (6-column grid) |
| ------------- | ------- | -------------------------- |
| \`'FULL'\` (default) | Full row | \`grid-column: span 6\` |
| \`'HALF'\` | Half row | \`grid-column: span 3\` |
| \`'THIRD'\` | One-third row | \`grid-column: span 2\` |

Stack fields to full width on small screens (< ~640 px).

**Required fields.** Show a red asterisk on required labels, validate
**client-side** before calling \`createInquiry()\`, and show inline error
messages. Do NOT rely only on the server returning 400.

\`\`\`tsx
import type { ContactFormPublic, ContactFormPublicField } from 'brainerce';

type FieldValue = string | string[] | boolean;

function defaultValueFor(f: ContactFormPublicField): FieldValue {
  if (f.type === 'CHECKBOX') return false;
  if (f.type === 'MULTI_SELECT') return [];
  return f.defaultValue ?? '';
}

function isEmpty(v: FieldValue): boolean {
  if (typeof v === 'string') return v.trim().length === 0;
  if (Array.isArray(v)) return v.length === 0;
  return v === false;
}

// Map width → CSS grid column span (6-column grid)
function widthClass(w?: string): string {
  switch (w) {
    case 'HALF':  return 'grid-col-half';   // grid-column: span 3; on sm+, full on mobile
    case 'THIRD': return 'grid-col-third';  // grid-column: span 2; on sm+, full on mobile
    default:      return 'grid-col-full';   // grid-column: span 6
  }
}

function DynamicField({
  field,
  value,
  error,
  onChange,
}: {
  field: ContactFormPublicField;
  value: FieldValue;
  error?: string;
  onChange: (v: FieldValue) => void;
}) {
  const id = \`contact-\${field.key}\`;
  const { minLength, maxLength, min, max, pattern } = field.validation ?? {};
  const strVal = typeof value === 'string' ? value : '';

  // Label — USE \`field.label\`, NEVER hardcode. Falls back to the key.
  const label = (
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
      {field.label}
      {field.isRequired && <span aria-hidden className="text-red-500"> *</span>}
    </label>
  );
  const help = field.helpText ? <p className="mt-1 text-xs opacity-70">{field.helpText}</p> : null;
  const errorEl = error ? <p className="mt-1 text-xs text-red-500">{error}</p> : null;

  // Outer div uses widthClass to control grid-column span
  switch (field.type) {
    case 'TEXTAREA':
      return (<div className={widthClass(field.width)}>{label}<textarea id={id} required={field.isRequired} maxLength={maxLength} minLength={minLength} rows={6} placeholder={field.placeholder} value={strVal} onChange={(e) => onChange(e.target.value)} />{help}{errorEl}</div>);
    case 'EMAIL':
      return (<div className={widthClass(field.width)}>{label}<input id={id} type="email" required={field.isRequired} autoComplete="email" placeholder={field.placeholder} value={strVal} onChange={(e) => onChange(e.target.value)} />{help}{errorEl}</div>);
    case 'PHONE':
      return (<div className={widthClass(field.width)}>{label}<input id={id} type="tel" required={field.isRequired} autoComplete="tel" placeholder={field.placeholder} value={strVal} onChange={(e) => onChange(e.target.value)} />{help}{errorEl}</div>);
    case 'URL':
      return (<div className={widthClass(field.width)}>{label}<input id={id} type="url" required={field.isRequired} placeholder={field.placeholder} value={strVal} onChange={(e) => onChange(e.target.value)} />{help}{errorEl}</div>);
    case 'NUMBER':
      return (<div className={widthClass(field.width)}>{label}<input id={id} type="number" required={field.isRequired} min={min} max={max} placeholder={field.placeholder} value={strVal} onChange={(e) => onChange(e.target.value)} />{help}{errorEl}</div>);
    case 'DATE':
      return (<div className={widthClass(field.width)}>{label}<input id={id} type="date" required={field.isRequired} value={strVal} onChange={(e) => onChange(e.target.value)} />{help}{errorEl}</div>);
    case 'SELECT':
      return (<div className={widthClass(field.width)}>{label}<select id={id} required={field.isRequired} value={strVal} onChange={(e) => onChange(e.target.value)}><option value="">—</option>{field.enumValues?.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}</select>{help}{errorEl}</div>);
    case 'MULTI_SELECT': {
      const arr = Array.isArray(value) ? value : [];
      return (<div className={widthClass(field.width)}>{label}<div>{field.enumValues?.map((o) => { const checked = arr.includes(o.value); return (<label key={o.value}><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked ? [...arr, o.value] : arr.filter((v) => v !== o.value))} /><span>{o.label}</span></label>); })}</div>{help}{errorEl}</div>);
    }
    case 'CHECKBOX':
      return (<div className={widthClass(field.width)}><label htmlFor={id}><input id={id} type="checkbox" required={field.isRequired} checked={value === true} onChange={(e) => onChange(e.target.checked)} /><span>{field.label}</span></label>{help}{errorEl}</div>);
    case 'TEXT':
    default:
      return (<div className={widthClass(field.width)}>{label}<input id={id} type="text" required={field.isRequired} maxLength={maxLength} minLength={minLength} pattern={pattern} placeholder={field.placeholder} value={strVal} onChange={(e) => onChange(e.target.value)} />{help}{errorEl}</div>);
  }
}

export function ContactPage() {
  const [schema, setSchema] = useState<ContactFormPublic | null>(null);
  const [values, setValues] = useState<Record<string, FieldValue>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [honeypot, setHoneypot] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  // Read the current locale from the <html lang> attribute (or your own i18n context).
  const locale = typeof document !== 'undefined' ? document.documentElement.lang || undefined : undefined;

  useEffect(() => {
    brainerce.contactForms.get('main', locale).then((form) => {
      setSchema(form);
      const initial: Record<string, FieldValue> = {};
      for (const f of form.fields) initial[f.key] = defaultValueFor(f);
      setValues(initial);
    });
  }, [locale]);

  if (!schema) return null;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (honeypot.trim().length > 0) { setSent(true); return; } // bot → silent success

    // ── Client-side required-field validation ──
    const newErrors: Record<string, string> = {};
    for (const f of schema.fields) {
      if (f.isRequired && isEmpty(values[f.key] ?? defaultValueFor(f))) {
        newErrors[f.key] = \`\${f.label} is required\`;  // or pull from your i18n system
      }
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return; // block submission
    }
    setErrors({});

    setLoading(true);
    try {
      const payload: Record<string, unknown> = {};
      for (const f of schema.fields) {
        const raw = values[f.key];
        if (isEmpty(raw)) continue;
        payload[f.key] = typeof raw === 'string' ? raw.trim() : raw;
      }
      await brainerce.createInquiry({ formKey: schema.key, fields: payload, locale });
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    // RENDER THE MERCHANT'S success message — do not hardcode.
    return <div>{schema.successMessage}</div>;
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <h1>{schema.name}</h1>
      {schema.description && <p>{schema.description}</p>}

      {/* Honeypot — must be visually hidden from humans, not from bots */}
      <div aria-hidden style={{ position: 'absolute', left: '-10000px', width: 0, height: 0, overflow: 'hidden' }}>
        <label htmlFor="contact-honeypot">Leave this field empty</label>
        <input id="contact-honeypot" type="text" tabIndex={-1} autoComplete="off"
          value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      {/* CSS grid — 6 columns on sm+, 1 column on mobile */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '1rem' }}>
        {schema.fields.map((field) => (
          <DynamicField key={field.key} field={field}
            value={values[field.key] ?? defaultValueFor(field)}
            error={errors[field.key]}
            onChange={(v) => setValues((p) => ({ ...p, [field.key]: v }))} />
        ))}
      </div>

      <button type="submit" disabled={loading}>
        {loading ? '…' : schema.submitButton}
      </button>
    </form>
  );
}
\`\`\`

CSS for the grid column helpers (or use the equivalent Tailwind / inline styles):

\`\`\`css
.grid-col-full  { grid-column: span 6; }
.grid-col-half  { grid-column: span 6; }
.grid-col-third { grid-column: span 6; }

@media (min-width: 640px) {
  .grid-col-half  { grid-column: span 3; }
  .grid-col-third { grid-column: span 2; }
}
\`\`\`

### Rules

- **Rate limit:** 3 submissions / 60s per IP — show a friendly "try again later" message on HTTP 429.
- **Honeypot:** always render a hidden field named \`honeypot\` and **never send** it. Bots fill every input; the server rejects submissions carrying a non-empty \`honeypot\`.
- **Built-in keys:** \`name\`, \`email\`, \`phone\`, \`subject\`, \`message\` always exist on the default form; the legacy \`createInquiry\` shape keeps working forever.
- **Max values:** each field value is capped at 10 000 chars server-side. Validate client-side before submitting using \`field.validation.maxLength\`.
- **Required fields:** respect \`field.isRequired\`. Show a red asterisk (\`*\`) next to the label. **Validate client-side before submission** — iterate over \`schema.fields\`, check \`isEmpty(values[f.key])\` for each required field, and block the submit with inline error messages. The server validates too, but the user should never see a raw 400 error.
- **Width (layout):** respect \`field.width\`. Use a CSS grid with 6 columns: \`FULL\` = span 6 (default), \`HALF\` = span 3, \`THIRD\` = span 2. Stack to full width on small screens. If \`width\` is missing, treat as \`FULL\`.
- **Validation:** when \`field.validation.pattern\` is present, pass it as the input's \`pattern\` attribute; the server also enforces it. Likewise \`minLength\`/\`maxLength\`/\`min\`/\`max\`.
- **Enum values:** SELECT and MULTI_SELECT always return \`enumValues\` (non-empty array). Render from \`enumValues\`, never a hardcoded list.
- **Visibility:** the server strips fields with \`isVisible=false\`, so \`schema.fields\` only contains things to render.
- **Origin check:** the endpoint validates \`Origin\` against the store's allowed origins. Test from your real storefront URL, not \`file://\` or localhost unless the merchant added it to allowed origins.
- **Locale handling:** always pass \`locale\` to \`contactForms.get()\` and to \`createInquiry()\`. The staff inbox filters inquiries by language. Omit to fall back to the store's default language.
- **Success message:** render \`schema.successMessage\` as-is. (Variable interpolation like \`{{customerName}}\` is not yet wired; any such placeholders currently render literally. Safe to use plain text.)
- **Caching:** the schema GET is safe to cache per \`{storeId, formKey, locale}\`. 60 s feels live without hammering the API.

### Multiple forms

If the merchant set up more than one form (e.g. a \`main\` form on \`/contact\`
and a \`newsletter\` form embedded in the footer), render each form from its
own \`contactForms.get(key, locale)\` call. The \`formKey\` you pass to
\`createInquiry\` must match.`;
}

// ---------------------------------------------------------------------------
// 17. Content (typed merchant content store)
// ---------------------------------------------------------------------------
export function getContentSection(): string {
  return `## Content — typed merchant content store

Brainerce ships a typed content store so merchants can edit site chrome, FAQ,
static pages, and inline rich-text blocks in the dashboard — without
re-prompting the AI that built their storefront. Every row has a \`type\` +
\`key\` + typed \`data\` payload + free-form \`customFields\`.

**Six content types.** Each one has a fixed \`data\` shape; the SDK's TypeScript
generics keep them in lockstep:

| Type           | Use for                                | \`data\` shape (abbreviated) |
| -------------- | -------------------------------------- | --------------------------- |
| \`FAQ\`         | Q/A accordions                         | \`{ items: { question, answer }[] }\` |
| \`FOOTER\`      | Site footer (chrome)                   | \`{ columns, copyright?, social? }\` |
| \`HEADER\`      | Top nav + logo + CTA (chrome)          | \`{ logo?, navItems, cta? }\` |
| \`ANNOUNCEMENT\`| Banners; time-bound by \`startsAt/endsAt\` | \`{ message, severity, dismissible, ... }\` |
| \`RICH_TEXT\`   | Free-form HTML blocks embedded inline  | \`{ html }\` |
| \`PAGE\`        | Static pages with slug + SEO           | \`{ slug, title, html, seo? }\` |

Run \`get-type-definitions\` with \`domain: 'content'\` for the full interfaces.

### Default key

Every type has \`'main'\` as its universal default key. \`client.content.faq.get()\`
with no arguments resolves to \`key='main'\`. Topical keys (\`'shipping'\`,
\`'holiday-2026'\`, \`'about'\`) are merchant-named.

### Reading content (any SDK mode)

Public reads work in vibe-coded mode, storefront mode, and admin mode. They
return \`null\` on 404 — render hard-coded fallbacks so the page never crashes
when the merchant hasn't seeded yet.

\`\`\`ts
// Single entry, default key 'main', resolved to a locale
const faq = await client.content.faq.get('main', locale);
if (faq) {
  faq.data.items.forEach(({ question, answer }) => {
    // Render question + sanitize(answer)
  });
}

// All entries of a type
const allFaqs = await client.content.faq.list(locale);

// Page by URL slug — for app/[slug]/page.tsx
const page = await client.content.page.getBySlug(slug, locale);
if (!page) notFound();
\`\`\`

### Security — sanitize HTML before rendering

\`FAQ.items[i].answer\`, \`RICH_TEXT.html\`, and \`PAGE.html\` carry
MERCHANT-AUTHORED HTML. The server does NOT pre-sanitize — some merchants
embed iframes (e.g. YouTube) which strict sanitizers would strip. ALWAYS
sanitize on the storefront before injecting:

\`\`\`ts
// Recommended: isomorphic-dompurify
import DOMPurify from 'isomorphic-dompurify';
const safe = DOMPurify.sanitize(rawHtml);
<div dangerouslySetInnerHTML={{ __html: safe }} />;
\`\`\`

Skipping this is XSS.

### Custom fields

Every Content row carries a free-form \`customFields: Record<string, string>\`.
Merchants add arbitrary key-value extras (\`helpEmail\`, \`phoneNumber\`,
\`foundedYear\`) that you can opt into reading:

\`\`\`ts
const faq = await client.content.faq.get('shipping');
<a href={\`mailto:\${faq.customFields.helpEmail}\`}>Need help?</a>
\`\`\`

The shape is whatever the merchant entered. Read keys you expect; ignore the rest.

### Locale resolution

All public reads accept a \`locale\` argument. The server resolves
\`translations[locale]\` server-side and returns the resolved \`data\` payload —
the storefront does NOT need to do its own overlay. Empty / missing translations
fall through to the default-locale value.

### Cache

Public reads carry \`Cache-Control: public, max-age=300, stale-while-revalidate=60\`.
Merchant edits propagate within ~5 minutes. Don't layer extra client-side
caching beyond Next.js's default fetch cache.

### Admin writes (apiKey mode)

\`\`\`ts
const adminClient = new BrainerceClient({ apiKey: process.env.BRAINERCE_API_KEY });

// Create — always starts in DRAFT
const faq = await adminClient.content.faq.create({
  key: 'shipping',
  name: 'Shipping FAQ',
  data: { items: [{ question: 'How long?', answer: 'Most orders ship in 2 days.' }] },
});

// Update (data replaces wholesale; last-write-wins on the data field)
await adminClient.content.update(faq.id, {
  data: { items: [{ question: 'How long?', answer: 'Updated answer.' }] },
});

// Publish / unpublish
await adminClient.content.publish(faq.id);
await adminClient.content.unpublish(faq.id);

// Hard delete
await adminClient.content.remove(faq.id);
\`\`\`

Write operations throw if called from vibe-coded or storefront mode.

### Reserved key convention

\`'main'\` is reserved as the universal default. Don't use it for topical
entries — pick a descriptive slug (\`'shipping'\`, \`'returns'\`, \`'about'\`,
\`'holiday-2026'\`). The validation rule is \`^[a-z][a-z0-9-]*$\`, max 64 chars.

### See also

- \`get-business-flows\` with \`flow: 'content-bootstrap'\` for the full
  layout / FAQ / page recipe.
- \`get-required-features\` lists each Content surface (\`site-header\`,
  \`site-footer\`, \`announcement-bar\`, \`faq-page\`, \`static-pages\`).
- \`get-type-definitions\` with \`domain: 'content'\` for the TypeScript
  interfaces.`;
}

/**
 * Topic-to-section mapping for the get-sdk-docs tool.
 */
// ---------------------------------------------------------------------------
// Storefront Bot (AI chat widget)
// 18. Blog
// ---------------------------------------------------------------------------
export function getBlogSection(): string {
  return `## Blog

Merchants write and schedule blog posts in **Content → Blog** in the dashboard.
Storefronts choose their own URL scheme — render posts at \`/blog/[slug]\`,
\`/articles/[slug]\`, or whatever fits the brand.

Public reads carry \`Cache-Control: public, max-age=300, stale-while-revalidate=60\`.

**Scheduling:** A post is visible once \`status === 'PUBLISHED'\` and
\`publishedAt <= now()\`. Set a future \`publishedAt\` while publishing to
schedule — no cron needed; visibility is computed at query time.

### Reading posts (any SDK mode)

\`\`\`typescript
// List published posts
const { data: posts, meta } = await client.blog.getPosts({ page: 1, limit: 10 });

// Filter by category or tag
const { data: news } = await client.blog.getPosts({ category: 'news' });
const { data: tips } = await client.blog.getPosts({ tag: 'tutorial' });

// Fetch one by slug (returns null on 404)
const post = await client.blog.getPost('my-first-post');
if (post) {
  console.log(post.title);     // string
  console.log(post.content);   // HTML string from rich-text editor
  console.log(post.excerpt);   // optional short summary
  console.log(post.tags);      // string[]
  console.log(post.coverImageUrl, post.coverImageAlt);
  console.log(post.publishedAt); // ISO 8601 or undefined
}
\`\`\`

### BlogPost fields

| Field             | Type        | Notes                                 |
| ----------------- | ----------- | ------------------------------------- |
| \`id\`            | string      |                                       |
| \`title\`         | string      |                                       |
| \`slug\`          | string      | Unique per store, URL-safe            |
| \`category\`      | string?     | Free-form (e.g. \`'news'\`)           |
| \`content\`       | string      | HTML from rich-text editor            |
| \`excerpt\`       | string?     | Short summary for listing cards       |
| \`coverImageUrl\` | string?     |                                       |
| \`coverImageAlt\` | string?     |                                       |
| \`author\`        | string?     |                                       |
| \`tags\`          | string[]    |                                       |
| \`publishedAt\`   | string?     | ISO 8601; null = publish immediately  |
| \`seoTitle\`      | string?     |                                       |
| \`seoDescription\`| string?     |                                       |
| \`ogImageUrl\`    | string?     |                                       |

### Rendering blog content

\`\`\`tsx
// app/blog/[slug]/page.tsx
import DOMPurify from 'isomorphic-dompurify';

const post = await brainerce.blog.getPost(params.slug);
if (!post) notFound();

// Always sanitize before rendering HTML — treat external-origin content as untrusted
const safeHtml = DOMPurify.sanitize(post.content);
return <div dangerouslySetInnerHTML={{ __html: safeHtml }} className="prose" />;
\`\`\`

The \`content\` field is HTML produced by the Lexical rich-text editor.
**Always sanitize with DOMPurify (or equivalent) before rendering via
\`dangerouslySetInnerHTML\`** — even though the content originates from your
own editor, defense-in-depth prevents any stored-XSS path if content is ever
migrated or imported from an external source.
Apply a \`prose\` class (Tailwind Typography) for automatic styling.

### REST endpoints

| Method | Path | Returns |
|--------|------|---------|
| GET | \`/api/stores/:storeId/blog/posts\` | \`BlogPostListResponse\` |
| GET | \`/api/stores/:storeId/blog/posts/:slug\` | \`BlogPost\` or 404 |
| GET | \`/api/vc/:connectionId/blog/posts\` | Same, channel-scoped |
| GET | \`/api/vc/:connectionId/blog/posts/:slug\` | \`BlogPost\` or 404 |
`;
}

// ---------------------------------------------------------------------------
export function getStorefrontBotSection(connectionId: string): string {
  return `## Storefront Bot (AI chat widget)

The store's AI shopping assistant. ALL configuration (name, avatar, colors,
greeting, starter questions, capabilities, guardrails) lives in the merchant
dashboard — the embed never decides behavior, and the widget renders nothing
until the merchant switches the bot Live.

### Zero-code embed (any site)

\`\`\`html
<script src="https://cdn.brainerce.com/bot.js" data-connection-id="${connectionId}" defer></script>
\`\`\`

Keep the tag exactly this bare — do NOT add \`integrity\` or \`crossorigin\`
(the bootstrap is intentionally mutable; it is origin-pinned by CSP instead).

### SDK mount (React / Next.js / any bundler)

\`\`\`ts
import { BrainerceBot } from 'brainerce/bot';

// client-side only (e.g. in a useEffect) — mounts a floating chat bubble
const bot = await BrainerceBot.mount({ connectionId: '${connectionId}' });
bot?.destroy(); // optional teardown
\`\`\`

\`mount\` resolves to \`null\` when the bot is disabled (FREE plan, switched
off, or unconfigured) — safe to call unconditionally. Options: \`connectionId\`
(required), \`baseUrl\` (API origin override), \`target\` (mount element),
\`onAddToCart\` (\`({ productId, variantId, quantity }) => boolean | Promise<boolean>\`
— route the widget's cart adds through the site's own cart; \`variantId\` is
null for simple products; return false to fall back to the product page).

Behavior: persists an anonymous session in localStorage, restores the
conversation on revisit, streams answers, and shows product recommendation
cards (image, price, add-to-cart / view). Multi-variant products get an
in-card variant picker; shoppers can also ask the assistant to add an item
and it goes through the same cart chain. Zero-result searches feed the
merchant's "unmet demand" analytics. Aside from shopper-initiated cart adds,
the bot is read-only.

Add-to-cart resolution chain: \`onAddToCart\` option → cancelable
\`brainerce:bot:add-to-cart\` CustomEvent on window
(\`detail: { productId, variantId, quantity, connectionId }\`; call
preventDefault() after handling) → navigate to the product page.

Rules:
- Mount once per page; do not pass any visual config — the dashboard owns it.
- Do not wrap or restyle the widget; it renders in its own Shadow DOM.
- Product card links expect the conventional \`/products/<slug>\` route.
- Wire \`onAddToCart\` to the site's cart (see the cart section) so the header
  count updates when the bot adds items.
`;
}

export function getStorefrontAnalyticsSection(connectionId: string): string {
  return `## Storefront Traffic Analytics (visits, countries, sources)

Brainerce can track cookieless storefront traffic — how many people visit the
store, from which countries, and from which traffic sources — and surface it in
the merchant dashboard alongside sales (so the merchant gets a REAL conversion
rate: visits → orders).

Add ONE line to the storefront's root layout (\`<head>\` or end of \`<body>\`):

\`\`\`html
<script defer src="https://api.brainerce.com/t.js" data-channel="${connectionId}"></script>
\`\`\`

That's it — the pixel auto-sends a pageview beacon on load and on SPA route
changes. Stores scaffolded with \`create-brainerce-store\` already include it.

Privacy: the pixel is cookieless and stores NO personal data — no cookie, no
cross-site/cross-day tracking, and the visitor IP is resolved to a country
server-side then discarded. No cookie-consent banner is required for it under
GDPR/ePrivacy.

CSP: if the storefront sets a Content-Security-Policy, allow the script + beacon:
- \`script-src\` … \`https://api.brainerce.com\`
- \`connect-src\` … \`https://api.brainerce.com\`

The merchant can toggle tracking per sales channel in the dashboard. The data
shows up under Dashboard → Analytics (visits over time, by country, by source,
by device) and can also be asked of the AI assistant ("how many visits did I get
this month and from where?").
`;
}

// ---------------------------------------------------------------------------
// App Store Shipping (Shippo)
// ---------------------------------------------------------------------------
export function getShippingAppSection(): string {
  return `## App Store Shipping (Shippo)

Merchants install Shippo from the Brainerce App Store. After connecting their own Shippo account
(OAuth), live carrier rates appear automatically at checkout alongside any manually configured
zone rates. **Billing goes directly to the merchant's Shippo account — Brainerce never charges.**

### Checkout — live carrier rates

No SDK changes needed. Once Shippo is installed and configured, the existing
\`getShippingRates()\` call returns both manual zone rates and live Shippo quotes:

\`\`\`typescript
const { rates } = await client.setShippingAddress(checkoutId, { ... });
// rates may include:
// { id: 'shippo:rate_8f123abc', name: 'USPS Priority Mail', price: '8.50', currency: 'USD', source: 'carrier' }
\`\`\`

Rates prefixed \`shippo:\` are live Shippo quotes. Pass the full \`id\` as \`shippingRateId\`
when calling \`selectShippingMethod()\`.

### Admin — purchase a shipping label

After the order is placed, the merchant purchases a label by passing the Shippo rate object_id:

\`\`\`typescript
const label = await admin.createShippingLabel(orderId, {
  shippoRateObjectId: 'rate_8f123456789abcdef',
});
console.log(label.labelUrl);       // PDF ready to print
console.log(label.trackingNumber); // auto-populated on the order
\`\`\`

The \`trackingNumber\` is stored on the \`Order\` and returned in \`getMyOrders()\`
so customers can track their shipment automatically.

**SDK mode:** \`createShippingLabel()\` requires \`apiKey\` (admin mode only).`;
}

function getLoyaltySection(): string {
  return `# Loyalty & Rewards

Logged-in customers earn points on paid orders and redeem them for a one-time discount coupon at checkout.

> **Storefront mode only.** These methods work only with \`new BrainerceClient({ storeId })\` + a logged-in \`customerToken\`. There is **no vibe-coded route** — in \`salesChannelId: 'vc_*'\` mode they throw. Skip loyalty if you connect vibe-coded.

Points are earned automatically by the platform when an order is paid — there is no earn call from the storefront. Your job is to **show** balance/rewards and to **redeem**.

## Status

\`\`\`typescript
// requires client.setCustomerToken(auth.token)
const status = await client.getLoyaltyStatus();
// {
//   enrolled, pointsBalance, lifetimeEarned,
//   program: { pointsName, currencyRatio, status } | null,
//   tier: { id, name, level, pointsMultiplier } | null,
//   nextTier: { id, name, level, pointsMultiplier, qualificationType, qualificationThreshold } | null,
//   progressToNextTier, pointsToNextTier,
// }
\`\`\`

- \`program === null\` → the store has no loyalty program; hide the loyalty UI.
- \`program.status !== 'ACTIVE'\` → program paused/draft; hide the loyalty UI.
- \`tier\`/\`nextTier\` are \`null\` when the store hasn't configured tiers, or the customer hasn't qualified for one yet.

## Enroll (only if auto-enroll is off)

\`\`\`typescript
await client.enrollInLoyalty(); // same status shape; no-op if already enrolled
\`\`\`

May grant a one-time "joined the program" bonus if configured — distinct from any account-signup bonus (granted automatically on registration, not by this call).

## Rewards & redemption

\`\`\`typescript
const rewards = await client.getAvailableRewards();
// [{ id, name, description, pointsCost, type, discountValue, minOrderAmount, maxUsesPerUser, minTierLevel, isActive }]
// Already filtered to rewards the customer's current tier qualifies for.

const { couponCode, discountType, discountValue, pointsBalance } =
  await client.redeemLoyaltyReward(rewardId);
await client.applyCoupon(cartId, couponCode); // applies via the normal coupon engine
\`\`\`

- \`reward.type\` is \`'FIXED_DISCOUNT'\` (currency amount) or \`'PERCENT_DISCOUNT'\` (0-100 percent) — the redeem result's \`discountType\` matches.
- \`redeemLoyaltyReward\` mints a one-time coupon (\`usageLimit: 1\`). Apply it with the normal \`applyCoupon\` flow.
- Throws if the customer has insufficient points, or their tier is below \`reward.minTierLevel\`. If minting fails, points are refunded automatically.
- Disable a reward's redeem button when \`pointsBalance < reward.pointsCost\`.

## Social share (optional)

\`\`\`typescript
await client.reportSocialShare('instagram'); // platform optional, self-reported, once per customer
\`\`\`

## Referrals (when the store enables them)

\`getLoyaltyStatus()\` also returns \`referralCode\` (the member's share code, null when referrals are disabled or the customer isn't enrolled) and \`referralWelcomeCoupon\` (the still-unused welcome coupon this customer got for signing up via a referral link).

\`\`\`typescript
// 1. Referrer: build a share link around their code.
const { referralCode } = await client.getLoyaltyStatus();
const shareUrl = \`https://your-store.com/?ref=\${referralCode}\`;

// 2. Landing page: PUBLIC lookup — no customerToken needed.
const info = await client.getReferralInfo(refFromQuery);
// { valid, referrerFirstName, reward: { name, type, value, minOrderAmount } | null }
if (info.valid) {
  // "Jane sent you a gift: 10% off your first order"
}

// 3. Registration: pass the code — invalid codes never fail registration
// (validated asynchronously server-side with fraud checks).
await client.registerCustomer({ email, password, referralCode: refFromQuery });

// 4. Show the referee their welcome coupon after login:
const { referralWelcomeCoupon } = await client.getLoyaltyStatus();
if (referralWelcomeCoupon) {
  await client.applyCoupon(cartId, referralWelcomeCoupon.code);
}
\`\`\`

The referrer earns a points bonus after the referee's first qualifying order (held through the program's pending window, like order points). Everything server-side — no storefront earn calls.

## Birthday gifts (when the store enables them)

No dedicated calls — collect \`birthMonth\`/\`birthDay\` (1-12 / 1-31, **no year**, must be sent together) via \`updateMyProfile()\` and the platform emails a one-time gift coupon ahead of the customer's birthday.

\`\`\`typescript
await client.updateMyProfile({ birthMonth: 4, birthDay: 17 });
\`\`\`
`;
}

export function getSectionByTopic(topic: string, connectionId?: string, currency?: string): string {
  const cid = connectionId || 'vc_YOUR_CONNECTION_ID';
  const cur = currency || 'USD';

  switch (topic) {
    case 'setup':
      return getSdkSetupSection(cid);
    case 'products':
      return getProductsSection(cur);
    case 'cart':
      return getCartSection(cur);
    case 'checkout':
      return getCheckoutFlowSection(cur);
    case 'checkout-custom-fields':
      return getCheckoutCustomFieldsSection();
    case 'payment':
      return getPaymentProvidersSection();
    case 'saved-payment-methods':
      return getSavedPaymentMethodsSection();
    case 'auth':
      return getCustomerAuthSection();
    case 'order-confirmation':
      return getOrderConfirmationSection();
    case 'inventory':
      return getInventorySection();
    case 'discounts':
      return getDiscountsSection();
    case 'loyalty':
      return getLoyaltySection();
    case 'recommendations':
      return getRecommendationsSection();
    case 'reviews':
      return getProductReviewsSection();
    case 'product-customization-fields':
      return getProductCustomizationFieldsSection();
    case 'modifier-groups':
      return getModifierGroupsSection();
    case 'tax':
      return getTaxDisplaySection(cur);
    case 'i18n':
      return getI18nSection();
    case 'multilingual-seo':
    case 'hreflang':
    case 'seo-i18n':
      return getMultilingualSeoSection();
    case 'critical-rules':
      return getCriticalRulesSection() + '\n\n' + getTypeQuickReference();
    case 'type-reference':
      return getTypeQuickReference();
    case 'admin':
      return getAdminApiSection();
    case 'inquiries':
      return getContactInquiriesSection();
    case 'content':
      return getContentSection();
    case 'blog':
      return getBlogSection();
    case 'storefront-bot':
      return getStorefrontBotSection(cid);
    case 'analytics':
    case 'traffic-analytics':
      return getStorefrontAnalyticsSection(cid);
    case 'shipping-app':
    case 'shippo':
      return getShippingAppSection();
    case 'all':
      return [
        '# Brainerce SDK — full topic dump',
        '',
        'The `all` topic concatenates every available section. For a more structured start, call these knowledge tools instead:',
        '- `get-store-capabilities` with your connectionId',
        '- `get-critical-rules`',
        '- `get-required-features` with your connectionId',
        "- `get-business-flows` with `'all'`",
        '',
        '---',
        '',
        getCriticalRulesSection(),
        '',
        '---',
        '',
        getTypeQuickReference(),
        '',
        '---',
        '',
        getSdkSetupSection(cid),
        '',
        '---',
        '',
        getProductsSection(cur),
        '',
        '---',
        '',
        getCartSection(cur),
        '',
        '---',
        '',
        getCheckoutFlowSection(cur),
        '',
        '---',
        '',
        getCheckoutCustomFieldsSection(),
        '',
        '---',
        '',
        getPaymentProvidersSection(),
        '',
        '---',
        '',
        getOrderConfirmationSection(),
        '',
        '---',
        '',
        getCustomerAuthSection(),
        '',
        '---',
        '',
        getInventorySection(),
        '',
        '---',
        '',
        getProductReviewsSection(),
        '',
        '---',
        '',
        getDiscountsSection(),
        '',
        '---',
        '',
        getRecommendationsSection(),
        '',
        '---',
        '',
        getStorefrontAnalyticsSection(cid),
        '',
        '---',
        '',
        getProductCustomizationFieldsSection(),
        '',
        '---',
        '',
        getModifierGroupsSection(),
        '',
        '---',
        '',
        getTaxDisplaySection(cur),
        '',
        '---',
        '',
        getI18nSection(),
        '',
        '---',
        '',
        getMultilingualSeoSection(),
        '',
        '---',
        '',
        getAdminApiSection(),
        '',
        '---',
        '',
        getContactInquiriesSection(),
        '',
        '---',
        '',
        getContentSection(),
        '',
        '---',
        '',
        getBlogSection(),
        '',
        '---',
        '',
        getStorefrontBotSection(cid),
      ].join('\n');
    default:
      return `Unknown topic: "${topic}". Available topics: setup, products, cart, checkout, checkout-custom-fields, payment, auth, order-confirmation, inventory, discounts, recommendations, product-customization-fields, tax, i18n, critical-rules, type-reference, admin, inquiries, content, blog, all`;
  }
}
