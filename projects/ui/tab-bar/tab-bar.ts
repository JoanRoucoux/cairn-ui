import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

import { holdTransitionsUntilRendered } from '@joanroucoux/cairn-ui/motion';
import { injectScrollState } from '@joanroucoux/cairn-ui/scroll';

const HEIGHT_PROPERTY = '--tab-bar-height';

const MINIMIZED_ATTRIBUTE = 'data-tab-bar-minimized';

const HEIGHT = 'calc(86px + env(safe-area-inset-bottom))';

const MINIMIZE_AFTER = 48;

const PHONE_QUERY = '(width < 64rem)';

const FULL_CLASSES =
  'relative h-full origin-left transition-[opacity,scale] duration-(--duration-base) ease-(--ease-out) motion-reduce:transition-[opacity]';

const FULL_EXPANDED_CLASSES = 'opacity-100 scale-100 pointer-events-auto';

const FULL_MINIMIZED_CLASSES = 'opacity-0 scale-90 motion-reduce:scale-100 pointer-events-none';

const ROUND_CLASSES =
  'absolute top-0 left-0 size-[62px] transition-[opacity,scale] duration-(--duration-base) ease-(--ease-out) motion-reduce:transition-[opacity]';

const ROUND_MINIMIZED_CLASSES = 'opacity-100 scale-100 pointer-events-auto';

const ROUND_EXPANDED_CLASSES = 'opacity-0 scale-80 motion-reduce:scale-100 pointer-events-none';

const ROUND_PANEL_CLASSES = 'absolute inset-0 glass-regular rounded-pill forced-colors:border';

const ROUND_BUTTON_CLASSES =
  'relative grid size-full cursor-pointer touch-manipulation place-items-center rounded-pill text-(--foreground) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ring)';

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
  'absolute top-1 bottom-1 left-1 glass-fill rounded-pill transition-transform duration-(--duration-base) ease-(--ease-out) motion-reduce:transition-none forced-colors:border';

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
 * Bottom navigation bar for phones, a 62px glass pill floating 24px above the safe area on 26px side insets, over a full width scroll edge fade that goes to the ambient ground. Below `64rem` it minimizes while the page scrolls down past 48px: the pill cross fades into a 62px round button at the left inset showing the active destination's icon, and it expands on scroll up, at the top, on a tap of the button or when a tab receives focus. Every tab stays in the tab order while minimized, and the root element carries `data-tab-bar-minimized` meanwhile. While it is on the page it publishes its height as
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
    <div data-tab-bar-full [class]="fullClasses()" (focusin)="expand()">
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
    </div>
    <div data-tab-bar-round [class]="roundClasses()">
      <span aria-hidden="true" data-tab-bar-round-panel [class]="roundPanelClasses"></span>
      <button
        aria-hidden="true"
        data-tab-bar-round-button
        tabindex="-1"
        type="button"
        [class]="roundButtonClasses"
        (click)="expand(); $any($event.currentTarget).blur()"
      >
        <span #roundIcon class="size-6" data-tab-bar-round-icon></span>
      </button>
    </div>
  `,
  host: {
    class: 'pointer-events-none fixed inset-x-[26px] bottom-[calc(24px+env(safe-area-inset-bottom))] z-40 h-[62px]',
  },
})
export class UiTabBar {
  /** Whether the bar may minimize on scroll below `64rem`. */
  readonly minimize = input(true, { transform: booleanAttribute });

  protected readonly fadeClasses = FADE_CLASSES;

  protected readonly pillClasses = PILL_CLASSES;

  protected readonly thumbClasses = THUMB_CLASSES;

  protected readonly roundPanelClasses = ROUND_PANEL_CLASSES;

  protected readonly roundButtonClasses = ROUND_BUTTON_CLASSES;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly roundIcon = viewChild.required<ElementRef<HTMLElement>>('roundIcon');

  private readonly minimized = signal(false);

  protected readonly fullClasses = computed(
    () => `${FULL_CLASSES} ${this.minimized() ? FULL_MINIMIZED_CLASSES : FULL_EXPANDED_CLASSES}`,
  );

  protected readonly roundClasses = computed(
    () => `${ROUND_CLASSES} ${this.minimized() ? ROUND_MINIMIZED_CLASSES : ROUND_EXPANDED_CLASSES}`,
  );

  protected readonly tabs = contentChildren(UiTab, { descendants: true });

  protected readonly thumbIndex = computed(() => this.tabs().findIndex((tab) => tab.active()));

  constructor() {
    holdTransitionsUntilRendered();

    const root = inject(DOCUMENT).documentElement;
    const destroyRef = inject(DestroyRef);
    const scroll = injectScrollState();
    const phone = signal(false);

    if (typeof matchMedia === 'function') {
      const query = matchMedia(PHONE_QUERY);
      const update = (): void => phone.set(query.matches);

      update();
      query.addEventListener('change', update);
      destroyRef.onDestroy(() => query.removeEventListener('change', update));
    }

    effect(() => {
      if (!phone() || !this.minimize() || scroll.atTop() || scroll.direction() === 'up') {
        this.minimized.set(false);
      } else if (
        scroll.direction() === 'down' &&
        scroll.y() > MINIMIZE_AFTER &&
        !this.host.querySelector('[data-tab-bar-full] :focus-visible')
      ) {
        this.minimized.set(true);
      }
    });

    effect(() => root.toggleAttribute(MINIMIZED_ATTRIBUTE, this.minimized()));

    afterRenderEffect(() => {
      this.thumbIndex();

      const tab = this.host.querySelector('[aria-current="page"]');
      const icon = tab?.querySelector('[data-tab-icon-active]:not(:empty)') ?? tab?.querySelector('[data-tab-icon]');

      this.roundIcon().nativeElement.replaceChildren(...Array.from(icon?.childNodes ?? [], (n) => n.cloneNode(true)));
    });

    root.style.setProperty(HEIGHT_PROPERTY, HEIGHT);
    destroyRef.onDestroy(() => {
      root.style.removeProperty(HEIGHT_PROPERTY);
      root.removeAttribute(MINIMIZED_ATTRIBUTE);
    });
  }

  protected expand(): void {
    this.minimized.set(false);
  }
}
