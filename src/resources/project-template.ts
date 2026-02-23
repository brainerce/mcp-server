import { PROJECT_TEMPLATE } from '../content/template-content.js';

export const PROJECT_TEMPLATE_URI = 'brainerce://template/nextjs';
export const PROJECT_TEMPLATE_NAME = 'Next.js Store Template';
export const PROJECT_TEMPLATE_DESCRIPTION =
  'Project file tree and descriptions for a Next.js Brainerce store. Shows the recommended directory structure, all required files, and key dependencies.';

export async function handleProjectTemplate(uri: URL) {
  return {
    contents: [
      {
        uri: uri.href,
        mimeType: 'text/plain',
        text: PROJECT_TEMPLATE,
      },
    ],
  };
}
