import { signal } from '@angular/core';

import { type RenderResult, render, screen } from '@testing-library/angular';

import { UI_AMOUNT_MASKED, UiAmount } from './amount';

const nbsp = '\u00a0';
const group = new Intl.NumberFormat('fr-FR').format(1000).charAt(1);

describe('UiAmount', () => {
  it('renders the formatted value in tabular figures by default', async () => {
    await render('<ui-amount [value]="1204.37" currency="EUR" locale="fr-FR" />', { imports: [UiAmount] });

    const amount = screen.getByText(/1.204,37/);
    expect(amount.closest('ui-amount')).toHaveClass('tabular-nums');
  });

  it('keeps proportional figures for the dominant number', async () => {
    const { fixture } = await render('<ui-amount [value]="1" numeric="proportional" locale="fr-FR" />', {
      imports: [UiAmount],
    });

    expect(fixture.nativeElement.querySelector('ui-amount')).not.toHaveClass('tabular-nums');
  });

  it('accepts signed as a bare attribute', async () => {
    await render('<ui-amount signed [value]="3" locale="fr-FR" />', { imports: [UiAmount] });

    expect(screen.getByText('+3,00')).toBeInTheDocument();
  });

  it('shows a missing value as a subtle em dash', async () => {
    await render('<ui-amount [value]="null" currency="EUR" locale="fr-FR" />', { imports: [UiAmount] });

    expect(screen.getByText('—').closest('ui-amount')).toHaveClass('text-(--subtle-foreground)');
  });

  it('masks when the token says so, and hides on request', async () => {
    const { fixture } = await render(
      `<ui-amount data-testid="dots" [value]="10" currency="EUR" locale="fr-FR" />
       <ui-amount data-testid="gone" whenMasked="hide" [value]="10" currency="EUR" locale="fr-FR" />`,
      { imports: [UiAmount], providers: [{ provide: UI_AMOUNT_MASKED, useValue: signal(true) }] },
    );

    expect(screen.getByTestId('dots')).toHaveTextContent('••••');
    expect(screen.getByTestId('gone')).toHaveAttribute('hidden');
    expect(fixture.nativeElement.textContent).not.toContain('10,00');
  });
});

describe('UiAmount subdued fraction', () => {
  const subdue = 'text-(--muted-foreground)';

  async function renderSubdued(attrs: string, masked = false): Promise<RenderResult<UiAmount>> {
    return render(`<ui-amount fraction="subdued" ${attrs} />`, {
      imports: [UiAmount],
      providers: [{ provide: UI_AMOUNT_MASKED, useValue: signal(masked) }],
    });
  }

  function split(container: Element): { visual: Element | null; subdued: Element | null | undefined } {
    const visual = container.querySelector('[aria-hidden="true"]');
    return { visual, subdued: visual?.querySelector(`.${CSS.escape(subdue)}`) };
  }

  it('subdues the decimal, the cents and the currency in fr-FR', async () => {
    const { container } = await renderSubdued('[value]="100885.14" currency="EUR" locale="fr-FR"');
    const { visual, subdued } = split(container);

    expect(subdued?.textContent).toBe(`,14${nbsp}€`);
    expect(visual?.textContent).toBe(`100${group}885,14${nbsp}€`);
    expect(visual?.firstChild?.textContent).toBe(`100${group}885`);
  });

  it('keeps a leading currency in the integer part in en-US', async () => {
    const { container } = await renderSubdued('[value]="100885.14" currency="USD" locale="en-US"');
    const { visual, subdued } = split(container);

    expect(subdued?.textContent).toBe('.14');
    expect(visual?.firstChild?.textContent).toBe('$100,885');
  });

  it('keeps the sign in the integer part', async () => {
    const { container } = await render(
      `<ui-amount fraction="subdued" [value]="-12.5" currency="EUR" locale="fr-FR" />
       <ui-amount fraction="subdued" signed [value]="12.5" currency="EUR" locale="fr-FR" />`,
      { imports: [UiAmount] },
    );
    const heads = [...container.querySelectorAll('[aria-hidden="true"]')].map((el) => el.firstChild?.textContent);

    expect(heads).toEqual(['−12', '+12']);
  });

  it('subdues only the space and the currency without fraction digits in fr-FR', async () => {
    const { container } = await renderSubdued('[value]="1204" currency="EUR" locale="fr-FR" [fractionDigits]="0"');

    expect(split(container).subdued?.textContent).toBe(`${nbsp}€`);
  });

  it.each([
    ['en-US with zero fraction digits', '[value]="1204" currency="USD" locale="en-US" [fractionDigits]="0"'],
    ['a plain number with zero fraction digits', '[value]="1204" locale="fr-FR" [fractionDigits]="0"'],
    ['a missing value', '[value]="null" currency="EUR" locale="fr-FR"'],
  ])('renders %s like inline', async (_name, attrs) => {
    const { container } = await renderSubdued(attrs);

    expect(container.querySelector(`.${CSS.escape(subdue)}`)).toBeNull();
  });

  it('renders a masked value like inline', async () => {
    const { container } = await renderSubdued('[value]="10" currency="EUR" locale="fr-FR"', true);

    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe(`••••${nbsp}€`);
    expect(container.querySelector(`.${CSS.escape(subdue)}`)).toBeNull();
    expect(screen.getByText('Hidden amount')).toBeInTheDocument();
  });

  it('exposes the whole amount exactly once to assistive technology', async () => {
    const { container } = await renderSubdued('[value]="100885.14" currency="EUR" locale="fr-FR"');
    const full = `100${group}885,14${nbsp}€`;
    const hidden = container.querySelector('[aria-hidden="true"]');
    const spoken = container.querySelector('.sr-only');

    expect(spoken?.textContent).toBe(full);
    expect(hidden?.textContent).toBe(full);
    expect(spoken?.contains(hidden ?? null)).toBe(false);
    expect(container.textContent).toBe(`${full}${full}`);
  });

  it('defaults to inline', async () => {
    const { container } = await render('<ui-amount [value]="100885.14" currency="EUR" locale="fr-FR" />', {
      imports: [UiAmount],
    });

    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
  });
});
