import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';

import { playwright } from '@vitest/browser-playwright';

const dirname =
  typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        resolve: {
          alias: {
            '@/components/ui/pixel': path.join(dirname, 'components/ui'),
            '@/lib/pixel': path.join(dirname, 'lib'),
            '@': dirname,
            '@pro/sound': path.join(dirname, existsSync(path.join(dirname, 'pro/lib/sound.ts')) ? 'pro/lib/sound.ts' : 'lib/pro-fallback/sound.ts'),
          },
        },
        test: {
          name: 'unit',
          include: ['lib/**/*.test.ts', 'pro/**/*.test.ts'],
          environment: 'node',
          // tests that start an in-memory postgres can pass 5s when the whole suite runs at once
          testTimeout: 30_000,
        },
      },
      {
        extends: true,
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
          storybookTest({ configDir: path.join(dirname, '.storybook') }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
