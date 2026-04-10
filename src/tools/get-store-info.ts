import { z } from 'zod';
import { fetchStoreInfo } from '../utils/fetch-store-info.js';

export const GET_STORE_INFO_NAME = 'get-store-info';

export const GET_STORE_INFO_DESCRIPTION =
  'Fetch live store information from the Brainerce API using a connection ID. Returns the store name, currency, and language. Use this to personalize the store being built.';

export const GET_STORE_INFO_SCHEMA = {
  connectionId: z.string().describe('Vibe-coded connection ID (starts with vc_)'),
};

export async function handleGetStoreInfo(args: { connectionId: string }) {
  try {
    const baseUrl = (process.env.BRAINERCE_API_URL || 'https://api.brainerce.com').replace(
      /\/$/,
      ''
    );
    const info = await fetchStoreInfo(args.connectionId, baseUrl);
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(
            {
              name: info.name,
              currency: info.currency,
              language: info.language,
              connectionId: args.connectionId,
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
