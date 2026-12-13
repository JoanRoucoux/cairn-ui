import { Component, booleanAttribute, computed, input } from '@angular/core';

import { holdTransitionsUntilRendered } from '@joanroucoux/cairn-ui/motion';

const BASE_CLASSES =
  'flex items-center gap-3 h-10 px-3 rounded-control text-label leading-normal font-medium transition-[scale,background-color] [transition-duration:var(--duration-press),var(--duration-fast)] ease-out active:scale-(--press-scale) hover:bg-(--glow) hover:text-(--foreground) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ring)';

const ACTIVE_CLASSES =
  'bg-[image:linear-gradient(var(--glass-fill),var(--glass-fill))] [@media(prefers-reduced-transparency:reduce)]:bg-[image:linear-gradient(var(--muted),var(--muted))] [@media(prefers-contrast:more)]:bg-[image:linear-gradient(var(--muted),var(--muted))] text-(--foreground) shadow-[inset_0_1px_0_var(--glass-light)] forced-colors:bg-none! forced-colors:forced-color-adjust-none forced-colors:bg-[color:Highlight]! forced-colors:text-[color:HighlightText]! forced-colors:[&_*]:text-[color:HighlightText] forced-colors:[&_*]:bg-transparent forced-colors:focus-visible:outline-[color:HighlightText]';

const IDLE_CLASSES = 'text-(--muted-foreground) active:bg-(--soft)';

const ICON_CLASSES = 'flex shrink-0 empty:hidden';

const SWAPPED_ICON_CLASSES = 'has-[+[data-nav-icon-active]:not(:empty)]:hidden';

/**
 * One destination of the sidebar navigation. Project the icon in `[navIcon]`, and optionally a filled one in
 * `[navIconActive]` that replaces it while the item is active; without it the `[navIcon]` shows in both states.
 *
 * @example
 * <a ui-nav-item [active]="url === '/'" routerLink="/">
 *   <lucide-icon navIcon name="house" />
 *   Portfolio
 * </a>
 */
@Component({
  selector: 'a[ui-nav-item]',
  template: `
    <span data-nav-icon [class]="iconClasses()"><ng-content select="[navIcon]" /></span>
    <span data-nav-icon-active [class]="activeIconClasses()"><ng-content select="[navIconActive]" /></span>
    <ng-content />
  `,
  host: {
    '[class]': 'classes()',
    '[attr.aria-current]': "active() ? 'page' : null",
  },
})
export class UiNavItem {
  readonly active = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() => `${BASE_CLASSES} ${this.active() ? ACTIVE_CLASSES : IDLE_CLASSES}`);

  protected readonly iconClasses = computed(() =>
    this.active() ? `${ICON_CLASSES} ${SWAPPED_ICON_CLASSES}` : ICON_CLASSES,
  );

  protected readonly activeIconClasses = computed(() => (this.active() ? ICON_CLASSES : 'hidden'));

  constructor() {
    holdTransitionsUntilRendered();
  }
}
