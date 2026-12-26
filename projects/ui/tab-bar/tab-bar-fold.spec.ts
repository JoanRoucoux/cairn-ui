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

  const MOVE = ['duration-(--duration-move)', 'ease-move', 'motion-reduce:transition-none'];
  const LATE = ['delay-240', 'motion-reduce:delay-0'];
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
      'shadow-[inset_0_1px_0_var(--glass-light)]!',
      'transition-[translate]',
      ...MOVE,
    );
    expect(glass(container)).toContainElement(full(container));
    const clip = glass(container).parentElement!;
    expect(clip).toHaveClass('absolute', 'inset-0', 'overflow-clip', 'rounded-pill');
    expect(clip.className).not.toMatch(/transition|opacity|translate/);
    expect(full(container)).toHaveClass('absolute', 'inset-0', 'p-1', 'transition-[translate]', ...MOVE);
    expect(clip.nextElementSibling).toBe(round(container));
    expect(clip.previousElementSibling).toBe(container.querySelector('[data-tab-bar-round-shadow]'));
    expect(clip.previousElementSibling?.previousElementSibling).toBe(container.querySelector('[data-tab-bar-shadow]'));
  });

  it('draws the two halves of the edge on the window and on the glass, solid under the fallbacks', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    expect(glass(container).parentElement).toHaveClass(
      'before:left-0',
      'before:w-[31px]',
      'before:rounded-l-pill',
      'before:border',
      'before:border-r-0',
      'before:border-(--glass-border)',
      '[@media(prefers-reduced-transparency:reduce)]:before:border-(--border)',
      '[@media(prefers-contrast:more)]:before:border-(--border)',
    );
    expect(glass(container)).toHaveClass(
      'after:left-[31px]',
      'after:right-0',
      'after:rounded-r-pill',
      'after:border',
      'after:border-l-0',
      'after:border-(--glass-border)',
      '[@media(prefers-reduced-transparency:reduce)]:after:border-(--border)',
      '[@media(prefers-contrast:more)]:after:border-(--border)',
    );
  });

  it('gives the shadows of the bar and of the circle their own fades, under the glass, each one late when it arrives', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });
    const shadow = container.querySelector('[data-tab-bar-shadow]')!;
    const roundShadow = container.querySelector('[data-tab-bar-round-shadow]')!;

    for (const layer of [shadow, roundShadow]) {
      expect(layer).toHaveAttribute('aria-hidden', 'true');
      expect(layer).toHaveClass('rounded-pill', 'transition-opacity', 'shadow-[var(--glass-shadow-float)]');
    }
    expect(roundShadow).toHaveClass('size-[62px]', 'opacity-0');
    expect(roundShadow).not.toHaveClass('delay-240');
    expect(shadow).toHaveClass('opacity-100', ...LATE);
    expect(round(container).className).not.toMatch(/shadow|opacity|transition/);
    expect(round(container)).toBeEmptyDOMElement();

    await scrollTo(200, fixture);

    expect(roundShadow).toHaveClass('opacity-100', ...LATE);
    expect(shadow).toHaveClass('opacity-0');
    expect(shadow).not.toHaveClass('delay-240');
  });

  it('brings the labels and the other tabs back only once the active tab has gone past them', async () => {
    const { fixture } = await renderFour(3);
    const idle = screen.getByRole('link', { name: 'Tab 0' });
    const label = screen.getByRole('link', { name: 'Tab 3' }).querySelector('[data-tab-label]')!;

    expect(idle).toHaveClass('opacity-100', '[transition-delay:0ms,0ms,240ms]');
    expect(label).toHaveClass('opacity-100', ...LATE);

    await scrollTo(200, fixture);

    expect(idle).toHaveClass('opacity-0');
    expect(idle).not.toHaveClass('[transition-delay:0ms,0ms,240ms]');
    expect(label).toHaveClass('opacity-0');
    expect(label).not.toHaveClass('delay-240');
  });

  it.each([0, 1, 2, 3])('brings the active tab %i of four and its thumb into the circle', async (index) => {
    const { container, fixture } = await renderFour(index);
    const tab = screen.getByRole('link', { name: `Tab ${index}` });
    const cap = container.querySelector('[data-tab-bar-thumb]')!.firstElementChild as HTMLElement;
    const fill = cap.firstElementChild as HTMLElement;

    expect(tab.style.translate).toBe('');
    expect(cap.style.translate).toBe('');

    await scrollTo(200, fixture);

    expect(tab.style.translate).toBe(`calc(-${(index + 0.5) * 100}% + 27px)`);
    expect(cap.style.translate).toBe(`calc(-${(index + 1) * 100}% + 54px)`);
    expect(fill).toHaveClass('[translate:calc(100%-54px)_0]');
    expect(tab.querySelector('[data-tab-icon]')).toHaveClass('[translate:0_7.5px]');
    expect(tab.querySelector('[data-tab-label]')).toHaveClass('opacity-0');
    for (const other of screen.getAllByRole('link').filter((link) => link !== tab)) {
      expect(other).toHaveClass('opacity-0');
      expect(other.style.translate).toBe('');
    }
  });

  it('moves every part on the same duration and curve, and keeps the press on its own', async () => {
    const { container, fixture } = await renderFour(1);
    const active = screen.getByRole('link', { name: 'Tab 1' });
    const idle = screen.getByRole('link', { name: 'Tab 0' });
    const cap = container.querySelector('[data-tab-bar-thumb]')!.firstElementChild!;

    await scrollTo(200, fixture);

    for (const part of [cap, cap.firstElementChild!, active.querySelector('[data-tab-icon]')!]) {
      expect(part).toHaveClass('transition-[translate]', ...MOVE);
    }
    expect(active).toHaveClass(
      'transition-[scale,translate]',
      '[transition-duration:var(--duration-press),var(--duration-move)]',
      '[transition-timing-function:var(--ease-out),var(--ease-move)]',
      'motion-reduce:transition-none',
    );
    expect(idle).toHaveClass(
      'transition-[scale,translate,opacity]',
      '[transition-duration:var(--duration-press),var(--duration-move),var(--duration-base)]',
      '[transition-timing-function:var(--ease-out),var(--ease-move),var(--ease-out)]',
    );
    expect(active.querySelector('[data-tab-label]')).toHaveClass('transition-opacity', 'duration-(--duration-fast)');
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
    expect(tab.style.translate).toBe('');
    expect(tab).not.toHaveClass('opacity-0');
  });
});
