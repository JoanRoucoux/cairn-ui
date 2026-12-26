import { UiButton } from '@joanroucoux/cairn-ui/button';
import { UiTab, UiTabBar } from '@joanroucoux/cairn-ui/tab-bar';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';

import { UiActionBar } from './action-bar';

const PHONE = {
  globals: { viewport: { value: '390x600', isRotated: false } },
  parameters: {
    viewport: { options: { '390x600': { name: '390 x 600', styles: { width: '390px', height: '600px' } } } },
  },
};

const ICON = (path: string, slot = 'tabIcon', fill = 'none'): string =>
  `<svg ${slot} width="24" height="24" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;

const HOME =
  '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>';

const TABLE =
  '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M3 9h18"></path><path d="M3 15h18"></path><path d="M12 3v18"></path>';

const PIE =
  '<path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"></path><path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path>';

const meta: Meta = {
  title: 'Surfaces/Action bar',
  decorators: [moduleMetadata({ imports: [UiActionBar, UiButton, UiTab, UiTabBar] })],
  parameters: {
    docs: {
      description: {
        component: `Bar of actions floating above the tab bar on a phone, such as Sell and Buy on a holding's
detail: the primary actions, within thumb reach. It is a regular glass pill on the tab bar's 26px side insets,
sitting 8px above \`--tab-bar-height\` (86px plus the safe area), so it clears \`ui-tab-bar\`, pads by 8px
and splits its width equally between its children. It is hidden from \`64rem\`, where the same
actions live in the page.

Pad the scrolling content by the space the bar takes, its height plus the 8px gap (about 74px), so its end is not hidden behind it.

While it is on the page the bar publishes its height plus the 8px gap as \`--action-bar-height\` on the root element:
\`ui-toaster\` adds it to its offset, so a confirmation sits 8px above the bar and never covers the actions.

#### When to use

* For the one or two actions that define a detail screen on a phone.

#### When not to use

* On a desktop, where the bar is hidden: place the actions in the page.
* For navigation. That is the [Tab bar](?path=/docs/data-display-tab-bar--docs).

#### Accessibility

* A plain container: the actions inside keep their native button semantics and focus order.
* Below \`64rem\` \`theme.css\` sets \`scroll-padding-bottom\` on the root from \`--action-bar-height\` and \`--tab-bar-height\`, so a focused element scrolls clear of the bar. That padding assumes the app renders \`ui-tab-bar\` below \`64rem\`, since the bar sits above the tab bar.
* Use \`size="tall"\` on the buttons so each reaches a 48px touch target.`,
      },
    },
  },
  render: () => ({
    template: `
      <div class="relative h-[300px] w-[390px] overflow-hidden bg-(--background) shadow-[0_0_0_1px_var(--border)]" style="transform: translateZ(0)">
        <ui-action-bar style="display: grid">
          <button ui-button variant="outline" size="tall" type="button">Sell</button>
          <button ui-button size="tall" type="button">Buy</button>
        </ui-action-bar>
        <nav ui-tab-bar>
          <a ui-tab active href="#">Portfolio</a>
          <a ui-tab href="#">Holdings</a>
        </nav>
      </div>
    `,
  }),
};

export default meta;
type Story = StoryObj;

export const Default: Story = {};

export const OnALongPage: Story = {
  name: 'On a long page',
  render: () => ({
    props: { paragraphs: Array.from({ length: 40 }, (_, index) => index + 1) },
    template: `
      @for (paragraph of paragraphs; track paragraph) {
        <p class="mb-4 text-(--foreground)">
          Northwind Traders statement {{ paragraph }}: Alex reviewed the holdings of the Contoso fund and the Woodgrove allocation for the quarter.
        </p>
      }
      <ui-action-bar>
        <button ui-button variant="outline" size="tall" type="button">Sell</button>
        <button ui-button size="tall" type="button">Buy</button>
      </ui-action-bar>
      <nav ui-tab-bar aria-label="Main">
        <a ui-tab active href="#">${ICON(HOME)}${ICON(HOME, 'tabIconActive', 'currentColor')}Portfolio</a>
        <a ui-tab href="#">${ICON(TABLE)}Holdings</a>
        <a ui-tab href="#">${ICON(PIE)}Allocation</a>
      </nav>
    `,
  }),
};

export const ShownBelowTheDesktopBreakpoint: Story = {
  name: 'Shown on a narrow viewport',
  ...PHONE,
  tags: ['!dev', '!autodocs'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('button', { name: 'Sell' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Buy' })).toBeVisible();
  },
};

export const StaysAboveTheMinimizedTabBar: Story = {
  name: 'Stays above the minimized tab bar button',
  ...PHONE,
  tags: ['!dev', '!autodocs'],
  render: () => ({
    template: `
      <div style="height: 2400px"></div>
      <ui-action-bar>
        <button ui-button variant="outline" size="tall" type="button">Sell</button>
        <button ui-button size="tall" type="button">Buy</button>
      </ui-action-bar>
      <nav ui-tab-bar aria-label="Main">
        <a ui-tab active href="#">Portfolio</a>
        <a ui-tab href="#">Holdings</a>
      </nav>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = canvasElement.querySelector('ui-action-bar')!;
    const round = canvasElement.querySelector('[data-tab-bar-round]')!;
    const glass = canvasElement.querySelector('[data-tab-bar-glass]')!;

    window.scrollTo({ top: 400, behavior: 'instant' });
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-tab-bar-minimized'));
    await waitFor(() => expect(glass.getBoundingClientRect().right).toBe(round.getBoundingClientRect().right));

    await expect(canvas.getByRole('button', { name: 'Sell' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Buy' })).toBeVisible();
    await expect(round.getBoundingClientRect().top - bar.getBoundingClientRect().bottom).toBe(8);
  },
};
