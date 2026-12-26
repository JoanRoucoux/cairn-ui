import { type RenderResult, render, screen } from '@testing-library/angular';

import { UiTab, UiTabBar } from './tab-bar';

const template = `
  <nav ui-tab-bar>
    <a ui-tab active href="/"><svg tabIcon></svg>Portfolio</a>
    <a ui-tab href="/holdings"><svg tabIcon></svg>Holdings</a>
  </nav>`;

describe('UiTabBar fold', () => {
  let frames: FrameRequestCallback[];
  let scrollY: number;
  let phone: boolean;

  const scrollTo = async (y: number, fixture: { whenStable: () => Promise<unknown> }): Promise<void> => {
    scrollY = y;
    window.dispatchEvent(new Event('scroll'));
    frames.splice(0).forEach((frame) => frame(0));
    await fixture.whenStable();
  };

  const stubMedia = (): void => {
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return phone;
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  };

  beforeEach(() => {
    frames = [];
    scrollY = 0;
    phone = true;
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollY);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback));
    stubMedia();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const full = (container: Element): HTMLElement => container.querySelector('[data-tab-bar-full]')!;
  const glass = (container: Element): HTMLElement => container.querySelector('[data-tab-bar-glass]')!;
  const round = (container: Element): HTMLElement => container.querySelector('[data-tab-bar-round]')!;

  const MOVE = [
    'transition-[translate]',
    'will-change-[translate]',
    'duration-(--duration-move)',
    'ease-move',
    'motion-reduce:transition-none',
  ];
  const four = `<nav ui-tab-bar>${[0, 1, 2, 3].map((i) => `<a ui-tab href="#" [active]="current === ${i}"><svg tabIcon></svg>Tab ${i}</a>`).join('')}</nav>`;

  const renderFour = (current: number): Promise<RenderResult<unknown>> =>
    render(four, { imports: [UiTabBar, UiTab], componentProperties: { current } });

  it('keeps one glass, inside a window that never moves, with the row inside it', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    expect(container.querySelectorAll('.glass-regular')).toHaveLength(1);
    expect(glass(container)).toHaveClass(
      'glass-regular',
      'absolute',
      'inset-0',
      'overflow-clip',
      'rounded-pill',
      'border-0!',
      'shadow-none!',
      ...MOVE,
    );
    expect(glass(container)).toContainElement(full(container));
    const clip = glass(container).parentElement!;
    expect(clip).toHaveClass('absolute', 'inset-0', 'overflow-clip', 'rounded-pill');
    expect(clip.className).not.toMatch(/transition|opacity|translate/);
    expect(full(container)).toHaveClass('absolute', 'inset-0', 'p-1', ...MOVE);
    expect(clip.nextElementSibling).toBe(container.querySelector('[data-tab-bar-edge]'));
    expect(clip.nextElementSibling!.nextElementSibling).toBe(round(container));
    expect(clip.previousElementSibling).toBe(container.querySelector('[data-tab-bar-shadow]'));
  });

  it('draws the edge in two halves that meet in the middle of the circle and never overlap', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });
    const edge = container.querySelector('[data-tab-bar-edge]')!;
    const [still, moving] = [...edge.querySelectorAll('.rounded-pill')] as [Element, Element];

    expect(edge).toHaveAttribute('aria-hidden', 'true');
    for (const half of [still, moving]) {
      expect(half).toHaveClass(
        'border',
        'border-(--glass-border)',
        'before:-inset-px',
        'before:rounded-pill',
        'before:shadow-[inset_0_1px_0_var(--glass-light)]',
        '[@media(prefers-reduced-transparency:reduce)]:border-(--border)',
        '[@media(prefers-contrast:more)]:border-(--border)',
      );
      expect(half.parentElement!.className).not.toMatch(/transition|translate/);
    }
    expect(still.parentElement).toHaveClass('absolute', 'left-0', 'w-[31px]', 'overflow-clip');
    expect(moving.parentElement).toHaveClass('absolute', 'left-[31px]', 'right-0', 'overflow-clip');
    expect(still.className).not.toMatch(/transition/);
    expect(moving).toHaveClass(...MOVE);
    expect(moving).not.toHaveClass('[translate:calc(62px-100%)_0]');

    await scrollTo(200, fixture);

    expect(moving).toHaveClass('[translate:calc(62px-100%)_0]');
    expect(still.className).not.toMatch(/translate/);
    expect(glass(container).className).not.toMatch(/before:|after:/);
    expect(glass(container).parentElement!.className).not.toMatch(/before:|after:/);
  });

  it('lets the shadow close with the glass, under it, with no fade', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });
    const shadow = container.querySelector('[data-tab-bar-shadow]')!;
    const [still, moving] = [...shadow.querySelectorAll('.rounded-pill')] as [Element, Element];

    expect(shadow).toHaveAttribute('aria-hidden', 'true');
    for (const half of [still, moving]) {
      expect(half).toHaveClass('shadow-[var(--glass-shadow-float)]');
      expect(half.parentElement).toHaveClass('absolute', 'overflow-clip');
    }
    expect(still.className).not.toMatch(/transition/);
    expect(moving).toHaveClass(...MOVE);
    expect(moving).not.toHaveClass('[translate:calc(62px-100%)_0]');

    await scrollTo(200, fixture);

    expect(moving).toHaveClass('[translate:calc(62px-100%)_0]');
    expect(shadow.outerHTML).not.toMatch(/opacity/);
    expect(round(container).className).not.toMatch(/shadow|opacity|transition/);
    expect(round(container)).toBeEmptyDOMElement();
  });

  it('delays nothing, in either direction', async () => {
    const { container, fixture } = await renderFour(3);

    expect(container.innerHTML).not.toMatch(/delay/);

    await scrollTo(200, fixture);

    expect(container.innerHTML).not.toMatch(/delay/);
  });

  it.each([
    [0, 'calc(87.5% - 34px)'],
    [1, 'calc(62.5% - 32px)'],
    [2, 'calc(37.5% - 30px)'],
    [3, 'calc(12.5% - 28px)'],
  ])('slides the whole row until tab %i of four is in the circle', async (index, place) => {
    const { container, fixture } = await renderFour(index);
    const tab = screen.getByRole('link', { name: `Tab ${index}` });
    const cap = container.querySelector('[data-tab-bar-thumb]')!.firstElementChild as HTMLElement;
    const fill = cap.firstElementChild as HTMLElement;

    expect(full(container).style.translate).toBe('');

    await scrollTo(200, fixture);

    expect(full(container).style.translate).toBe(place);
    expect(cap).toHaveClass('[translate:calc(27px-50%)_0]');
    expect(fill).toHaveClass('[translate:calc(100%-54px)_0]');
    expect(tab).toHaveClass('opacity-100');
    expect(tab.querySelector('[data-tab-icon]')).toHaveClass('[translate:0_7.5px]');
    expect(tab.querySelector('[data-tab-label]')).toHaveClass('opacity-0');
    for (const link of screen.getAllByRole('link')) {
      expect(link.style.translate).toBe('');
      if (link !== tab) {
        expect(link).toHaveClass('opacity-0');
      }
    }
  });

  it('moves every part on the same duration and curve, and keeps the press on its own', async () => {
    const { container, fixture } = await renderFour(1);
    const active = screen.getByRole('link', { name: 'Tab 1' });
    const idle = screen.getByRole('link', { name: 'Tab 0' });
    const cap = container.querySelector('[data-tab-bar-thumb]')!.firstElementChild!;

    await scrollTo(200, fixture);

    for (const part of [cap, cap.firstElementChild!, active.querySelector('[data-tab-icon]')!]) {
      expect(part).toHaveClass(...MOVE);
    }
    for (const tab of [active, idle]) {
      expect(tab).toHaveClass(
        'transition-[scale,opacity]',
        '[transition-duration:var(--duration-press),var(--duration-move)]',
        '[transition-timing-function:var(--ease-out),var(--ease-move)]',
        'motion-reduce:transition-none',
      );
    }
  });

  it('takes the label away before the icon reaches it, and brings it back with the icon', async () => {
    const { fixture } = await renderFour(1);
    const label = screen.getByRole('link', { name: 'Tab 1' }).querySelector('[data-tab-label]')!;

    expect(label).toHaveClass('transition-opacity', 'opacity-100', 'duration-(--duration-move)', 'ease-move');

    await scrollTo(200, fixture);

    expect(label).toHaveClass('transition-opacity', 'opacity-0', 'duration-(--duration-fast)', 'ease-out');
  });

  it('keeps the thumb in the circle when the active tab changes while folded', async () => {
    const { container, fixture, rerender } = await renderFour(0);
    const thumb = (): Element => container.querySelector('[data-tab-bar-thumb]')!;

    expect(thumb()).toHaveClass('duration-(--duration-base)');

    await scrollTo(200, fixture);
    await rerender({ componentProperties: { current: 3 } });
    await fixture.whenStable();

    expect(thumb()).toHaveClass('duration-(--duration-move)', 'ease-move');
    expect(thumb()).not.toHaveClass('duration-(--duration-base)');
  });

  it('lets a tab work alone, outside a bar', async () => {
    await render('<a ui-tab active href="#">Home</a>', { imports: [UiTab] });

    const tab = screen.getByRole('link', { name: 'Home' });
    expect(tab).not.toHaveClass('opacity-0');
  });
});
