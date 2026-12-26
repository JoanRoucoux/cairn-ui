import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';

import { holdTransitionsUntilRendered } from '@joanroucoux/cairn-ui/motion';
import { injectScrollState } from '@joanroucoux/cairn-ui/scroll';

const HEIGHT_PROPERTY = '--tab-bar-height';

const MINIMIZED_ATTRIBUTE = 'data-tab-bar-minimized';

const HEIGHT = 'calc(86px + env(safe-area-inset-bottom))';

const MINIMIZE_AFTER = 48;

const PHONE_QUERY = '(width < 64rem)';

const MOVE_CLASSES =
  'transition-[translate] will-change-[translate] duration-(--duration-move) ease-move motion-reduce:transition-none';

const STILL_SHADOW_WINDOW_CLASSES =
  'absolute -inset-y-10 -left-10 w-[81px] overflow-clip mask-[linear-gradient(to_left,transparent,black_20px)]';

const STILL_SHADOW_CLASSES = 'absolute inset-y-10 left-10 w-[124px] rounded-pill shadow-[var(--glass-shadow-float)]';

const MOVING_SHADOW_WINDOW_CLASSES =
  'absolute -inset-y-10 -right-10 left-[21px] overflow-clip mask-[linear-gradient(to_right,transparent,black_20px)]';

const MOVING_SHADOW_CLASSES = `absolute inset-y-10 right-10 -left-[21px] rounded-pill shadow-[var(--glass-shadow-float)] ${MOVE_CLASSES}`;

const WINDOW_CLASSES = 'absolute inset-0 overflow-clip rounded-pill';

const GLASS_CLASSES = `glass-regular absolute inset-0 overflow-clip rounded-pill border-0! shadow-none! ${MOVE_CLASSES}`;

const EDGE_CLASSES =
  "absolute inset-y-0 rounded-pill border border-(--glass-border) before:absolute before:-inset-px before:rounded-pill before:shadow-[inset_0_1px_0_var(--glass-light)] before:content-[''] [@media(prefers-reduced-transparency:reduce)]:border-(--border) [@media(prefers-contrast:more)]:border-(--border) [@supports_not_((backdrop-filter:blur(1px))_or_(-webkit-backdrop-filter:blur(1px)))]:border-(--border)";

const STILL_EDGE_WINDOW_CLASSES = 'absolute inset-y-0 left-0 w-[31px] overflow-clip';

const STILL_EDGE_CLASSES = `${EDGE_CLASSES} left-0 w-[124px]`;

const MOVING_EDGE_WINDOW_CLASSES = 'absolute inset-y-0 right-0 left-[31px] overflow-clip';

const MOVING_EDGE_CLASSES = `${EDGE_CLASSES} right-0 -left-[31px] ${MOVE_CLASSES}`;

const GLASS_FOLDED_CLASSES = '[translate:calc(62px-100%)_0]';

const ROW_CLASSES = `absolute inset-0 p-1 grid grid-flow-col auto-cols-fr items-stretch ${MOVE_CLASSES}`;

const ROW_EXPANDED_CLASSES = 'pointer-events-auto';

const ROW_FOLDED_CLASSES = 'pointer-events-none';

const ROUND_CLASSES = 'absolute top-0 left-0 size-[62px] cursor-pointer touch-manipulation rounded-pill bg-transparent';

const TAB_CLASSES =
  'relative flex h-[52px] flex-col items-center justify-center gap-[3px] self-center touch-manipulation select-none transition-[scale,opacity] [transition-duration:var(--duration-press),var(--duration-move)] [transition-timing-function:var(--ease-out),var(--ease-move)] active:scale-(--press-scale) motion-reduce:transition-none focus-visible:rounded-pill focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ring)';

const FADE_CLASSES =
  'pointer-events-none fixed inset-x-0 bottom-0 h-[150px] bg-[linear-gradient(to_top,var(--ambient-base),transparent)] [@media(prefers-reduced-transparency:reduce)]:bg-[linear-gradient(to_top,var(--background),transparent)] [@media(prefers-contrast:more)]:bg-[linear-gradient(to_top,var(--background),transparent)] forced-colors:hidden';

const INACTIVE_TAB_CLASSES = 'font-medium text-(--muted-foreground)';

