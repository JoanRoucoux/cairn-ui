import { Component, ElementRef, afterNextRender, computed, effect, inject, input, signal } from '@angular/core';

import { injectScrollState } from '@joanroucoux/cairn-ui/scroll';

/**
 * Sticky top bar of a screen. Its chrome material (glass with a fading bottom edge, no divider)
 * appears once the page has scrolled, so glass only shows when content passes under it. On a phone
 * a compact centred title replaces the large page title once that title has scrolled under the
 * bar. The page keeps its real heading: the compact title is hidden from assistive technologies.
 *
 * @example
 * <h1 #title>Portfolio</h1>
 * <header ui-app-bar [largeTitle]="title" compactTitle="Portfolio">
 *   <button ui-icon-toggle>...</button>
 * </header>
 */
@Component({
  selector: 'header[ui-app-bar]',
  template: `
    <div aria-hidden="true" data-app-bar-layer [class]="layerClasses()"></div>
    <div class="relative mx-auto h-full max-w-(--content-max)"><ng-content /></div>
    <div aria-hidden="true" data-app-bar-title [class]="titleClasses()">{{ compactTitle() }}</div>
  `,
  host: {
    class:
      'sticky top-0 z-30 block h-[calc(44px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] lg:h-[76px] lg:pt-0',
    '[attr.data-scrolled]': 'scroll.scrolled() ? "" : null',
  },
})
export class UiAppBar {
  /** The page's large title. The compact title shows once it has scrolled under the bar. */
  readonly largeTitle = input<HTMLElement | null>(null);
  /** Text of the compact title shown on a phone. */
  readonly compactTitle = input('');

  protected readonly scroll = injectScrollState();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #rendered = signal(false);
  readonly #titleVisible = signal(true);

  protected readonly layerClasses = computed(
    () =>
      `${this.scroll.scrolled() ? 'block' : 'hidden'} pointer-events-none absolute inset-x-0 top-0 bottom-[-18px] glass-regular border-0! shadow-none [mask-image:linear-gradient(#000_70%,transparent)]`,
  );

  protected readonly titleClasses = computed(() => {
    const base =
      'pointer-events-none absolute inset-x-0 top-[env(safe-area-inset-top)] flex h-11 items-center justify-center text-body font-semibold transition-opacity duration-(--duration-fast) motion-reduce:transition-none lg:hidden';
    return `${base} ${this.#compactShown() ? 'opacity-100' : 'opacity-0'}`;
  });

  readonly #observing = signal(false);

  readonly #compactShown = computed(() => (this.#observing() ? !this.#titleVisible() : this.scroll.scrolled()));

  constructor() {
    afterNextRender(() => this.#rendered.set(true));

    effect((onCleanup) => {
      const title = this.largeTitle();

      if (!this.#rendered() || !title || typeof IntersectionObserver === 'undefined') {
        this.#observing.set(false);
        return;
      }

      this.#titleVisible.set(true);
      this.#observing.set(true);
      const observer = new IntersectionObserver(
        (entries) => this.#titleVisible.set(entries.some((entry) => entry.isIntersecting)),
        {
          rootMargin: '-' + this.#host.offsetHeight + 'px 0px 0px 0px',
        },
      );
      observer.observe(title);
      onCleanup(() => observer.disconnect());
    });
  }
}
