import { z } from 'zod';
import { resolveStoreInfo, getCandidateApiUrls } from '../utils/fetch-store-info.js';

export const GET_STORE_INFO_NAME = 'get-store-info';

export const GET_STORE_INFO_DESCRIPTION =
  'Fetch live store information from the Brainerce API using a connection ID. Returns the channel display name (what the user sees in their dashboard), parent store name, currency, and language. Use this to personalize the store being built — prefer the channel name for user-facing text since a single Brainerce store can have multiple sales channels.';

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
              // `name` is the channel display name (from the dashboard sales-channel card);
              // falls back to storeName when a channel doesn't have its own name.
              name: resolved.info.name,
              storeName: resolved.info.storeName,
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
