# AGENTS.md

Guidance for AI coding agents working in this repository. See the [README](README.md) for the full project overview.

## Project

Cairn UI, the Angular 22 design system published as `@joanroucoux/cairn-ui`: a component library (`projects/ui`, standalone components, zoneless, signals, prefix `ui`) developed and documented through Storybook, which is also deployed to GitHub Pages (https://joanroucoux.github.io/cairn-ui/). There is no application: Storybook is the only dev surface.

`projects/mcp` holds the MCP server that describes the library to coding agents, published separately as `@joanroucoux/cairn-ui-mcp`, and the generator of `mcp-manifest.json`, the machine-readable description of the library the server answers from.

Package manager: **pnpm** (version pinned in the `packageManager` field of package.json). Node 24 (`.nvmrc`).

## Commands

| Command                      | Purpose                                                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `pnpm install`               | Install deps                                                                                               |
| `pnpm start`                 | Storybook dev server (http://localhost:6006)                                                               |
| `pnpm run test:coverage`     | Unit tests with coverage                                                                                   |
| `pnpm run build`             | Library build (ng-packagr -> `dist/ui`), then `generate:manifest`                                          |
| `pnpm run generate:manifest` | Writes `dist/ui/mcp-manifest.json`, or lists what keeps it from being complete and fails                   |
| `pnpm run test:mcp`          | Typecheck and unit tests of `projects/mcp`, with coverage                                                  |
| `pnpm run build:mcp`         | MCP server build (-> `dist/mcp`), bundling `dist/ui/mcp-manifest.json`: run `build` first                  |
| `pnpm run build-storybook`   | Static Storybook build (-> `storybook-static/`)                                                            |
| `pnpm run test:storybook`    | Story tests in Chromium through the Vitest addon (needs Chromium: `pnpm exec playwright install chromium`) |
| `pnpm run lint`              | ESLint (includes Sheriff module-boundary rules)                                                            |
| `pnpm run format`            | Prettier write                                                                                             |
| `pnpm run format:check`      | Prettier check                                                                                             |

Before considering a change done, run the same pipeline as CI: `format:check`, `lint`, `test:coverage`, `test:mcp`, `build`, `build:mcp`, `build-storybook`, `test:storybook`.

## Architecture

- `projects/ui/<component>/`: one folder per component, `<name>.ts` + `<name>.spec.ts` + `<name>.stories.ts` co-located, no `.component`/`.directive` suffixes.
- **One folder, one ng-packagr entry point.** Each component folder holds an `ng-package.json` (`{ "lib": { "entryFile": "index.ts" } }`) and an `index.ts` exporting its public symbols. Consumers import `@joanroucoux/cairn-ui/<folder>`; a new component gets its own `ng-package.json` + `index.ts`. Cross-entry imports in production code, specs and stories go through the package path (`@joanroucoux/cairn-ui/motion`, resolved by `paths` in the root `tsconfig.json`), never a relative `../<folder>/...`. Imports inside a folder, `./internal/...` included, stay relative. A symbol another entry needs must be exported from `index.ts`, so it becomes public.
- `projects/ui/src/public-api.ts`: the primary entry point, required by ng-packagr, which **exports nothing** on purpose: a root barrel (or a single fesm) forces every component into the consumer's initial chunk, defeating esbuild's per-module splitting. Never export an entry from it.
- `projects/ui/styles/tokens.css`: the design tokens, shipped as a package asset (`dist/ui/styles/tokens.css`). It must stay a **pure token sheet**: no resets, no element styles. Preview-only chrome belongs in `.storybook/preview.css`.
- `projects/ui/docs/`: Storybook "Foundations" MDX pages (overview, colors, motion, typography).
- `projects/ui/README.md`: the README shown on the npm page. ng-packagr copies it into `dist/ui`, so it uses absolute URLs (npm does not resolve relative links) and must stay consistent with the root README's Setup section.
- `docs/github/banner-light.png`, `banner-dark.png`: the README banner (from the Cairn design handoff, cairn-ui variant).
- Module boundaries are enforced at lint time by Sheriff ([sheriff.config.ts](sheriff.config.ts)): **components never import each other**, shared building blocks get their own module. Each module's `index.ts` is its public surface and the ng-packagr entry (not an import shortcut inside the folder); private files go in an `internal/` subdirectory. Two kinds of `depRules` exceptions exist: shared building blocks (`control` for the token and error shape, `input` for the control classes reused by `select` and `choice-chips`, `motion` for `injectReducedMotion` and `holdTransitionsUntilRendered`, `amount` for `UiAmountText` and `speakAmount`, which `donut`, `line-chart` and `group-header` use to speak masked and missing amounts, `scroll` for `injectScrollState`, which `app-bar`, `tab-bar` and `action-bar` read, `announcer` for `UiAnnouncer`, the one hidden live region that `empty`, `result-group` and `alert` speak through), and grants so a spec or story can render a sibling component. Sheriff has no test-only lens, so the latter also open the production import surface.
- The palette is **monochrome**: `--primary` carries no hue, which leaves `--positive`,
  `--negative` and `--stale` as the only colors in the interface. Their light values are darker
  than their dark values on purpose: a green that reads at 7.76:1 on near-black only reaches
  4.07:1 on white. The role is fixed across schemes, never the hex. Measured ratios live in
  `projects/ui/docs/colors.mdx`; `projects/ui/src/tokens.spec.ts` guards the token names.

## MCP server and manifest

`projects/mcp/generator/` reads `projects/ui` statically, with the TypeScript compiler API, and writes `mcp-manifest.json` (shape and `MANIFEST_SCHEMA_VERSION` in `projects/mcp/src/manifest.ts`). `pnpm run build` runs it after ng-packagr, so the file ships inside the UI package (`@joanroucoux/cairn-ui/mcp-manifest.json`) and always describes the version it was published with. It is never committed.

- **Sources.** Per entry point: the exports of `index.ts`; for each component or directive its selector, `exportAs`, `input()`/`model()`/`output()` signals (type, default, alias), `<ng-content>` slots, JSDoc description and `@example`s; the services and their public members; the functions, constants and types. Per stories file: the title, the description split into summary, **When to use**, **When not to use** and **Accessibility**, and the `argTypes` descriptions. Plus the tokens of `styles/tokens.css` (values, media overrides, the utility `theme.css` derives), their roles from the `tokens` array of `docs/colors.mdx`, the Foundations MDX pages as Markdown (JSX tables become Markdown tables, rows mapped over an exported array included), the use of each `--text-*` token from the `sizes` array of `docs/typography.mdx`, and the Setup section of `projects/ui/README.md`.
- **It is also a documentation lint.** The build fails on an exported component, directive or service without a JSDoc description and an `@example`, a function without a description, an entry with a component and no stories, a description missing one of its sections, an `argType` without a static description, a role in `colors.mdx` or `typography.mdx` for a token `tokens.css` does not declare, or a Foundations MDX block it cannot convert (an `export` that is neither a capitalized component nor an array a table renders, a lowercase JSX block other than `<table>`, a table cell holding an expression): nothing is dropped silently, only capitalized components (swatches, samples) go.
- **Everything it reads must be static**: string literals and template literals without `${}` in story metas, string selectors, `as const` arrays for variant lists.
- A symbol exported only so a sibling entry can use it (`ModalClose`, the `CONTROL_*_CLASSES`) carries `@internal` in its JSDoc, which keeps it out of the manifest.
- **The server** (`projects/mcp/src/`) is a stdio MCP server on `@modelcontextprotocol/sdk`: read-only tools (`cairn_get_setup`, `cairn_list_components`, `cairn_get_component`, `cairn_search`, `cairn_get_tokens`, `cairn_get_foundation`) and the matching `cairn://` resources, all rendered from the manifest (`render.ts`). It reads, in order, the `--manifest` path, the manifest of the `@joanroucoux/cairn-ui` installed in the client's project (walking up `node_modules` from the working directory, so the answers match the version the project builds against), then the snapshot `build:mcp` bundles into `dist/mcp/manifest/`. A library older than the manifest, or a schema it does not read, is skipped with a warning on stderr that the server also puts in its instructions and at the top of `cairn_get_setup`, so the agent knows the answers may not match the project.
- Its specs drive it through the SDK's `InMemoryTransport`, over a fixture manifest (`src/fixture.ts`) for the edge cases and over the manifest generated from `projects/ui` to check that every entry renders.
- `projects/mcp` is plain Node, not Angular: ES modules run by Node's type stripping (`erasableSyntaxOnly`, relative imports end in `.ts`), Vitest instead of the Angular test builder, 100% coverage enforced on all four metrics. Sheriff keeps it from importing `projects/ui`: it reads the library's files, never its code.

## Conventions

- Everything in the repo is written in **English** (code, comments, docs, commit messages).
- Commits follow [Conventional Commits](https://www.conventionalcommits.org), enforced by commitlint. lint-staged formats and lints staged files on commit.
- OnPush is Angular 22's default change detection: do **not** add `ChangeDetectionStrategy.OnPush` to components.
- Selectors use the `ui` prefix. Prefer attaching to native elements (Material-style): `button[ui-button]`, `input[uiInput]` (attribute components/directives keep native semantics, a11y and forms support for free); use element selectors (`ui-badge`) only when there is no native host.
- Signal `input()`s + `host: { '[class]': 'classes()' }` with a `computed()` mapping variant/size records to class strings. No decorators (`@Input`, `@HostBinding`).
- Styling is Tailwind-in-template: arbitrary-value utilities consuming the tokens (`bg-(--primary)`, `border-(--border)`). Components never hardcode colors.
- `verbatimModuleSyntax` is enabled: type-only imports must use `import type { X }` or `import { type X }`.
- `console` is forbidden everywhere (ESLint).
- Dependabot runs monthly with a 7-day cooldown. Minor and patch updates merge themselves through `.github/workflows/dependabot-auto-merge.yml` once the required checks pass, and majors are reviewed by hand. The README names major versions only, since the exact ones live in the manifests Dependabot bumps.

## Storybook

- Stories are CSF3, co-located with their component, with manual `argTypes` (compodoc is not used). Attribute-selector components need a `render` with a `template` and a `moduleMetadata` decorator.
- Compodoc being off, Storybook infers no prose: every component carries a `parameters.docs.description.component` and every `argType` a `description`, or the Docs page ships an empty props table. Descriptions follow one shape, taken from `@grafana/ui`: a sentence saying what the component is, then **When to use**, **When not to use** and **Accessibility** as `####` sections.
- Test utilities (`fn`, `userEvent`, `within`, `expect`) are imported from the **`storybook/test`** subpath.
- `autodocs` is enabled globally via `tags` in `.storybook/preview.ts`: do not re-tag individual stories with it.
- The sidebar is documentation: a `Default` story whose args drive every control, then a few main cases, none with a `play`. No story per viewport, theme or app screen: the toolbars cover those. A `play` that needs a real browser (layout, computed style, media queries, transitions, top layer, pointer drag) lives in a story tagged `['!dev', '!autodocs']`, hidden from the sidebar and Docs but still run by the Vitest addon. Behavior jsdom can check goes in the component spec, not in a story.
- The theme control is `withThemeByDataAttribute` stamping `data-theme` on `<html>`; tokens resolve via `light-dark()`. Never bypass it with story-level colors. `system` is the default and maps to an **empty** attribute value, which is what lets `:root`'s own `color-scheme: light dark` decide.
- That control only reaches the preview iframe. Storybook's own chrome (sidebar, toolbar, Docs prose and tables) is styled by Storybook, so `.storybook/theme.ts` restates the tokens as a `ThemeVars`, applied to the manager in `.storybook/manager.ts` and to Docs pages through `parameters.docs.theme`.
- Both read `getPreferredColorScheme()` once at load, so **the chrome follows the OS and the toolbar drives the stories**. The two halves always agree with each other, which is the point: a light Docs page beside a dark sidebar is what this replaced. `@grafana/ui` splits it the same way.
- **Do not try to make the chrome follow the toolbar.** It was measured, not assumed: once the manager is running neither `setConfig` nor `api.setOptions` re-themes it, and a Docs page never re-renders on a globals change, so even a getter on `docs.theme` is read only once. What is left is a custom `docs.container`, which is a React component this repo will not own and which would not fix the sidebar anyway, or reloading the window on every switch, which was tried and felt worse than the problem.
- Should a globals listener ever be needed in the manager, it is `addons.register('id', (api) => api.on('updateGlobals', ...))`. `addons.getChannel().on('updateGlobals')` receives nothing there.
- Editing a color in `styles/tokens.css` means editing its twin in `.storybook/theme.ts`, otherwise the chrome and the components drift apart.
- Interaction tests are `play` functions, run by `@storybook/addon-vitest` in Vitest browser mode (Chromium through Playwright, `.storybook/vitest.config.mts`, `.storybook/vitest.setup.ts`) on the stories sources, with no built Storybook needed. Two Vitest projects run every story: `storybook` (the OS scheme) and `storybook-dark` (`.storybook/vitest.setup.dark.ts`, which reuses the light setup and adds `initialGlobals: { theme: 'dark' }`), so a dark-only contrast failure breaks the build. A focus guard (`afterEach` annotation in `vitest.setup.ts`) focuses every tabbable element of the story with `focusVisible`, plus menu items, and fails the story listing each one whose computed `outline-style` is `none` or `outline-width` is 0 on itself and on its `::before` and `::after`; elements inert behind a modal are skipped. A cursor guard (`afterEach` in the same file) fails the story listing every enabled clickable element (button, link, summary, select, checkbox, radio, menu item, tab, option, switch, `role="button"`) whose computed `cursor` is not `pointer`; elements inside `aria-disabled="true"` and Storybook's own `.sb-wrapper` are skipped. Every story tagged `test` (the default) is one test, hidden stories included, and an axe violation fails it (`a11y.test: 'error'`). `projects/ui/**/*.stories.ts` stays out of `ng test`, which only runs specs.
- Foundations MDX pages live in `projects/ui/docs/` and use `Meta` from `@storybook/addon-docs/blocks`. `Overview` is the landing page and is pinned first by `storySort`.

## Testing

- Component tests use Angular Testing Library (`render`, `screen`, `userEvent`) with template-string rendering (`render('<button ui-button>...</button>', { imports: [UiButton] })`): query by role or label, not by CSS selectors. jest-dom matchers are set up in `projects/ui/src/test-setup.ts`.
- Cover every variant/size branch of the class-record maps: that is what keeps coverage at 100%.
- Lines and branches are at 100% and must stay there; statements and functions sit just under it, because Angular attributes some generated code (the `forwardRef` arrows in decorator metadata, the `contentChild` query factory) to source positions no test can reach. A drop in **lines** is a real gap; a drop in statements alone, with lines still at 100%, is not. `coverageThresholds` in angular.json enforces statements 85, branches 80, functions 70, lines 85. `*.stories.ts` files are excluded from coverage (`coverageExclude` in angular.json).

## Release

The library is published to npm by [release.yml](.github/workflows/release.yml) through npm trusted publishing (OIDC, no token). Never run `npm publish` by hand.

1. In a PR, bump `version` in `projects/ui/package.json` and add the entry to `projects/ui/CHANGELOG.md`.
2. Merge the PR into `main`.
3. Push the tag `vX.Y.Z` on the merge commit. The workflow checks that the tag equals `v` + the library version and that the commit is on `main`, runs the CI checks, builds, then publishes `dist/ui` with provenance.
4. A second job of `release.yml` creates the GitHub Release for the tag, using the `## X.Y.Z` section of `projects/ui/CHANGELOG.md` as its notes (the heading must be exactly `## X.Y.Z`, or the job fails). It also fails if a release for the tag already exists.

The MCP server is released on its own by [release-mcp.yml](.github/workflows/release-mcp.yml), the same way: bump `version` in `projects/mcp/package.json`, add the `## X.Y.Z` entry to `projects/mcp/CHANGELOG.md`, merge, then push the tag `mcp-vX.Y.Z` on the merge commit. The workflow checks the tag and `main`, runs format, lint, `test:mcp`, `build` and `build:mcp`, publishes `dist/mcp`, and creates a GitHub Release that is not marked latest, so the badge stays on the library. The snapshot it bundles is the library at that commit, labelled with the version of `projects/ui/package.json`: release the server right after a UI release, not between two.

The very first release needs a one-time bootstrap, because npm only accepts a trusted publisher on a package that exists. The maintainer runs `pnpm run build && pnpm run build:mcp`, sets the version in `dist/mcp/package.json` to `0.0.0` and publishes `dist/mcp` once by hand with a token (`npm publish --access public`), then configures `release-mcp.yml` as the trusted publisher of the package on npmjs.com. Only then is `mcp-v0.1.0` pushed: the workflow publishes `0.1.0`, which is why the placeholder must not be `0.1.0`. This is the one exception to "never run `npm publish` by hand".

The Storybook is deployed to GitHub Pages by [storybook.yml](.github/workflows/storybook.yml) on every push to `main` (and on manual dispatch). It does not wait for CI: CI and the deploy run side by side on the same push.

## Gotchas

- `typescript` is pinned to `~6.0.2`: TypeScript 7 breaks `typescript-eslint` (via `ts-api-utils`). Do not bump until typescript-eslint supports TS 7. (This is also why the Storybook framework is `@storybook/angular-vite`: the webpack `@storybook/angular` peer range only allows TS <= 5.)
- `pnpm-workspace.yaml` `allowBuilds` is required for native postinstall scripts (esbuild, ...): do not remove it.
- `fonts.css` must be loaded by the consumer's own build (a Vite import in `.storybook/preview.ts`, an `angular.json` `styles` entry in an app), never through Tailwind's `@import`, which does not rebase its `url()`s.
- jsdom ships the Popover API's default stylesheet (`[popover]:not(:popover-open) { display: none }`) but neither its JS methods nor the `:popover-open` pseudo-class those rules key off; `test-setup.ts` shims `showPopover`/`hidePopover` by flipping an inline `display` instead, which wins over that UA rule regardless of the pseudo-class.
- Since jsdom 30.1.2, `focus()` is a no-op inside a `display: none` subtree, as in a browser. A spec that removes `showPopover` to simulate a browser without the Popover API must also set `display: block` on the popover host, because jsdom's `[popover]` UA rule keeps hiding it.
- jsdom parses `:modal` but never matches it. `test-setup.ts` records the dialogs its `showModal()` shim opened and answers `dialog.matches(':modal')` from that record; `querySelector('dialog:modal')` still finds nothing in a spec, so code asks `matches` on each open dialog.
- `UiMenu.close()` only calls `hidePopover()` when the menu was open: `hidePopover()` throws on a closed popover, and it fires the `toggle` event that calls `close()` again.
- Content inserted into the DOM together with its live role (`role="alert"`, `role="status"`, `aria-live`) is not announced: the region must exist before its text changes. Announce through `UiAnnouncer`, or put the text in a region that was already present before the change (`ui-field` keeps a persistent `sr-only` `aria-live` span for its error).
- Tab and Shift+Tab in a `UiMenu` must not `preventDefault`: `close()` focuses the trigger synchronously from the keydown, then the browser's default action moves focus to the element after (or before) the trigger. Escape keeps `preventDefault`. The story proving it presses keys with `userEvent` from `vitest/browser` (real input); the simulated one of `storybook/test` fails Shift+Tab.
- Never split visual and DOM order (`flex-col-reverse`, `flex-row-reverse`, `order-*`): the Tab order follows the DOM. The dialog footer stacks in DOM order on a sheet.
- The required status check `ci` is the gate job at the end of `ci.yml`, not a build job: a new CI job must be added to its `needs`, or its failure will not block a merge.
- GitHub Actions in `.github/workflows/` are pinned by commit SHA (Dependabot keeps them updated). When adding one, pin it the same way.
- npm consumers of the published library must add `@source '../node_modules/<pkg>'` to their Tailwind CSS: templates in `node_modules` are not scanned by default. Keep this documented in both READMEs (root and `projects/ui/README.md`).
- `projects/mcp/package.json` repeats, for npm, the exact versions of `@modelcontextprotocol/sdk` and `zod` the root installs. Dependabot only bumps the root: `src/package.spec.ts` fails until the copy follows.
- Nothing in `projects/mcp/src` may write to stdout: it carries the MCP protocol, and `console` is forbidden anyway. Report through `process.stderr.write`.
- The root `package.json` is private and its version is not used: the library's version lives in `projects/ui/package.json` and is bumped manually, with `projects/ui/CHANGELOG.md`, in the release PR (see Release). `projects/ui/CHANGELOG.md` is listed in `ng-package.json` assets and ignored by Prettier.
- Angular's zoneless scheduler calls `requestAnimationFrame` itself during bootstrap: assert on the rendered output, never on a count of animation frames.
- Storybook reads a story's `tags` statically from its own object literal: tags that arrive through a spread (`...helper()`, `...OtherStory`) are ignored, and the story stays in the sidebar. Write `tags: ['!dev', '!autodocs']` in each hidden story, then check `storybook-static/index.json`.
- A story's viewport is set by `globals.viewport` (`{ value: '<key>', isRotated: false }`) plus `parameters.viewport.options` declaring that key with `styles.width` and `styles.height`: the Vitest addon looks the key up and resizes the page, and falls back to 1200x900, without a word, when no viewport is selected or the key is missing from `options`. A bare `parameters.viewport: { width, height }` does nothing. Only hidden stories carry one, through a per-file constant named after the device (`PHONE`, `DESKTOP`, `TABLET`, `PHONE_420`...) spread into the story.
- Under Vitest the preview layout is not applied: `.storybook/vitest.setup.ts` restores the 1rem body padding of `layout: 'padded'` and scrolls the page back to the top after each story, so a leftover smooth scroll cannot end inside the next one.
- `.storybook/vitest.setup.ts` calls `setProjectAnnotations` itself, so the Vitest addon skips its automatic provisioning: an addon with preview annotations added to `.storybook/main.ts` must also join that list, or its behavior is missing from the story tests.
- Tailwind finds classes by scanning for literal strings: write every class in full in the source, never build one by joining a prefix in code (the `pointer-fine:supports-[appearance:base-select]:` list of `select.ts` repeats its prefix on purpose).
- `.storybook/preview-head.html` paints the preview background inline: `preview.css` arrives with the JS bundle, so without it every preview reload flashes white. Keep it in step with the desktop `--ambient-base`.
- Text tokens clear 4.5:1 on `--background`, `--card`, `--elevated`, `--muted`, on `--soft` over `--background` and `--card`, on the ground (desktop value and the below-64rem value, black in dark), and on `--glass-fill`, `--glass-regular` and `--glass-thick` over those grounds, `--glass-fill` and `--glass-regular` also over `--card`; `tokens.spec.ts` computes it, so a token edit that breaks it fails the test (ratios in `docs/colors.mdx`). The same spec keeps `--control-border` and `--ring` at 3:1 or more on the same surfaces (WCAG 1.4.11).
- Never transition or animate an element that carries `backdrop-filter`: the blur flickers and is recomputed every frame. Put the glass on an inner panel and animate the outer element.
- Content is solid (`surface-card`); glass is only the chrome (`glass-regular`) and the sheets (`glass-thick`). Glass contrast is guarded against the worst ground in `tokens.spec.ts`: a token change that fails it must be tuned, never skipped.
- `glass-fill` sets `background-color`: on an element whose transition list includes `background-color`, use the `bg-[image:linear-gradient(...)]` form with hand-written fallbacks.
- Tailwind 4's preflight leaves `<button>` at `cursor: default`: every clickable element a component renders carries `cursor-pointer`, and so does every raw `<button>` a story renders, or the cursor guard fails it.
- In Tailwind 4, never pair `outline-none` with a `focus-visible:outline-*` ring on one element: `outline-none` sets `outline-style: none` and the ring only sets the width, so no ring is drawn. Keep `outline-none` on `tabindex="-1"` targets and `<dialog>` hosts only.
- A focus ring must be an outline, never a box-shadow alone, because forced colors removes shadows. A shadow ring is fine next to `focus-visible:outline-2 focus-visible:outline-transparent` (see `CONTROL_BASE_CLASSES`).
- Forced colors drops box-shadow and background, so every boundary drawn by a shadow needs `forced-colors:border` and every selected, checked, pressed or current state needs a system Highlight indicator (the `Highlight` / `HighlightText` fill pair with `forced-colors:forced-color-adjust-none`, an outline or text). Write the pair with the trailing `!` (`forced-colors:bg-[color:Highlight]!`), because hover, focus and press backgrounds (`hover:bg-(--glow)`) out-specify a plain `forced-colors:` utility. Children of an item with adjust none keep their authored fills, strokes and focus outline colors: reset them (`forced-colors:[&_*]:bg-transparent`, `forced-colors:stroke-current`, `forced-colors:focus-visible:outline-[color:HighlightText]`). Interactive control boundaries use `--control-border` (3:1), dividers and cards keep `--border`.
- A merge made with `GITHUB_TOKEN` triggers no `push` workflow, which is why `dependabot-auto-merge.yml` uses the `DEPENDABOT_MERGE_TOKEN` secret when it exists. That secret only reaches runs Dependabot itself triggered, so the job checks `github.actor`: a branch update or a fix pushed by anyone else would otherwise re-arm auto-merge with `GITHUB_TOKEN`, and the merge would never build or deploy `main`.
