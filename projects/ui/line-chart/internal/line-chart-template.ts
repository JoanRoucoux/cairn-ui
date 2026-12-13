export const LINE_CHART_TEMPLATE = `
  <div class="relative h-full">
    <svg
      #svgRef
      class="rounded-control block h-full w-full touch-none overflow-visible focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ring)"
      role="img"
      [attr.aria-label]="label()"
      [attr.height]="effectiveHeight()"
      [attr.tabindex]="sparkline() ? null : 0"
      [attr.viewBox]="'0 0 ' + effectiveWidth() + ' ' + effectiveHeight()"
      [attr.width]="effectiveWidth()"
      (focusout)="onPointerLeave()"
      (keydown)="onKeydown($event)"
      (pointercancel)="onPointerLeave()"
      (pointerdown)="onPointerMove($event)"
      (pointerleave)="onPointerLeave()"
      (pointermove)="onPointerMove($event)"
    >
      @if (shown(); as shape) {
        @if (area()) {
          <defs>
            <linearGradient x1="0" x2="0" y1="0" y2="1" [attr.id]="areaId">
              <stop offset="0" stop-opacity="0.18" style="stop-color: var(--foreground)" />
              <stop offset="1" stop-opacity="0" style="stop-color: var(--foreground)" />
            </linearGradient>
          </defs>
          <path
            #areaRef
            class="forced-colors:hidden"
            data-chart-area
            stroke="none"
            [attr.d]="areaFor(shape)"
            [attr.fill]="'url(#' + areaId + ')'"
          />
        }

        <path
          #lineRef
          class="stroke-(--foreground)"
          data-chart-line
          fill="none"
          stroke-linecap="round"
          stroke-linejoin="round"
          [attr.d]="shape.line"
          [attr.stroke-width]="sparkline() ? 1.5 : 2"
        />

        @if (!sparkline()) {
          <line
            class="stroke-(--border) transition-opacity ease-(--ease-out)"
            data-chart-start-line
            stroke-dasharray="3 4"
            stroke-width="1"
            x1="0"
            [attr.x2]="effectiveWidth()"
            [attr.y1]="shape.start.y"
            [attr.y2]="shape.start.y"
            [class]="startFade()"
          />

          @if (startLabelInfo(); as info) {
            <text
              class="text-caption fill-(--subtle-foreground) tabular-nums transition-opacity ease-(--ease-out)"
              data-chart-start-label
              [attr.text-anchor]="info.placement.anchor"
              [attr.x]="info.placement.x"
              [attr.y]="info.placement.y"
              [class]="startFade()"
            >
              {{ info.label }}
            </text>
          }

          <circle
            #endRef
            class="fill-(--foreground) stroke-(--card) [paint-order:stroke]"
            data-chart-end
            r="4"
            stroke-width="6"
            [attr.cx]="shape.end.x"
            [attr.cy]="shape.end.y"
          />

          @for (tick of ticks(); track tick.t; let index = $index; let first = $first; let last = $last) {
            @if (tickTexts()[index]; as label) {
              <text
                class="text-caption fill-(--subtle-foreground) tabular-nums"
                data-chart-axis-tick
                [attr.text-anchor]="first ? 'start' : last ? 'end' : 'middle'"
                [attr.x]="tick.x"
                [attr.y]="effectiveHeight() - 4"
                [class]="label.classes"
              >
                {{ label.text }}
              </text>
            }
          }

          @if (active(); as point) {
            <line
              class="stroke-(--border)"
              data-chart-crosshair
              stroke-width="1"
              y1="0"
              [attr.x1]="point.x"
              [attr.x2]="point.x"
              [attr.y2]="plotHeight()"
            />
            <circle
              class="fill-(--foreground) stroke-(--card) [paint-order:stroke]"
              data-chart-active
              r="5"
              stroke-width="6"
              [attr.cx]="point.x"
              [attr.cy]="point.y"
            />
          }
        }
      }
    </svg>

    @if (active(); as point) {
      @if (tooltip() === 'date') {
        <p
          #dateRef
          aria-hidden="true"
          class="text-caption pointer-events-none absolute -top-5 whitespace-nowrap text-(--muted-foreground)"
          data-chart-cursor-date
          [style]="dateStyle(point)"
        >
          {{ timeFormat()(point.t) }}
        </p>
      } @else {
        <div
          aria-hidden="true"
          class="rounded-container pointer-events-none absolute bg-(--elevated) py-2 whitespace-nowrap [font-variant-numeric:var(--numeric)] shadow-[0_4px_16px_rgb(0_0_0/0.12),inset_0_0_0_1px_var(--border)] forced-colors:border"
          data-testid="chart-tooltip"
          [class]="tooltipClasses().box"
          [style]="tooltipStyle(point)"
        >
          <p class="font-medium text-(--foreground)" [class]="tooltipClasses().value">
            <ui-amount-text [text]="tooltipFormat()?.(point) ?? valueFormat()(point.v)" />
          </p>
          @if (tooltipDelta()) {
            <p data-chart-delta [class]="deltaClasses(point)">
              <ui-amount-text [text]="deltaFormat()(deltaFor(point))" />{{ spacedDeltaSuffix() }}
            </p>
          }
          <p class="text-caption text-(--subtle-foreground)" data-chart-date>{{ timeFormat()(point.t) }}</p>
        </div>
      }
    }
    <div class="sr-only" data-chart-live role="status">{{ liveText() }}</div>
    @if (points().length > 0) {
      <div class="sr-only">
        <table>
          <caption [textContent]="label()"></caption>
          <thead>
            <tr>
              <th scope="col">{{ timeColumnLabel() }}</th>
              <th scope="col">{{ valueColumnLabel() }}</th>
            </tr>
          </thead>
          <tbody>
            @for (point of points(); track point.t) {
              <tr>
                <td>{{ timeFormat()(point.t) }}</td>
                <td><ui-amount-text [text]="valueFormat()(point.v)" /></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  </div>
`;
