import { z } from 'zod';

export const VALIDATE_STORE_NAME = 'validate-store';

export const VALIDATE_STORE_DESCRIPTION =
  'Check if a Brainerce store has all required pages and files. Pass the list of files you created and get back which required pages are missing. Call this after building the store to verify completeness.';

export const VALIDATE_STORE_SCHEMA = {
  files: z
    .array(z.string())
    .describe('List of file paths created (e.g., ["app/page.tsx", "app/products/page.tsx", ...])'),
};

interface RequiredPage {
  route: string;
  label: string;
  patterns: string[];
  critical: boolean;
}

const REQUIRED_PAGES: RequiredPage[] = [
  {
    route: '/',
    label: 'Home',
    patterns: ['app/page.tsx', 'page.tsx', 'pages/index'],
    critical: true,
  },
  {
    route: '/products',
    label: 'Product Listing',
    patterns: ['app/products/page.tsx', 'products/page.tsx', 'pages/products'],
    critical: true,
  },
  {
    route: '/products/[slug]',
    label: 'Product Detail',
    patterns: ['app/products/[slug]', 'products/[slug]', 'pages/products/[slug]'],
    critical: true,
  },
  {
    route: '/cart',
    label: 'Cart',
    patterns: ['app/cart/page.tsx', 'cart/page.tsx', 'pages/cart'],
    critical: true,
  },
  {
    route: '/checkout',
    label: 'Checkout',
    patterns: ['app/checkout/page.tsx', 'checkout/page.tsx', 'pages/checkout'],
    critical: true,
  },
  {
    route: '/order-confirmation',
    label: 'Order Confirmation',
    patterns: ['app/order-confirmation', 'order-confirmation', 'checkout/success'],
    critical: true,
  },
  {
    route: '/login',
    label: 'Login',
    patterns: ['app/login/page.tsx', 'login/page.tsx', 'pages/login'],
    critical: true,
  },
  {
    route: '/register',
    label: 'Register',
    patterns: ['app/register/page.tsx', 'register/page.tsx', 'pages/register', 'signup'],
    critical: true,
  },
  {
    route: '/verify-email',
    label: 'Verify Email',
    patterns: ['app/verify-email', 'verify-email', 'email-verification'],
    critical: true,
  },
  {
    route: '/forgot-password',
    label: 'Forgot Password',
    patterns: ['app/forgot-password', 'forgot-password'],
    critical: true,
  },
  {
    route: '/reset-password',
    label: 'Reset Password',
    patterns: ['app/reset-password', 'reset-password'],
    critical: true,
  },
  {
    route: '/auth/callback',
    label: 'OAuth Callback',
    patterns: ['app/auth/callback', 'auth/callback', 'oauth/callback'],
    critical: true,
  },
  {
    route: '/account',
    label: 'Account',
    patterns: ['app/account/page.tsx', 'account/page.tsx', 'pages/account', 'profile'],
    critical: true,
  },
];

const REQUIRED_COMPONENTS = [
  { label: 'Header', patterns: ['header', 'Header', 'navbar', 'Navbar', 'nav-bar'] },
  { label: 'SDK Setup (lib/brainerce.ts)', patterns: ['lib/brainerce', 'brainerce.ts', 'sdk'] },
  { label: 'Store Provider', patterns: ['store-provider', 'StoreProvider', 'provider'] },
  { label: 'BFF Proxy (api/store)', patterns: ['api/store', 'api/proxy'] },
];

function fileMatchesPattern(file: string, patterns: string[]): boolean {
  const normalized = file.replace(/\\/g, '/').toLowerCase();
  return patterns.some((pattern) => normalized.includes(pattern.toLowerCase()));
}

export async function handleValidateStore(args: { files: string[] }) {
  const { files } = args;

  const missingPages: Array<{ route: string; label: string }> = [];
  const foundPages: Array<{ route: string; label: string }> = [];

  for (const page of REQUIRED_PAGES) {
    if (files.some((f) => fileMatchesPattern(f, page.patterns))) {
      foundPages.push({ route: page.route, label: page.label });
    } else {
      missingPages.push({ route: page.route, label: page.label });
    }
  }

  const missingComponents: string[] = [];
  const foundComponents: string[] = [];

  for (const comp of REQUIRED_COMPONENTS) {
    if (files.some((f) => fileMatchesPattern(f, comp.patterns))) {
      foundComponents.push(comp.label);
    } else {
      missingComponents.push(comp.label);
    }
  }

  const totalRequired = REQUIRED_PAGES.length + REQUIRED_COMPONENTS.length;
  const totalFound = foundPages.length + foundComponents.length;

  const lines: string[] = [];

  if (missingPages.length === 0 && missingComponents.length === 0) {
    lines.push('# Store Validation: COMPLETE');
    lines.push(`All ${totalRequired} required items found. The store is complete.`);
    lines.push('');
    lines.push('## Pages Found');
    for (const page of foundPages) {
      lines.push(`- [x] ${page.route} — ${page.label}`);
    }
    lines.push('');
    lines.push('## Components Found');
    for (const comp of foundComponents) {
      lines.push(`- [x] ${comp}`);
    }
  } else {
    lines.push(`# Store Validation: INCOMPLETE (${totalFound}/${totalRequired})`);
    lines.push('');

    if (missingPages.length > 0) {
      lines.push(`## Missing Pages (${missingPages.length})`);
      for (const page of missingPages) {
        lines.push(
          `- [ ] **${page.route}** — ${page.label} — Use \`get-page-code\` with page "${page.label.toLowerCase().replace(/\s+/g, '-')}" to get the template`
        );
      }
      lines.push('');
    }

    if (missingComponents.length > 0) {
      lines.push(`## Missing Components (${missingComponents.length})`);
      for (const comp of missingComponents) {
        lines.push(`- [ ] **${comp}**`);
      }
      lines.push('');
    }

    lines.push('## Found');
    for (const page of foundPages) {
      lines.push(`- [x] ${page.route} — ${page.label}`);
    }
    for (const comp of foundComponents) {
      lines.push(`- [x] ${comp}`);
    }

    lines.push('');
    lines.push('**Build the missing pages before considering the store complete!**');
  }

  return {
    content: [{ type: 'text' as const, text: lines.join('\n') }],
  };
}
