/**
 * Project template structure for a Next.js Brainerce store.
 */

export const PROJECT_TEMPLATE = `# Next.js Brainerce Store — Project Structure

\`\`\`
my-store/
├── package.json                    # Dependencies: brainerce, next, react, tailwindcss
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── lib/
│   └── brainerce.ts               # SDK client setup, cart helpers, auth helpers
├── app/
│   ├── layout.tsx                  # Root layout with StoreProvider
│   ├── page.tsx                    # Home: hero, featured products, categories
│   ├── products/
│   │   ├── page.tsx               # Product listing with infinite scroll
│   │   └── [slug]/
│   │       └── page.tsx           # Product detail: images, variants, add to cart
│   ├── cart/
│   │   └── page.tsx               # Cart: items with checkboxes, coupon, totals
│   ├── checkout/
│   │   └── page.tsx               # Checkout: address → shipping → payment
│   ├── order-confirmation/
│   │   └── page.tsx               # Order confirmation: waitForOrder() + handlePaymentSuccess()
│   ├── login/
│   │   └── page.tsx               # Login: email/password + OAuth buttons
│   ├── register/
│   │   └── page.tsx               # Register: form + OAuth buttons
│   ├── verify-email/
│   │   └── page.tsx               # Email verification: 6-digit code + resend
│   ├── auth/
│   │   └── callback/
│   │       └── page.tsx           # OAuth callback: extract token from URL params
│   └── account/
│       └── page.tsx               # Account: profile + order history (protected)
├── components/
│   ├── Header.tsx                  # Logo, nav, cart icon, search autocomplete
│   ├── ProductCard.tsx             # Product card with image, price, stock badge
│   ├── StockBadge.tsx              # "Only X left!" low stock indicator
│   ├── ReservationCountdown.tsx    # Timer for reserved items
│   ├── StripePaymentForm.tsx       # Stripe Elements payment form
│   ├── GrowPaymentForm.tsx         # Grow iframe payment form
│   └── PayPalPaymentForm.tsx       # PayPal Buttons payment form
└── public/
    └── placeholder.jpg             # Fallback product image
\`\`\`

## Key Dependencies

\`\`\`json
{
  "dependencies": {
    "brainerce": "latest",
    "next": "^15",
    "react": "^19",
    "react-dom": "^19",
    "@stripe/stripe-js": "latest",
    "@stripe/react-stripe-js": "latest",
    "@paypal/react-paypal-js": "latest"
  },
  "devDependencies": {
    "tailwindcss": "^4",
    "typescript": "^5",
    "@types/react": "latest",
    "@types/node": "latest"
  }
}
\`\`\`

## File Descriptions

| File | Purpose |
|------|---------|
| \`lib/brainerce.ts\` | SDK client init, cart ID helpers, customer token helpers |
| \`app/page.tsx\` | Homepage with hero section and featured products grid |
| \`app/products/page.tsx\` | Product listing with infinite scroll (50/page), filters, search |
| \`app/products/[slug]/page.tsx\` | Product detail with variant switching, description, metafields |
| \`app/cart/page.tsx\` | Cart with checkboxes for partial checkout, coupon input, reservation timer |
| \`app/checkout/page.tsx\` | Multi-step: address → shipping rates → payment (Stripe/Grow/PayPal) |
| \`app/order-confirmation/page.tsx\` | Polls waitForOrder(), shows order number, clears cart |
| \`app/login/page.tsx\` | Email/password login + OAuth buttons, handles requiresVerification |
| \`app/register/page.tsx\` | Registration form + OAuth, handles requiresVerification |
| \`app/verify-email/page.tsx\` | 6-digit verification code input with resend button |
| \`app/auth/callback/page.tsx\` | Extracts OAuth token from URL params, stores in localStorage |
| \`app/account/page.tsx\` | Protected page: getMyProfile() + getMyOrders() |
| \`components/Header.tsx\` | Site header with nav, cart count badge, search autocomplete |
`;