const ACTIVE_TAB_CLASSES =
  'font-semibold text-(--foreground) forced-colors:forced-color-adjust-none forced-colors:text-[color:Highlight] forced-colors:underline forced-colors:decoration-2 forced-colors:underline-offset-4';

const THUMB_CLASSES = 'absolute top-1 bottom-1 left-1 transition-transform ease-move motion-reduce:transition-none';

const THUMB_EXPANDED_CLASSES = 'duration-(--duration-base)';

const THUMB_FOLDED_CLASSES = 'duration-(--duration-move)';

const CAP_CLASSES = `absolute inset-0 overflow-clip rounded-pill ${MOVE_CLASSES}`;

const CAP_FOLDED_CLASSES = '[translate:calc(27px-50%)_0]';

const FILL_CLASSES = `absolute inset-0 glass-fill rounded-pill ${MOVE_CLASSES}`;

const FILL_EXPANDED_CLASSES = 'forced-colors:outline-1 forced-colors:-outline-offset-1';

const FILL_FOLDED_CLASSES = '[translate:calc(100%-54px)_0]';

const ICON_CLASSES = `size-6 ${MOVE_CLASSES}`;

const SWAPPED_ICON_CLASSES = 'has-[+[data-tab-icon-active]:not(:empty)]:hidden';

const ACTIVE_ICON_CLASSES = `size-6 empty:hidden ${MOVE_CLASSES}`;

const FOLDED_ICON_CLASSES = '[translate:0_7px]';

const LABEL_CLASSES = 'text-[0.6875rem] leading-none transition-opacity motion-reduce:transition-none';

const LABEL_SHOWN_CLASSES = 'opacity-100 duration-(--duration-move) ease-move';

const LABEL_GONE_CLASSES = 'opacity-0 duration-(--duration-fast) ease-out';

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
    <span data-tab-label [class]="labelClasses()"><ng-content /></span>
  `,
  host: {
    '[class]': 'classes()',
    '[attr.aria-current]': "active() ? 'page' : null",
  },
})
export class UiTab {
  readonly active = input(false, { transform: booleanAttribute });

  private readonly bar = inject<UiTabBar>(
    forwardRef(() => UiTabBar),
    { optional: true },
  );

  private readonly folded = computed(() => this.bar?.folded() ?? false);

  private readonly centered = computed(() => this.folded() && this.active());

  protected readonly classes = computed(() => {
    const state = this.active() ? ACTIVE_TAB_CLASSES : INACTIVE_TAB_CLASSES;

    return `${TAB_CLASSES} ${state} ${this.folded() && !this.active() ? 'opacity-0' : 'opacity-100'}`;
  });

  protected readonly iconClasses = computed(() => {
    const classes = this.active() ? `${ICON_CLASSES} ${SWAPPED_ICON_CLASSES}` : ICON_CLASSES;

    return this.centered() ? `${classes} ${FOLDED_ICON_CLASSES}` : classes;
  });

  protected readonly activeIconClasses = computed(() => {
    if (!this.active()) {
      return 'hidden';
    }

    return this.centered() ? `${ACTIVE_ICON_CLASSES} ${FOLDED_ICON_CLASSES}` : ACTIVE_ICON_CLASSES;
  });

  protected readonly labelClasses = computed(
    () => `${LABEL_CLASSES} ${this.centered() ? LABEL_GONE_CLASSES : LABEL_SHOWN_CLASSES}`,
  );
}

/**
 * Bottom navigation bar for phones, a 62px glass pill floating 24px above the safe area on 26px side insets, over a full width scroll edge fade that goes to the ambient ground. Below `64rem` it minimizes while the page scrolls down past 48px: the pill folds towards the active tab into a 62px circle at the left inset showing that destination's icon, the row of tabs sliding behind the closing glass (with no active tab it never folds), and it expands on scroll up, at the top, on a tap of the circle or when a tab receives focus. Every tab stays in the tab order while minimized, and the root element carries `data-tab-bar-minimized` meanwhile. While it is on the page it publishes its height as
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
    <span aria-hidden="true" data-tab-bar-shadow>
      <span [class]="stillShadowWindowClasses"><span [class]="stillShadowClasses"></span></span>
      <span [class]="movingShadowWindowClasses"><span [class]="movingShadowClasses()"></span></span>
    </span>
    <div [class]="windowClasses">
      <div data-tab-bar-glass [class]="glassClasses()">
        <div data-tab-bar-full [class]="rowClasses()" [style.translate]="rowPlace()" (focusin)="expand()">
          @if (thumbIndex() >= 0) {
            <span
              aria-hidden="true"
              data-tab-bar-thumb
              [class]="thumbClasses()"
              [style.transform]="'translateX(' + thumbIndex() * 100 + '%)'"
              [style.width]="'calc((100% - 8px) / ' + tabs().length + ')'"
            >
              <span [class]="capClasses()">
                <span [class]="fillClasses()"></span>
              </span>
            </span>
          }
          <ng-content />
        </div>
      </div>
    </div>
    <span aria-hidden="true" data-tab-bar-edge>
      <span [class]="stillEdgeWindowClasses"><span [class]="stillEdgeClasses"></span></span>
      <span [class]="movingEdgeWindowClasses"><span [class]="movingEdgeClasses()"></span></span>
    </span>
    <button
      aria-hidden="true"
      data-tab-bar-round
      tabindex="-1"
      type="button"
      [class]="roundClasses()"
      (click)="expand(); $any($event.currentTarget).blur()"
    ></button>
  `,
  host: {
    class: 'pointer-events-none fixed inset-x-[26px] bottom-[calc(24px+env(safe-area-inset-bottom))] z-40 h-[62px]',
  },
})
export class UiTabBar {
  /** Whether the bar may minimize on scroll below `64rem`. */
  readonly minimize = input(true, { transform: booleanAttribute });

