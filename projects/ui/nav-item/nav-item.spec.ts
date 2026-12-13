import { render, screen } from '@testing-library/angular';

import { UiNavItem } from './nav-item';

describe('UiNavItem', () => {
  it('renders the projected icon and label', async () => {
    await render('<a ui-nav-item href="/"><svg navIcon></svg>Portfolio</a>', { imports: [UiNavItem] });

    expect(screen.getByRole('link', { name: 'Portfolio' })).toBeInTheDocument();
  });

  it('carries the touch target and radius classes', async () => {
    await render('<a ui-nav-item href="/">Portfolio</a>', { imports: [UiNavItem] });

    expect(screen.getByRole('link', { name: 'Portfolio' })).toHaveClass('h-10', 'rounded-control');
  });

  it('marks the active destination current, on a glass fill with inner light', async () => {
    await render('<a ui-nav-item active href="/">Portfolio</a>', { imports: [UiNavItem] });

    const item = screen.getByRole('link', { name: 'Portfolio' });
    expect(item).toHaveAttribute('aria-current', 'page');
    expect(item).toHaveClass(
      'bg-[image:linear-gradient(var(--glass-fill),var(--glass-fill))]',
      'shadow-[inset_0_1px_0_var(--glass-light)]',
      'text-(--foreground)',
      'forced-colors:bg-none!',
    );
    expect(item).not.toHaveClass('shadow-[inset_0_0_0_1px_var(--control-border)]');
    expect(item).not.toHaveClass('glass-fill');
    expect(item.className).not.toContain('linear-gradient(var(--soft)');
    expect(item).not.toHaveClass('text-(--muted-foreground)');
  });

  it('is muted and carries no aria-current when inactive', async () => {
    await render('<a ui-nav-item href="/">Portfolio</a>', { imports: [UiNavItem] });

    const item = screen.getByRole('link', { name: 'Portfolio' });
    expect(item).not.toHaveAttribute('aria-current');
    expect(item).toHaveClass('text-(--muted-foreground)');
  });

  it('accepts active as a bare attribute', async () => {
    await render('<a ui-nav-item active href="/">Portfolio</a>', { imports: [UiNavItem] });

    expect(screen.getByRole('link', { name: 'Portfolio' })).toHaveAttribute('aria-current', 'page');
  });

  it('presses with a eased scale, fades only its hover fill, and switches the active state at once', async () => {
    await render('<a ui-nav-item active href="/">Portfolio</a><a ui-nav-item href="/">Holdings</a>', {
      imports: [UiNavItem],
    });

    for (const name of ['Portfolio', 'Holdings']) {
      expect(screen.getByRole('link', { name })).toHaveClass(
        'transition-[scale,background-color]',
        '[transition-duration:var(--duration-press),var(--duration-fast)]',
        'ease-out',
        'active:scale-(--press-scale)',
        'hover:bg-(--glow)',
      );
      expect(screen.getByRole('link', { name })).not.toHaveClass('transition-[scale,background-color,color]');
    }
  });

  it('keeps the inherited line height and fills on press when idle', async () => {
    await render('<a ui-nav-item href="/">Portfolio</a>', { imports: [UiNavItem] });

    expect(screen.getByRole('link', { name: 'Portfolio' })).toHaveClass('leading-normal', 'active:bg-(--soft)');
  });

  describe('icon slots', () => {
    it('projects each icon into its own slot and hides the active one while inactive', async () => {
      const { container } = await render(
        '<a ui-nav-item href="/"><svg navIcon id="o"></svg><svg navIconActive id="f"></svg>Portfolio</a>',
        { imports: [UiNavItem] },
      );

      expect(container.querySelector('[data-nav-icon] #o')).not.toBeNull();
      expect(container.querySelector('[data-nav-icon-active] #f')).not.toBeNull();
      expect(container.querySelector('[data-nav-icon-active]')).toHaveClass('hidden');
      expect(container.querySelector('[data-nav-icon]')).not.toHaveClass('hidden');
    });

    it('shows the active icon when active, hiding the plain one only when an active icon is projected', async () => {
      const { container } = await render(
        '<a ui-nav-item active href="/"><svg navIcon></svg><svg navIconActive></svg>Portfolio</a>',
        { imports: [UiNavItem] },
      );

      expect(container.querySelector('[data-nav-icon-active]')).not.toHaveClass('hidden');
      expect(container.querySelector('[data-nav-icon-active]')).toHaveClass('empty:hidden');
      expect(container.querySelector('[data-nav-icon]')).toHaveClass(
        'has-[+[data-nav-icon-active]:not(:empty)]:hidden',
      );
    });

    it('leaves the active slot empty without an active icon, so the plain icon stays', async () => {
      const { container } = await render('<a ui-nav-item active href="/"><svg navIcon></svg>Portfolio</a>', {
        imports: [UiNavItem],
      });

      expect(container.querySelector('[data-nav-icon-active]')).toBeEmptyDOMElement();
      expect(container.querySelector('[data-nav-icon] svg')).not.toBeNull();
    });
  });
});
