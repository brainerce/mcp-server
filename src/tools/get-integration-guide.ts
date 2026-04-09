import { z } from 'zod';

export const GET_INTEGRATION_GUIDE_NAME = 'get-integration-guide';

export const GET_INTEGRATION_GUIDE_DESCRIPTION =
  'Get the Brainerce integration guide for connecting any website to Brainerce. Returns step-by-step instructions with full API endpoints, request/response examples, and code snippets. Use "core" for the main guide (products, cart, checkout, payment, orders), "optional" for extra features (accounts, OAuth, promotions), or "rules" for validation, error codes, and edge cases.';

export const GET_INTEGRATION_GUIDE_SCHEMA = {
  part: z
    .enum(['core', 'optional', 'rules'])
    .describe(
      'Which part of the integration guide to retrieve. "core" = products, cart, checkout, payment, orders (start here). "optional" = customer accounts, OAuth, discounts, bundles, downloads. "rules" = validation, error codes, edge cases, decision trees, common mistakes.'
    ),
};

const GUIDE_URLS: Record<string, string> = {
  core: 'https://brainerce.com/docs/integration/raw?part=core',
  optional: 'https://brainerce.com/docs/integration/raw?part=optional',
  rules: 'https://brainerce.com/docs/integration/raw?part=rules',
};

export async function handleGetIntegrationGuide(args: { part: string }) {
  const url = GUIDE_URLS[args.part];
  if (!url) {
    return {
      content: [
        {
          type: 'text' as const,
          text: `Unknown part: "${args.part}". Available parts: core, optional, rules.`,
        },
      ],
    };
  }

  try {
    const response = await fetch(url, {
      headers: { Accept: 'text/plain' },
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const content = await response.text();
    return {
      content: [{ type: 'text' as const, text: content }],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return {
      content: [
        {
          type: 'text' as const,
          text: `Failed to fetch integration guide (${args.part}): ${message}. You can read it directly at: ${url}`,
        },
      ],
    };
  }
}
