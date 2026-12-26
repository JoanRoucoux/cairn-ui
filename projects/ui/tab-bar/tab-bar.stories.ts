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
slides under the active tab, over \`--duration-base\` on \`--ease-move\`. Below \`64rem\` the bar folds towards the active tab into a 62px circle while the page scrolls down: the row of tabs slides behind the closing glass, and the shadow closes with it, in one movement over \`--duration-move\` on \`--ease-move\`, and unfolds on scroll up, at the top, on a tap or when a tab receives focus. With no active tab it stays whole. Labels are 11px, so that a word of a dozen letters stays inside the round ends of the thumb on a 390px screen: keep them to one short word. An optional \`[tabIconActive]\` icon replaces the \`[tabIcon]\` one while its tab is active (a filled symbol for the current destination). \`ui-nav-item\` is its sidebar counterpart on the desktop layout.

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
    const glass = canvasElement.querySelector('[data-tab-bar-glass]')!;
    const pill = glass.getBoundingClientRect();
    const fade = canvasElement.querySelector('[data-tab-bar-fade]')!.getBoundingClientRect();

    await expect(window.innerWidth - rect.width).toBeGreaterThanOrEqual(52);
    await expect(window.innerHeight - rect.bottom).toBeGreaterThanOrEqual(24);
    await expect(pill.height).toBe(62);
    await expect(getComputedStyle(glass).borderTopWidth).toBe('0px');
    await expect(getComputedStyle(glass).borderLeftWidth).toBe('0px');
    for (const half of canvasElement.querySelectorAll('[data-tab-bar-edge] .rounded-pill')) {
      await expect(getComputedStyle(half).borderTopWidth).toBe('1px');
      await expect(half.getBoundingClientRect().height).toBe(62);
    }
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

    await waitFor(() => expect(nav).not.toHaveAttribute('data-ui-settling'));
    nav.addEventListener('transitionrun', record);
    await userEvent.click(canvas.getByRole('button', { name: 'Navigate' }));
    await waitFor(() => expect(runs).toContain('transform'));
    await waitFor(() => expect(nav.getAnimations({ subtree: true })).toHaveLength(0));
    nav.removeEventListener('transitionrun', record);

    await expect(canvas.getByRole('link', { name: 'Holdings' })).toHaveAttribute('aria-current', 'page');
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
    const glass = canvasElement.querySelector<HTMLElement>('[data-tab-bar-glass]')!;
    const round = canvasElement.querySelector<HTMLElement>('[data-tab-bar-round]')!;

    await expect(root).not.toHaveAttribute('data-tab-bar-minimized');
    await expect(glass.getBoundingClientRect().left).toBe(26);

    await scrollTo(400);
    await waitFor(() => expect(root).toHaveAttribute('data-tab-bar-minimized'));
    await expect(getComputedStyle(full).pointerEvents).toBe('none');
    await expect(round.getBoundingClientRect().width).toBe(62);
    await expect(round.getBoundingClientRect().left).toBe(26);
    const band = round.getBoundingClientRect();
    const beside = document.elementFromPoint(window.innerWidth - 40, band.top + band.height / 2);
    await expect(canvasElement.querySelector('nav')!.contains(beside)).toBe(false);
    await expect(root.style.getPropertyValue('--tab-bar-height')).toBe('calc(86px + env(safe-area-inset-bottom))');

    await scrollTo(300);
    await waitFor(() => expect(root).not.toHaveAttribute('data-tab-bar-minimized'));
    await waitFor(() => expect(full.getBoundingClientRect().left).toBe(26));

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
      expect(links[0].closest<HTMLElement>('[data-tab-bar-full]')!.getBoundingClientRect().left).toBe(26),
    );
    await waitFor(() => expect(Number(getComputedStyle(links[1]).opacity)).toBe(1));
  },
};

const TAB_LABELS = ['Portfolio', 'Holdings', 'Allocation', 'Accounts'];

const fourTabs = (active: number): string => `
  <div style="height: 2400px"></div>
  <nav ui-tab-bar aria-label="Main">
    ${TAB_LABELS.map(
      (label, index) =>
        `<a ui-tab href="#" ${index === active ? 'active' : ''}>${ICON(HOME)}${ICON(HOME, 'tabIconActive', 'currentColor')}${label}</a>`,
    ).join('')}
  </nav>
