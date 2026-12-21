import type { StorybookConfig } from '@storybook/angular-vite';
import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vite';

const config: StorybookConfig = {
  stories: ['../projects/ui/docs/**/*.mdx', '../projects/ui/**/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-themes', '@storybook/addon-vitest'],
  framework: {
    name: '@storybook/angular-vite',
    options: { compodoc: false },
  },
  viteFinal: (viteConfig) =>
    mergeConfig(viteConfig, {
      resolve: {
        alias: [
          {
            find: /^@joanroucoux\/cairn-ui\/(?!styles\/)(.+)$/,
            replacement: `${fileURLToPath(new URL('../projects/ui', import.meta.url))}/$1`,
          },
        ],
      },
    }),
  staticDirs: ['../public'],
  features: {
    sidebarOnboardingChecklist: false,
    menuOnboardingChecklist: false,
  },
  storySorts: [
    {
      order: [
        'Foundations',
        ['Overview', 'Colors', 'Materials', 'Typography'],
        'Inputs',
        'Data display',
        'Surfaces',
        'Feedback',
      ],
    },
  ],
};

export default config;
