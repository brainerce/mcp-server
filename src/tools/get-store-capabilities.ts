import { z } from 'zod';
import { resolveStoreCapabilities, StoreCapabilities } from '../utils/fetch-store-capabilities.js';
import { getCandidateApiUrls } from '../utils/fetch-store-info.js';

export const GET_STORE_CAPABILITIES_NAME = 'get-store-capabilities';

export const GET_STORE_CAPABILITIES_DESCRIPTION =
  'Get live store capabilities and configured features for a sales channel. Returns what payment providers, OAuth, shipping, discounts, and other features are set up. Use this to discover what your store supports and what pages/components to build.';

export const GET_STORE_CAPABILITIES_SCHEMA = {
  salesChannelId: z
    .string()
    .optional()
    .describe('Sales channel ID (starts with vc_)'),
  /** @deprecated alias of salesChannelId */
  connectionId: z
    .string()
    .optional()
    .describe('Deprecated alias of salesChannelId — kept for backwards compat'),
};

function formatCapabilities(caps: StoreCapabilities): string {
  const lines: string[] = [];

  // Store info
  const channelSuffix =
    caps.store.channelName && caps.store.channelName !== caps.store.name
      ? ` — Channel: "${caps.store.channelName}"`
      : '';
  lines.push(`## Store: ${caps.store.name} (${caps.store.currency})${channelSuffix}`);
  lines.push(`Language: ${caps.store.language}`);
  if (caps.store.i18n?.enabled) {
    lines.push(
      `Multi-language: ENABLED — locales: ${caps.store.i18n.supportedLocales.join(', ')} (default: ${caps.store.i18n.defaultLocale})`
    );
  }
  lines.push('');

  // Features
  lines.push('## Configured Features');

  if (caps.features.paymentProviders.length > 0) {
    const providers = caps.features.paymentProviders.map((p) => p.name).join(', ');
    lines.push(`✅ Payment: ${providers}`);
  } else {
    lines.push('❌ No payment providers configured — customers cannot pay!');
  }

  if (caps.features.oauthProviders.length > 0) {
    const enabled = caps.features.oauthProviders
      .filter((o) => o.isEnabled)
      .map((o) => o.provider)
      .join(', ');
    if (enabled) {
      lines.push(`✅ OAuth: ${enabled}`);
    } else {
      lines.push('⚠️ OAuth providers configured but disabled');
    }
  } else {
    lines.push('❌ No OAuth providers — email/password login only');
  }

  lines.push(
    caps.features.hasShippingZones ? '✅ Shipping zones configured' : '❌ No shipping zones'
  );
  lines.push(caps.features.hasDiscountRules ? '✅ Discount rules active' : '❌ No discount rules');
  lines.push(
    caps.features.hasDownloadableProducts
      ? '✅ Downloadable products available'
      : '❌ No downloadable products'
  );
  lines.push(caps.features.hasCoupons ? '✅ Coupons available' : '❌ No coupons');
  lines.push(
    caps.features.hasCheckoutCustomFields
      ? '✅ Checkout custom fields configured (surcharges may apply)'
      : '❌ No checkout custom fields'
  );
  lines.push(
    caps.features.hasLoyaltyProgram
      ? '✅ Loyalty program active (points & rewards — storefront-mode only)'
      : '❌ No loyalty program'
  );
  if (caps.features.hasLoyaltyProgram) {
    lines.push(
      caps.features.hasReferralProgram
        ? '✅ Referral program enabled (share codes + welcome reward — storefront-mode only)'
        : '❌ Referral program not enabled'
    );
    lines.push(
      caps.features.hasBirthdayRewards
        ? '✅ Birthday gifts enabled (set birthMonth/birthDay via updateMyProfile)'
        : '❌ Birthday gifts not enabled'
    );
  }

  lines.push('');

  // Connection settings
  lines.push('## Connection Settings');
  lines.push(
    `- Guest checkout tracking: ${caps.connection.guestCheckoutTracking ? 'enabled' : 'disabled'}`
  );
  lines.push(
    `- Email verification: ${caps.connection.requireEmailVerification ? 'required' : 'not required'}`
  );
  lines.push(
    `- Sandbox payments: ${caps.connection.sandboxPaymentsEnabled ? 'enabled (test orders without real payment)' : 'disabled'}`
  );
  lines.push(
    `- Inventory reservation: ${caps.connection.reservationStrategy} (${caps.connection.reservationTimeout} min timeout)`
  );
  if (caps.connection.lowStockWarning) {
    lines.push(`- Low stock warning: enabled (threshold: ${caps.connection.lowStockThreshold})`);
  }
  lines.push(`- Orders write: ${caps.connection.ordersWriteEnabled ? 'enabled' : 'disabled'}`);
  lines.push(`- Scopes: ${caps.connection.allowedScopes.join(', ')}`);

  lines.push('');

  // Suggestions
  lines.push('## Build Suggestions');
  const suggestions: string[] = [];

  if (caps.features.paymentProviders.length > 0) {
    suggestions.push(
      'Build a checkout page with payment. Use get-code-example("checkout-page") and get-code-example("stripe-payment").'
    );
  }

  if (caps.features.oauthProviders.some((o) => o.isEnabled)) {
    suggestions.push(
      'Add OAuth login buttons. Use get-code-example("login-page") — it includes OAuth support.'
    );
  }

  if (caps.features.hasDownloadableProducts) {
    suggestions.push(
      'Build a downloads page for digital products. Customers need to access their purchased files.'
    );
  }

  if (caps.features.hasDiscountRules) {
    suggestions.push(
      'Show discount badges and banners. Use get-code-example("discount-badge") and get-sdk-docs("discounts").'
    );
  }

  if (caps.features.hasCoupons) {
    suggestions.push('Add a coupon input to the cart. Use get-code-example("coupon-input").');
  }

  if (caps.features.hasLoyaltyProgram) {
    suggestions.push(
      'A loyalty program is active. In a storefront-mode client (new BrainerceClient({ storeId })), show the logged-in customer their points balance, tier progress, and redeemable rewards, and let them redeem for a coupon at checkout. Use getLoyaltyStatus() (includes tier/nextTier/progressToNextTier), getAvailableRewards(), redeemLoyaltyReward(id), and optionally reportSocialShare(). Note: loyalty is NOT available in vibe-coded mode.'
    );
  }

  if (caps.features.hasCheckoutCustomFields) {
    suggestions.push(
      'Checkout custom fields are configured. Build a step between shipping/pickup and payment using getCheckoutCustomFields() + setCheckoutCustomFields(). Render checkout.appliedSurcharges in the order summary so customers see what they\'re paying for. Use get-code-example("checkout-custom-fields").'
    );
  }

  if (caps.connection.requireEmailVerification) {
    suggestions.push(
      'Email verification is required — ALWAYS build the verify-email page. Use get-code-example("verify-email").'
    );
  }

  if (caps.connection.sandboxPaymentsEnabled) {
    suggestions.push(
      'Sandbox payments are enabled — the PaymentStep component shows a "Complete Test Order" button when renderType is \'sandbox\'. No real charges. Test orders are marked isTestOrder: true.'
    );
  }

  if (caps.connection.reservationStrategy !== 'ON_PAYMENT') {
    suggestions.push(
      'Inventory reservation is active — show a countdown timer. Use get-code-example with operation "reservation-countdown".'
    );
  }

  if (caps.store.i18n?.enabled && caps.store.i18n.supportedLocales.length > 1) {
    suggestions.push(
      `Multi-language is enabled (${caps.store.i18n.supportedLocales.join(', ')}). ` +
        'Use client.setLocale(locale) before fetching content. ' +
        'Consider locale-prefixed routes (/he/products, /en/products) and a language switcher in the header.'
    );
  }

  if (suggestions.length === 0) {
    suggestions.push(
      'Start by building the required features. Use get-required-features with this salesChannelId for the checklist.'
    );
  }

  suggestions.forEach((s) => lines.push(`- ${s}`));

  return lines.join('\n');
}

export async function handleGetStoreCapabilities(args: {
  salesChannelId?: string;
  connectionId?: string;
}) {
  const id = args.salesChannelId ?? args.connectionId;
  if (!id) {
    return {
      content: [{ type: 'text' as const, text: 'Error: salesChannelId is required' }],
      isError: true,
    };
  }
  if (!args.salesChannelId && args.connectionId) {
    console.warn(
      'get-store-capabilities: `connectionId` is deprecated — use `salesChannelId` instead'
    );
  }
  try {
    const resolved = await resolveStoreCapabilities(id, getCandidateApiUrls());
    return {
      content: [{ type: 'text' as const, text: formatCapabilities(resolved.capabilities) }],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch store capabilities';
    return {
      content: [{ type: 'text' as const, text: `Error: ${message}` }],
      isError: true,
    };
  }
}
