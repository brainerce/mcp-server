export interface StoreCapabilities {
  store: {
    name: string;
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
  };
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
      throw new Error('Request timed out');
    }
    throw new Error(`Failed to connect to Brainerce API: ${(err as Error).message}`);
  } finally {
    clearTimeout(timeout);
  }

  if (res.status === 404) {
    throw new Error(`Connection ID "${connectionId}" not found. Check your dashboard.`);
  }
  if (!res.ok) {
    throw new Error(`API returned status ${res.status}`);
  }

  try {
    return (await res.json()) as StoreCapabilities;
  } catch {
    throw new Error('Invalid response from API');
  }
}
