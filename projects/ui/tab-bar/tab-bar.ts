import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, booleanAttribute, computed, inject, input } from '@angular/core';

const HEIGHT_PROPERTY = '--tab-bar-height';

const HEIGHT = 'calc(86px + env(safe-area-inset-bottom))';

const TAB_CLASSES =
  'flex h-[52px] flex-col items-center justify-center gap-[3px] touch-manipulation select-none transition-transform duration-(--duration-press) ease-out active:scale-(--press-scale) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ring)';

const FADE_CLASSES =
  'pointer-events-none fixed inset-x-0 bottom-0 h-[150px] bg-[linear-gradient(to_top,var(--ambient-base),transparent)] [@media(prefers-reduced-transparency:reduce)]:bg-[linear-gradient(to_top,var(--background),transparent)] [@media(prefers-contrast:more)]:bg-[linear-gradient(to_top,var(--background),transparent)] forced-colors:hidden';

const PILL_CLASSES =
  'relative glass-regular rounded-pill p-1 grid grid-flow-col auto-cols-fr items-stretch h-full forced-colors:border';

const INACTIVE_TAB_CLASSES = 'font-medium text-(--muted-foreground)';

const ACTIVE_TAB_CLASSES =
  'glass-fill rounded-pill font-semibold text-(--foreground) forced-colors:forced-color-adjust-none forced-colors:bg-transparent! forced-colors:text-[color:Highlight] forced-colors:underline forced-colors:decoration-2 forced-colors:underline-offset-4';

/**
 * Bottom navigation bar for phones, a 62px glass pill floating 24px above the safe area on 26px side insets, over a full width scroll edge fade that goes to the ambient ground. While it is on the page it publishes its height as
 * `--tab-bar-height` on the root element, which `ui-action-bar` and `ui-toaster` sit above: use it
 * for anything else that must clear the bar. Name the `nav` with an `aria-label`. `theme.css` turns the height into the root's `scroll-padding-bottom` below `64rem`.
 *
 * @example
 * <nav ui-tab-bar>
 *   <a ui-tab [active]="url === '/'" routerLink="/"><lucide-icon tabIcon name="house" />Portfolio</a>
 * </nav>
 */
@Component({
  selector: 'nav[ui-tab-bar]',
  template: `
    <span aria-hidden="true" data-tab-bar-fade [class]="fadeClasses"></span>
    <div data-tab-bar-pill [class]="pillClasses"><ng-content /></div>
  `,
  host: {
    class: 'fixed inset-x-[26px] bottom-[calc(24px+env(safe-area-inset-bottom))] z-40 h-[62px]',
  },
})
export class UiTabBar {
  protected readonly fadeClasses = FADE_CLASSES;

  protected readonly pillClasses = PILL_CLASSES;

  constructor() {
    const root = inject(DOCUMENT).documentElement;

    root.style.setProperty(HEIGHT_PROPERTY, HEIGHT);
    inject(DestroyRef).onDestroy(() => root.style.removeProperty(HEIGHT_PROPERTY));
  }
}

/**
 * One destination of `ui-tab-bar`.
 *
 * @example
 * <a ui-tab active routerLink="/"><lucide-icon tabIcon name="house" />Portfolio</a>
 */
@Component({
  selector: 'a[ui-tab]',
  template: `
    <span class="size-6" data-tab-icon><ng-content select="[tabIcon]" /></span>
    <span class="text-caption leading-none" data-tab-label><ng-content /></span>
  `,
  host: {
    '[class]': 'classes()',
    '[attr.aria-current]': "active() ? 'page' : null",
  },
})
export class UiTab {
  readonly active = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(
    () => `${TAB_CLASSES} ${this.active() ? ACTIVE_TAB_CLASSES : INACTIVE_TAB_CLASSES}`,
  );
}
