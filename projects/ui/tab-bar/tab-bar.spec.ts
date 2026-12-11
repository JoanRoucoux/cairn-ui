import { render, screen } from '@testing-library/angular';

import { UiTab, UiTabBar } from './tab-bar';

describe('UiTabBar', () => {
  const template = `
    <nav ui-tab-bar>
      <a ui-tab active href="/"><svg tabIcon></svg>Portfolio</a>
      <a ui-tab href="/holdings"><svg tabIcon></svg>Holdings</a>
    </nav>`;

  it('floats as a 62px regular glass pill on 26px insets, 24px above the safe area', async () => {
    await render(template, { imports: [UiTabBar, UiTab] });

    const nav = screen.getByRole('navigation');
    expect(nav).toHaveClass(
      'fixed',
      'glass-regular',
      'rounded-pill',
      'inset-x-[26px]',
      'bottom-[calc(24px+env(safe-area-inset-bottom))]',
      'h-[62px]',
      'p-[5px]',
      'forced-colors:border',
    );
    expect(nav.className).not.toContain('bg-(--background)/90');
    expect(screen.getByRole('link', { name: 'Portfolio' })).toHaveClass('h-[52px]');
  });

  it('renders a scroll edge fade behind the pill that fades to the ambient base', async () => {
    const { container } = await render(template, { imports: [UiTabBar, UiTab] });

    const fade = container.querySelector('[data-tab-bar-fade]');
    expect(fade).toHaveAttribute('aria-hidden', 'true');
    expect(fade).toHaveClass(
      'absolute',
      '-z-10',
      'h-[150px]',
      'pointer-events-none',
      'bg-[linear-gradient(to_top,var(--ambient-base),transparent)]',
    );
    expect(container.querySelector('nav')?.firstElementChild).toBe(fade);
  });

  it('gives the active tab a glass fill pill and keeps its forced colors indicator', async () => {
    await render(template, { imports: [UiTabBar, UiTab] });

    const active = screen.getByRole('link', { name: 'Portfolio' });
    expect(active).toHaveClass('glass-fill', 'rounded-pill', 'forced-colors:text-[color:Highlight]');
    expect(screen.getByRole('link', { name: 'Holdings' })).not.toHaveClass('glass-fill');
  });

  it('scales a tab on press at the press duration', async () => {
    await render(template, { imports: [UiTabBar, UiTab] });

    expect(screen.getByRole('link', { name: 'Holdings' })).toHaveClass(
      'transition-transform',
      'duration-(--duration-press)',
      'ease-out',
      'active:scale-(--press-scale)',
    );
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
