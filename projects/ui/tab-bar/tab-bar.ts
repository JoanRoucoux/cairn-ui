import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, booleanAttribute, computed, contentChildren, inject, input } from '@angular/core';

import { holdTransitionsUntilRendered } from '@joanroucoux/cairn-ui/motion';

const HEIGHT_PROPERTY = '--tab-bar-height';

const HEIGHT = 'calc(86px + env(safe-area-inset-bottom))';

const TAB_CLASSES =
  'relative flex h-[52px] flex-col items-center justify-center gap-[3px] touch-manipulation select-none transition-transform duration-(--duration-press) ease-out active:scale-(--press-scale) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ring)';

const FADE_CLASSES =
  'pointer-events-none fixed inset-x-0 bottom-0 h-[150px] bg-[linear-gradient(to_top,var(--ambient-base),transparent)] [@media(prefers-reduced-transparency:reduce)]:bg-[linear-gradient(to_top,var(--background),transparent)] [@media(prefers-contrast:more)]:bg-[linear-gradient(to_top,var(--background),transparent)] forced-colors:hidden';

const PILL_CLASSES =
  'relative glass-regular rounded-pill p-1 grid grid-flow-col auto-cols-fr items-stretch h-full forced-colors:border';

const INACTIVE_TAB_CLASSES = 'font-medium text-(--muted-foreground)';

const ACTIVE_TAB_CLASSES =
  'font-semibold text-(--foreground) forced-colors:forced-color-adjust-none forced-colors:text-[color:Highlight] forced-colors:underline forced-colors:decoration-2 forced-colors:underline-offset-4';

const THUMB_CLASSES =
  'absolute top-1 bottom-1 left-1 glass-fill rounded-pill transition-transform duration-(--duration-base) ease-(--ease-out) motion-reduce:transition-none';

const ICON_CLASSES = 'size-6';

const SWAPPED_ICON_CLASSES = 'has-[+[data-tab-icon-active]:not(:empty)]:hidden';

const ACTIVE_ICON_CLASSES = 'size-6 empty:hidden';

/**
 * One destination of `ui-tab-bar`. Project the icon in `[tabIcon]`, and optionally a filled one in
 * `[tabIconActive]` that replaces it while the tab is active; without it the `[tabIcon]` shows in both states.
 *
 * @example
 * <a ui-tab active routerLink="/"><lucide-icon tabIcon name="house" />Portfolio</a>
 */
@Component({
  selector: 'a[ui-tab]',
  template: `
    <span data-tab-icon [class]="iconClasses()"><ng-content select="[tabIcon]" /></span>
    <span data-tab-icon-active [class]="activeIconClasses()"><ng-content select="[tabIconActive]" /></span>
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

  protected readonly iconClasses = computed(() =>
    this.active() ? `${ICON_CLASSES} ${SWAPPED_ICON_CLASSES}` : ICON_CLASSES,
  );

  protected readonly activeIconClasses = computed(() => (this.active() ? ACTIVE_ICON_CLASSES : 'hidden'));
}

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
    <div data-tab-bar-pill [class]="pillClasses">
      @if (thumbIndex() >= 0) {
        <span
          aria-hidden="true"
          data-tab-bar-thumb
          [class]="thumbClasses"
          [style.transform]="'translateX(' + thumbIndex() * 100 + '%)'"
          [style.width]="'calc((100% - 8px) / ' + tabs().length + ')'"
        ></span>
      }
      <ng-content />
    </div>
  `,
  host: {
    class: 'fixed inset-x-[26px] bottom-[calc(24px+env(safe-area-inset-bottom))] z-40 h-[62px]',
  },
})
export class UiTabBar {
  protected readonly fadeClasses = FADE_CLASSES;

  protected readonly pillClasses = PILL_CLASSES;

  protected readonly thumbClasses = THUMB_CLASSES;

  protected readonly tabs = contentChildren(UiTab, { descendants: true });

  protected readonly thumbIndex = computed(() => this.tabs().findIndex((tab) => tab.active()));

  constructor() {
    holdTransitionsUntilRendered();

    const root = inject(DOCUMENT).documentElement;

    root.style.setProperty(HEIGHT_PROPERTY, HEIGHT);
    inject(DestroyRef).onDestroy(() => root.style.removeProperty(HEIGHT_PROPERTY));
  }
}
