export { createServer } from './server.js';

// Content functions (for external use)
export {
  getSectionByTopic,
  buildFullStorePrompt,
  type BuildFullStorePromptOptions,
} from './content/sections.js';

export { getTypesByDomain, getAllTypes, AVAILABLE_DOMAINS } from './content/types-content.js';
export { PROJECT_TEMPLATE } from './content/template-content.js';
export { fetchStoreInfo } from './utils/fetch-store-info.js';
export { fetchStoreCapabilities } from './utils/fetch-store-capabilities.js';
export { buildStoreBundle, type BuildBundleOptions } from './content/compressed-bundle.js';
