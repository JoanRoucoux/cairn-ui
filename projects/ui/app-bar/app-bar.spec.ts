import { render, screen } from '@testing-library/angular';

import { UiAppBar } from './app-bar';

type Entry = Pick<IntersectionObserverEntry, 'isIntersecting'>;

class FakeObserver {
  static instances: FakeObserver[] = [];

  readonly observe = vi.fn();
  readonly disconnect = vi.fn();

  constructor(
    readonly callback: (entries: Entry[]) => void,
    readonly options: IntersectionObserverInit,
  ) {
    FakeObserver.instances.push(this);
  }

  emit(isIntersecting: boolean): void {
    this.callback([{ isIntersecting }]);
  }
}

const TEMPLATE = `
  <h1 #title>Portfolio</h1>
  <header ui-app-bar [largeTitle]="title" compactTitle="Portfolio"><span>Alex</span></header>
`;

describe('UiAppBar', () => {
  let scrollY: number;
  let frames: FrameRequestCallback[];

  const scrollTo = (y: number): void => {
    scrollY = y;
    window.dispatchEvent(new Event('scroll'));
    frames.splice(0).forEach((frame) => frame(0));
  };

  const bar = (): HTMLElement => screen.getByRole('banner');
  const layer = (): HTMLElement => bar().querySelector('[data-app-bar-layer]')!;
  const compact = (): HTMLElement => bar().querySelector('[data-app-bar-title]')!;

  beforeEach(() => {
    scrollY = 0;
    frames = [];
    FakeObserver.instances = [];
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollY);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback));
    vi.stubGlobal('IntersectionObserver', FakeObserver);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('is sticky and sized for a phone then a desktop bar', async () => {
    await render(TEMPLATE, { imports: [UiAppBar] });

    expect(bar()).toHaveClass(
      'sticky',
      'top-0',
      'z-30',
      'h-[calc(44px+env(safe-area-inset-top))]',
      'pt-[env(safe-area-inset-top)]',
      'lg:h-[76px]',
      'lg:pt-0',
    );
  });

  it('projects its content in a row capped at the content width', async () => {
    await render(TEMPLATE, { imports: [UiAppBar] });

    const row = screen.getByText('Alex').parentElement!;

    expect(row).toHaveClass('mx-auto', 'h-full', 'max-w-(--content-max)');
  });

  it('paints no chrome until the page has scrolled', async () => {
    await render(TEMPLATE, { imports: [UiAppBar] });

    expect(bar()).not.toHaveAttribute('data-scrolled');
    expect(layer()).toHaveClass('hidden');
    expect(layer()).not.toHaveClass('block');
  });

  it('paints the chrome layer once the page has scrolled past 8px', async () => {
    const { fixture } = await render(TEMPLATE, { imports: [UiAppBar] });

    scrollTo(9);
    fixture.detectChanges();

    expect(bar()).toHaveAttribute('data-scrolled');
    expect(layer()).toHaveClass('block');
    expect(layer()).not.toHaveClass('hidden');

    scrollTo(0);
    fixture.detectChanges();

    expect(bar()).not.toHaveAttribute('data-scrolled');
    expect(layer()).toHaveClass('hidden');
  });

  it('draws the chrome as an inert glass layer with a scroll edge mask and no transition', async () => {
    await render(TEMPLATE, { imports: [UiAppBar] });

    expect(layer()).toHaveClass(
      'glass-regular',
      'border-0!',
      'shadow-none',
      'pointer-events-none',
      'absolute',
      'inset-x-0',
      'top-0',
      'bottom-[-18px]',
      '[mask-image:linear-gradient(#000_70%,transparent)]',
    );
    expect(layer()).toHaveAttribute('aria-hidden', 'true');
    expect(layer().className).not.toMatch(/transition|duration|animate/);
    expect(bar().className).not.toMatch(/transition|duration|animate/);
  });

  it('keeps the compact title off the accessibility tree and off desktops', async () => {
    await render(TEMPLATE, { imports: [UiAppBar] });

    expect(compact()).toHaveTextContent('Portfolio');
    expect(compact()).toHaveAttribute('aria-hidden', 'true');
    expect(compact()).toHaveClass('lg:hidden', 'text-body', 'font-semibold', 'motion-reduce:transition-none');
  });

  it('observes the large title with a margin of minus the bar height', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(44);
    await render(TEMPLATE, { imports: [UiAppBar] });

    const observer = FakeObserver.instances[0]!;

    expect(observer.options.rootMargin).toBe('-44px 0px 0px 0px');
    expect(observer.observe).toHaveBeenCalledWith(screen.getByRole('heading'));
  });

  it('shows the compact title once the large title leaves the view under the bar', async () => {
    const { fixture } = await render(TEMPLATE, { imports: [UiAppBar] });
    const observer = FakeObserver.instances[0]!;

    observer.emit(true);
    fixture.detectChanges();
    expect(compact()).toHaveClass('opacity-0');
    expect(compact()).not.toHaveClass('opacity-100');

    observer.emit(false);
    fixture.detectChanges();
    expect(compact()).toHaveClass('opacity-100', 'transition-opacity', 'duration-(--duration-fast)');
    expect(compact()).not.toHaveClass('opacity-0');
  });

  it('follows the scrolled flag when there is no large title', async () => {
    const { fixture } = await render('<header ui-app-bar compactTitle="Accounts"></header>', {
      imports: [UiAppBar],
    });

    expect(FakeObserver.instances).toHaveLength(0);
    expect(compact()).toHaveClass('opacity-0');

    scrollTo(20);
    fixture.detectChanges();

    expect(compact()).toHaveClass('opacity-100');
  });

  it('follows the scrolled flag where IntersectionObserver is missing', async () => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(globalThis, 'IntersectionObserver');
    const { fixture } = await render(TEMPLATE, { imports: [UiAppBar] });

    expect(compact()).toHaveClass('opacity-0');

    scrollTo(20);
    fixture.detectChanges();

    expect(compact()).toHaveClass('opacity-100');
  });

  it('disconnects and observes again when the large title changes', async () => {
    const { fixture } = await render(
      `<h1 #a>One</h1><h2 #b>Two</h2>
       <header ui-app-bar [largeTitle]="current === 'a' ? a : b" compactTitle="x"></header>`,
      { imports: [UiAppBar], componentProperties: { current: 'a' } },
    );
    const first = FakeObserver.instances[0]!;

    fixture.componentInstance.current = 'b';
    fixture.detectChanges();
    await fixture.whenStable();

    expect(first.disconnect).toHaveBeenCalled();
    expect(FakeObserver.instances).toHaveLength(2);
    expect(FakeObserver.instances[1]!.observe).toHaveBeenCalledWith(screen.getByRole('heading', { level: 2 }));
  });

  it('disconnects its observer when destroyed', async () => {
    const { fixture } = await render(TEMPLATE, { imports: [UiAppBar] });

    fixture.destroy();

    expect(FakeObserver.instances[0]!.disconnect).toHaveBeenCalled();
  });

  it('stops listening to the scroll when destroyed', async () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const { fixture } = await render(TEMPLATE, { imports: [UiAppBar] });

    fixture.destroy();

    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
  });
});
