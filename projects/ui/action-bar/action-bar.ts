import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';

const HEIGHT_PROPERTY = '--action-bar-height';

const GAP = 8;

/**
 * Bar of actions fixed above the tab bar on a phone, hidden from `64rem`, where the same actions
 * live in the page itself. Its children share the width equally. While it is on the page it
 * publishes the space it takes above the tab bar (its height plus the 8px gap) as `--action-bar-height` on the root element, which `ui-toaster` clears. Below `64rem`, `theme.css` adds it to the root's `scroll-padding-bottom`, which assumes the app renders `ui-tab-bar` too.
 *
 * @example
 * <ui-action-bar>
 *   <button ui-button variant="outline" size="tall">Sell</button>
 *   <button ui-button size="tall">Buy</button>
 * </ui-action-bar>
 */
@Component({
  selector: 'ui-action-bar',
  template: '<ng-content />',
  host: {
    class:
      'fixed inset-x-[26px] bottom-[calc(var(--tab-bar-height,calc(86px+env(safe-area-inset-bottom)))+8px)] z-40 grid grid-flow-col auto-cols-fr gap-2 glass-regular rounded-pill p-2 forced-colors:border lg:hidden',
  },
})
export class UiActionBar {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const root = inject(DOCUMENT).documentElement;
    const destroyRef = inject(DestroyRef);
    const publish = (): void =>
      root.style.setProperty(HEIGHT_PROPERTY, `${host.offsetHeight > 0 ? host.offsetHeight + GAP : 0}px`);

    afterNextRender(() => {
      publish();

      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(publish);
        observer.observe(host);
        destroyRef.onDestroy(() => observer.disconnect());
      }
    });

    destroyRef.onDestroy(() => root.style.removeProperty(HEIGHT_PROPERTY));
  }
}
