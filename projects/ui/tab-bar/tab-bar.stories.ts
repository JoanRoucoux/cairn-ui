import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { UiTab, UiTabBar } from './tab-bar';

const ICON = (path: string, slot = 'tabIcon', fill = 'none'): string =>
  `<svg ${slot} width="24" height="24" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;

const HOME =
  '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>';

const PHONE = {
  globals: { viewport: { value: '390x600', isRotated: false } },
  parameters: {
    viewport: { options: { '390x600': { name: '390 x 600', styles: { width: '390px', height: '600px' } } } },
  },
};

const meta: Meta = {
  title: 'Data display/Tab bar',
  decorators: [moduleMetadata({ imports: [UiTab, UiTabBar] })],
  parameters: {
    docs: {
      description: {
        component: `Bottom navigation bar shown below \`64rem\`: a 62px regular glass pill, fixed 26px from each side and
24px above \`env(safe-area-inset-bottom)\`, over a full width scroll edge fade to the ambient ground. One glass fill thumb
slides under the active tab. Below \`64rem\` the bar minimizes to a 62px round button while the page scrolls down and expands on scroll up, at the top, on a tap or when a tab receives focus. An optional \`[tabIconActive]\` icon replaces the \`[tabIcon]\` one while its tab is active (a filled symbol for the current destination). \`ui-nav-item\` is its sidebar counterpart on the desktop layout.

The bar positions itself and the app pads the page content by the height it occupies so nothing hides
behind it. While it is on the page the bar publishes that height (86px plus the safe area) as
\`--tab-bar-height\` on the root element, so the app pads with \`pb-(--tab-bar-height)\` instead of
restating it; \`ui-action-bar\` and \`ui-toaster\` sit above it.

#### When to use

* As the primary navigation on a narrow viewport, mirroring the sidebar's destinations exactly.

#### When not to use

* Above \`64rem\`, where the sidebar (\`ui-nav-item\`) carries navigation instead.

#### Accessibility

* The active tab carries \`aria-current="page"\` and is shown in 600 weight on \`--foreground\`; an
  inactive tab stays on \`--muted-foreground\`.
* Renders on native \`<a>\` elements inside a \`<nav>\`, so keyboard focus and navigation come from the
  platform.
* Name the \`nav\` with an \`aria-label\` (for example “Main”) so a screen reader tells it from the other landmarks of the page.
* Below \`64rem\` \`theme.css\` sets \`scroll-padding-bottom\` on the root from \`--tab-bar-height\` and \`--action-bar-height\`, so a focused element scrolls clear of the fixed bars instead of hiding under them.`,
      },
    },
  },
  render: () => ({
    template: `
      <div class="relative h-[140px] w-[390px] overflow-hidden rounded-[12px] shadow-[0_0_0_1px_var(--border)]" style="transform: translateZ(0)"><nav ui-tab-bar>
        <a ui-tab active href="#">
          ${ICON(HOME)}
          ${ICON(HOME, 'tabIconActive', 'currentColor')}
          Portfolio
        </a>
        <a ui-tab href="#">
          ${ICON('<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M3 9h18"></path><path d="M3 15h18"></path><path d="M12 3v18"></path>')}
          Holdings
        </a>
        <a ui-tab href="#">
          ${ICON('<path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"></path><path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path>')}
          Allocation
        </a>
        <a ui-tab href="#">
          ${ICON('<line x1="3" x2="21" y1="22" y2="22"></line><line x1="6" x2="6" y1="18" y2="11"></line><line x1="10" x2="10" y1="18" y2="11"></line><line x1="14" x2="14" y1="18" y2="11"></line><line x1="18" x2="18" y1="18" y2="11"></line><polygon points="12 2 20 7 4 7"></polygon>')}
          Accounts
        </a>
      </nav></div>
    `,
  }),
};

export default meta;
type Story = StoryObj;

export const Default: Story = {};

export const FloatsAboveThePhoneEdge: Story = {
  name: 'Floats inside the phone edges',
  ...PHONE,
  tags: ['!dev', '!autodocs'],
  render: () => ({
    template: `<nav ui-tab-bar><a ui-tab active href="#">Portfolio</a><a ui-tab href="#">Holdings</a></nav>`,
  }),
  play: async ({ canvasElement }) => {
    const rect = canvasElement.querySelector('nav')!.getBoundingClientRect();
    const pill = canvasElement.querySelector('[data-tab-bar-pill]')!.getBoundingClientRect();
    const fade = canvasElement.querySelector('[data-tab-bar-fade]')!.getBoundingClientRect();

    await expect(window.innerWidth - rect.width).toBeGreaterThanOrEqual(52);
    await expect(window.innerHeight - rect.bottom).toBeGreaterThanOrEqual(24);
    await expect(pill.height).toBe(62);
    await expect(fade.left).toBe(0);
    await expect(fade.width).toBeGreaterThanOrEqual(rect.width + 52);
    await expect(fade.bottom).toBe(window.innerHeight);
  },
};

