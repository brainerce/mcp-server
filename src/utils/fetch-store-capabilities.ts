import https from 'https';
import http from 'http';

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

  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;

    const req = client.get(url, { timeout: 10000 }, (res) => {
      let data = '';

      res.on('data', (chunk: string) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 400) {
          if (res.statusCode === 404) {
            reject(new Error(`Connection ID "${connectionId}" not found. Check your dashboard.`));
          } else {
            reject(new Error(`API returned status ${res.statusCode}`));
          }
          return;
        }

        try {
          resolve(JSON.parse(data));
        } catch {
          reject(new Error('Invalid response from API'));
        }
      });
    });

    req.on('error', (err: Error) => {
      reject(new Error(`Failed to connect to Brainerce API: ${err.message}`));
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timed out'));
    });
  });
}
