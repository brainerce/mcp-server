import https from 'https';
import http from 'http';

export interface StoreInfo {
  name: string;
  currency: string;
  language: string;
  i18n?: {
    enabled: boolean;
    defaultLocale: string;
    supportedLocales: string[];
  };
}

export async function fetchStoreInfo(
  connectionId: string,
  baseUrl = 'https://api.brainerce.com'
): Promise<StoreInfo> {
  const url = `${baseUrl}/api/vc/${connectionId}/info`;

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
          const json = JSON.parse(data);
          resolve({
            name: json.name || json.storeName || 'My Store',
            currency: json.currency || 'USD',
            language: json.language || 'en',
            ...(json.i18n ? { i18n: json.i18n } : {}),
          });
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
