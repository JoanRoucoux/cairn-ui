import { render, screen } from '@testing-library/angular';

import { UiActionBar } from './action-bar';

describe('UiActionBar', () => {
  const template = `<ui-action-bar><button type="button">Sell</button><button type="button">Buy</button></ui-action-bar>`;

  it('renders its actions', async () => {
    await render(template, { imports: [UiActionBar] });

    expect(screen.getByRole('button', { name: 'Sell' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buy' })).toBeInTheDocument();
  });

  it('floats 8px above the tab bar pill, on the same 26px insets', async () => {
    const { container } = await render(template, { imports: [UiActionBar] });

    expect(container.querySelector('ui-action-bar')).toHaveClass(
      'fixed',
      'bottom-[calc(var(--tab-bar-height,calc(86px+env(safe-area-inset-bottom)))+8px)]',
      'inset-x-[26px]',
    );
  });

  it('shares the width equally between its actions', async () => {
    const { container } = await render(template, { imports: [UiActionBar] });

    expect(container.querySelector('ui-action-bar')).toHaveClass('grid', 'grid-flow-col', 'auto-cols-fr', 'gap-2');
  });

  it('is a regular glass pill with 8px of padding', async () => {
    const { container } = await render(template, { imports: [UiActionBar] });

    const bar = container.querySelector('ui-action-bar');
    expect(bar).toHaveClass('glass-regular', 'rounded-pill', 'p-2', 'forced-colors:border');
    expect(bar).not.toHaveClass('bg-(--background)');
  });

  it('publishes its height on the root for the toaster, and removes it when it leaves', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(73);
    const { fixture } = await render(template, { imports: [UiActionBar] });

    expect(document.documentElement.style.getPropertyValue('--action-bar-height')).toBe('81px');

    fixture.destroy();

    expect(document.documentElement.style.getPropertyValue('--action-bar-height')).toBe('');
    vi.restoreAllMocks();
  });

  it('follows its height as it changes', async () => {
    const original = globalThis.ResizeObserver;
    let resized: () => void = () => undefined;
    const disconnect = vi.fn();
    globalThis.ResizeObserver = class {
      constructor(callback: () => void) {
        resized = callback;
      }

      observe = vi.fn();
      disconnect = disconnect;
      unobserve = vi.fn();
    } as unknown as typeof ResizeObserver;
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(73);
    const { fixture } = await render(template, { imports: [UiActionBar] });

    height.mockReturnValue(0);
    resized();

    expect(document.documentElement.style.getPropertyValue('--action-bar-height')).toBe('0px');

    fixture.destroy();

    expect(disconnect).toHaveBeenCalled();
    globalThis.ResizeObserver = original;
    vi.restoreAllMocks();
  });

  it('is hidden from 64rem', async () => {
    const { container } = await render(template, { imports: [UiActionBar] });

    expect(container.querySelector('ui-action-bar')).toHaveClass('lg:hidden');
  });
});
