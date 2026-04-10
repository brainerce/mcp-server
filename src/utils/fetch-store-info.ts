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

  let json: Record<string, unknown>;
  try {
    json = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new Error('Invalid response from API');
  }

  return {
    name: (json.name as string) || (json.storeName as string) || 'My Store',
    currency: (json.currency as string) || 'USD',
    language: (json.language as string) || 'en',
    ...(json.i18n ? { i18n: json.i18n as StoreInfo['i18n'] } : {}),
  };
}
