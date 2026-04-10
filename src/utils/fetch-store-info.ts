export interface StoreInfo {
  /**
   * Display name — prefers the per-connection channel name (what the user
   * sees in their Brainerce dashboard sales-channel card), falling back to
   * the parent store name.
   */
  name: string;
  /** Parent store name (the account-level store). */
  storeName: string;
  currency: string;
  language: string;
  i18n?: {
    enabled: boolean;
    defaultLocale: string;
    supportedLocales: string[];
  };
}

export interface ResolvedStoreInfo {
  info: StoreInfo;
  apiBaseUrl: string;
  fellBack: boolean;
}

/** Known Brainerce environments, in priority order. */
export const KNOWN_API_URLS = {
  production: 'https://api.brainerce.com',
  staging: 'https://api-staging.brainerce.com',
} as const;

class ConnectionNotFoundError extends Error {
  readonly code = 'NOT_FOUND' as const;
  constructor(connectionId: string, baseUrl: string) {
    super(`Connection "${connectionId}" not found at ${baseUrl}`);
  }
}

export async function fetchStoreInfo(
  connectionId: string,
  baseUrl: string = KNOWN_API_URLS.production
): Promise<StoreInfo> {
  const url = `${baseUrl}/api/vc/${connectionId}/info`;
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

  let json: Record<string, unknown>;
  try {
    json = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new Error(`Invalid response from ${baseUrl}`);
  }

  // Display name priority: channelName (per-connection) → storeName (account-level) → fallback.
  const storeName = (json.storeName as string) || (json.name as string) || 'My Store';
  const displayName = (json.channelName as string) || storeName;
  return {
    name: displayName,
    storeName,
    currency: (json.currency as string) || 'USD',
    language: (json.language as string) || 'en',
    ...(json.i18n ? { i18n: json.i18n as StoreInfo['i18n'] } : {}),
  };
}

/**
 * Resolve a connection across known environments. Tries each candidate URL
 * in order and returns the first match. If all candidates return 404, throws
 * a "not found" error. Any non-404 failures on early candidates are tolerated
 * as long as a later candidate succeeds.
 */
export async function resolveStoreInfo(
  connectionId: string,
  candidateUrls: string[]
): Promise<ResolvedStoreInfo> {
  const urls = candidateUrls.filter((u, i) => u && candidateUrls.indexOf(u) === i);
  if (urls.length === 0) {
    throw new Error('No API URLs to try');
  }

  let lastError: Error | undefined;
  let allNotFound = true;

  for (let i = 0; i < urls.length; i++) {
    const baseUrl = urls[i];
    try {
      const info = await fetchStoreInfo(connectionId, baseUrl);
      return { info, apiBaseUrl: baseUrl, fellBack: i > 0 };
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
  throw lastError || new Error('Failed to resolve store info');
}

/**
 * Returns the ordered list of API URLs to try for auto-discovery. If
 * BRAINERCE_API_URL is set it wins outright; otherwise tries prod → staging.
 */
export function getCandidateApiUrls(): string[] {
  const explicit = (process.env.BRAINERCE_API_URL || '').replace(/\/$/, '');
  if (explicit) return [explicit];
  return [KNOWN_API_URLS.production, KNOWN_API_URLS.staging];
}
