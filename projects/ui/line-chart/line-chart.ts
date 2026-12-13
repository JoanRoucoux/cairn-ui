import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { UI_AMOUNT_LABELS, UiAmountText, speakAmount } from '@joanroucoux/cairn-ui/amount';
import { injectReducedMotion } from '@joanroucoux/cairn-ui/motion';

import { axisTicks, tickLabels } from './internal/chart-axis';
import { navigateIndex, nearestPointIndex } from './internal/chart-interaction';
import {
  type AxisTicks,
  DEFAULT_HEIGHT,
  DEFAULT_WIDTH,
  START_LABEL_HEIGHT,
  dateCaptionStyle,
  deltaTone,
  identityDelta,
  identityTime,
  identityValue,
  parseAxisTicks,
  plotHeightFor,
  plotPaddingFor,
  startLabelBaseline,
  tooltipClassesFor,
  tooltipPlacement,
} from './internal/chart-layout';
import { type ChartGeometry, type ChartPoint, type PlottedPoint, buildGeometry } from './internal/chart-scale';
import { LINE_CHART_TEMPLATE } from './internal/line-chart-template';
import { observeSize } from './internal/observe-size';
import { placeStartLabel } from './internal/start-label';
import { ShapeMotion, areaPath, durationFrom } from './internal/transition';
import { wideViewport } from './internal/viewport';

export type { AxisTicks, ChartPoint };
export type { TooltipSize } from './internal/chart-layout';

type PlotRef = ElementRef<SVGSVGElement>;
type LineRef = ElementRef<SVGPathElement>;
type EndRef = ElementRef<SVGCircleElement>;
type AreaRef = ElementRef<SVGPathElement>;

let nextAreaId = 0;

/**
 * Value over time: a monotone curve with a dashed line at the starting value and a tooltip.
 *
 * Axis labels are never repeated: a tick whose `axisFormat` text equals the previous drawn label is
 * not rendered, so only the last edge label can drop.
 *
 * A new series animates from the drawn curve. With `rangeKey` bound, only a series that comes with
 * a new key does: a new series under the same key (a reload) is drawn at once. The key may change
 * before its series arrives.
 *
 * `area` adds a monochrome gradient under the line. `tooltip="date"` shows only the date over the cursor, and `activeChange` emits the scrubbed point (null on leave) so the app can show its value elsewhere.
 *
 * @example
 * <ui-line-chart [points]="points" label="Net worth over one month" startLabel="Since" [valueFormat]="formatEur" />
 */
@Component({
  selector: 'ui-line-chart',
  imports: [UiAmountText],
  template: LINE_CHART_TEMPLATE,
  host: {
    class: 'block h-full',
  },
})
export class UiLineChart {
  readonly points = input.required<ChartPoint[]>();
  readonly label = input.required<string>();
  readonly valueFormat = input<(value: number) => string>(identityValue);
  readonly tooltipFormat = input<(point: ChartPoint) => string>();
  readonly deltaFormat = input<(delta: number) => string>(identityDelta);
  readonly deltaSuffix = input('');
  readonly timeFormat = input<(time: number) => string>(identityTime);
  readonly axisFormat = input<(time: number) => string>(identityTime);
  readonly startLabel = input('');
  readonly timeColumnLabel = input('Time');
  readonly valueColumnLabel = input('Value');
  readonly sparkline = input(false, { transform: booleanAttribute });
  readonly tooltip = input<'compact' | 'large' | 'auto' | 'date'>('compact');
  readonly tooltipDelta = input(true, { transform: booleanAttribute });
  readonly axisGap = input<number | 'auto'>(12);
  readonly axisTicks = input<AxisTicks, AxisTicks | string>('auto', { transform: parseAxisTicks });
  readonly rangeKey = input<string | null>(null);
  readonly area = input(false, { transform: booleanAttribute });
  readonly activeChange = output<ChartPoint | null>();

