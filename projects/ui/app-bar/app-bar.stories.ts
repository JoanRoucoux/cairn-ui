import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';

import { UiAppBar } from './app-bar';

type AppBarArgs = {
  compactTitle: string;
};

const PHONE = {
  globals: { viewport: { value: '390x600', isRotated: false } },
  parameters: {
    viewport: { options: { '390x600': { name: '390 x 600', styles: { width: '390px', height: '600px' } } } },
  },
};

const PAGE = `
  <header ui-app-bar [largeTitle]="title" [compactTitle]="compactTitle">
    <div class="flex h-full items-center justify-between px-4">
      <span class="text-body font-semibold">Alex</span>
      <span class="text-label text-(--muted-foreground)">Northwind Brokerage</span>
    </div>
  </header>
  <main class="px-4">
    <h1 #title class="py-4 text-title font-semibold">{{ compactTitle }}</h1>
    @for (row of rows; track row) {
      <p class="surface-card mb-3 rounded-container p-4">Contoso Global Equity, line {{ row }}</p>
    }
  </main>
`;

const meta: Meta<AppBarArgs> = {
  title: 'Navigation/App bar',
  decorators: [moduleMetadata({ imports: [UiAppBar] })],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `Sticky top bar of a screen. Its glass chrome appears only once the page has scrolled under it, with a fading bottom edge instead of a divider. On a phone, a compact centred title takes over when the page's large title has scrolled under the bar.

#### When to use

* At the top of a screen whose content scrolls under it, with the large title passed as \`largeTitle\` so the compact title can follow it on a phone.
* For the actions and the account identity that stay reachable while the page scrolls.

#### When not to use

* On a screen that does not scroll: there is nothing to pass under the glass.
* For navigation between destinations. \`ui-tab-bar\` and \`ui-nav-item\` cover that.

#### Accessibility

* A native \`<header>\`: it is a \`banner\` landmark when it is a direct child of the page body.
* The compact title is \`aria-hidden\`: the page keeps its real heading, which stays in the reading order, so nothing is announced twice.
* The chrome layer is decorative and takes no pointer events, so content under its faded edge stays clickable.
* The compact title fades in over 180 ms; with reduced motion it simply switches.`,
      },
    },
  },
  render: (args) => ({
    props: { ...args, rows: Array.from({ length: 30 }, (_, index) => index + 1) },
    template: PAGE,
  }),
  args: { compactTitle: 'Portfolio' },
  argTypes: {
    compactTitle: {
      control: 'text',
      description: 'Text of the compact title shown on a phone once the large title has scrolled under the bar.',
    },
    largeTitle: {
      control: false,
      description:
        'The page heading element. The compact title appears once it is no longer visible below the bar. Without it the compact title follows the scrolled state.',
    },
  },
};

export default meta;
type Story = StoryObj<AppBarArgs>;

export const Default: Story = {};

export const CompactTitleOnPhone: Story = {
  name: 'Compact title appears once the large title scrolls under the bar',
  tags: ['!dev', '!autodocs'],
  ...PHONE,
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector('header')!;
    const layer = bar.querySelector<HTMLElement>('[data-app-bar-layer]')!;
    const title = bar.querySelector<HTMLElement>('[data-app-bar-title]')!;

    await expect(getComputedStyle(layer).display).toBe('none');
    await expect(getComputedStyle(title).opacity).toBe('0');

    window.scrollTo({ top: 400, behavior: 'instant' });

    await waitFor(() => expect(bar).toHaveAttribute('data-scrolled'));
    await expect(getComputedStyle(layer).display).toBe('block');
    await expect(getComputedStyle(layer).backdropFilter).toContain('blur');
    await waitFor(() => expect(getComputedStyle(title).opacity).toBe('1'));
  },
};
