# Changelog

## 0.17.3

### Fixed

- The labels of `ui-tab-bar` go from 12px to 11px: a long one, such as "Portefeuille", ran into the round ends of the thumb on a 390px screen.

## 0.17.2

### Added

- `--duration-sheet` (480ms, 150ms under reduced motion) for a dialog's bottom sheet, which keeps its pace.

### Changed

- `--duration-move` goes from 480ms to 320ms, so `ui-tab-bar` folds and unfolds faster.

### Fixed

- The edge of the folded `ui-tab-bar` is even all around: its two halves overlapped over a few pixels at the top and at the bottom of the circle, which drew them brighter there. They are now in `data-tab-bar-edge`.

## 0.17.1

### Fixed

- `ui-tab-bar` no longer folds or unfolds as an empty bar: the row of tabs slides as one strip behind the closing glass, nothing is delayed, labels no longer show through the thumb, and the shadow closes with the glass instead of fading out halfway. `data-tab-bar-round-shadow` is gone.
- `injectScrollState` keeps `y` within the page while it bounces past an end, so the bounce at the bottom of a page no longer reads as a scroll up (which unfolded the tab bar on iOS).

## 0.17.0

### Added

- `--ease-move` (`cubic-bezier(0.2, 0.1, 0.25, 1)`, with the `ease-move` utility) for what is already on screen and moves, and `--duration-move` (480ms, 150ms under reduced motion) for large movements.

### Changed

- `ui-tab-bar` folds towards the active tab in one continuous movement instead of cross fading into a round button. With no active tab it no longer minimizes.
- The DOM of `ui-tab-bar` changed: there is a single glass (`data-tab-bar-glass`) holding the row (`data-tab-bar-full`), `data-tab-bar-pill`, `data-tab-bar-round-panel`, `data-tab-bar-round-button` and `data-tab-bar-round-icon` are gone, and `data-tab-bar-round` is now the button itself, with no icon of its own.
- The thumb of `ui-segmented` moves over `--duration-base` instead of `--duration-fast`. It, the knob of the switch, the chevrons of `ui-group-header` and the collapsible table and `uiFlipList` move on `--ease-move`.
- A dialog's bottom sheet rises over `--duration-move`.
- A menu leaves over `--duration-exit` instead of 120ms.

## 0.16.1

### Changed

- The package is built with the `@angular/build:library` builder instead of ng-packagr. Entry points and import paths are unchanged.
- `tslib` is no longer a dependency of the package.
- The published `package.json` now declares `main` and `types`, next to `module` and `typings`.
- `d3-scale` goes from 4.0.2 to 4.0.3 and `d3-shape` from 3.2.0 to 3.2.1, the versions the library is tested against.

## 0.16.0

### Added

- `surface-card`, a solid card surface (`--card`, `--card-border`, `--card-shadow`), and `surface-rail`, the desktop sidebar surface (`--rail`, `--rail-border`).
- `--text-hero` (3.125rem, 4.5rem from 64rem), `--content-max` (70rem, 82rem from 105rem), `--glass-border` (the hairline edge of a glass surface) and `--card-shadow` (a soft shadow in light, `none` in dark).
- `@joanroucoux/cairn-ui/app-bar`: `header[ui-app-bar]`, a sticky bar that turns to chrome glass once the page scrolls and shows a compact title when the large title leaves the viewport.
- `@joanroucoux/cairn-ui/scroll`: `injectScrollState()` with `y`, `scrolled`, `direction` and `atTop`.
- `UiAmount.fraction` (`inline` or `subdued`) and `splitAmount()`, to set the cents of a headline figure smaller.
- `ui-line-chart`: `area` draws a monochrome gradient under the line, `tooltip="date"` shows only the date over the cursor, and `activeChange` emits the scrubbed point (or `null`).
- `ui-tab-bar`: a sliding thumb under the active tab, and a `minimize` input (default `true`): below 64rem the bar collapses to a round button showing the active icon while the page scrolls down, and `data-tab-bar-minimized` marks the root element meanwhile.
- `ui-tab` and `ui-nav-item` take an optional `[tabIconActive]` / `[navIconActive]` icon shown while active.

### Changed

