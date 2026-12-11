import { UiButton } from '@joanroucoux/cairn-ui/button';
import { UiTab, UiTabBar } from '@joanroucoux/cairn-ui/tab-bar';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';

import { UiActionBar } from './action-bar';

const PHONE = {
  globals: { viewport: { value: '390x600', isRotated: false } },
  parameters: {
    viewport: { options: { '390x600': { name: '390 x 600', styles: { width: '390px', height: '600px' } } } },
  },
};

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

export const ShownBelowTheDesktopBreakpoint: Story = {
  name: 'Shown on a narrow viewport',
  tags: ['!dev', '!autodocs'],
  ...PHONE,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('button', { name: 'Sell' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Buy' })).toBeVisible();
  },
};
