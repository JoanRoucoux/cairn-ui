import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { storybookAngularVitest } from '@storybook/angular-vite/vitest';
import { playwright } from '@vitest/browser-playwright';
import { fileURLToPath } from 'node:url';
import { type TestProjectInlineConfiguration, defineConfig } from 'vitest/config';

const dirname = fileURLToPath(new URL('.', import.meta.url));

const storybookProject = (
  name: string,
  options: { initialGlobals?: Record<string, unknown> } = {},
): TestProjectInlineConfiguration => ({
  extends: false,
  plugins: [storybookAngularVitest({ zoneless: true }), storybookTest({ configDir: dirname, ...options })],
  test: {
    name,
    setupFiles: [`${dirname}vitest.setup.ts`],
    browser: {
      enabled: true,
      api: { allowExec: true, allowWrite: true },
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
});

export default defineConfig({
  test: {
    projects: [
      storybookProject('storybook'),
      storybookProject('storybook-dark', { initialGlobals: { theme: 'dark' } }),
    ],
  },
});