`;

type Span = { left: number; right: number };

const overlap = (a: Element, b: Element): Span & { width: number } => {
  const first = a.getBoundingClientRect();
  const second = b.getBoundingClientRect();
  const left = Math.max(first.left, second.left);
  const right = Math.min(first.right, second.right);

  return { left, right, width: right - left };
};

const running = (nav: Element): Animation[] => nav.getAnimations({ subtree: true });

const foldsTowards = async (canvasElement: HTMLElement, active: number): Promise<void> => {
  const nav = canvasElement.querySelector('nav')!;
  const glass = nav.querySelector<HTMLElement>('[data-tab-bar-glass]')!;
  const links = [...nav.querySelectorAll('a')];
  const tab = links[active]!;
  const icon = tab.querySelector<HTMLElement>('[data-tab-icon-active]')!;
  const cap = nav.querySelector<HTMLElement>('[data-tab-bar-thumb] > span')!;
  const neighbor = links[active === 0 ? 1 : active - 1]!;
  const properties = new Set<string>();
  const record = (event: Event): void => {
    properties.add((event as TransitionEvent).propertyName);
  };

  await waitFor(() => expect(nav).not.toHaveAttribute('data-ui-settling'));
  const halves = [...nav.querySelectorAll<HTMLElement>('[data-tab-bar-edge] .rounded-pill')] as [
    HTMLElement,
    HTMLElement,
  ];
  const shade = nav.querySelector<HTMLElement>('[data-tab-bar-shadow] .will-change-\\[translate\\]')!;
  const gap = (): number => neighbor.getBoundingClientRect().left - tab.getBoundingClientRect().left;
  const start = gap();
  nav.addEventListener('transitionrun', record);

  await scrollTo(400);
  await waitFor(() => expect(running(nav).length).toBeGreaterThan(0));
  const animations = running(nav);
  animations.forEach((animation) => animation.pause());
  await waitFor(() => expect(properties).toContain('translate'));

  const widths: number[] = [];
  for (const time of [0, 40, 80, 120, 160, 210, 260, 319]) {
    animations.forEach((animation) => {
      animation.currentTime = time;
    });
    widths.push(overlap(glass.parentElement!, glass).width);
    await expect(Math.abs(gap() - start)).toBeLessThanOrEqual(1);
    await expect(
      Math.abs(halves[1].getBoundingClientRect().right - glass.getBoundingClientRect().right),
    ).toBeLessThanOrEqual(1);
    await expect(
      Math.abs(shade.getBoundingClientRect().right - glass.getBoundingClientRect().right),
    ).toBeLessThanOrEqual(1);
  }
  await expect(widths[0]).toBeGreaterThan(widths[4]!);
  await expect(widths[4]).toBeGreaterThan(widths[7]!);

  animations.forEach((animation) => animation.finish());
  await waitFor(() => expect(running(nav)).toHaveLength(0));
  nav.removeEventListener('transitionrun', record);

  const circle = overlap(glass.parentElement!, glass);
  const bar = nav.getBoundingClientRect();
  const glyph = icon.getBoundingClientRect();
  const thumb = overlap(cap, cap.firstElementChild!);

  await expect(circle.width).toBe(62);
  await expect(halves[0].parentElement!.getBoundingClientRect().right).toBe(
    halves[1].parentElement!.getBoundingClientRect().left,
  );
  await expect(circle.left).toBe(bar.left);
  await expect(Math.abs(glyph.left + glyph.width / 2 - (bar.left + 31))).toBeLessThanOrEqual(1);
  await expect(Math.abs(glyph.top + glyph.height / 2 - (bar.top + 31))).toBeLessThanOrEqual(1);
  await expect(Math.abs(thumb.width - 54)).toBeLessThanOrEqual(0.5);
  await expect(Math.abs(thumb.left - (bar.left + 4))).toBeLessThanOrEqual(0.5);
  await expect(
    [...properties].filter((name) => !['translate', 'transform', 'scale', 'opacity'].includes(name)),
  ).toEqual([]);
};

export const FoldsTowardsTheFirstTab: Story = {
  name: 'Folds towards the first tab',
  ...PHONE,
  tags: ['!dev', '!autodocs'],
  render: () => ({ template: fourTabs(0) }),
  play: async ({ canvasElement }) => {
    await foldsTowards(canvasElement, 0);
  },
};

export const FoldsTowardsTheLastTab: Story = {
  name: 'Folds towards the last tab',
  ...PHONE,
  tags: ['!dev', '!autodocs'],
  render: () => ({ template: fourTabs(3) }),
  play: async ({ canvasElement }) => {
    await foldsTowards(canvasElement, 3);
  },
};

export const KeepsALongLabelInsideTheThumb: Story = {
  name: 'Keeps a long label inside the thumb',
  ...PHONE,
  tags: ['!dev', '!autodocs'],
  render: () => ({
    template: `
      <nav ui-tab-bar aria-label="Main">
        ${['Portefeuille', 'Lignes', 'Répartition', 'Comptes']
          .map((label, index) => `<a ui-tab href="#" ${index === 0 ? 'active' : ''}>${ICON(HOME)}${label}</a>`)
          .join('')}
      </nav>
    `,
  }),
  play: async ({ canvasElement }) => {
    await document.fonts.load('600 11px Rubik');
    const thumb = canvasElement.querySelector('[data-tab-bar-thumb]')!.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(canvasElement.querySelector('a[aria-current] [data-tab-label]')!);
    const label = text.getBoundingClientRect();
    const radius = thumb.height / 2;
    const baseline = label.top + label.height * 0.8 - (thumb.top + radius);
    const curve = radius - Math.sqrt(radius ** 2 - baseline ** 2);

    await expect(label.left - thumb.left - curve).toBeGreaterThanOrEqual(1);
    await expect(thumb.right - label.right - curve).toBeGreaterThanOrEqual(1);
  },
};
