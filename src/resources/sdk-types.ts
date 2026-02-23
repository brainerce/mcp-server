import { getAllTypes } from '../content/types-content.js';

export const SDK_TYPES_URI = 'brainerce://sdk/types';
export const SDK_TYPES_NAME = 'Brainerce SDK Types';
export const SDK_TYPES_DESCRIPTION =
  'Complete TypeScript type definitions for the Brainerce SDK. Includes Product, Cart, Checkout, Order, Customer, Payment, and helper function signatures.';

export async function handleSdkTypes(uri: URL) {
  return {
    contents: [
      {
        uri: uri.href,
        mimeType: 'text/plain',
        text: getAllTypes(),
      },
    ],
  };
}
