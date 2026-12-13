import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { UiTab, UiTabBar } from './tab-bar';

const template = `
  <nav ui-tab-bar>
    <a ui-tab active href="/"><svg tabIcon></svg>Portfolio</a>
    <a ui-tab href="/holdings"><svg tabIcon></svg>Holdings</a>
  </nav>`;

describe('UiTabBar minimize', () => {
  const iconTemplate = `
    <nav ui-tab-bar [minimize]="minimize">
      <a ui-tab active href="/"><svg tabIcon id="outline"></svg><svg tabIconActive id="filled"></svg>Portfolio</a>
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

  const full = (container: Element): Element => container.querySelector('[data-tab-bar-full]')!;
  const round = (container: Element): Element => container.querySelector('[data-tab-bar-round]')!;

  it('starts expanded: the pill shown, the round button hidden', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    expect(full(container)).toHaveClass('opacity-100', 'scale-100');
    expect(round(container)).toHaveClass('opacity-0', 'scale-80', 'pointer-events-none');
    expect(root).not.toHaveAttribute('data-tab-bar-minimized');
  });

  it('minimizes when scrolling down past 48px, and swaps the layers', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(40, fixture);
    expect(full(container)).toHaveClass('opacity-100');

    await scrollTo(60, fixture);

    expect(full(container)).toHaveClass('opacity-0', 'scale-90', 'pointer-events-none', 'origin-left');
    expect(round(container)).toHaveClass('opacity-100', 'scale-100');
    expect(round(container)).not.toHaveClass('pointer-events-none');
    expect(root).toHaveAttribute('data-tab-bar-minimized');
  });

  it('does not minimize at 48px or less', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(48, fixture);

    expect(full(container)).toHaveClass('opacity-100');
  });

  const expectMinimized = (container: Element): void => {
    expect(full(container)).toHaveClass('opacity-0');
    expect(root).toHaveAttribute('data-tab-bar-minimized');
  };

  const expectExpanded = (container: Element): void => {
    expect(full(container)).toHaveClass('opacity-100');
    expect(round(container)).toHaveClass('opacity-0');
    expect(root).not.toHaveAttribute('data-tab-bar-minimized');
  };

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

    await userEvent.click(container.querySelector('[data-tab-bar-round-button]')!);

    expectExpanded(container);
    expect(container.querySelector('[data-tab-bar-round-button]')).not.toHaveFocus();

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
  });

  it('does not minimize while a tab holds keyboard focus', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    screen.getByRole('link', { name: 'Holdings', hidden: true }).focus();
    await scrollTo(200, fixture);

    expectExpanded(container);
  });

  it('only lets the visible layer take pointer events, so the host never swallows a tap', async () => {
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    expect(container.querySelector('nav')).toHaveClass('pointer-events-none');
    expect(full(container)).toHaveClass('pointer-events-auto');
    expect(round(container)).toHaveClass('pointer-events-none');

    await scrollTo(200, fixture);

    expect(full(container)).toHaveClass('pointer-events-none');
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
    const { container, fixture, rerender } = await render(iconTemplate, {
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
    expect(full(container)).toHaveClass('opacity-100');

    phone = true;
    change();
    await fixture.whenStable();

    expect(full(container)).toHaveClass('opacity-0');
  });

  it('never minimizes without matchMedia', async () => {
    vi.stubGlobal('matchMedia', undefined);
    const { container, fixture } = await render(template, { imports: [UiTabBar, UiTab] });

    await scrollTo(200, fixture);

    expect(full(container)).toHaveClass('opacity-100');
  });

  it('never minimizes when minimize is off', async () => {
    const { container, fixture } = await render(iconTemplate, {
      imports: [UiTabBar, UiTab],
      componentProperties: { minimize: false },
    });

    await scrollTo(200, fixture);

    expect(full(container)).toHaveClass('opacity-100');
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

  it('animates only the two wrappers, never an element carrying glass, and only the opacity under reduced motion', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    for (const wrapper of [full(container), round(container)]) {
      expect(wrapper).toHaveClass(
        'transition-[opacity,scale]',
        'duration-(--duration-base)',
        'ease-(--ease-out)',
        'motion-reduce:transition-[opacity]',
      );
      expect(wrapper.className).not.toContain('glass-');
      expect(wrapper.className).not.toContain('backdrop');
    }
    for (const glass of container.querySelectorAll('.glass-regular')) {
      expect(glass.className).not.toContain('transition');
    }
    expect(container.querySelectorAll('.glass-regular')).toHaveLength(2);
    expect(round(container)).toContainElement(container.querySelector('[data-tab-bar-round-panel]'));
  });

  it('makes the round button a pointer only target outside the tab order', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    const button = container.querySelector('[data-tab-bar-round-button]');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-hidden', 'true');
    expect(button).toHaveAttribute('tabindex', '-1');
    expect(button).toHaveClass('cursor-pointer');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows a copy of the filled icon of the active tab in the round button', async () => {
    const { container } = await render(iconTemplate, {
      imports: [UiTabBar, UiTab],
      componentProperties: { minimize: true },
    });

    const icon = container.querySelector('[data-tab-bar-round-icon]')!;
    expect(icon.querySelector('#filled')).not.toBeNull();
    expect(icon.querySelector('#outline')).toBeNull();
    expect(container.querySelector('[data-tab-icon-active] #filled')).not.toBeNull();
  });

  it('falls back to the plain icon, follows the active tab, and stays empty without one', async () => {
    const { container, rerender, fixture } = await render(
      `<nav ui-tab-bar>
        <a ui-tab href="#" [active]="current === 0"><svg tabIcon id="a"></svg>A</a>
        <a ui-tab href="#" [active]="current === 1"><svg tabIcon id="b"></svg>B</a>
      </nav>`,
      { imports: [UiTabBar, UiTab], componentProperties: { current: 0 } },
    );
    const icon = container.querySelector('[data-tab-bar-round-icon]')!;

    expect(icon.querySelector('#a')).not.toBeNull();

    await rerender({ componentProperties: { current: 1 } });
    await fixture.whenStable();
    expect(icon.querySelector('#b')).not.toBeNull();
    expect(icon.querySelector('#a')).toBeNull();

    await rerender({ componentProperties: { current: 2 } });
    await fixture.whenStable();
    expect(icon).toBeEmptyDOMElement();
  });
});
