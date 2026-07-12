export interface StoreCapabilities {
  store: {
    /** Parent store name (account-level). */
    name: string;
    /** Per-connection channel display name (what the user sees in the dashboard). */
    channelName?: string;
    currency: string;
    language: string;
    i18n?: {
      enabled: boolean;
      defaultLocale: string;
      supportedLocales: string[];
    };
  };
  connection: {
    allowedScopes: string[];
    ordersWriteEnabled: boolean;
    guestCheckoutTracking: boolean;
    requireEmailVerification: boolean;
    sandboxPaymentsEnabled: boolean;
    reservationStrategy: string;
    reservationTimeout: number;
    lowStockWarning: boolean;
    lowStockThreshold: number;
  };
  features: {
    paymentProviders: Array<{ name: string; provider: string }>;
    oauthProviders: Array<{ provider: string; isEnabled: boolean }>;
    hasShippingZones: boolean;
    hasDiscountRules: boolean;
    hasDownloadableProducts: boolean;
    hasCoupons: boolean;
    hasCheckoutCustomFields: boolean;
    /** True when at least one PUBLISHED Content row exists for the store. */
    hasContent?: boolean;
    /** True when the store has an ACTIVE loyalty program. Storefront-mode only. */
    hasLoyaltyProgram?: boolean;
    /** True when the loyalty program has the referral program enabled. Storefront-mode only. */
    hasReferralProgram?: boolean;
    /** True when the loyalty program has birthday gifts enabled. */
    hasBirthdayRewards?: boolean;
  };
}

export interface ResolvedStoreCapabilities {
  capabilities: StoreCapabilities;
  apiBaseUrl: string;
  fellBack: boolean;
}

class ConnectionNotFoundError extends Error {
  readonly code = 'NOT_FOUND' as const;
  constructor(connectionId: string, baseUrl: string) {
    super(`Connection "${connectionId}" not found at ${baseUrl}`);
  }
}

export async function fetchStoreCapabilities(
  connectionId: string,
  baseUrl = 'https://api.brainerce.com'
): Promise<StoreCapabilities> {
  const url = `${baseUrl}/api/vc/${connectionId}/capabilities`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  let res: Response;
  try {
    res = await fetch(url, { signal: controller.signal });
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw new Error(`Request to ${baseUrl} timed out`);
    }
    throw new Error(`Failed to connect to ${baseUrl}: ${(err as Error).message}`);
  } finally {
    clearTimeout(timeout);
  }

  if (res.status === 404) {
    throw new ConnectionNotFoundError(connectionId, baseUrl);
  }
  if (!res.ok) {
    throw new Error(`${baseUrl} returned status ${res.status}`);
  }

  try {
    return (await res.json()) as StoreCapabilities;
  } catch {
    throw new Error(`Invalid response from ${baseUrl}`);
  }
}

/** Same auto-discovery logic as resolveStoreInfo, for capabilities. */
export async function resolveStoreCapabilities(
  connectionId: string,
  candidateUrls: string[]
): Promise<ResolvedStoreCapabilities> {
  const urls = candidateUrls.filter((u, i) => u && candidateUrls.indexOf(u) === i);
  if (urls.length === 0) {
    throw new Error('No API URLs to try');
  }

  let lastError: Error | undefined;
  let allNotFound = true;

  for (let i = 0; i < urls.length; i++) {
    const baseUrl = urls[i];
    try {
      const capabilities = await fetchStoreCapabilities(connectionId, baseUrl);
      return { capabilities, apiBaseUrl: baseUrl, fellBack: i > 0 };
    } catch (err) {
      lastError = err as Error;
      const isNotFound = (err as { code?: string }).code === 'NOT_FOUND';
      if (!isNotFound) {
        allNotFound = false;
      }
    }
  }

  if (allNotFound) {
    throw new Error(
      `Connection "${connectionId}" not found in any known environment (${urls.join(', ')}).`
    );
  }
  throw lastError || new Error('Failed to resolve store capabilities');
}