export const ThumbSlidesToTheActiveTab: Story = {
  tags: ['!dev', '!autodocs'],
  name: 'The thumb slides under the active tab',
  render: () => ({
    props: { current: 'portfolio' },
    template: `
      <div class="relative h-24 w-[390px]" style="transform: translateZ(0)"><nav ui-tab-bar>
        <a ui-tab href="#" [active]="current === 'portfolio'">Portfolio</a>
        <a ui-tab href="#" [active]="current === 'holdings'">Holdings</a>
      </nav></div>
      <button class="cursor-pointer" type="button" (click)="current = current === 'portfolio' ? 'holdings' : 'portfolio'">Navigate</button>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvasElement.querySelector('nav')!;
    const thumb = (): HTMLElement => canvasElement.querySelector<HTMLElement>('[data-tab-bar-thumb]')!;
    const runs: string[] = [];
    const record = (event: Event): void => {
      runs.push((event as TransitionEvent).propertyName);
    };

    await expect(thumb().getBoundingClientRect().left).toBe(
      canvas.getByRole('link', { name: 'Portfolio' }).getBoundingClientRect().left,
    );

    await new Promise((resolve) => setTimeout(resolve, 100));
    nav.addEventListener('transitionrun', record);
    await userEvent.click(canvas.getByRole('button', { name: 'Navigate' }));
    await new Promise((resolve) => setTimeout(resolve, 400));
    nav.removeEventListener('transitionrun', record);

    await expect(canvas.getByRole('link', { name: 'Holdings' })).toHaveAttribute('aria-current', 'page');
    await expect(runs).toContain('transform');
    await expect(runs.every((name) => name === 'transform')).toBe(true);
    await expect(thumb().getBoundingClientRect().left).toBe(
      canvas.getByRole('link', { name: 'Holdings' }).getBoundingClientRect().left,
    );
  },
};

const scrollTo = async (top: number): Promise<void> => {
  window.scrollTo({ top, behavior: 'instant' });
  await new Promise((resolve) => setTimeout(resolve, 50));
};

export const MinimizesOnScroll: Story = {
  name: 'Minimizes on scroll down and expands on scroll up',
  ...PHONE,
  tags: ['!dev', '!autodocs'],
  render: () => ({
    template: `
      <div style="height: 2400px"></div>
      <nav ui-tab-bar aria-label="Main">
        <a ui-tab active href="#">${ICON(HOME)}${ICON(HOME, 'tabIconActive', 'currentColor')}Portfolio</a>
        <a ui-tab href="#">${ICON(HOME)}Holdings</a>
      </nav>
    `,
  }),
  play: async ({ canvasElement }) => {
    const root = document.documentElement;
    const full = canvasElement.querySelector<HTMLElement>('[data-tab-bar-full]')!;
    const round = canvasElement.querySelector<HTMLElement>('[data-tab-bar-round]')!;
    const opacity = (element: HTMLElement): number => Number(getComputedStyle(element).opacity);

    await expect(root).not.toHaveAttribute('data-tab-bar-minimized');
    await expect(opacity(full)).toBe(1);
    await expect(opacity(round)).toBe(0);

    await scrollTo(400);
    await waitFor(() => expect(root).toHaveAttribute('data-tab-bar-minimized'));
    await waitFor(() => expect(opacity(round)).toBe(1));
    await expect(opacity(full)).toBe(0);
    await expect(getComputedStyle(full).pointerEvents).toBe('none');
    await expect(round.getBoundingClientRect().width).toBe(62);
    await expect(round.getBoundingClientRect().left).toBe(26);
    const band = full.getBoundingClientRect();
    const beside = document.elementFromPoint(window.innerWidth - 40, band.top + band.height / 2);
    await expect(canvasElement.querySelector('nav')!.contains(beside)).toBe(false);
    await expect(round.querySelector('svg')).not.toBeNull();
    await expect(root.style.getPropertyValue('--tab-bar-height')).toBe('calc(86px + env(safe-area-inset-bottom))');

    await scrollTo(300);
    await waitFor(() => expect(root).not.toHaveAttribute('data-tab-bar-minimized'));
    await waitFor(() => expect(opacity(full)).toBe(1));
    await expect(opacity(round)).toBe(0);

    await scrollTo(600);
    await waitFor(() => expect(root).toHaveAttribute('data-tab-bar-minimized'));
    await scrollTo(0);
    await waitFor(() => expect(root).not.toHaveAttribute('data-tab-bar-minimized'));
  },
};

export const KeepsEveryTabFocusableWhileMinimized: Story = {
  name: 'Keeps every tab focusable while minimized, and expands on focus',
  ...PHONE,
  tags: ['!dev', '!autodocs'],
  render: () => ({
    template: `
      <div style="height: 2400px"></div>
      <nav ui-tab-bar aria-label="Main">
        <a ui-tab active href="#">Portfolio</a>
        <a ui-tab href="#">Holdings</a>
      </nav>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const root = document.documentElement;
    const links = canvas.getAllByRole('link', { hidden: true });

    await scrollTo(400);
    await waitFor(() => expect(root).toHaveAttribute('data-tab-bar-minimized'));
    await expect(links).toHaveLength(2);
    for (const link of links) {
      await expect(link.tabIndex).toBe(0);
    }

    await userEvent.tab();
    await expect(links[0]).toHaveFocus();
    await waitFor(() => expect(root).not.toHaveAttribute('data-tab-bar-minimized'));
    await waitFor(() =>
      expect(Number(getComputedStyle(links[0].closest<HTMLElement>('[data-tab-bar-full]')!).opacity)).toBe(1),
    );
  },
};
