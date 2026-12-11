import { render, screen } from '@testing-library/angular';

import { UiDrawer } from './drawer';
import { DRAWER_STYLES } from './internal/drawer-styles';

const rule = (selector: string, from = 0): string => {
  const start = DRAWER_STYLES.indexOf(`${selector} {`, from);

  return start === -1 ? '' : DRAWER_STYLES.slice(start, DRAWER_STYLES.indexOf('}', start));
};

describe('UiDrawer', () => {
  it('stays closed until its owner opens it', async () => {
    await render(`<ui-drawer heading="Northwind World"><p>Body</p></ui-drawer>`, { imports: [UiDrawer] });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens as a modal named by its heading and described by its description', async () => {
    await render(
      `<ui-drawer heading="Northwind World" description="ETF · Contoso CTO" closeLabel="Close the detail" open>
         <p>Body</p>
       </ui-drawer>`,
      { imports: [UiDrawer] },
    );

    const drawer = screen.getByRole('dialog', { name: 'Northwind World' });

    expect(drawer).toHaveAttribute('open');
    expect(drawer).toHaveAccessibleDescription('ETF · Contoso CTO');
    expect(screen.getByRole('heading', { level: 2, name: 'Northwind World' })).toHaveClass(
      'text-title',
      'font-semibold',
    );
    expect(screen.getByText('ETF · Contoso CTO')).toHaveClass('text-label', 'text-(--muted-foreground)');
    expect(screen.getByText('Body')).toBeInTheDocument();
    expect(drawer).not.toHaveAttribute('aria-label');
    expect(drawer).not.toHaveAttribute('aria-busy');
  });

  it('never draws the browser outline on its own element', async () => {
    await render(`<ui-drawer heading="Northwind World" open><p>Body</p></ui-drawer>`, { imports: [UiDrawer] });

    expect(screen.getByRole('dialog')).toHaveClass('outline-none');
  });

  it('draws the thick glass on an inner panel, not on the animated dialog', async () => {
    await render(`<ui-drawer heading="Northwind World" open><p>Body</p></ui-drawer>`, { imports: [UiDrawer] });

    const drawer = screen.getByRole('dialog');
    const panel = drawer.querySelector('[data-drawer-panel]') as HTMLElement;

    expect(panel.parentElement).toBe(drawer);
    expect(panel).toHaveClass('glass-thick');
    expect(drawer).not.toHaveClass('glass-thick');
    expect(drawer.className).not.toContain('bg-(--card)');
  });

  it('draws the 36px cross beside the title only when closeLabel is set', async () => {
    const { rerender } = await render(
      `<ui-drawer heading="Northwind World" [closeLabel]="closeLabel" open><p>Body</p></ui-drawer>`,
      { imports: [UiDrawer], componentProperties: { closeLabel: 'Close the detail' } },
    );
    const cross = screen.getByRole('button', { name: 'Close the detail' });

    expect(cross).toHaveClass('size-9', '-mt-1', '-mr-2', 'rounded-control', 'active:scale-(--press-scale)');
    expect(cross).toBeEnabled();

    await rerender({ componentProperties: { closeLabel: undefined } });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders no header without a heading, and takes its name from label', async () => {
    await render(
      `<ui-drawer label="Holding detail" closeLabel="Close the detail" open>
         <h2>Northwind World</h2>
       </ui-drawer>`,
      { imports: [UiDrawer] },
    );

    const drawer = screen.getByRole('dialog', { name: 'Holding detail' });

    expect(drawer).not.toHaveAttribute('aria-labelledby');
    expect(drawer).not.toHaveAttribute('aria-describedby');
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('takes its name from label over the heading when both are set, and keeps the heading visible', async () => {
    await render(
      `<ui-drawer heading="Northwind World" description="ETF · Contoso CTO" label="Holding detail" open>
         <p>Body</p>
       </ui-drawer>`,
      { imports: [UiDrawer] },
    );

    const drawer = screen.getByRole('dialog', { name: 'Holding detail' });

    expect(drawer).not.toHaveAttribute('aria-labelledby');
    expect(drawer).toHaveAccessibleDescription('ETF · Contoso CTO');
    expect(screen.getByRole('heading', { level: 2, name: 'Northwind World' })).toBeVisible();
  });

  it('refuses to render without a heading or a label, which would leave it without a name', async () => {
    await expect(render(`<ui-drawer open><p>Body</p></ui-drawer>`, { imports: [UiDrawer] })).rejects.toThrow(
      'ui-drawer needs a heading or a label',
    );
  });

  it('gives each drawer its own heading id', async () => {
    await render(`<ui-drawer heading="Northwind World" open /><ui-drawer heading="Woodgrove Energy" open />`, {
      imports: [UiDrawer],
    });

    const [first, second] = screen.getAllByRole('dialog');

    expect(first?.getAttribute('aria-labelledby')).not.toBe(second?.getAttribute('aria-labelledby'));
  });

  it('sits on the right edge, full height, 440px wide by default, and scrolls on its own', async () => {
    await render(`<ui-drawer heading="Northwind World" open><p>Body</p></ui-drawer>`, { imports: [UiDrawer] });

    const drawer = screen.getByRole('dialog');

    expect(drawer.style.getPropertyValue('--drawer-width')).toBe('440px');
    expect(drawer).toHaveClass(
      'fixed',
      'inset-y-0',
      'right-0',
      'left-auto',
      'm-0',
      'h-dvh',
      'max-h-none',
      'w-(--drawer-width)',
      'max-w-full',
      'backdrop:bg-black/[0.36]',
    );
    expect(drawer.querySelector('[data-drawer-panel]')).toHaveClass(
      'overflow-y-auto',
      'overscroll-contain',
      'p-6',
      'gap-6',
      'h-full',
    );
  });

  it('takes any CSS length as width', async () => {
    await render(`<ui-drawer heading="Northwind World" width="30rem" open />`, { imports: [UiDrawer] });

    expect(screen.getByRole('dialog').style.getPropertyValue('--drawer-width')).toBe('30rem');
  });

  it('marks itself busy and disables the cross', async () => {
    await render(`<ui-drawer heading="Northwind World" closeLabel="Close the detail" open busy />`, {
      imports: [UiDrawer],
    });

    expect(screen.getByRole('dialog')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Close the detail' })).toBeDisabled();
  });

  describe('motion', () => {
    it('slides in 24px from the right with opacity, in --duration-base on --ease-out', () => {
      expect(rule('dialog')).toContain('opacity var(--duration-base) var(--ease-out)');
      expect(rule('dialog')).toContain('transform var(--duration-base) var(--ease-out)');
      expect(rule('dialog')).toContain('overlay var(--duration-base) allow-discrete');
      expect(rule('dialog')).toContain('display var(--duration-base) allow-discrete');
      expect(rule('  dialog[open]')).toContain('transform: translateX(24px)');
      expect(rule('  dialog[open]')).toContain('opacity: 0');
    });

    it('leaves the reverse way in --duration-exit', () => {
      expect(rule('dialog:not([open])')).toContain('transform: translateX(24px)');
      expect(rule('dialog:not([open])')).toContain('opacity: 0');
      expect(rule('dialog:not([open])')).toContain('transition-duration: var(--duration-exit)');
    });

    it('fades the veil in and out with the panel', () => {
      expect(rule('dialog::backdrop')).toContain('opacity var(--duration-base) var(--ease-out)');
      expect(rule('dialog:not([open])::backdrop')).toContain('transition-duration: var(--duration-exit)');
      expect(rule('  dialog[open]::backdrop')).toContain('opacity: 0');
    });

    it('only fades under reduced motion', () => {
      const reduced = DRAWER_STYLES.indexOf('prefers-reduced-motion: reduce');

      expect(reduced).toBeGreaterThan(-1);
      expect(rule('  dialog:not([open])', reduced)).toContain('transform: none');
      expect(rule('    dialog[open]', reduced)).toContain('transform: none');
    });

    it('animates nothing but transform and opacity', () => {
      const animated = [...DRAWER_STYLES.matchAll(/^\s+(\w[\w-]*) var\(--duration-base\)/gm)].map((match) => match[1]);

      expect(new Set(animated)).toEqual(new Set(['opacity', 'transform', 'overlay', 'display']));
    });
  });
});