  protected readonly fadeClasses = FADE_CLASSES;

  protected readonly windowClasses = WINDOW_CLASSES;

  protected readonly stillShadowWindowClasses = STILL_SHADOW_WINDOW_CLASSES;

  protected readonly stillShadowClasses = STILL_SHADOW_CLASSES;

  protected readonly movingShadowWindowClasses = MOVING_SHADOW_WINDOW_CLASSES;

  protected readonly stillEdgeWindowClasses = STILL_EDGE_WINDOW_CLASSES;

  protected readonly stillEdgeClasses = STILL_EDGE_CLASSES;

  protected readonly movingEdgeWindowClasses = MOVING_EDGE_WINDOW_CLASSES;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly minimized = signal(false);

  protected readonly tabs = contentChildren(UiTab, { descendants: true });

  protected readonly thumbIndex = computed(() => this.tabs().findIndex((tab) => tab.active()));

  readonly folded = computed(() => this.minimized() && this.thumbIndex() >= 0);

  protected readonly movingShadowClasses = computed(() =>
    this.folded() ? `${MOVING_SHADOW_CLASSES} ${GLASS_FOLDED_CLASSES}` : MOVING_SHADOW_CLASSES,
  );

  protected readonly movingEdgeClasses = computed(() =>
    this.folded() ? `${MOVING_EDGE_CLASSES} ${GLASS_FOLDED_CLASSES}` : MOVING_EDGE_CLASSES,
  );

  protected readonly glassClasses = computed(() =>
    this.folded() ? `${GLASS_CLASSES} ${GLASS_FOLDED_CLASSES}` : GLASS_CLASSES,
  );

  protected readonly rowClasses = computed(
    () => `${ROW_CLASSES} ${this.folded() ? ROW_FOLDED_CLASSES : ROW_EXPANDED_CLASSES}`,
  );

  protected readonly thumbClasses = computed(
    () => `${THUMB_CLASSES} ${this.folded() ? THUMB_FOLDED_CLASSES : THUMB_EXPANDED_CLASSES}`,
  );

  protected readonly rowPlace = computed(() => {
    if (!this.folded()) {
      return null;
    }

    const center = (this.thumbIndex() + 0.5) / this.tabs().length;

    return `calc(${100 - center * 100}% - ${35 - center * 8}px) 0`;
  });

  protected readonly capClasses = computed(() =>
    this.folded() ? `${CAP_CLASSES} ${CAP_FOLDED_CLASSES}` : CAP_CLASSES,
  );

  protected readonly fillClasses = computed(
    () => `${FILL_CLASSES} ${this.folded() ? FILL_FOLDED_CLASSES : FILL_EXPANDED_CLASSES}`,
  );

  protected readonly roundClasses = computed(
    () => `${ROUND_CLASSES} ${this.folded() ? 'pointer-events-auto' : 'pointer-events-none'}`,
  );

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

    effect(() => root.toggleAttribute(MINIMIZED_ATTRIBUTE, this.folded()));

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
