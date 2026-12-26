import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { UiTab, UiTabBar } from './tab-bar';

const template = `
  <nav ui-tab-bar>
    <a ui-tab active href="/"><svg tabIcon></svg>Portfolio</a>
    <a ui-tab href="/holdings"><svg tabIcon></svg>Holdings</a>
  </nav>`;

describe('UiTabBar minimize', () => {
  const minimizeTemplate = `
    <nav ui-tab-bar [minimize]="minimize">
      <a ui-tab active href="/"><svg tabIcon></svg>Portfolio</a>
      <a ui-tab href="/holdings"><svg tabIcon></svg>Holdings</a>
    </nav>`;

  let frames: FrameRequestCallback[];
  let scrollY: number;
  let phone: boolean;
  let change: () => void;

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
      addEventListener: (_: string, listener: () => void) => {
        change = listener;
      },
      removeEventListener: vi.fn(),
    }));
  };

  const root = document.documentElement;

  beforeEach(() => {
    frames = [];
    scrollY = 0;
    phone = true;
    change = () => undefined;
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
  const roundShadow = (container: Element): HTMLElement => container.querySelector('[data-tab-bar-round-shadow]')!;

  const FOLDED_GLASS = '[translate:calc(62px-100%)_0]';
  const FOLDED_ROW = '[translate:calc(100%-62px)_0]';

  const expectMinimized = (container: Element): void => {
    expect(glass(container)).toHaveClass(FOLDED_GLASS);
    expect(full(container)).toHaveClass(FOLDED_ROW);
    expect(roundShadow(container)).toHaveClass('opacity-100');
    expect(root).toHaveAttribute('data-tab-bar-minimized');
  };

  const expectExpanded = (container: Element): void => {
    expect(glass(container)).not.toHaveClass(FOLDED_GLASS);
    expect(full(container)).not.toHaveClass(FOLDED_ROW);
    expect(roundShadow(container)).toHaveClass('opacity-0');
    expect(root).not.toHaveAttribute('data-tab-bar-minimized');
  };

  it('starts expanded: the row in place, the round button hidden', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    expectExpanded(container);
    expect(round(container)).toHaveClass('pointer-events-none');
  });

  it('minimizes when scrolling down past 48px, and slides the glass against the row', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(40, fixture);
    expectExpanded(container);

    await scrollTo(60, fixture);

    expectMinimized(container);
    expect(full(container)).toHaveClass('pointer-events-none');
    expect(round(container)).not.toHaveClass('pointer-events-none');
    expect(container.querySelector('[data-tab-bar-shadow]')).toHaveClass('opacity-0');
  });

  it('does not minimize at 48px or less', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(48, fixture);

    expectExpanded(container);
  });

  it('never folds without an active tab, so the round button never comes up empty', async () => {
    const { container, fixture } = await render(
      `<nav ui-tab-bar>
        <a ui-tab href="/"><svg tabIcon></svg>Portfolio</a>
        <a ui-tab href="/holdings"><svg tabIcon></svg>Holdings</a>
      </nav>`,
      { imports: [UiTabBar, UiTab] },
    );

    await scrollTo(200, fixture);

    expectExpanded(container);
  });

  it('unfolds when the active tab goes away while folded', async () => {
    const { container, fixture, rerender } = await render(
      `<nav ui-tab-bar>
        <a ui-tab href="#" [active]="current === 0">A</a>
        <a ui-tab href="#" [active]="current === 1">B</a>
      </nav>`,
      { imports: [UiTabBar, UiTab], componentProperties: { current: 0 } },
    );

    await scrollTo(200, fixture);
    expectMinimized(container);

    await rerender({ componentProperties: { current: 2 } });
    await fixture.whenStable();

    expectExpanded(container);
  });

  it('expands on a scroll up', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);
    expectMinimized(container);

    await scrollTo(190, fixture);

    expectExpanded(container);
  });

  it('expands at the top', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);
    expectMinimized(container);

    await scrollTo(0, fixture);

    expectExpanded(container);
  });

  it('expands on a tap of the round button, and minimizes again on the next scroll down', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);
    expectMinimized(container);

    await userEvent.click(round(container)!);

    expectExpanded(container);
    expect(round(container)).not.toHaveFocus();

    await scrollTo(260, fixture);

    expectMinimized(container);
  });

  it('expands when a tab receives focus', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);
    expectMinimized(container);

    screen.getByRole('link', { name: 'Holdings', hidden: true }).focus();
    await fixture.whenStable();

    expectExpanded(container);
  });

  it('keeps every link in the tab order while minimized', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);
    expectMinimized(container);

    for (const link of screen.getAllByRole('link', { hidden: true })) {
      expect(link).not.toHaveAttribute('tabindex', '-1');
      expect(link.closest('[inert]')).toBeNull();
      expect(link.closest('[aria-hidden="true"]')).toBeNull();
    }
    expect(full(container)).not.toHaveClass('hidden');
    expect(full(container)).not.toHaveClass('opacity-0');
  });

  it('does not minimize while a tab holds keyboard focus', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    screen.getByRole('link', { name: 'Holdings', hidden: true }).focus();
    await scrollTo(200, fixture);

    expectExpanded(container);
  });

  it('only lets the visible part take pointer events, so the host never swallows a tap', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    expect(container.querySelector('nav')).toHaveClass('pointer-events-none');
    expect(full(container)).toHaveClass('pointer-events-auto');
    expect(round(container)).toHaveClass('pointer-events-none');

    await scrollTo(200, fixture);

    expect(full(container)).toHaveClass('pointer-events-none');
    expect(full(container)).not.toHaveClass('pointer-events-auto');
    expect(round(container)).toHaveClass('pointer-events-auto');
  });

  it('expands when the viewport leaves phone width while minimized', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);
    expectMinimized(container);

    phone = false;
    change();
    await fixture.whenStable();

    expectExpanded(container);
  });

  it('expands when minimize is turned off while minimized', async () => {
    const { container, fixture, rerender } = await render(minimizeTemplate, {
      imports: [UiTabBar, UiTab],
      componentProperties: { minimize: true },
    });

    await scrollTo(200, fixture);
    expectMinimized(container);

    await rerender({ componentProperties: { minimize: false } });
    await fixture.whenStable();

    expectExpanded(container);
  });

  it('never minimizes on a wide viewport, and follows the viewport when it changes', async () => {
    phone = false;
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);
    expectExpanded(container);

    phone = true;
    change();
    await fixture.whenStable();

    expectMinimized(container);
  });

  it('never minimizes without matchMedia', async () => {
    vi.stubGlobal('matchMedia', undefined);
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);

    expectExpanded(container);
  });

  it('never minimizes when minimize is off', async () => {
    const { container, fixture } = await render(minimizeTemplate, {
      imports: [UiTabBar, UiTab],
      componentProperties: { minimize: false },
    });

    await scrollTo(200, fixture);

    expectExpanded(container);
  });

  it('removes the root attribute when destroyed', async () => {
    const { fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);
    expect(root).toHaveAttribute('data-tab-bar-minimized');

    fixture.destroy();

    expect(root).not.toHaveAttribute('data-tab-bar-minimized');
  });

  it('keeps the expanded height and sets no minimized custom property', async () => {
    const { fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);

    expect(root.style.getPropertyValue('--tab-bar-height')).toBe('calc(86px + env(safe-area-inset-bottom))');
    expect(root.style.getPropertyValue('--tab-bar-minimized')).toBe('');
  });

  it('makes the round button a pointer only target outside the tab order', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    const button = round(container);
    expect(button.localName).toBe('button');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-hidden', 'true');
    expect(button).toHaveAttribute('tabindex', '-1');
    expect(button).toHaveClass('cursor-pointer', 'touch-manipulation');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
