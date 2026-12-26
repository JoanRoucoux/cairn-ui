import {
  Component,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';

const MENU_CLASSES =
  'm-0 min-w-44 overflow-visible border-0 bg-transparent p-0 text-(--foreground) transition-[opacity,scale,overlay,display] transition-discrete duration-(--duration-fast) not-open:duration-(--duration-exit) ease-out starting:open:opacity-0 starting:open:scale-(--enter-scale) opacity-0 scale-(--enter-scale) open:opacity-100 open:scale-100';

const SHEET_CLASSES =
  'max-lg:fixed max-lg:inset-x-4 max-lg:top-auto max-lg:w-auto max-lg:bottom-[calc(var(--tab-bar-height,calc(86px+env(safe-area-inset-bottom)))+8px)] max-lg:min-w-0 max-lg:backdrop:bg-[rgb(0_0_0/0.36)] max-lg:transition-[opacity,translate,overlay,display] max-lg:scale-100 max-lg:translate-y-4 max-lg:open:translate-y-0 max-lg:starting:open:scale-100 max-lg:starting:open:translate-y-4 max-lg:motion-reduce:translate-y-0 max-lg:motion-reduce:starting:open:translate-y-0';

const PANEL_CLASSES = 'glass-thick rounded-container p-1 forced-colors:border';

const SHEET_PANEL_CLASSES = 'max-lg:rounded-sheet max-lg:p-1.5';

const SHEET_ITEM_CLASSES =
  'flex w-full cursor-pointer items-center gap-3 lg:pointer-fine:gap-2.5 min-h-12 lg:min-h-11 lg:pointer-fine:min-h-9 px-3 lg:pointer-fine:px-2.5 rounded-[calc(var(--radius-container)-6px)] lg:rounded-[calc(var(--radius-container)-4px)] text-body lg:pointer-fine:text-label text-left whitespace-nowrap hover:bg-(--glow) focus-visible:bg-(--glow) active:bg-(--soft) transition-[background-color] duration-(--duration-fast) ease-out focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ring) [:where(&>svg)]:size-5 [:where(&>svg)]:flex-none lg:[:where(&>svg)]:size-[18px] lg:pointer-fine:[:where(&>svg)]:size-4';

const ITEM_CLASSES =
  'flex w-full cursor-pointer items-center gap-3 pointer-fine:gap-2.5 min-h-11 pointer-fine:min-h-9 px-3 pointer-fine:px-2.5 rounded-[calc(var(--radius-container)-4px)] text-body pointer-fine:text-label text-left whitespace-nowrap hover:bg-(--glow) focus-visible:bg-(--glow) active:bg-(--soft) transition-[background-color] duration-(--duration-fast) ease-out focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ring) [:where(&>svg)]:size-[18px] [:where(&>svg)]:flex-none pointer-fine:[:where(&>svg)]:size-4';

const CHECKED_CLASSES =
  'forced-colors:focus-visible:outline-[color:HighlightText] forced-colors:forced-color-adjust-none forced-colors:bg-[color:Highlight]! forced-colors:text-[color:HighlightText]!';

const CHECK_CLASSES =
  "after:ms-auto after:block after:h-3 after:w-1.5 after:flex-none after:rotate-45 after:border-r-2 after:border-b-2 after:border-current after:content-['']";

const nextId = (() => {
  let count = 0;

  return () => `ui-menu-${++count}`;
})();

/**
 * One action of a `ui-menu`; `destructive` paints it in `--negative`. Giving it `checked` makes it a radio
 * choice (`menuitemradio`): the current one carries a check mark and `aria-checked="true"`.
 *
 * @example
 * <button uiMenuItem destructive (click)="remove()">Delete the holding</button>
 * <button uiMenuItem [checked]="account() === 'pea'" (click)="account.set('pea')">Northwind PEA</button>
 */
@Directive({
  selector: 'button[uiMenuItem]',
  host: {
    '[attr.role]': 'role()',
    '[attr.aria-checked]': 'checked() === undefined ? null : checked()',
    tabindex: '-1',
    '[class]': 'classes()',
    '(click)': 'onClick()',
  },
})
export class UiMenuItem {
  readonly destructive = input(false, { transform: booleanAttribute });
  readonly checked = input<boolean>();

  readonly #host = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  readonly #menu = inject(UiMenu);

  protected readonly role = computed(() => (this.checked() === undefined ? 'menuitem' : 'menuitemradio'));

  protected readonly classes = computed(
    () =>
      `${this.#menu.sheet() ? SHEET_ITEM_CLASSES : ITEM_CLASSES}${this.destructive() ? ' text-(--negative)' : ''}${this.checked() ? ` ${CHECK_CLASSES} ${CHECKED_CLASSES}` : ''}`,
  );

  focus(): void {
    this.#host.focus();
  }

  hasFocus(): boolean {
    return this.#host === document.activeElement;
  }

  protected onClick(): void {
    this.#menu.close();
  }
}

/**
 * Secondary actions menu, opened from its trigger through the native Popover API. With `sheet`, below
 * 64rem it opens as a bottom action sheet instead of beside its trigger, and `heading` names what
 * the actions apply to. `width` fixes the popover width in pixels; without it the menu fits its content.
 *
 * @example
 * <button ui-button size="icon" aria-label="More" [uiMenuTrigger]="menu">...</button>
 * <ui-menu #menu label="Holding actions">
 *   <button uiMenuItem (click)="edit()">Edit</button>
 *   <button uiMenuItem destructive (click)="remove()">Delete the holding</button>
 * </ui-menu>
 */
@Component({
  selector: 'ui-menu',
  template: `
    <div data-menu-panel [class]="panelClasses()">
      @if (sheet() && heading()) {
        <div aria-hidden="true" class="text-label px-3 pt-2 pb-1.5 leading-[17px] text-(--muted-foreground) lg:hidden">
          {{ heading() }}
        </div>
      }
      <ng-content />
    </div>
  `,
  host: {
    role: 'menu',
    popover: 'auto',
    '[id]': 'menuId',
    '[style.--ui-menu-width]': 'widthVar()',
    '[class]': 'classes()',
    '[attr.aria-label]': 'label()',
    '(toggle)': 'onToggle($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class UiMenu {
  readonly label = input.required<string>();
  readonly sheet = input(false, { transform: booleanAttribute });
  readonly heading = input<string>();
  readonly width = input<number | undefined, unknown>(undefined, { transform: numberAttribute });

  readonly menuId = nextId();
  readonly isOpen = signal(false);

  protected readonly hasWidth = computed(() => Number.isFinite(this.width()));
  protected readonly widthVar = computed(() => (this.hasWidth() ? `${this.width()}px` : null));
  protected readonly classes = computed(() => {
    const width = !this.hasWidth() ? '' : this.sheet() ? ' lg:w-(--ui-menu-width)' : ' w-(--ui-menu-width)';
    return `${MENU_CLASSES}${this.sheet() ? ` ${SHEET_CLASSES}` : ''}${width}`;
  });
  protected readonly panelClasses = computed(() =>
    this.sheet() ? `${PANEL_CLASSES} ${SHEET_PANEL_CLASSES}` : PANEL_CLASSES,
  );
  protected readonly items = contentChildren(UiMenuItem);

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  #trigger: HTMLElement | null = null;

  open(trigger: HTMLElement): void {
    this.#trigger = trigger;
    this.isOpen.set(true);
    if (typeof this.#host.showPopover === 'function') {
      this.#host.showPopover();
    }
    if (this.#isSheet()) {
      this.#host.style.position = '';
      this.#host.style.top = '';
      this.#host.style.left = '';
      this.#host.style.right = '';
      this.#host.style.bottom = '';
    } else {
      this.#position(trigger);
    }
    (this.items().find((item) => item.checked()) ?? this.items()[0])?.focus();
  }

  close(): void {
    const wasOpen = this.isOpen();

    this.#applyClosed();

    if (wasOpen && typeof this.#host.hidePopover === 'function') {
      this.#host.hidePopover();
    }
  }

  #applyClosed(): void {
    this.isOpen.set(false);
    const active = document.activeElement;
    const stays: (Element | null)[] = [null, document.body, this.#trigger];

    if (stays.includes(active) || this.#host.contains(active)) {
      this.#trigger?.focus();
    }
    this.#trigger = null;
  }

  protected onToggle(event: Event): void {
    if ((event as ToggleEvent).newState === 'closed') {
      this.#applyClosed();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Tab') {
      this.close();
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }

    const items = this.items();
    const currentIndex = items.findIndex((item) => item.hasFocus());
    const lastIndex = items.length - 1;

    let nextIndex: number | undefined;
    switch (event.key) {
      case 'ArrowDown':
        nextIndex = currentIndex >= lastIndex ? 0 : currentIndex + 1;
        break;
      case 'ArrowUp':
        nextIndex = currentIndex <= 0 ? lastIndex : currentIndex - 1;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = lastIndex;
        break;
    }

    if (nextIndex === undefined) {
      return;
    }
    event.preventDefault();
    items[nextIndex]?.focus();
  }

  #isSheet(): boolean {
    return this.sheet() && typeof window.matchMedia === 'function' && !window.matchMedia('(min-width: 64rem)').matches;
  }

  #layoutWidth(): number {
    const style = getComputedStyle(this.#host);
    const width = parseFloat(style.width);

    if (Number.isNaN(width)) {
      return this.#host.offsetWidth;
    }

    if (style.boxSizing === 'border-box') {
      return width;
    }

    return (
      width +
      parseFloat(style.paddingLeft) +
      parseFloat(style.paddingRight) +
      parseFloat(style.borderLeftWidth) +
      parseFloat(style.borderRightWidth)
    );
  }

  #position(trigger: HTMLElement): void {
    const margin = 8;
    const { clientWidth: viewportWidth, clientHeight: viewportHeight } = document.documentElement;
    const triggerRect = trigger.getBoundingClientRect();
    const menuRect = { width: this.#layoutWidth(), height: this.#host.offsetHeight };
    const fitsBelow = viewportHeight - triggerRect.bottom >= menuRect.height + margin;

    const top = fitsBelow ? triggerRect.bottom + 4 : Math.max(margin, triggerRect.top - menuRect.height - 4);
    const left = Math.min(
      Math.max(triggerRect.right - menuRect.width, margin),
      viewportWidth - menuRect.width - margin,
    );

    this.#host.style.position = 'fixed';
    this.#host.style.top = `${Math.min(top, viewportHeight - menuRect.height - margin)}px`;
    this.#host.style.left = `${left}px`;
    this.#host.style.right = 'auto';
    this.#host.style.bottom = 'auto';
    this.#host.style.transformOrigin = fitsBelow ? 'right top' : 'right bottom';
  }
}

/**
 * Opens a `ui-menu` from a trigger element and wires its ARIA attributes.
 *
 * @example
 * <button ui-button size="icon" aria-label="More" [uiMenuTrigger]="menu">...</button>
 */
@Directive({
  selector: '[uiMenuTrigger]',
  host: {
    'aria-haspopup': 'menu',
    '[attr.aria-expanded]': 'uiMenuTrigger().isOpen()',
    '[attr.aria-controls]': 'uiMenuTrigger().menuId',
    '(click)': 'toggle()',
  },
})
export class UiMenuTrigger {
  readonly uiMenuTrigger = input.required<UiMenu>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected toggle(): void {
    const menu = this.uiMenuTrigger();

    if (menu.isOpen()) {
      menu.close();
    } else {
      menu.open(this.#host);
    }
  }
}
