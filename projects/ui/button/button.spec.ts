import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { type ButtonSize, type ButtonVariant, UiButton } from './button';

describe('UiButton', () => {
  it('renders projected content on a native button', async () => {
    await render('<button ui-button>Save</button>', { imports: [UiButton] });

    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('is primary and sized to the touch target by default', async () => {
    await render('<button ui-button>Save</button>', { imports: [UiButton] });

    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('bg-(--primary)', 'min-h-(--row-min)');
  });

  it.each<[ButtonVariant, string]>([
    ['primary', 'bg-(--primary)'],
    ['outline', 'shadow-[inset_0_0_0_1px_var(--control-border)]'],
    ['ghost', 'bg-transparent'],
    ['destructive', 'bg-(--destructive)'],
    ['tonal', 'bg-(--muted)'],
    ['tonal', 'lg:bg-transparent'],
    ['tonal', 'lg:hover:bg-(--glow)'],
    ['quiet-glow', 'text-(--muted-foreground)'],
    ['quiet-glow', 'hover:bg-(--glow)'],
    ['quiet-glow', 'hover:text-(--foreground)'],
    ['quiet', 'text-(--muted-foreground)'],
    ['quiet', 'hover:bg-(--soft)'],
    ['quiet-destructive', 'hover:text-(--negative)'],
    ['quiet-destructive', 'hover:bg-(--glow)'],
    ['outline-destructive', 'text-(--negative)'],
    ['outline-destructive', 'shadow-[inset_0_0_0_1px_var(--control-border)]'],
  ])('applies the %s variant', async (variant, expectedClass) => {
    await render('<button ui-button [variant]="variant">Save</button>', {
      imports: [UiButton],
      componentProperties: { variant },
    });

    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass(expectedClass);
  });

  it.each<[ButtonSize, string]>([
    ['md', 'min-h-(--row-min)'],
    ['lg', 'h-11'],
    ['xl', 'h-[50px]'],
    ['icon', 'size-(--row-min)'],
    ['xxl', 'gap-2.5'],
    ['xxl', 'h-[52px]'],
    ['slim', 'h-11'],
    ['slim', 'lg:h-8'],
    ['slim', 'px-2.5'],
    ['compact', 'h-8'],
    ['compact', 'lg:h-7'],
    ['compact', 'lg:px-2'],
    ['compact', 'before:-inset-y-1.5'],
    ['xs', 'h-8'],
    ['xs', 'px-2.5'],
    ['sm', 'h-9'],
    ['sm', 'px-3'],
    ['icon-sm', 'size-11'],
    ['icon-sm', 'pointer-fine:size-9'],
    ['tall', 'h-12'],
    ['tall', 'lg:h-10'],
    ['block', 'h-[50px]'],
    ['block', 'lg:h-11'],
  ])('applies the %s size', async (size, expectedClass) => {
    await render('<button ui-button [size]="size" aria-label="Save">S</button>', {
      imports: [UiButton],
      componentProperties: { size },
    });

    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass(expectedClass);
  });

  it('scales on press and not otherwise', async () => {
    await render('<button ui-button>Save</button>', { imports: [UiButton] });

    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('active:scale-(--press-scale)');
  });

  it('splits the press transform from the hover fill durations and never fades its opacity', async () => {
    await render('<button ui-button>Save</button>', { imports: [UiButton] });

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveClass(
      'transition-[scale,background-color]',
      '[transition-duration:var(--duration-press),var(--duration-fast)]',
    );
    expect(button.className).not.toContain('opacity]');
  });

  it('announces a loading button as busy, dims it and swallows clicks', async () => {
    const clicked = vi.fn();
    await render('<button ui-button [loading]="true" (click)="clicked()">Sell</button>', {
      imports: [UiButton],
      componentProperties: { clicked },
    });
    const button = screen.getByRole('button', { name: /Sell/ });

    await userEvent.click(button);

    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveClass('opacity-70', 'aria-disabled:not-aria-busy:opacity-40');
    expect(clicked).not.toHaveBeenCalled();
  });

  it('treats the bare loading attribute as true, not as the empty string it actually holds', async () => {
    await render('<button ui-button loading>Sell</button>', { imports: [UiButton] });

    expect(screen.getByRole('button', { name: /Sell/ })).toHaveAttribute('aria-busy', 'true');
  });

  it('lets a click through when not loading', async () => {
    const clicked = vi.fn();
    await render('<button ui-button (click)="clicked()">Save</button>', {
      imports: [UiButton],
      componentProperties: { clicked },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it('keeps a native link a link', async () => {
    await render('<a ui-button variant="outline" href="/export" download>Export</a>', { imports: [UiButton] });

    expect(screen.getByRole('link', { name: 'Export' })).toBeInTheDocument();
  });

  it('draws every variant as a pill', async () => {
    await render('<button ui-button>Save</button>', { imports: [UiButton] });

    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('rounded-pill');
    expect(screen.getByRole('button', { name: 'Save' })).not.toHaveClass('rounded-control');
  });

  it('fills the outline variant with the glass fill, keeps its 3:1 boundary and never blurs', async () => {
    await render('<button ui-button variant="outline">Save</button>', { imports: [UiButton] });
    const button = screen.getByRole('button', { name: 'Save' });

    expect(button).toHaveClass(
      'glass-fill',
      'shadow-[inset_0_0_0_1px_var(--control-border)]',
      'hover:bg-[image:linear-gradient(var(--soft),var(--soft))]',
      'active:bg-[image:linear-gradient(var(--soft),var(--soft))]',
    );
    expect(button).not.toHaveClass('bg-(--card)', 'hover:bg-(--glow)', 'active:bg-(--soft)');
    expect(button.className).not.toContain('backdrop');
    expect(button.className).not.toContain('surface-card');
  });

  it.each<[ButtonVariant, string]>([
    ['primary', 'hover:bg-(--primary-to)'],
    ['ghost', 'active:bg-(--soft)'],
  ])('moves the %s variant to its own hover or press color', async (variant, expectedClass) => {
    await render('<button ui-button [variant]="variant">Save</button>', {
      imports: [UiButton],
      componentProperties: { variant },
    });

    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass(expectedClass);
  });

  it('tightens the start padding when an icon leads the label', async () => {
    await render('<button ui-button>Add</button>', { imports: [UiButton] });

    expect(screen.getByRole('button', { name: 'Add' })).toHaveClass('has-[>span>svg:first-child]:pl-3');
  });

  it('steps xxl down from 52 px to 44 px at 64rem, with body text', async () => {
    await render('<button ui-button size="xxl">Go</button>', { imports: [UiButton] });

    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass(
      'h-[52px]',
      'lg:h-11',
      'px-6',
      'lg:px-5',
      'lg:has-[>span>svg:first-child]:pl-4',
      'text-body',
    );
  });

  it('draws no pressed fill on the quiet-glow variant', async () => {
    await render('<button ui-button variant="quiet-glow" size="icon-sm" aria-label="Close">x</button>', {
      imports: [UiButton],
    });
    const button = screen.getByRole('button', { name: 'Close' });

    expect(button.className).not.toContain('active:bg-');
    expect(button).toHaveClass('focus-visible:-outline-offset-2');
  });

  it('keeps the quiet variants focus ring inside the button', async () => {
    await render('<button ui-button variant="quiet" size="icon-sm" aria-label="Edit">E</button>', {
      imports: [UiButton],
    });
    const button = screen.getByRole('button', { name: 'Edit' });

    expect(button).toHaveClass('focus-visible:-outline-offset-2', 'active:bg-(--soft)');
    expect(button).not.toHaveClass('focus-visible:outline-offset-2');
  });

  it('keeps the outer focus ring offset on the other variants', async () => {
    await render('<button ui-button>Go</button>', { imports: [UiButton] });

    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass('focus-visible:outline-offset-2');
  });

  describe('busy', () => {
    it('announces busy and swallows clicks without a spinner', async () => {
      const clicked = vi.fn();
      const { container } = await render('<button ui-button busy (click)="clicked()">Connexion</button>', {
        imports: [UiButton],
        componentProperties: { clicked },
      });
      const button = screen.getByRole('button', { name: 'Connexion' });

      await userEvent.click(button);

      expect(button).toHaveAttribute('aria-busy', 'true');
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveClass('opacity-70', 'pointer-events-none');
      expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
      expect(clicked).not.toHaveBeenCalled();
    });

    it('is off by default and when false', async () => {
      await render('<button ui-button [busy]="false">Go</button>', { imports: [UiButton] });
      const button = screen.getByRole('button', { name: 'Go' });

      expect(button).not.toHaveAttribute('aria-busy');
      expect(button).not.toHaveClass('opacity-70');
    });

    it('leaves loading its spinner', async () => {
      const { container } = await render('<button ui-button loading>Go</button>', { imports: [UiButton] });

      expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
    });

    it('turns the spinner on the cairn-spin token and overlays it, so reduced motion and width are unchanged', async () => {
      const { container } = await render('<button ui-button loading>Go</button>', { imports: [UiButton] });
      const spinner = container.querySelector('[aria-hidden="true"]');

      expect(spinner).toHaveClass('animate-cairn-spin', 'absolute', 'inset-0', 'm-auto');
      expect(spinner).not.toHaveClass('motion-safe:animate-spin');
    });

    it('hides the label under the spinner instead of removing it', async () => {
      await render('<button ui-button loading>Go</button>', { imports: [UiButton] });

      expect(screen.getByText('Go')).toHaveClass('text-transparent');
    });

    it('keeps the label visible and draws no spinner when idle', async () => {
      const { container } = await render('<button ui-button>Go</button>', { imports: [UiButton] });

      expect(screen.getByText('Go')).not.toHaveClass('text-transparent');
      expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    });
  });
});