- The ground is flat: `--ambient-base` is #f2f3f3 / #0a0b0b (was #dde1e5 / #07080a), #000 below 64rem in dark mode, and `--ambient` is now `var(--ambient-base)` instead of a gradient.
- `--radius-container` goes from 0.75rem to 1rem.
- `ui-tab-bar` minimizes by default: below 64rem it collapses to a round button while the page scrolls down. Pass `[minimize]="false"` to keep the full pill.
- `ui-tab-bar` DOM: the pill now sits inside a `[data-tab-bar-full]` wrapper and the host is `pointer-events-none`, so a test or a style that targets the host's direct children must follow.
- `[navIcon]` and `[tabIcon]` are wrapped in a `[data-nav-icon]` / `[data-tab-icon]` span.
- Cards and `ui-stat` are solid again; glass is kept for chrome (`glass-regular`: tab bar, action bar, app bar) and sheets (`glass-thick`: dialog, drawer, menu).
- `--muted-foreground` (#474e4c / #bdc1c0 to #5c6462 / #989d9b), `--subtle-foreground` (#4d5352 / #b1b6b4 to #5f6765 / #8f9593), `--positive` (#045d45 / #57c89e to #017454 / #3fbf8f) and `--negative` (#8e332e / #f49e96 to #b23e37 / #e96e63) are retuned for 4.5:1 on cards, glass and the ground. `--chevron-down` follows `--muted-foreground`.
- `--card` in dark goes from #151717 to #141616.
- `--glass-regular` is rgb(255 255 255 / 0.66) / rgb(32 34 34 / 0.58), `--glass-thick` is rgb(250 251 251 / 0.82) / rgb(28 30 30 / 0.8), `--glass-light` is 0.07 white in dark (was 0.06), `--glass-shadow-float` is 0 10px 30px -12px rgb(0 0 0 / 0.28) and `--glass-shadow-thick` is 0 30px 70px -24px rgb(0 0 0 / 0.5).
- The `ui-stat` hero uses `--text-hero`.

### Breaking

- Removed the `glass-thin` utility and `--glass-thin`, `--glass-blur-thin`, `--glass-shadow-card`, `--glass-sheen`, `--glass-edge`, `--glass-rim-1` to `--glass-rim-4`, and `--ambient-glow-1` to `--ambient-glow-4`. Migration: use `surface-card` for a card, `glass-regular` for floating chrome.

## 0.15.0

### Added

- Glass materials in `tokens.css`: `--glass-thin`, `--glass-regular` and `--glass-thick`, each with its blur, sheen, rim, light, edge and shadow tokens, plus `--glass-fill`, `--glass-field`, `--glass-field-border` and `--glass-thumb`.
- An ambient ground: `--ambient-base`, `--ambient-glow-1` to `--ambient-glow-4` and `--ambient`.
- `--radius-float`, `--radius-dialog` and `--radius-sheet`.
- The `glass-thin`, `glass-regular`, `glass-thick`, `glass-fill`, `glass-field` and `bg-ambient` utilities in `theme.css`. Each falls back to an opaque surface under reduced transparency, more contrast, forced colors and when `backdrop-filter` is not supported.

### Changed

- `--radius-control` goes from 0.5rem to 0.75rem.
- `--muted-foreground`, `--subtle-foreground`, `--positive`, `--negative`, `--stale` and `--control-border` are darker in light mode, and `--muted-foreground`, `--subtle-foreground`, `--positive`, `--negative`, `--stale` and `--control-border` are lighter in dark mode, to keep 4.5:1 text and 3:1 boundaries on glass.
- Cards are thin glass; the elevated and inset variants use the glass fill.
- `ui-dialog`, `ui-drawer`, `ui-menu` and the select picker are thick glass, drawn on an inner panel so the animated element never blurs. The phone dialog sheet is inset 8px and takes `--radius-sheet`.
- The tab bar is a floating 62px glass pill with a fade at its scroll edges. The action bar is a glass pill 8px above it, and the menu phone sheet sits 8px above the tab bar.
- Buttons are pills and outline buttons use the glass fill. Fields and chips use the glass field. The segmented control, meter, skeleton and alert use the glass fill. The active nav item uses the glass fill.
- Row and table dividers use the glass fill, and `--border` under more contrast.
- The toast is a pill.

### Breaking

- Removed from `@joanroucoux/cairn-ui/input`: `CONTROL_SURFACES`, `ControlSurface`, `CONTROL_SURFACE_CLASSES` and the `surface` input of `UiInput` and `UiChoiceChips`. Migration: drop `surface="card"`.
- `--tab-bar-height` is now `calc(86px + env(safe-area-inset-bottom))` and `--action-bar-height` includes the 8px gap above the tab bar. Migration: an app that offsets its content by these tokens needs no change, one that hardcodes the old geometry must follow.
- `ui-tab-bar` now positions itself (fixed, 26px side insets, 24px above the safe area, z-40) and no longer pads the safe area. Migration: drop your own `fixed inset-x-0 bottom-0` classes and keep only `lg:hidden`.
- The default `ui-card` ignores the `border` input, because glass draws its own 1px rim.
- Glass surfaces draw a real 1px border, so cards, bars and overlay panels grow by 2px compared with the old inset shadow.
- Overlay content moved into an inner `[data-dialog-panel]`, `[data-drawer-panel]` or `[data-menu-panel]`, and the drawer's scroll container is now its inner panel. Migration: a test or style that targets the host element's content or scroll position must target the panel.
- Migration: put `bg-ambient` on the app shell root, and use `--ambient-base` as the first paint (the `background` of `html` before the stylesheet loads).

## 0.14.1

### Fixed

- `uiMenuItem` and the `ui-donut` legend rows show the pointer cursor on hover, like every other clickable element of the library.

## 0.14.0

### Added

- `@joanroucoux/cairn-ui/announcer`: `UiAnnouncer.announce(message)` speaks a message through one hidden polite live region, moved into the open modal dialog when there is one.
- `UI_AMOUNT_LABELS` (English defaults `Hidden amount`, `Not available`; provide translated labels), `UiAmountText` (`ui-amount-text`) and `speakAmount`: masked and missing amounts are read by their label instead of "bullet bullet bullet bullet" or "em dash".
- `announce` on `ui-empty`, to speak an empty state that appears after a search or a filter.
- `busyLabel` on `a[ui-row]` and `button[ui-row]` (default `Loading`), read while the row is busy.

### Changed

- On a sheet, the `ui-dialog` footer stacks its actions in DOM order: the dismissing action on top, the primary at the bottom. The Tab order now follows what is shown.
- Tab and Shift+Tab in `ui-menu` close it and move focus on from the trigger, instead of keeping focus on the trigger.
- A `warning` `ui-alert` has no `role="status"` any more; when it appears after the page opened, it announces its heading and message once.
- `ui-field` announces its error once, when the control turns touched or the `error` input changes, instead of re-announcing every validation change while the user types. The error paragraph is no longer `role="alert"`.
- `ui-amount`, the `ui-donut` values and ring label, the `ui-line-chart` tooltip, data table and status region, and the `ui-group-header` meta speak masked and missing amounts by their label.
- `ui-donut` legend labels and sub-labels wrap instead of being truncated.
- `ui-result-group` announces its empty message.

## 0.13.0

### Added

- `--control-border`, a token at 3:1 or more against every surface in both schemes, for the boundary of interactive controls.
- `headingLevel` (2 to 6, default 2) on `ui-group-header`, `ui-async` and the table group cell: the heading stays an `h2` and `aria-level` carries any other level.
- `UiControl.invalid`, an optional signal `ui-field` reads to mark the control invalid.
- Windows forced colors: every boundary or divider drawn by a shadow or a fill becomes a real border in that mode, and selected, checked, pressed and current states take a system Highlight indicator.

### Changed

- Inputs, selects, textareas, the select-pill rest border, the switch off track, the segmented thumb ring, outline buttons and unselected chips are drawn with `--control-border` instead of `--border`. The selected row, active nav item, pressed icon toggle, current avatar link, selected table row and selected donut row add an inset `--control-border` ring to their soft fill.
- Switch and segmented thumbs no longer slide under `prefers-reduced-motion`.
- Below 64rem, `theme.css` sets the root `scroll-padding-bottom` from `--tab-bar-height` and `--action-bar-height`, so a focused element never ends under the fixed bars.

### Fixed

- Focus rings were invisible on menu items, the dialog and drawer crosses, the dialog scroll region, the error toast cross and the plain table row link (`outline-none` cancelled them). Inputs, selects and textareas add an outline beside their shadow ring, and the line chart gets the library ring.
- `ui-field` keeps the ids a control already had in `aria-describedby`, describes the control with its unit, pads the input around the unit, and also wires a `role=radiogroup` control such as `ui-choice-chips`.
- `ui-async` gives focus to its host when the focused retry button disappears, and its error block no longer mixes `role=alert` with `aria-live=polite`.
- `ui-line-chart` announces the first point it shows, from a permanent status region.
- `ui-menu` no longer takes focus back to its trigger after a click outside.
- `ui-toaster` announces the same message shown twice in a row.
- `ui-external-link` has a 24px pointer target from 64rem.

## 0.12.2

### Changed

- Component descriptions (Storybook Docs, JSDoc, and so the MCP manifest) describe each size and option by its use instead of naming the screens of an app, and say "phone" instead of "iPhone".

## 0.12.1

### Fixed

- Clicking or tapping a `ui-donut` arc only selects its slice and no longer emits `sliceSelect`, which stays with the legend rows: on a phone, where there is no hover, a tap on the ring used to leave the page before the slice could be read.

## 0.12.0

### Changed

- `ui-donut` selects the largest slice by default and marks the selected slice by thickening its arc from 30 to 38 around the same radius, instead of scaling it and dimming the others. The selection stays when the pointer or the focus leaves.
- `ui-skeleton` draws `shape="ring"` as the donut's empty track (same radius and band, scaled with `size`), so the loaded ring lands exactly on it.

## 0.11.4

### Fixed

- `ui-async` keeps the skeleton still while it is invisible: its pulse only starts once the skeleton shows, after 150 ms.

## 0.11.3

### Fixed

- A `button[uiRowLink]` and an available `ui-row` show the pointer cursor, like a link row.

## 0.11.2

### Fixed

- A tall `ui-dialog` sheet on mobile stops below the status bar of a home screen web app on iPhone (`env(safe-area-inset-top)`).

## 0.11.1

### Fixed

- `ui-menu` keeps its 8px margin from the edge of the page, not from the window, so a classic scrollbar no longer covers part of it near the right edge.

## 0.11.0

### Changed

- `styles/theme.css` sets `scrollbar-gutter: stable` on `html`, so a classic scrollbar appearing when content arrives no longer shifts the layout.
- `ui-async` reserves the skeleton's space while waiting: during the first 150 ms of a load the `[asyncLoading]` content is laid out but invisible and hidden from assistive technology.

### Removed

- The unused `--secondary`, `--secondary-foreground`, `--accent` and `--accent-foreground` tokens from `styles/tokens.css`.

## 0.10.1

### Added

- The package ships `mcp-manifest.json` (export `@joanroucoux/cairn-ui/mcp-manifest.json`), the machine-readable
  description of this version that the `@joanroucoux/cairn-ui-mcp` server answers from.

### Breaking

- `UiToasts.showError(message, closeLabel)`: the close label defaults to `'Close'`; it was `'Fermer'`.
- Migration: an app that relied on the default and wants another label passes it as the second argument; a test
  that found the button with `getByRole('button', { name: 'Fermer' })` looks for `'Close'` instead.

### Changed

- `ui-donut`: the accessible name of the ring reads `label: detail`, without the space before the colon.
- Stories, specs, JSDoc examples, story descriptions and docs are in English, following the Cairn design system
  wording and glossary (holding, wrapper, avg. cost, price as of). Amounts and percentages keep the French number
  format. Stories whose export name was French are renamed (`Expanded`, `Holdings`, `AddHolding`...), which changes
  their Storybook URLs.

### Fixed

- `ui-menu`: a menu of fractional width, placed against the right edge of the window, stays inside the 8px margin.
  It was placed from `offsetWidth`, which rounds to an integer, and overflowed by up to half a pixel.

## 0.10.0

### Added

- `icon-toggle` entry point: `button[uiIconToggle]`, a round icon button with an on and off state, 44px on a touch
  screen and 40px from 64rem. `aria-pressed` draws a `--soft` fill that a fine-pointer hover (`--glow`) does not
  replace; the fill changes at once and only the press scale transitions. `type="button"` by default.

## 0.9.2

### Breaking

- `ui-drawer`: `label` names the drawer whenever it is set, even with a `heading`, which stays the visible title.
  Before, a `label` beside a `heading` was ignored and the heading named the drawer.
- Migration: a drawer that passes both and should keep the heading as its name drops `label`; a test that found it
  with `getByRole('dialog', { name: heading })` looks it up by the label instead.
- `ui-back-link size="inline"` carries the outset it is drawn with at the top of a form column: -8px above, -4px
  below, -6px on the left, and `align-self: flex-start`. The other sizes still add no margin.
- Migration: drop the placement classes put on the link (`-mt-2 -mb-1 -ml-1.5 self-start`); an inline back link
  placed anywhere but the top of a flex column overrides them.

### Changed

- `ui-row size="dense"` is 56px at every width, like the result rows it is drawn for; it was 48px from 64rem.
- `ui-dialog`: without a `description`, the title and the cross are centred on each other in the header; with one,
  they still line up at the top.
- `text-label` sets a normal letter spacing (`--text-label--letter-spacing` in `theme.css`, `--tracking-label` in
  `tokens.css`), so `text-caption lg:text-label` drops the caption tracking with no `tracking-normal`. A `text-label`
  element no longer inherits the letter spacing of its parent.

### Fixed

- `td[ui-group-cell] collapsible`: the band fades its hover fill in over `--duration-fast` on `--ease-out`, like the
  rows under it, instead of switching at once.
- Stories and specs no longer use « Changer de cotation », an action Cairn removed, as a sample menu item.

### Added

- `UiHighlight`: a `highlighted` output, emitted when the flash starts (after the scroll into view and any enter
  animation), so a toast can follow the highlight without watching the element's animations. A highlight replaced by
  a newer token before it started never emits.

## 0.9.1

### Fixed

- `ui-drawer`, `ui-dialog`: the `<dialog>` element no longer draws the browser's default focus outline when it
  takes focus itself, as it does on a drawer that opens on page load with nothing focused before it. Keyboard focus
  on the controls inside keeps the library ring.

### Added

- `uiRowGroup` (`@joanroucoux/cairn-ui/row`): groups link rows (`ui-row` with `trailing="chevron"`) under a
  hairline, with a 4px lead, as the "Produit structuré" and "Saisir à la main" links under a search list.
- `ui-select-pill`: a `disabled` input. The trigger is `disabled` and `aria-disabled`, nothing opens, the clear cross
  is not drawn (the chevron stays, even when `active`), and the pill is dimmed to 40 % like a disabled button.

## 0.9.0

### Breaking

- `ui-dialog`: the `layout` input (`trade`, `form`, `list`, `confirm`) is replaced by `variant` (`default` |
  `confirm`) and `sheet` (`fit` | `full`). `DIALOG_LAYOUTS` and `DialogLayout` become `DIALOG_VARIANTS`,
  `DIALOG_SHEETS`, `DialogVariant` and `DialogSheet`.
- Migration: `layout="trade"` and `layout="form"` become the default (remove the attribute); `layout="list"` becomes
  `sheet="full"`; `layout="confirm"` becomes `variant="confirm"`. A list dialog was anchored 96px from the top on a
  desktop: it is now centred like every dialog.
- `ui-filter-chips`: `role="group"` and `aria-label` move from the host to an inner wrapper around the chips, so a
  leading element sits outside the group.
- Migration: a selector or a test query on `ui-filter-chips[role=group]` targets the inner `div[role=group]` instead;
  `getByRole('group', { name })` keeps working.
- `styles/motion.css` no longer ships `ui-enter-panel` nor its `cairn-panel-in` keyframes (an 8px slide for a detail
  panel beside a list). The detail now opens in `ui-drawer`, which plays its own motion.
- Migration: replace the side panel animated with `animate.enter="ui-enter-panel"` by a `ui-drawer`; for any other
  element, use `ui-enter-fade-up` or `ui-enter-fade`.
- `ui-toaster`: the message text sits in its own `<span>`, beside the icon, inside the surface.
- Migration: `getByText(message)` now returns that `<span>`, not the surface; a test that checked the surface through
  it (its classes, its position) reads `getByText(message).parentElement` instead.

### Added

- `UiToasts.showError(message, closeLabel = 'Fermer')`: an error toast with the same surface, an alert icon, no timer
  and a 28px cross (a 44px hit area on touch, 36px with a fine pointer); it closes only with the cross. One message
  at a time: an error replaces a confirmation and the other way round. `Toast` becomes a union on `kind`: `'success'`, or `'error'` with its `closeLabel`.
- `ui-drawer` (`@joanroucoux/cairn-ui/drawer`): a modal side panel on the native `<dialog>`, against the right edge at
  full height, 440px wide by default, on `--card` with a shadow on its left edge, 24px of padding and a
  `rgb(0 0 0 / 0.36)` veil. It scrolls on its own with `overscroll-behavior: contain`, without locking the page.
  Escape, the veil and the optional 36px cross close it; `dismissed` and `closed` (`escape`, `backdrop`, `cross`,
  `programmatic`) follow the protocol of `ui-dialog`, and `busy` keeps it open. Without `heading` it draws no header
  and `label` names it; with neither it throws. It enters with opacity and a 24px slide over `--duration-base` on
  `--ease-out` and leaves the reverse way over `--duration-exit`; under reduced motion it only fades. A `ui-dialog`
  opened from it opens over it and the drawer stays underneath: Escape closes the dialog, then the drawer.
- `ModalClose` (`@joanroucoux/cairn-ui/dialog`): the close protocol `ui-dialog` and `ui-drawer` share (Escape,
  press-and-release on the veil, `busy`, `dismissed`, then `closed` once the exit transition has played). An
  optional `opening` callback runs just before `showModal()`.
- `ui-select-pill` (`@joanroucoux/cairn-ui/select-pill`): a compact pill that opens a `ui-menu` of exclusive
  choices, to head a row of filter chips. The projected text is its label and the projected `ui-menu` is what it
  opens, as a sheet on a phone like the `…` menus. Outlined with a chevron at rest, solid primary when `active`,
  where a separate 14px cross (44px hit area on touch, 36px with a fine pointer), named by the required `clearLabel`,
  replaces the chevron and emits `cleared`, and focus goes back to the trigger. `contextLabel` is read before the
  label while active. 34px in a 44px target on touch and 32px with a fine pointer, with a 2px focus outline outside
  the pill at every size, a cross ring in the pill's text colour, and a border of its own in forced colors.
- `button[uiMenuItem]` accepts `checked`: the item becomes a `menuitemradio` with `aria-checked` and a check mark
  after its label, and the menu focuses the checked item when it opens.
- `ui-filter-chips` projects an element marked `uiChipsLeading` first in its row, followed by a 1 x 20px `--border`
  rule that only shows when something is projected.
- `td[ui-group-cell]` is collapsible: `collapsible`, `expanded` (a model), `toggleDisabled` and `controls`. The band
  becomes an `h2 > button[aria-expanded]` with an 18px chevron that turns to -90 degrees in `--duration-fast`, a
  `--soft` hover and a focus ring. With `toggleDisabled` it keeps neither the pointer cursor nor the hover. The page
  owns the fold memory.
- `tbody[uiGroup]` takes `collapsed`: its rows (`tr[uiTr]`) get `hidden` and stay in the DOM, so a `uiFlipList`
  around the table slides nothing when a group folds. A plain `tr` is not hidden.
- `ui-group-header` (`@joanroucoux/cairn-ui/group-header`): the header of a grouped card on a phone, with name, meta
  and a projected total. Collapsible, with a 20px chevron and a press scale (neither the scale nor the pointer cursor
  with `toggleDisabled`), or static.
- `ui-result-group` (`@joanroucoux/cairn-ui/result-group`): one source of a search, a two-tone heading over its rows,
  with a two-row skeleton, a message slot (`resultGroupMessage`) and an inline error whose retry has no icon.
- `ui-alert` `variant="info"`: a `--muted` box with an 18px info icon, `role="note"`.
- `ui-row` `trailing="chevron"`: a flush link row with a 16px `--subtle-foreground` chevron and a dimming hover. Rows
  without it are unchanged.
- `ui-back-link` `size="inline"` and the `button[ui-back-link]` selector: a 14px 500 muted back step, 18px chevron,
  44px high (36px with a mouse). A button host gets `type="button"` unless it sets its own.
- `ui-async` `retryIcon` input (default true): `false` draws a text-only retry in the `inline` variant.
- `ui-line-chart` `deltaSuffix`: a text shown after the change in the tooltip (for example "depuis le début"). It
  stays when the amount is masked.

### Changed

- `ui-dialog` has one three-zone structure: header `16 16 16 24`, body `20 24` (the only scroller), footer `16 24`;
  on a sheet `0 8 12 16`, `16` and `12 16` plus the safe area, under a handle. A hairline runs under the header and
  above the footer when `closeLabel` draws the cross. The `confirm` variant has one 24px padding and no hairlines,
  and an empty confirm footer has no top padding.
- `ui-dialog` is centred on a desktop and capped at `calc(100dvh - 96px)`; the cross icon is 22px in every dialog.
- `ui-dialog` opened while another modal is open (over a `ui-drawer`) draws a lighter `rgb(0 0 0 / 0.24)` veil over
  that one's; alone it keeps `rgb(0 0 0 / 0.36)`. It decides when it opens, with no input.
- `ui-dialog` width: the default stays `lg` (560px) and `confirm` defaults to 440px; `width` still takes `md`, `lg`
  or any CSS length.
- `ui-line-chart` shows its tooltip on a tap: `pointerdown` shows it, `pointermove` follows, `pointerleave` and
  `pointercancel` hide it. The plot is `touch-none` (was `touch-pan-y`), so a vertical swipe on the plot no longer
  scrolls the page; the page still scrolls everywhere else.
- `uiStaleLink` with `chevron`: the gap before the chevron is 4px on touch and 2px with a mouse (was 2px everywhere).
- `ui-toaster` is an inverted surface (`--primary-foreground` on `--primary`, no contour, menu shadow, 44px minimum
  height, 280 to 400px wide within the viewport minus 32px) with a 16px check icon, and it is centred at the bottom of
  the content area: from `64rem`, 24px from the bottom and centred between `--sidebar-width` (0 when the app does not
  set it) and the right edge; below, centred 8px above the tab bar as before. It was `--elevated`, bottom right.
- Stories and docs no longer use the Instruments samples: the `ui-table` `Instruments` story is removed, the
  `ui-empty` sample reads "Aucune ligne ne correspond à ...", the `ui-back-link` small story reads "Comptes". The
  Storybook favicon is the Cairn tile.

### Fixed

- `ui-toaster` shows above an open `ui-dialog` or `ui-drawer`: it is a `popover="manual"` in the top layer, shown
  again each time a message arrives. A modal that opens afterwards does not raise it again: the toast never covers a
  dialog's button. Behind a modal the page is inert, so the pause and the error cross do not work over an open modal.

## 0.8.2

### Changed

- The npm README opens with the Cairn UI banner.

## 0.8.1

### Added

- The npm page now carries a README: what the package is, how to install it, the stylesheets and the `@source`
  line to add, the `fonts.css` setup and the per-folder imports.
- The Storybook is published at https://joanroucoux.github.io/cairn-ui/ on every push to `main`.
- A GitHub Release is created for every `vX.Y.Z` tag, with the matching section of this changelog as its notes.

### Changed

- Stories and specs use fictional data. No component or style changes.

## 0.8.0

### Breaking

- The package root `@joanroucoux/cairn-ui` no longer exports anything. Each component folder is now its own
  entry point, imported as `@joanroucoux/cairn-ui/<folder>`. A consumer's bundler splits chunks per module: a
  single bundle, or a root barrel re-exporting the entries, put every component in the initial chunk. Moving to
  subpaths lets each lazy route pull in only the components it uses.
- Migration: replace `import { UiButton } from '@joanroucoux/cairn-ui'` with
  `import { UiButton } from '@joanroucoux/cairn-ui/button'`. The stylesheets under `@joanroucoux/cairn-ui/styles/*`
  are unchanged.

### Added

- `@joanroucoux/cairn-ui/control` (`UI_CONTROL`, `UiControl`, `UiControlError`) and, from
  `@joanroucoux/cairn-ui/input`, `CONTROL_BASE_CLASSES`, `CONTROL_SIZE_CLASSES` and `CONTROL_SURFACE_CLASSES` are now
  exported, because `select`, `choice-chips` and `field` import them across entry points. Only `UiControlError` was
  public before.

### Subpaths

Every symbol that was exported from the root now lives under exactly one subpath:

- `@joanroucoux/cairn-ui/action-bar`: `UiActionBar`
- `@joanroucoux/cairn-ui/alert`: `ALERT_VARIANTS`, `UiAlert`, `AlertVariant`
- `@joanroucoux/cairn-ui/amount`: `AMOUNT_MASKINGS`, `AMOUNT_NUMERICS`, `UI_AMOUNT_MASKED`, `UiAmount`, `AmountMasking`, `AmountNumeric`, `AmountFormatOptions`, `formatAmount`
- `@joanroucoux/cairn-ui/async`: `ASYNC_ALIGNS`, `ASYNC_STATES`, `ASYNC_VARIANTS`, `UiAsync`, `AsyncAlign`, `AsyncState`, `AsyncVariant`, `delayedState`
- `@joanroucoux/cairn-ui/avatar`: `AVATAR_SIZES`, `UiAvatar`, `UiAvatarLink`, `AvatarSize`
- `@joanroucoux/cairn-ui/back-link`: `BACK_LINK_SIZES`, `UiBackLink`, `BackLinkSize`
- `@joanroucoux/cairn-ui/badge`: `BADGE_SIZES`, `BADGE_VARIANTS`, `UiBadge`, `BadgeSize`, `BadgeVariant`
- `@joanroucoux/cairn-ui/button`: `BUTTON_SIZES`, `BUTTON_VARIANTS`, `UiButton`, `ButtonSize`, `ButtonVariant`
- `@joanroucoux/cairn-ui/card`: `CARD_PADDINGS`, `CARD_SURFACES`, `CARD_VARIANTS`, `UiCard`, `CardPadding`, `CardSurface`, `CardVariant`
- `@joanroucoux/cairn-ui/choice-chips`: `ChoiceChipOption`, `UiChoiceChips`
- `@joanroucoux/cairn-ui/control`: `UiControlError`, `UI_CONTROL`, `UiControl`
- `@joanroucoux/cairn-ui/delta`: `DELTA_EMPHASES`, `DELTA_SIZES`, `DELTA_WEIGHTS`, `UiDelta`, `DeltaEmphasis`, `DeltaSize`, `DeltaWeight`
- `@joanroucoux/cairn-ui/dialog`: `DIALOG_CLOSE_REASONS`, `DIALOG_LAYOUTS`, `DIALOG_WIDTHS`, `UiDialog`, `DialogCloseReason`, `DialogLayout`, `DialogWidth`
- `@joanroucoux/cairn-ui/donut`: `DonutSlice`, `UiDonut`
- `@joanroucoux/cairn-ui/empty`: `UiEmpty`
- `@joanroucoux/cairn-ui/external-link`: `UiExternalLink`
- `@joanroucoux/cairn-ui/fact`: `FACT_SIZES`, `FACT_SUB_TONES`, `UiFact`, `UiFacts`, `FactSize`, `FactSubTone`
- `@joanroucoux/cairn-ui/field`: `UiField`, `UiFieldLeading`, `UiFieldTrailing`
- `@joanroucoux/cairn-ui/filter-chips`: `FilterChipOption`, `UiFilterChips`
- `@joanroucoux/cairn-ui/input`: `CONTROL_SIZES`, `CONTROL_SURFACES`, `UiInput`, `UiTextarea`, `ControlSize`, `ControlSurface`, `CONTROL_BASE_CLASSES`, `CONTROL_SIZE_CLASSES`, `CONTROL_SURFACE_CLASSES`
- `@joanroucoux/cairn-ui/line-chart`: `AxisTicks`, `ChartPoint`, `TooltipSize`, `UiLineChart`
- `@joanroucoux/cairn-ui/menu`: `UiMenu`, `UiMenuItem`, `UiMenuTrigger`
- `@joanroucoux/cairn-ui/meter`: `METER_SIZES`, `METER_TONES`, `UiMeter`, `MeterSize`, `MeterTone`
- `@joanroucoux/cairn-ui/motion`: `UiFlipItem`, `UiFlipList`, `UiHighlight`, `injectReducedMotion`, `holdTransitionsUntilRendered`
- `@joanroucoux/cairn-ui/nav-item`: `UiNavItem`
- `@joanroucoux/cairn-ui/row`: `ROW_GAPS`, `ROW_PADDINGS`, `ROW_SIZES`, `UiListRow`, `UiRow`, `UiRowItem`, `UiRowTile`, `RowGap`, `RowPadding`, `RowSize`
- `@joanroucoux/cairn-ui/segmented`: `SEGMENTED_SIZES`, `UiSegmented`, `SegmentedOption`, `SegmentedSize`
- `@joanroucoux/cairn-ui/select`: `UiSelect`
- `@joanroucoux/cairn-ui/select-pill`: `UiSelectPill`
- `@joanroucoux/cairn-ui/skeleton`: `SKELETON_SHAPES`, `UiSkeleton`, `SkeletonShape`
- `@joanroucoux/cairn-ui/stale-link`: `STALE_LINK_SIZES`, `UiStaleLink`, `StaleLinkSize`
- `@joanroucoux/cairn-ui/stat`: `STAT_SIZES`, `UiStat`, `StatSize`
- `@joanroucoux/cairn-ui/switch`: `UiSwitch`
- `@joanroucoux/cairn-ui/tab-bar`: `UiTab`, `UiTabBar`
- `@joanroucoux/cairn-ui/table`: `CELL_BREAKPOINTS`, `GROUP_SIZES`, `SUB_TONES`, `TABLE_ROWS`, `UiCellSub`, `UiGroup`, `UiGroupCell`, `UiRowAction`, `UiRowLink`, `UiTable`, `UiTd`, `UiTh`, `UiTr`, `CellBreakpoint`, `GroupSize`, `SubTone`, `TableRow`
- `@joanroucoux/cairn-ui/toast`: `UiToaster`, `UiToasts`, `Toast`

## 0.7.2

### Added

- `uiStaleLink` `size` input: `caption` (default, 12/17) or `label` (14/20), both at weight 500, for the dashboard
  total's "1 cours en retard ›". The hit area stays 44px high, 40px with a mouse. `STALE_LINK_SIZES` and
  `StaleLinkSize` are exported.
- `ui-line-chart` `rangeKey` input (`string | null`, default `null`): when bound, a new series interpolates and
  fades "Départ" and the dashed line only if it comes with a new key. A new series under the same key (a reload
  after a buy) is drawn at once, with no fade. The key may change before its series arrives; the interpolation
  runs when the series does. Unbound, every new series interpolates, as before.
- `holdTransitionsUntilRendered()`: called in a constructor, it holds the transitions of the host and of everything
  inside it until two frames after its first render, through `data-ui-settling` and the matching rule of
  `styles/motion.css`. For a consumer element whose bound classes carry a transition.

### Changed

- `ui-button` (and the `ui-async` retry button) no longer fades its opacity when it becomes disabled, busy or
  enabled, and a `ui-segmented` option switches its label colour at once: MOUVEMENT.md animates neither. The press
  scale and the hover fill keep their transitions.
- `uiAvatarLink` draws its current-page halo as a background image, so it appears at once when the route changes;
  the hover glow keeps its 180 ms fade.
- `ui-nav-item` switches its active fill (now a background image) and its text colour at once on navigation, as
  MOUVEMENT.md §4.1 asks of the sidebar; only the hover fill keeps its 180 ms fade, and the press scale stays.
  `ui-tab` already switched at once (scale transition only); a story now checks it.

### Fixed

- Nothing transitions on page open any more. A route's elements are created a tick before their classes are bound,
  and a layout read in between (the router's scroll to the top, a view transition) turned the bound fill, colour
  or switch track into a 180 ms transition. `ui-button`, `ui-async`, `ui-back-link`, `ui-nav-item`, `ui-row`,
  `uiSwitch`, `ui-segmented` and `uiTable` now hold their transitions until rendered. Consumers already import
  `styles/motion.css`, which carries the rule.
- `ui-menu` items stay on one line, left aligned (`whitespace-nowrap`, `text-left`). The menu places itself from
  its layout size instead of its box scaled by the entry animation, and frees its right and bottom edges, so a
  menu opened beside the right edge of a phone no longer narrows and wraps a long label.

## 0.7.1

### Added

- `uiFlipItem`: marks an item of the nearest `uiFlipList` at any depth. Once one item is marked, the list follows
  its marked items instead of its direct children, so a page made of groups slides as one: put `uiFlipList` on the
  element around every group (the `table`, the page column) and `uiFlipItem` on each group heading and row. A
  removal then slides the rows below in the same group and the groups below. An item inside another item (a row
  inside a card) moves by its own share, the card carrying the rest. A destroyed item stays followed until it
  leaves the page (its `animate.leave` fade), and a live item that is briefly out of the list is followed again
  once back.
- `ui-dialog` `busy` input (boolean, default `false`): while an action runs, Escape, a click on the backdrop and
  a drag of the sheet leave the dialog open, the cross is disabled and the dialog carries `aria-busy`. The native
  `cancel` and the Escape `keydown` are prevented, and a close the platform makes without asking reopens the
  dialog. The owner disables its own buttons and still closes it through `open`.
- `ui-tab-bar` publishes its height as `--tab-bar-height` (`calc(52px + env(safe-area-inset-bottom))`) on the
  root element while it is on the page. Use it instead of restating 52px for anything that must clear the bar,
  e.g. `pb-(--tab-bar-height)`.

### Changed

- `uiFlipList` slides only when an item is added or removed. A change inside an item (a row that grows, content
  toggled in a cell) re-measures without sliding, as MOUVEMENT.md asks of layout changes. A list without
  `uiFlipItem` keeps following its direct children, as in 0.7.0.
- `ui-toaster` and `ui-action-bar` sit above `var(--tab-bar-height)`, falling back to the former
  `calc(52px + env(safe-area-inset-bottom))` when no tab bar is on the page.

### Fixed

- `uiFlipList` measures every item from the top of the list itself, no longer from the nearest positioned
  ancestor: a list that moved on the page without resizing (the holdings list when the detail panel lays out)
  slides by the gap only, not from a stale place. Containers no longer need `position: relative` for it; drop
  the `relative` added as a workaround. Positions leave out the translate of any animation running inside the
  list (a slide in progress, an enter fade-up). A move interrupted by the next change restarts from where the
  item is displayed.
- `uiHighlight` and `animate.enter` on the same element both play: the highlight starts on the next frame and,
  while the element or a painted cell still runs a finite animation of its own, once that animation has
  finished, waiting no longer than `--duration-base`. Angular kept the 1400 ms highlight as the longest
  animation and dropped the enter class after one frame. The enter fade no longer needs to sit on an inner
  element.
- `uiStaleLink`: the link keeps its 12/17 caption size but now extends its hit area with a `::before` pseudo-element to 44 px high (40 px with `pointer: fine`), centred on the text, so it meets the touch target of the handoff. Its `::after` chevron is unchanged.

## 0.7.0

Motion release: every animation of the Cairn V3 handoff (MOUVEMENT.md), on shared tokens, with a reduced-motion path.

### Upgrade note

Import the new motion stylesheet after `theme.css`:

```css
@import '@joanroucoux/cairn-ui/styles/tokens.css';
@import '@joanroucoux/cairn-ui/styles/theme.css';
@import '@joanroucoux/cairn-ui/styles/motion.css';
```

The skeleton pulse keyframes moved there: without `motion.css`, `ui-skeleton` no longer pulses and the spinners no
longer turn.

### Added

- Motion tokens in `tokens.css`: `--duration-spin`, `--duration-highlight`, `--toast-duration`, with slower or shorter
  values under `prefers-reduced-motion`. `theme.css` sets the default transition curve and duration and adds the
  `animate-cairn-spin` and `animate-cairn-pulse` utilities.
- `styles/motion.css`: the `cairn-spin`, `cairn-pulse`, `cairn-fade-in` and `cairn-fade-out` keyframes, the
  `ui-enter-fade`, `ui-enter-fade-up`, `ui-enter-panel` and `ui-leave-fade` classes for Angular's `animate.enter` and
  `animate.leave`, the root view transition and the theme-switch rule.
- `injectReducedMotion()`: a signal that follows `prefers-reduced-motion` live.
- `delayedState()`: a skeleton appears only after 150 ms and then stays at least 400 ms; `ui-async` uses it.
- `ui-toaster` and the `UiToasts` service: one confirmation message at a time, paused on hover and focus.
- `uiHighlight`: scrolls a changed element into view, holds the `--soft` fill, then fades it back.
- `uiFlipList`: slides the remaining children of a list into place when one is inserted or removed.
- `uiStaleLink`: a caption link in the stale tone, with an optional chevron.
- `ui-empty`: a centred empty state with a title, a hint and an action slot.
- `ui-row`: `busy` (spinner, `aria-busy`, clicks swallowed) and `unavailable` (half opacity, no hover or press,
  `aria-disabled`, clicks swallowed).
- `ui-alert`: `fadeIn` (default on). Turn it off for an alert that is part of the page as it opens, such as an
  error state after a load: it then shows without motion.
- `ui-action-bar` publishes its height as `--action-bar-height` on the root element while it is on the page.
- `ui-dialog`: a `closed` output that fires after the exit with its reason (`DialogCloseReason`), drag down to dismiss
  the sheet, and a plain fade under reduced motion.

### Changed

- Press, hover and focus sweep: rows, tabs, nav items, segmented options, buttons, avatars, back links, the async
  retry, the dialog cross, chips, table rows and legend rows scale on press over `--duration-press` (their transition
  lists name `scale`, the property Tailwind's `scale-*` utilities write) and fill on hover over `--duration-fast`. The
  focus ring never transitions: menu items, the field reveal button and the switch only fade their colours.
- `ui-button` loading spinner is centred over the label, which keeps its width and its accessible name. The projected
  content is now wrapped in a `<span class="contents">`: a consumer selector such as `[ui-button] > svg` or a
  `:first-child` on the button content no longer matches; target `[ui-button] > span > svg` instead.
- `ui-menu` scales in from `--enter-scale` and back on desktop; the sheet fades without sliding under reduced motion.
- `ui-field` errors and `ui-alert` fade in, `ui-alert` fades out.
- `ui-toaster` sits 8px above `ui-action-bar` when one is on the page below 64rem, instead of covering its actions.
- `uiHighlight` honours `scroll-margin-bottom` as well as `scroll-margin-top`: a row under the tab bar or the action
  bar counts as off screen and is scrolled out.
- Under reduced motion the root view transition is off (no cross-fade on a page change, in the app or across
  documents).
- `ui-line-chart` morphs from the drawn shape to the new range over `--duration-base`, never on mount, and fades the
  start label and dashed line around it. A new array with the same values, reduced motion or a `0ms` token shows the
  new series at once.
- `ui-donut` scales the hovered slice and dims the others instead of thickening the stroke; under reduced motion
  it only dims.