  #destroyRef = inject(DestroyRef);
  #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #labels = inject(UI_AMOUNT_LABELS);
  #wide = wideViewport();
  #reducedMotion = injectReducedMotion();
  #motion = new ShapeMotion({
    hold: (geometry) => {
      this.held.set(geometry);
      this.activeIndex.update((index) => (geometry ? null : index));
    },
    draw: (line, end, start) => {
      this.areaRef()?.nativeElement.setAttribute('d', areaPath(line, start.x, end.x, this.plotHeight()));
      this.lineRef()?.nativeElement.setAttribute('d', line);
      this.endRef()?.nativeElement.setAttribute('cx', String(end.x));
      this.endRef()?.nativeElement.setAttribute('cy', String(end.y));
    },
  });

  protected readonly svgRef = viewChild.required<PlotRef>('svgRef');
  protected readonly areaRef = viewChild<AreaRef>('areaRef');
  protected readonly dateRef = viewChild<ElementRef<HTMLElement>>('dateRef');
  protected readonly dateWidth = signal(0);
  protected readonly areaId = `ui-line-chart-area-${nextAreaId++}`;
  #lastEmitted: ChartPoint | null = null;
  protected readonly lineRef = viewChild<LineRef>('lineRef');
  protected readonly endRef = viewChild<EndRef>('endRef');
  protected readonly activeIndex = signal<number | null>(null);
  protected readonly held = signal<ChartGeometry | null>(null);
  protected readonly measuredSize = signal<{ width: number; height: number } | null>(null);

  protected readonly spacedDeltaSuffix = computed(() => (this.deltaSuffix() ? ` ${this.deltaSuffix()}` : ''));

  protected readonly effectiveWidth = computed(() => this.measuredSize()?.width ?? DEFAULT_WIDTH);
  protected readonly effectiveHeight = computed(() => this.measuredSize()?.height ?? DEFAULT_HEIGHT);

  protected readonly plotHeight = computed(() =>
    plotHeightFor(this.effectiveHeight(), this.sparkline(), this.axisGap(), this.#wide()),
  );

  protected readonly tooltipStyle = (point: PlottedPoint): string => tooltipPlacement(point.x / this.effectiveWidth());

  protected readonly dateStyle = (point: PlottedPoint): string =>
    dateCaptionStyle(point.x, this.dateWidth(), this.effectiveWidth());

  protected readonly tooltipClasses = computed(() => tooltipClassesFor(this.tooltip(), this.#wide()));

  protected readonly geometry = computed(() => {
    const plotHeight = this.plotHeight();
    const padding = plotPaddingFor(plotHeight, this.sparkline());

    return buildGeometry(this.points(), this.effectiveWidth(), plotHeight, { x: 0, top: padding, bottom: padding });
  });

  protected readonly shown = computed(() => this.held() ?? this.geometry());

  protected readonly startFade = computed(() =>
    this.held() ? 'opacity-0 duration-(--duration-exit)' : 'duration-(--duration-fast)',
  );

  protected readonly ticks = computed(() => axisTicks(this.geometry()!.points));

  protected readonly tickTexts = computed(() => tickLabels(this.ticks(), this.axisFormat(), this.axisTicks()));

  protected readonly active = computed<PlottedPoint | null>(() => {
    const geometry = this.geometry();
    const index = this.activeIndex();

    return geometry && index !== null && !this.held() ? (geometry.points[index] as PlottedPoint) : null;
  });

  protected readonly liveText = computed(() => {
    const point = this.active();

    if (!point) {
      return '';
    }

    const value = this.tooltipFormat()?.(point) ?? this.valueFormat()(point.v);
    const delta = this.tooltipDelta() ? `${this.deltaFormat()(this.deltaFor(point))}${this.spacedDeltaSuffix()}` : null;

    return speakAmount([value, delta, this.timeFormat()(point.t)].filter(Boolean).join(', '), this.#labels());
  });

  protected readonly startLabelInfo = computed(() => {
    const text = this.startLabel();
    const geometry = this.shown();

    if (!text || !geometry) {
      return null;
    }

    const label = `${text} ${this.valueFormat()(geometry.points[0]!.v)}`;
    const size = { width: label.length * 0.56 * 12 + 8, height: START_LABEL_HEIGHT };
    const placement = placeStartLabel(
      geometry.points,
      geometry.start.y,
      { width: this.effectiveWidth(), height: this.plotHeight() },
      size,
    );

    return { label, placement: { ...placement, y: startLabelBaseline(placement.y) } };
  });

  #renderRef = afterNextRender(() => {
    this.#destroyRef.onDestroy(() => this.#renderRef.destroy());
    observeSize(this.svgRef().nativeElement, this.#destroyRef, (size) => this.measuredSize.set(size));
  });

  constructor() {
    effect(() => {
      const point = this.active();
      const next: ChartPoint | null = point ? { t: point.t, v: point.v } : null;

      untracked(() => {
        if (next?.t === this.#lastEmitted?.t && next?.v === this.#lastEmitted?.v) {
          return;
        }

        this.#lastEmitted = next;
        this.activeChange.emit(next);
      });
    });

    afterRenderEffect({
      read: () => {
        const element = this.dateRef()?.nativeElement;

        this.active();

        if (element) {
          this.dateWidth.set(element.offsetWidth);
        }
      },
    });

    effect(() => {
      const points = this.points();
      const geometry = this.geometry();
      const reduced = this.#reducedMotion();

      untracked(() =>
        this.#motion.follow(points, geometry, {
          reduced,
          rangeKey: this.rangeKey(),
          duration: () => durationFrom(getComputedStyle(this.#host.nativeElement).getPropertyValue('--duration-base')),
        }),
      );
    });

    this.#destroyRef.onDestroy(() => this.#motion.stop());
  }

  protected areaFor(shape: ChartGeometry): string {
    return areaPath(shape.line, shape.points[0]!.x, shape.end.x, this.plotHeight());
  }

  protected deltaFor(point: PlottedPoint): number {
    return point.v - this.points()[0]!.v;
  }

  protected deltaClasses(point: PlottedPoint): string {
    return `${this.tooltipClasses().delta} ${deltaTone(this.deltaFor(point))}`;
  }

  protected onPointerMove(event: PointerEvent): void {
    const geometry = this.geometry();

    if (this.sparkline() || !geometry || geometry.points.length === 0) {
      return;
    }

    const rect = this.svgRef().nativeElement.getBoundingClientRect();
    const ratio = rect.width === 0 ? 1 : this.effectiveWidth() / rect.width;
    const x = (event.clientX - rect.left) * ratio;

    this.activeIndex.set(nearestPointIndex(geometry.points, x));
  }

  protected onPointerLeave(): void {
    this.activeIndex.set(null);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const geometry = this.geometry();

    if (this.sparkline() || !geometry || geometry.points.length === 0) {
      return;
    }

    const navigation = navigateIndex(event.key, this.activeIndex(), geometry.points.length - 1);

    if (!navigation) {
      return;
    }

    if (navigation.preventDefault) {
      event.preventDefault();
    }

    this.activeIndex.set(navigation.index);
  }
}
