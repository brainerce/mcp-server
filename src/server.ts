import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

// Tools
import {
  GET_SDK_DOCS_NAME,
  GET_SDK_DOCS_DESCRIPTION,
  GET_SDK_DOCS_SCHEMA,
  handleGetSdkDocs,
} from './tools/get-sdk-docs.js';
import {
  GET_TYPE_DEFINITIONS_NAME,
  GET_TYPE_DEFINITIONS_DESCRIPTION,
  GET_TYPE_DEFINITIONS_SCHEMA,
  handleGetTypeDefinitions,
} from './tools/get-type-definitions.js';
import {
  GET_CODE_EXAMPLE_NAME,
  GET_CODE_EXAMPLE_DESCRIPTION,
  GET_CODE_EXAMPLE_SCHEMA,
  handleGetCodeExample,
} from './tools/get-code-example.js';
import {
  GET_REQUIRED_PAGES_NAME,
  GET_REQUIRED_PAGES_DESCRIPTION,
  GET_REQUIRED_PAGES_SCHEMA,
  handleGetRequiredPages,
} from './tools/get-required-pages.js';
import {
  GET_STORE_INFO_NAME,
  GET_STORE_INFO_DESCRIPTION,
  GET_STORE_INFO_SCHEMA,
  handleGetStoreInfo,
} from './tools/get-store-info.js';
import {
  GET_STORE_CAPABILITIES_NAME,
  GET_STORE_CAPABILITIES_DESCRIPTION,
  GET_STORE_CAPABILITIES_SCHEMA,
  handleGetStoreCapabilities,
} from './tools/get-store-capabilities.js';
import {
  BUILD_STORE_NAME,
  BUILD_STORE_DESCRIPTION,
  BUILD_STORE_SCHEMA,
  handleBuildStore,
} from './tools/build-store.js';
import {
  VALIDATE_STORE_NAME,
  VALIDATE_STORE_DESCRIPTION,
  VALIDATE_STORE_SCHEMA,
  handleValidateStore,
} from './tools/validate-store.js';
import {
  GET_PAGE_CODE_NAME,
  GET_PAGE_CODE_DESCRIPTION,
  GET_PAGE_CODE_SCHEMA,
  handleGetPageCode,
} from './tools/get-page-code.js';
import {
  GET_INTEGRATION_GUIDE_NAME,
  GET_INTEGRATION_GUIDE_DESCRIPTION,
  GET_INTEGRATION_GUIDE_SCHEMA,
  handleGetIntegrationGuide,
} from './tools/get-integration-guide.js';

// Resources
import {
  SDK_TYPES_URI,
  SDK_TYPES_NAME,
  SDK_TYPES_DESCRIPTION,
  handleSdkTypes,
} from './resources/sdk-types.js';
import {
  PROJECT_TEMPLATE_URI,
  PROJECT_TEMPLATE_NAME,
  PROJECT_TEMPLATE_DESCRIPTION,
  handleProjectTemplate,
} from './resources/project-template.js';
// Prompts
import {
  CREATE_STORE_NAME,
  CREATE_STORE_DESCRIPTION,
  CREATE_STORE_SCHEMA,
  handleCreateStore,
} from './prompts/create-store.js';
import {
  ADD_FEATURE_NAME,
  ADD_FEATURE_DESCRIPTION,
  ADD_FEATURE_SCHEMA,
  handleAddFeature,
} from './prompts/add-feature.js';

/**
 * Create and configure a Brainerce MCP server with all tools, resources, and prompts.
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: 'brainerce',
    version: '2.0.0',
  });

  // ── Tools ─────────────────────────────────────────────────────────────

  server.tool(GET_SDK_DOCS_NAME, GET_SDK_DOCS_DESCRIPTION, GET_SDK_DOCS_SCHEMA, handleGetSdkDocs);

  server.tool(
    GET_TYPE_DEFINITIONS_NAME,
    GET_TYPE_DEFINITIONS_DESCRIPTION,
    GET_TYPE_DEFINITIONS_SCHEMA,
    handleGetTypeDefinitions
  );

  server.tool(
    GET_CODE_EXAMPLE_NAME,
    GET_CODE_EXAMPLE_DESCRIPTION,
    GET_CODE_EXAMPLE_SCHEMA,
    handleGetCodeExample
  );

  server.tool(
    GET_REQUIRED_PAGES_NAME,
    GET_REQUIRED_PAGES_DESCRIPTION,
    GET_REQUIRED_PAGES_SCHEMA,
    handleGetRequiredPages
  );

  server.tool(
    GET_STORE_INFO_NAME,
    GET_STORE_INFO_DESCRIPTION,
    GET_STORE_INFO_SCHEMA,
    handleGetStoreInfo
  );

  server.tool(
    GET_STORE_CAPABILITIES_NAME,
    GET_STORE_CAPABILITIES_DESCRIPTION,
    GET_STORE_CAPABILITIES_SCHEMA,
    handleGetStoreCapabilities
  );

  server.tool(BUILD_STORE_NAME, BUILD_STORE_DESCRIPTION, BUILD_STORE_SCHEMA, handleBuildStore);

  server.tool(
    VALIDATE_STORE_NAME,
    VALIDATE_STORE_DESCRIPTION,
    VALIDATE_STORE_SCHEMA,
    handleValidateStore
  );

  server.tool(
    GET_PAGE_CODE_NAME,
    GET_PAGE_CODE_DESCRIPTION,
    GET_PAGE_CODE_SCHEMA,
    handleGetPageCode
  );

  server.tool(
    GET_INTEGRATION_GUIDE_NAME,
    GET_INTEGRATION_GUIDE_DESCRIPTION,
    GET_INTEGRATION_GUIDE_SCHEMA,
    handleGetIntegrationGuide
  );

  // ── Resources ─────────────────────────────────────────────────────────

  server.resource(
    SDK_TYPES_NAME,
    SDK_TYPES_URI,
    { description: SDK_TYPES_DESCRIPTION, mimeType: 'text/plain' },
    handleSdkTypes
  );

  server.resource(
    PROJECT_TEMPLATE_NAME,
    PROJECT_TEMPLATE_URI,
    { description: PROJECT_TEMPLATE_DESCRIPTION, mimeType: 'text/plain' },
    handleProjectTemplate
  );

  // ── Prompts ───────────────────────────────────────────────────────────

  server.prompt(
    CREATE_STORE_NAME,
    CREATE_STORE_DESCRIPTION,
    CREATE_STORE_SCHEMA,
    handleCreateStore
  );

  server.prompt(ADD_FEATURE_NAME, ADD_FEATURE_DESCRIPTION, ADD_FEATURE_SCHEMA, handleAddFeature);

  return server;
}
