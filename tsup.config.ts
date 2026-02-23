import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: ['src/index.ts'],
    format: ['cjs', 'esm'],
    dts: true,
    clean: true,
    outDir: 'dist',
  },
  {
    entry: ['src/bin/stdio.ts', 'src/bin/http.ts'],
    format: ['cjs'],
    outDir: 'dist/bin',
    banner: {
      js: '#!/usr/bin/env node',
    },
  },
]);
