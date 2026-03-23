import { z } from 'zod';

export const GET_REQUIRED_PAGES_NAME = 'get-required-pages';

export const GET_REQUIRED_PAGES_DESCRIPTION =
  'Get the required pages checklist for a Brainerce store. Returns the 13 required pages plus header component that every store must implement.';

export const GET_REQUIRED_PAGES_SCHEMA = {
  format: z
    .enum(['checklist', 'detailed'])
    .optional()
    .default('checklist')
    .describe('Output format: "checklist" for a quick list, "detailed" for full descriptions'),
};

const CHECKLIST = `# Required Pages Checklist (13 pages + header)

- [ ] **Home** (\`/\`) — Hero, featured products, categories
- [ ] **Products** (\`/products\`) — Product list with infinite scroll (50/page)
- [ ] **Product Detail** (\`/products/[slug]\`) — Images, variants, description, metafields, add to cart
- [ ] **Cart** (\`/cart\`) — Items with checkboxes (partial checkout), coupon input, totals
- [ ] **Checkout** (\`/checkout\`) — Address → Shipping → Payment (Stripe/Grow/PayPal)
- [ ] **Order Confirmation** (\`/order-confirmation\`) — waitForOrder() + handlePaymentSuccess()
- [ ] **Login** (\`/login\`) — Email/password + OAuth buttons
- [ ] **Register** (\`/register\`) — Registration form + OAuth buttons
- [ ] **Verify Email** (\`/verify-email\`) — 6-digit code + resend (ALWAYS build this!)
- [ ] **Forgot Password** (\`/forgot-password\`) — Email input, request reset link (ALWAYS build this!)
- [ ] **Reset Password** (\`/reset-password\`) — Token + new password form (ALWAYS build this!)
- [ ] **OAuth Callback** (\`/auth/callback\`) — Extract token from URL params
- [ ] **Account** (\`/account\`) — Profile + order history (protected)
- [ ] **Header** — Logo, nav, cart icon with count, search autocomplete`;

const DETAILED = `# Required Pages — Detailed Guide

## 1. Home (\`/\`)
- Hero section with store name and call-to-action
- Featured products grid (first 8-12 products)
- Category links/grid
- Discount banners (\`getDiscountBanners()\`)
- Use \`client.getProducts({ limit: 12 })\` for featured

## 2. Products (\`/products\`)
- Product grid with infinite scroll (50 products per page)
- Category filter sidebar
- Price range filter
- Sort options (name, price, newest)
- Search autocomplete (min 2 chars, 300ms debounce)
- Use \`client.getProducts({ page, limit: 50 })\`

## 3. Product Detail (\`/products/[slug]\`)
- Image gallery (switch image when variant changes!)
- Product name, price with sale badge
- Variant selector (size, color, etc.)
- Description rendering (HTML or text via \`getDescriptionContent()\`)
- Metafields table
- Stock badge
- Discount badge (\`getProductDiscountBadge()\`)
- Add to cart button (disabled when \`!canPurchase\`)
- Product recommendations (from \`product.recommendations\` — embedded in product response)
- Use \`client.getProductBySlug(slug)\`

## 4. Cart (\`/cart\`)
- Item list with checkboxes for partial checkout (AliExpress style)
- "Select All" checkbox
- Quantity controls (+/-)
- Remove item button
- Coupon code input (apply/remove)
- Cart totals with \`getCartTotals()\`
- Reservation countdown timer
- Cart recommendations (\`getCartRecommendations()\`)
- Nudges display
- "Proceed to Checkout" with selected items

## 5. Checkout (\`/checkout\`)
- Step 1: Customer info (email, name)
- Step 2: Shipping address form
- Step 3: Shipping method selection (from rates returned by \`setShippingAddress()\`)
- Step 4: Payment (auto-detects Stripe/Grow/PayPal/Sandbox via \`getPaymentProviders()\`)
- If \`sandboxPaymentsEnabled\` is on, a sandbox provider with \`renderType: 'sandbox'\` is included — show a "Complete Test Order" button instead of real payment UI. Call \`completeGuestCheckout(checkoutId)\` to finalize.
- Order summary sidebar showing \`checkout.lineItems\` (NOT cart.items!)
- Tax display after address entry
- Reservation countdown
- Discount/coupon display

## 6. Order Confirmation (\`/order-confirmation\`)
- MUST call \`client.handlePaymentSuccess(checkoutId)\` to clear cart
- MUST call \`client.waitForOrder(checkoutId)\` to poll for order
- Break out of iframe if redirected from Grow
- Show order number when ready
- "Continue Shopping" link

## 7. Login (\`/login\`)
- Email + password form
- OAuth buttons (\`getAvailableOAuthProviders()\`)
- Handle \`requiresVerification\` → redirect to /verify-email
- "Register" link
- Store token in localStorage

## 8. Register (\`/register\`)
- Email, password, name fields
- Password requirements: 8+ chars, upper, lower, number, special
- OAuth buttons
- Handle \`requiresVerification\` → redirect to /verify-email
- "Login" link

## 9. Verify Email (\`/verify-email\`)
- ALWAYS build this page (even if verification is currently disabled)
- 6-digit code input
- "Resend Code" button (\`resendVerificationEmail()\`)
- Auto-redirect to /account on success

## 10. Forgot Password (\`/forgot-password\`)
- ALWAYS build this page
- Email input form
- Call \`client.forgotPassword(email)\`
- Show success message regardless (prevents email enumeration)
- "Forgot password?" link on Login page
- "Back to Login" link

## 11. Reset Password (\`/reset-password\`)
- ALWAYS build this page
- Read \`token\` from URL query params
- New password + confirm password inputs
- Password requirements: 8+ chars, upper, lower, number, special
- Call \`client.resetPassword(token, newPassword)\`
- On success: redirect to \`/login\` with success message
- Handle expired/invalid token errors

## 12. OAuth Callback (\`/auth/callback\`)
- Read \`oauth_success\`, \`token\` from URL params
- Store token in localStorage
- Handle \`oauth_error\` param
- Redirect to /account on success

## 13. Account (\`/account\`)
- Protected page (redirect to /login if no token)
- Profile info from \`getMyProfile()\`
- Order history from \`getMyOrders()\`
- Logout button (clear token)

## 14. Header (component)
- Store logo/name
- Navigation links
- Cart icon with item count badge
- Search bar with autocomplete (min 2 chars, 300ms debounce)
- Account/Login link
- Discount banners below header`;

export async function handleGetRequiredPages(args: { format?: string }) {
  const content = args.format === 'detailed' ? DETAILED : CHECKLIST;
  return {
    content: [{ type: 'text' as const, text: content }],
  };
}
