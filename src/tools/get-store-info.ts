import { z } from 'zod';
import { resolveStoreInfo, getCandidateApiUrls } from '../utils/fetch-store-info.js';

export const GET_STORE_INFO_NAME = 'get-store-info';

export const GET_STORE_INFO_DESCRIPTION =
  'Fetch live store information from the Brainerce API using a connection ID. Returns the store name, currency, and language. Use this to personalize the store being built.';

export const GET_STORE_INFO_SCHEMA = {
  connectionId: z.string().describe('Vibe-coded connection ID (starts with vc_)'),
};

export async function handleGetStoreInfo(args: { connectionId: string }) {
  try {
    const resolved = await resolveStoreInfo(args.connectionId, getCandidateApiUrls());
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(
            {
              name: resolved.info.name,
              currency: resolved.info.currency,
              language: resolved.info.language,
              connectionId: args.connectionId,
              apiBaseUrl: resolved.apiBaseUrl,
            },
            null,
            2
          ),
        },
      ],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch store info';
    return {
      content: [{ type: 'text' as const, text: `Error: ${message}` }],
      isError: true,
    };
  }
}
