import { render, screen } from '@testing-library/angular';

import { UiTab, UiTabBar } from './tab-bar';

describe('UiTabBar', () => {
  const template = `
    <nav ui-tab-bar>
      <a ui-tab active href="/"><svg tabIcon></svg>Portfolio</a>
      <a ui-tab href="/holdings"><svg tabIcon></svg>Holdings</a>
    </nav>`;

  it('positions the nav host only, over a 62px regular glass pill that holds the tabs', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    const nav = screen.getByRole('navigation');
    expect(nav).toHaveClass(
      'fixed',
      'inset-x-[26px]',
      'bottom-[calc(24px+env(safe-area-inset-bottom))]',
      'z-40',
      'h-[62px]',
    );
    expect(nav.className).not.toMatch(/glass-|rounded-pill|\bp-/);

    const glass = container.querySelector('[data-tab-bar-glass]');
    const row = container.querySelector('[data-tab-bar-full]');
    expect(glass).toHaveClass('glass-regular', 'rounded-pill', 'absolute', 'inset-0');
    expect(row).toHaveClass('p-1', 'grid', 'grid-flow-col', 'auto-cols-fr', 'items-stretch', 'absolute', 'inset-0');
    expect(row).toContainElement(screen.getByRole('link', { name: 'Portfolio' }));
    expect(screen.getByRole('link', { name: 'Portfolio' })).toHaveClass('h-[52px]', 'self-center');
  });

  it('renders a full width scroll edge fade before the pill, with no mask, going opaque under the fallbacks', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    const fade = container.querySelector('[data-tab-bar-fade]');
    expect(fade).toHaveAttribute('aria-hidden', 'true');
    expect(fade).toHaveClass(
      'fixed',
      'inset-x-0',
      'bottom-0',
      'h-[150px]',
      'pointer-events-none',
      'bg-[linear-gradient(to_top,var(--ambient-base),transparent)]',
      '[@media(prefers-reduced-transparency:reduce)]:bg-[linear-gradient(to_top,var(--background),transparent)]',
      '[@media(prefers-contrast:more)]:bg-[linear-gradient(to_top,var(--background),transparent)]',
      'forced-colors:hidden',
    );
    expect(fade?.className).not.toContain('mask');
    expect(fade?.className).not.toContain('-z-10');
    expect(container.querySelector('nav')?.firstElementChild).toBe(fade);
    expect(fade?.nextElementSibling).toBe(container.querySelector('[data-tab-bar-shadow]'));
  });

  it('keeps the active tab free of any fill and keeps its forced colors indicator', async () => {
    await render(template, { imports: [UiTabBar, UiTab] });

    const active = screen.getByRole('link', { name: 'Portfolio' });
    expect(active).toHaveClass(
      'relative',
      'forced-colors:forced-color-adjust-none',
      'forced-colors:text-[color:Highlight]',
      'forced-colors:underline',
    );
    expect(active).not.toHaveClass('glass-fill');
    expect(active).not.toHaveClass('rounded-pill');
  });

  describe('thumb', () => {
    const tabs = (active: number | null): string =>
      `<nav ui-tab-bar>${[0, 1, 2, 3].map((i) => `<a ui-tab href="#" [active]="${active === i}">Tab ${i}</a>`).join('')}</nav>`;

    it.each([0, 1, 2, 3])('slides to index %i over four tabs', async (index) => {
      const { container } = await render(tabs(index), { imports: [UiTabBar, UiTab] });

      const thumb = container.querySelector('[data-tab-bar-thumb]') as HTMLElement;
      expect(thumb.style.transform).toBe(`translateX(${index * 100}%)`);
      expect(thumb.style.width).toBe('calc(25% - 2px)');
    });

    it('is absent when no tab is active', async () => {
      const { container } = await render(tabs(null), { imports: [UiTabBar, UiTab] });

      expect(container.querySelector('[data-tab-bar-thumb]')).toBeNull();
    });

    it('is a glass fill pill clipped by a second one, inside the pill that carries the glass', async () => {
      const { container } = await render(template, { imports: [UiTabBar, UiTab] });

      const thumb = container.querySelector('[data-tab-bar-thumb]') as HTMLElement;
      const glass = container.querySelector('[data-tab-bar-glass]') as HTMLElement;
      const cap = thumb.firstElementChild as HTMLElement;
      const fill = cap.firstElementChild as HTMLElement;
      expect(thumb).toHaveAttribute('aria-hidden', 'true');
      expect(thumb).toHaveClass(
        'absolute',
        'top-1',
        'bottom-1',
        'left-1',
        'transition-transform',
        'duration-(--duration-base)',
        'ease-move',
        'motion-reduce:transition-none',
      );
      expect(cap).toHaveClass('absolute', 'inset-0', 'overflow-clip', 'rounded-pill');
      expect(fill).toHaveClass('absolute', 'inset-0', 'glass-fill', 'rounded-pill', 'forced-colors:outline-1');
      expect(thumb.querySelector('.glass-regular')).toBeNull();
      expect(glass).toContainElement(thumb);
      expect(thumb.nextElementSibling).toBe(screen.getByRole('link', { name: 'Portfolio' }));
    });

    it('follows the active tab when it changes', async () => {
      const { container, rerender } = await render(
        `<nav ui-tab-bar><a ui-tab href="#" [active]="current === 0">A</a><a ui-tab href="#" [active]="current === 1">B</a></nav>`,
        { imports: [UiTabBar, UiTab], componentProperties: { current: 0 } },
      );

      await rerender({ componentProperties: { current: 1 } });

      expect((container.querySelector('[data-tab-bar-thumb]') as HTMLElement).style.transform).toBe('translateX(100%)');
    });
  });

  describe('icon slots', () => {
    it('projects each icon into its own slot', async () => {
      const { container } = await render(
        '<a ui-tab active href="#"><svg tabIcon id="o"></svg><svg tabIconActive id="f"></svg>Home</a>',
        { imports: [UiTab] },
      );

      expect(container.querySelector('[data-tab-icon] #o')).not.toBeNull();
      expect(container.querySelector('[data-tab-icon-active] #f')).not.toBeNull();
    });

    it('hides the active icon while inactive', async () => {
      const { container } = await render('<a ui-tab href="#"><svg tabIcon></svg><svg tabIconActive></svg>Home</a>', {
        imports: [UiTab],
      });

      expect(container.querySelector('[data-tab-icon-active]')).toHaveClass('hidden');
      expect(container.querySelector('[data-tab-icon]')).not.toHaveClass('hidden');
    });

    it('shows the active icon and hides the plain one only when an active icon is projected', async () => {
      const { container } = await render(
        '<a ui-tab active href="#"><svg tabIcon></svg><svg tabIconActive></svg>Home</a>',
        { imports: [UiTab] },
      );

      expect(container.querySelector('[data-tab-icon-active]')).not.toHaveClass('hidden');
      expect(container.querySelector('[data-tab-icon-active]')).toHaveClass('empty:hidden');
      expect(container.querySelector('[data-tab-icon]')).toHaveClass(
        'has-[+[data-tab-icon-active]:not(:empty)]:hidden',
      );
    });

    it('leaves the active slot empty without an active icon, so the plain icon stays', async () => {
      const { container } = await render('<a ui-tab active href="#"><svg tabIcon></svg>Home</a>', {
        imports: [UiTab],
      });

      expect(container.querySelector('[data-tab-icon-active]')).toBeEmptyDOMElement();
      expect(container.querySelector('[data-tab-icon] svg')).not.toBeNull();
    });
  });

  it('scales a tab on press at the press duration', async () => {
    await render(template, { imports: [UiTabBar, UiTab] });

    expect(screen.getByRole('link', { name: 'Holdings' })).toHaveClass(
      'transition-[scale,translate,opacity]',
      '[transition-duration:var(--duration-press),var(--duration-move),var(--duration-base)]',
      '[transition-timing-function:var(--ease-out),var(--ease-move),var(--ease-out)]',
      'active:scale-(--press-scale)',
    );
    expect(screen.getByRole('link', { name: 'Holdings' })).not.toHaveClass('transition-transform');
  });

  it('marks the active tab current, bold and on the foreground color', async () => {
    await render(template, { imports: [UiTabBar, UiTab] });

    const active = screen.getByRole('link', { name: 'Portfolio' });
    expect(active).toHaveAttribute('aria-current', 'page');
    expect(active).toHaveClass('font-semibold', 'text-(--foreground)');
    expect(active).not.toHaveClass('text-(--muted-foreground)');
  });

  it('keeps every label at weight 500, 600 once active, on a 3px gap and a 1 line height', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    const inactive = screen.getByRole('link', { name: 'Holdings' });
    expect(inactive).toHaveClass('gap-[3px]', 'font-medium');
    expect(container.querySelector('[data-tab-label]')).toHaveClass('leading-none');
  });

  it('is muted and carries no aria-current when inactive', async () => {
    await render(template, { imports: [UiTabBar, UiTab] });

    const inactive = screen.getByRole('link', { name: 'Holdings' });
    expect(inactive).not.toHaveAttribute('aria-current');
    expect(inactive).toHaveClass('text-(--muted-foreground)');
  });

  it('sets the caption size on the label and size-6 on the icon slot', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    const label = container.querySelector('[data-tab-label]');
    const iconSlot = container.querySelector('[data-tab-icon]');
    expect(label).toHaveClass('text-caption');
    expect(iconSlot).toHaveClass('size-6');
  });

  it('publishes its height on the root element while it is on the page', async () => {
    const { fixture } = await render(template, { imports: [UiTabBar, UiTab] });
    const root = document.documentElement;

    expect(root.style.getPropertyValue('--tab-bar-height')).toBe('calc(86px + env(safe-area-inset-bottom))');

    fixture.destroy();
    expect(root.style.getPropertyValue('--tab-bar-height')).toBe('');
  });

  it('accepts active as a bare attribute', async () => {
    await render(template, { imports: [UiTabBar, UiTab] });

    expect(screen.getByRole('link', { name: 'Portfolio' })).toHaveAttribute('aria-current', 'page');
  });
});
