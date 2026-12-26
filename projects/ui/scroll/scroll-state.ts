import { DestroyRef, type Signal, computed, inject, signal } from '@angular/core';

const SCROLLED_AFTER = 8;
const DIRECTION_THRESHOLD = 4;

/** Vertical scroll direction of the page, or `null` until it has moved by more than 4px. */
export type ScrollDirection = 'up' | 'down' | null;

/** Reactive state of the page scroll position, as returned by `injectScrollState`. */
export type ScrollState = {
  /** Current `window.scrollY`, read at most once per animation frame and kept within the page while it bounces past an end. */
  readonly y: Signal<number>;
  /** True once the page has scrolled by more than 8px. */
  readonly scrolled: Signal<boolean>;
  /** Direction of the last move of more than 4px in the opposite sense of the previous one. */
  readonly direction: Signal<ScrollDirection>;
  /** True while the page is at its very top. */
  readonly atTop: Signal<boolean>;
};

/**
 * Reactive scroll state of the page: position, scrolled flag and direction. One passive listener
 * reads `window.scrollY` once per animation frame and is removed with the injection context. With
 * no `window` the values stay at their defaults. Call it in an injection context.
 *
 * @example
 * protected readonly scroll = injectScrollState();
 * protected readonly minimized = computed(() => this.scroll.direction() === 'down' && this.scroll.y() > 48);
 */
export function injectScrollState(): ScrollState {
  const y = signal(0);
  const direction = signal<ScrollDirection>(null);
  const state: ScrollState = {
    y: y.asReadonly(),
    scrolled: computed(() => y() > SCROLLED_AFTER),
    direction: direction.asReadonly(),
    atTop: computed(() => y() <= 0),
  };

  if (typeof window === 'undefined') {
    return state;
  }

  const root = document.documentElement;
  const position = (): number => {
    const end = root.scrollHeight - window.innerHeight;

    return Math.max(0, end > 0 ? Math.min(window.scrollY, end) : window.scrollY);
  };

  let anchor = position();
  let frame = false;
  let destroyed = false;
  y.set(anchor);

  const read = (): void => {
    frame = false;
    if (destroyed) {
      return;
    }

    const next = position();
    y.set(next);

    if (next > anchor) {
      if (direction() === 'down') {
        anchor = next;
      } else if (next - anchor > DIRECTION_THRESHOLD) {
        direction.set('down');
        anchor = next;
      }
    } else if (next < anchor) {
      if (direction() === 'up') {
        anchor = next;
      } else if (anchor - next > DIRECTION_THRESHOLD) {
        direction.set('up');
        anchor = next;
      }
    }
  };

  const onScroll = (): void => {
    if (!frame) {
      frame = true;
      requestAnimationFrame(read);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  inject(DestroyRef).onDestroy(() => {
    destroyed = true;
    window.removeEventListener('scroll', onScroll);
  });

  return state;
}
