import { buildFullStorePrompt } from '../content/sections.js';

export const FULL_PROMPT_URI = 'brainerce://prompt/full';
export const FULL_PROMPT_NAME = 'Complete Store Prompt';
export const FULL_PROMPT_DESCRIPTION =
  'Complete store-building prompt with all SDK documentation sections. Use as a fallback when you need everything at once. Prefer using individual tools for targeted docs.';

export async function handleFullPrompt(uri: URL) {
  return {
    contents: [
      {
        uri: uri.href,
        mimeType: 'text/plain',
        text: buildFullStorePrompt({
          connectionId: 'vc_YOUR_CONNECTION_ID',
          storeName: 'My Store',
          currency: 'USD',
          storeType: 'E-commerce store',
        }),
      },
    ],
  };
}
