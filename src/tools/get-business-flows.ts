import { z } from 'zod';

export const GET_BUSINESS_FLOWS_NAME = 'get-business-flows';

export const GET_BUSINESS_FLOWS_DESCRIPTION =
  'Get the non-negotiable business flows for a Brainerce store. Returns ordered SDK call sequences for checkout, auth, password reset, OAuth, order confirmation, cart persistence, and inventory reservation. Framework-neutral — no file paths, no framework-specific code. Call this before implementing any of these flows.';

export const GET_BUSINESS_FLOWS_SCHEMA = {
  flow: z
    .enum([
      'checkout',
      'auth-register',
      'auth-login',
      'password-reset',
      'oauth',
      'order-confirmation',
      'cart-persistence',
      'inventory-reservation',
      'product-customization',
      'content-bootstrap',
      'all',
    ])
    .describe('Which flow to retrieve. Use "all" to get every flow.'),
};

const FLOWS: Record<string, { title: string; body: string }> = {
  checkout: {
    title: 'Checkout',
    body: `The checkout sequence is strict. Skipping or reordering any step produces broken orders.

1. **Collect address + email.** Build a form that captures customer email, billing address, shipping address (with \`line1\`, \`line2\`, \`city\`, \`region\`, \`postalCode\`, \`country\`). \`email\` is REQUIRED on \`SetShippingAddressDto\`.
2. **Submit the address to get shipping rates.**
   \`\`\`ts
   const { checkout, rates } = await client.setShippingAddress(checkoutId, {
     email,
     firstName,
     lastName,
     line1, line2, city, region, postalCode, country,
   });
   \`\`\`
   \`rates\` = available shipping rates for that address + the store's zones. \`checkout\` = updated checkout object.
3. **Let the customer pick a rate**, then persist the selection:
   \`\`\`ts
   await client.selectShippingMethod(checkoutId, rateId);
   \`\`\`
4. **Fetch payment providers:**
   \`\`\`ts
   const providers = await client.getPaymentProviders();
   \`\`\`
   The response tells you which providers are configured (Stripe, Grow, PayPal, Sandbox) and how to render each. Each provider has a \`renderType\` telling you whether to show a Stripe Elements form, a redirect button, a PayPal button, or a sandbox "complete test order" button.
5. **Confirm payment using the provider's recommended flow.** For Stripe: Stripe Elements → \`stripe.confirmCardPayment\` using the clientSecret returned by the SDK. For sandbox payments: call \`completeGuestCheckout(checkoutId)\` directly. For PayPal/Grow: follow the redirect and handle the return on your confirmation page.
6. **On the confirmation page, ALWAYS call both:**
   \`\`\`ts
   await client.handlePaymentSuccess(checkoutId);  // clears the cart
   const order = await client.waitForOrder(checkoutId);  // polls until the order exists
   \`\`\`
7. **Display \`checkout.lineItems\`, not \`cart.items\`, on the summary.** Cart totals and checkout totals diverge (tax, shipping, discounts). Use \`checkout.lineItems\`, \`checkout.shippingAmount\`, \`checkout.taxAmount\`, \`checkout.totalAmount\`.

Never bypass these steps. Never call \`submitGuestOrder\` / \`createOrder\` — those produce unpaid orders.`,
  },
  'auth-register': {
    title: 'Registration',
    body: `1. **Collect** email, password, first name, last name. Enforce strong passwords client-side: 8+ chars, upper, lower, number, special.
2. **Call registerCustomer:**
   \`\`\`ts
   const result = await client.registerCustomer({ email, password, firstName, lastName });
   \`\`\`
3. **Branch on \`result.requiresVerification\`:**
   - If \`true\`: store the token temporarily (e.g. sessionStorage), route the user to your verify-email UI. Do NOT treat them as logged in yet.
   - If \`false\`: call \`client.setCustomerToken(result.token)\` and route to the account area.
4. **On the verify-email step:** collect a 6-digit code and call \`client.verifyEmail(code)\`. Offer a "resend code" button wired to \`client.resendVerificationEmail()\`.
5. **After verifyEmail resolves:** call \`client.setCustomerToken(result.token)\` — the user is now logged in — then route to the account area.

Build the verify-email step EVEN IF the store currently has verification disabled. It auto-hides; store owners enable it later.`,
  },
  'auth-login': {
    title: 'Login',
    body: `1. **Collect** email + password.
2. **Call loginCustomer:**
   \`\`\`ts
   const result = await client.loginCustomer(email, password);
   \`\`\`
3. **Branch on \`result.requiresVerification\`:**
   - If \`true\`: route to verify-email. The user must complete verification before accessing account features.
   - If \`false\`: call \`client.setCustomerToken(result.token)\` and route to the previous page (or account area).
4. **Offer OAuth buttons** from \`client.getAvailableOAuthProviders()\`. Render a placeholder region even when no providers are returned — the region auto-hides today and shows buttons the moment a provider is enabled in the dashboard.
5. **On error**, render the specific message (invalid credentials, rate limited, account disabled) — never swallow.`,
  },
  'password-reset': {
    title: 'Password reset',
    body: `Two separate steps — the user navigates out via email between them.

**Forgot password step:**
1. Collect the user's email.
2. \`await client.forgotPassword(email)\`.
3. ALWAYS show a generic success message ("If that email exists, you'll receive a reset link"), regardless of whether the account exists. Leaking existence is an account enumeration vulnerability.

**Reset password step (user arrives here from the email link):**
1. Read the \`token\` query parameter from the URL.
2. If the token is missing, show an error and a link back to forgot-password.
3. Collect a new password + confirmation. Enforce the same strength rules as registration.
4. \`await client.resetPassword(token, newPassword)\`.
5. On success: route to login with a "password updated" message.
6. On expired/invalid token: show the specific error and a link back to forgot-password.

Build both steps EVEN IF the store has no email provider configured today — they auto-hide and must exist.`,
  },
  oauth: {
    title: 'OAuth sign-in',
    body: `1. **Get available provider names:**
   \`\`\`ts
   const { providers } = await client.getAvailableOAuthProviders();
   // providers = ['GOOGLE', 'FACEBOOK', 'GITHUB'] (strings, not objects with authorizationUrl)
   \`\`\`
2. **For each provider, fetch the authorization URL:**
   \`\`\`ts
   const { authorizationUrl } = await client.getOAuthAuthorizeUrl(provider, {
     redirectUrl: \`\${window.location.origin}/auth/callback\`,
   });
   window.location.href = authorizationUrl; // full-page redirect, NOT a popup
   \`\`\`
3. **On the callback page** the URL contains \`auth_code\` + \`oauth_success\` (or \`oauth_error\`) query params. Exchange the single-use code for the JWT — never read the token from the URL:
   \`\`\`ts
   const params = new URLSearchParams(location.search);
   const code = params.get('auth_code');
   if (code) {
     const result = await client.exchangeOAuthCode(code);
     client.setCustomerToken(result.token); // then redirect to account
   }
   \`\`\`
   The legacy \`?token=\` URL param is still emitted for backward compatibility but will be removed in the next major release — migrate to \`auth_code\` now.
4. **On \`oauth_error\`:** redirect to login with an error message.

Build the OAuth button region AND the callback handler even when no providers are configured. They auto-hide.`,
  },
  'order-confirmation': {
    title: 'Order confirmation',
    body: `The confirmation flow must run EVERY time a customer lands on your order confirmation surface, whether they were redirected from Stripe, PayPal, Grow, or a sandbox test button.

1. **Read \`checkoutId\` from the URL or the session.**
2. **Clear the cart:** \`await client.handlePaymentSuccess(checkoutId)\`. This is mandatory — without it the cart still contains the purchased items on the next visit.
3. **Wait for the order to exist:** \`const order = await client.waitForOrder(checkoutId)\`. The payment webhook may return before the order record is written; this helper polls until it appears (or times out).
4. **Render a loading state during step 3.** Users see a "confirming order" spinner, not a "not found" error.
5. **On success:** render the order number and line items from the returned \`order\` object.
6. **If you were redirected from Grow inside an iframe:** break out of the iframe before rendering so the user sees a full-page confirmation.
7. **On timeout:** show a "we're still processing, you'll receive an email" message with a link to the account order history — the order WILL show up there.`,
  },
  'cart-persistence': {
    title: 'Cart persistence',
    body: `The SDK manages the cart's lifecycle. Do NOT reinvent it.

- **Cart ID persistence:** the SDK stores the cart ID across reloads. You do not need to write cart-to-localStorage code yourself.
- **Reads:** \`client.getCart()\` returns the current cart. Call it on mount in your cart UI and on any page that shows a cart count (header).
- **Writes:** use \`client.addToCart\`, \`client.updateCartItem\`, \`client.removeCartItem\`, \`client.applyCoupon\`, \`client.removeCoupon\`. After each mutation the SDK returns the updated cart. On the **checkout page** use \`client.applyCheckoutCoupon(checkoutId, code)\` / \`client.removeCheckoutCoupon(checkoutId)\` — these update checkout totals atomically. Never use \`applyCoupon\` after a checkout session exists.
- **Totals:** call \`getCartTotals(cart)\` — do NOT read \`cart.total\`. The helper understands taxes, shipping, and discounts.
- **\`smartGetCart()\`** returns \`CartWithIncludes\` (extends \`Cart\`). All carts are server-side. Pass \`{ include: ['recommendations', 'upgrades', 'bundles'] }\` to fetch extras in one request.
- **NEVER mutate cart state outside SDK helpers.** Any hand-rolled cart update risks desync with the reservation timer and the checkout flow.`,
  },
  'inventory-reservation': {
    title: 'Inventory reservation',
    body: `When inventory reservation is configured on the store, adding an item to the cart reserves stock for a fixed window (the \`reservationTimeout\` from \`get-store-capabilities\`). If the window expires before checkout, the reservation is released and the item may become unavailable.

- **Display the countdown** from the cart's reservation field. The SDK returns an expiry timestamp — render the remaining seconds and refresh once per second.
- **On expiry:** call \`client.getCart()\` to refresh. Items whose reservations expired are flagged by the server.
- **Do NOT implement your own timer logic.** The SDK is the source of truth for reservation state. Client timers drift and mislead users.
- **On the checkout page:** if reservations have expired, block payment and show a "your cart has expired, please review it" message with a link back to the cart page.
- **On the cart page:** show per-item availability — items that can no longer be purchased (because their reservation expired or the stock dropped) should display an "out of stock" badge and the "proceed to checkout" action should be disabled until they are removed.

The reservation strategy (\`HARD\` vs \`SOFT\`) is exposed via \`get-store-capabilities\`. A HARD reservation means the stock is physically held; a SOFT reservation just tracks intent. Your UI behaves identically either way — the SDK hides the difference.`,
  },
  'product-customization': {
    title: 'Product customization (buyer input)',
    body: `Products can ship with \`customizationFields: ProductCustomizationField[]\` — buyer-filled inputs (engraving text, uploaded photo, pick-a-color, etc.). If you ignore them, merchants lose the data they need to fulfill the order.

1. **Read the fields** from the product payload. Sort by \`position\`. If the array is empty, nothing to render.
2. **Render one control per field** based on \`type\`:
   - \`TEXT\` / \`URL\` / \`COLOR\` / \`DIMENSION\` / \`WEIGHT\` → \`<input type="text">\` (honour \`minLength\`/\`maxLength\`)
   - \`TEXTAREA\` → \`<textarea>\`
   - \`NUMBER\` → \`<input type="number">\` (honour \`minValue\`/\`maxValue\`)
   - \`BOOLEAN\` → checkbox (value \`true\`/\`false\`)
   - \`DATE\` → \`<input type="date">\` (ISO \`YYYY-MM-DD\`)
   - \`DATETIME\` → \`<input type="datetime-local">\` (ISO timestamp)
   - \`SELECT\` → \`<select>\` populated from \`enumValues\` (value = one string)
   - \`MULTI_SELECT\` → checkbox group from \`enumValues\` (value = \`string[]\`)
   - \`IMAGE\` → file input + preview (value = one URL string)
   - \`GALLERY\` → multi-file input (value = \`string[]\` of URLs)
   - \`JSON\` → advanced; render an admin-style editor or skip unless you control the data
3. **For IMAGE / GALLERY types: upload FIRST, then attach the URL.** Call \`client.uploadCustomizationFile(file)\` — it returns \`{ url }\`. Put that \`url\` string into the field value. NEVER put a \`File\` object in cart metadata.
4. **Enforce \`required: true\` client-side** before add-to-cart — show a red hint, block submit. The server re-validates; you want the user to fix it before the request fails.
5. **Add to cart with metadata keyed by \`field.key\`:**
   \`\`\`ts
   await client.addToCart({
     productId,
     quantity: 1,
     metadata: {
       engraving_text: 'For Mom',
       frame_color: 'Gold',
       upload_photo: photoUrl,      // from uploadCustomizationFile()
       addons: ['Gift wrap'],       // MULTI_SELECT
     },
   });
   \`\`\`
6. **On cart / checkout UIs, surface the metadata.** \`CartItem.metadata\` and \`CheckoutLineItem.metadata\` carry the values the buyer submitted. Show them in the line-item row so the buyer can verify before paying (especially uploaded image thumbnails).
7. **After the order is placed, values live on \`OrderItem.customizations\`** — a \`Record<string, { label, value, type }>\` keyed by field key. Definitions may be renamed/deleted after the order; the snapshot preserves what the buyer saw at purchase time.

**Apply-to-all fields.** A merchant can flag a \`MetafieldDefinition\` with \`appliesToAllProducts: true\` — the backend then includes it in every product's \`customizationFields\` array automatically, including products created after the flag was set. Your client code reads \`product.customizationFields\` as-is and never merges or unions anything — just render what's there.

Server-side guardrails that WILL reject bad requests (so validate client-side to avoid round-trips):
- Unknown keys → rejected. Only use keys that appear in \`product.customizationFields\`.
- Missing \`required\` fields → rejected.
- \`SELECT\` value not in \`enumValues\` → rejected.
- \`MULTI_SELECT\` value not \`string[]\` OR containing values outside \`enumValues\` → rejected.
- \`IMAGE\` / \`GALLERY\` values must be URLs returned from \`/customization-upload\` on this store — pasting an external URL is rejected.
- Upload > 5MB or non-image MIME → rejected by upload endpoint.
- More than 10 uploads per IP per minute → 429.

Never render customization fields without also wiring the upload + metadata flow — a form that submits nothing is worse than no form at all.`,
  },
  'content-bootstrap': {
    title: 'Content Bootstrap — site chrome & static content',
    body: `Every Brainerce storefront should render merchant-defined site chrome (header, footer, announcements, FAQ, static pages) from the Content API. The merchant edits these in the Brainerce dashboard; storefronts pick up changes within ~5 minutes (public reads carry \`Cache-Control: public, max-age=300, stale-while-revalidate=60\`).

1. **Fetch chrome at the root layout** (server component if Next.js). All three return \`null\` on 404 — render hard-coded fallbacks so the page never crashes when the merchant hasn't seeded yet.
   \`\`\`ts
   const [header, footer, announcements] = await Promise.all([
     client.content.header.get('main', locale),
     client.content.footer.get('main', locale),
     client.content.announcement.list(locale),
   ]);
   \`\`\`

2. **FAQ — fetch lazily on the FAQ page.** Default key is \`'main'\`; pass a topical key (\`'shipping'\`, \`'returns'\`) for sub-FAQs.
   \`\`\`ts
   const faq = await client.content.faq.get('main', locale);
   if (faq) {
     faq.data.items.forEach(({ question, answer }) => {
       // sanitize(answer) — see step 4
     });
   }
   \`\`\`

3. **Static pages — catch-all route by slug:**
   \`\`\`tsx
   // app/[slug]/page.tsx
   export default async function Page({ params }) {
     const page = await client.content.page.getBySlug(params.slug, locale);
     if (!page) notFound();
     return (
       <article dangerouslySetInnerHTML={{ __html: sanitize(page.data.html) }} />
     );
   }
   \`\`\`

4. **SECURITY — sanitize HTML before rendering.** \`FAQ.items[i].answer\`, \`PAGE.html\`, and \`RICH_TEXT.html\` are merchant-authored HTML. The server does NOT pre-sanitize because some merchants embed iframes (e.g. YouTube). Always sanitize at the edge of your render:
   \`\`\`ts
   import DOMPurify from 'isomorphic-dompurify';
   const safe = DOMPurify.sanitize(rawHtml);
   <div dangerouslySetInnerHTML={{ __html: safe }} />;
   \`\`\`
   Skipping this is XSS.

5. **Announcements — multiple may be active; filter by date client-side:**
   \`\`\`ts
   const now = Date.now();
   const visible = announcements.filter((a) => {
     const startOk = !a.data.startsAt || new Date(a.data.startsAt).getTime() <= now;
     const endOk = !a.data.endsAt || new Date(a.data.endsAt).getTime() >= now;
     return startOk && endOk;
   });
   \`\`\`

6. **RTL direction — call \`client.getStoreDirection(locale)\`:**
   \`\`\`tsx
   const dir = client.getStoreDirection(locale);
   <html lang={locale} dir={dir}>...</html>
   \`\`\`
   Do NOT maintain a local RTL locale set — the SDK helper covers Arabic / Hebrew / Persian / Urdu / Yiddish today and picks up any future RTL locale automatically.

7. **Custom fields — every Content row has free-form \`customFields: Record<string, string>\`.** Read keys the merchant told you to expect:
   \`\`\`ts
   const faq = await client.content.faq.get('shipping');
   <a href={\`mailto:\${faq.customFields.helpEmail}\`}>Need help?</a>
   \`\`\`

8. **Cache:** public reads carry \`Cache-Control: public, max-age=300, stale-while-revalidate=60\`. Don't add extra client-side caching beyond Next.js's default fetch cache — merchants expect their edits to appear within ~5 minutes.

**Translations.** All public reads accept a \`locale\` argument; the server resolves \`translations[locale]\` server-side. Empty / missing overlays fall through to the default-locale value. The storefront does NOT need to do its own per-field overlay — call with the active locale and render what comes back.`,
  },
};

const FLOW_ORDER = [
  'checkout',
  'auth-register',
  'auth-login',
  'password-reset',
  'oauth',
  'order-confirmation',
  'cart-persistence',
  'inventory-reservation',
  'product-customization',
  'content-bootstrap',
] as const;

export async function handleGetBusinessFlows(args: { flow: string }) {
  const header =
    '# Brainerce Business Flows\n\nThese sequences are framework-neutral and non-negotiable. Your framework and file layout are your choice — the order of SDK calls and the error handling is not.';

  if (args.flow === 'all') {
    const sections = [header];
    for (const key of FLOW_ORDER) {
      const flow = FLOWS[key];
      sections.push(`## ${flow.title}\n\n${flow.body}`);
    }
    return {
      content: [{ type: 'text' as const, text: sections.join('\n\n') }],
    };
  }

  const flow = FLOWS[args.flow];
  if (!flow) {
    return {
      content: [
        {
          type: 'text' as const,
          text: `Unknown flow: "${args.flow}". Available: ${FLOW_ORDER.join(', ')}, all`,
        },
      ],
    };
  }

  return {
    content: [
      {
        type: 'text' as const,
        text: `${header}\n\n## ${flow.title}\n\n${flow.body}`,
      },
    ],
  };
}
