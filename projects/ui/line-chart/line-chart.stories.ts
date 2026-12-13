import { signal } from '@angular/core';

import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';

import { plotHeightFor, plotPaddingFor } from './internal/chart-layout';
import { buildGeometry } from './internal/chart-scale';
import { type ChartPoint, UiLineChart } from './line-chart';

type LineChartArgs = {
  points: ChartPoint[];
  label: string;
  startLabel: string;
  timeColumnLabel: string;
  valueColumnLabel: string;
  valueFormat: (value: number) => string;
  tooltipFormat?: (point: ChartPoint) => string;
  deltaFormat: (delta: number) => string;
  deltaSuffix: string;
  tooltip: 'compact' | 'large' | 'auto' | 'date';
  area: boolean;
  tooltipDelta: boolean;
  axisGap: number | 'auto';
  axisTicks: 'auto' | 3 | 5;
  sparkline: boolean;
  rangeKey: string | null;
  timeFormat: (time: number) => string;
  axisFormat: (time: number) => string;
};

const eur = (value: number): string =>
  `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)}\u00a0\u20ac`;

const signedEur = (delta: number): string => `${delta > 0 ? '+' : delta < 0 ? '\u2212' : ''}${eur(Math.abs(delta))}`;

const dayFormat = (time: number): string =>
  new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const hourFormat = (time: number): string =>
  new Date(time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const buildMonthlySeries = (start: number, days: number): ChartPoint[] =>
  Array.from({ length: days }, (_, index) => {
    const progress = index / (days - 1);
    const wobble = Math.sin(index * 1.3) * 900;

    return {
      t: start + index * 24 * 60 * 60 * 1000,
      v: 142120.75 + 2418.6 * progress + wobble,
    };
  });

const oneMonthPoints = buildMonthlySeries(Date.UTC(2026, 7, 25), 31);

const oneDayPoints: ChartPoint[] = Array.from({ length: 24 }, (_, hour) => ({
  t: Date.UTC(2026, 8, 25, hour),
  v: 142864.2 + Math.sin(hour / 2) * 320 + hour * 21,
}));

const flatPoints: ChartPoint[] = [
  { t: Date.UTC(2026, 7, 1), v: 42000 },
  { t: Date.UTC(2026, 8, 25), v: 42000 },
];

const singlePoint: ChartPoint[] = [{ t: Date.UTC(2026, 8, 25), v: 144539.35 }];

const sparklinePoints: ChartPoint[] = [6, 7, 4, 9, 15, 13, 19, 20].map((v, index) => ({
  t: Date.UTC(2026, 8, 18) + index * 24 * 60 * 60 * 1000,
  v,
}));

const meta: Meta<LineChartArgs> = {
  title: 'Data display/Line chart',
  decorators: [moduleMetadata({ imports: [UiLineChart] })],
  parameters: {
    docs: {
      description: {
        component: `A single series' value over time: a monotone curve (Fritsch-Carlson, the same interpolation
as d3's \`curveMonotoneX\`) that never overshoots the data between two points, a dashed reference
line at the range's starting value with its “Start” label, a focus/hover tooltip with the change
since the start, and a shape transition when \`points\` changes to a new range.

The transition runs only for a new \`points\` array: mounting, the first measured size and any later
resize draw at once. It lasts \`--duration-base\` with an ease-out, restarts from the shape on screen
when the range changes again, and moves the end dot along the curve. The “Start” label and the
dashed line fade out when it starts and back in at their new place when it ends; the tooltip waits
for the end. Under \`prefers-reduced-motion\` the new series shows at once.

Bind \`rangeKey\` (the range's id, \`1M\`, \`1Y\`) and only a series that comes with a new key
interpolates: the same range reloaded after a buy, or a refresh of its prices, redraws at once with
no fade, as MOUVEMENT.md animates the curve on a range change only. The key may change before its
series arrives; the interpolation runs when the series does. Without \`rangeKey\`, every new series
interpolates.

Formatting and locale are the consumer's business: \`valueFormat\`, \`deltaFormat\`, \`timeFormat\` and
\`axisFormat\` all arrive as inputs, so masking amounts is a matter of passing a formatter that
returns bullets instead of digits: the curve's shape stays visible either way.

The host fills its parent's height (\`block h-full\`); size the chart by sizing its container.

#### When to use

* Portfolio or instrument value over a selectable range, one series at a time.
* A short history under a coarse \`axisFormat\` (years on a 5-year range): a tick label equal to the
  previous drawn one is skipped, so the axis never reads “2026 2026 2026”.

#### When not to use

* A compact inline figure with its own axis and tooltip. Pass \`sparkline\` for the 80 x 24 form
  (curve only, no axis, reference line, dot or tooltip, and out of the tab order).
* Comparing two or more series at once: the reference line and the tooltip both assume a single
  series.

#### Accessibility

* The \`<svg>\` is \`role="img"\` named by \`label\`, and focusable: Arrow Left/Right move the focused
  point one at a time, Home/End jump to the first/last point, Escape clears it.
* Every point is also available as a \`sr-only\` \`<table>\`, headed by \`timeColumnLabel\` and
  \`valueColumnLabel\`, so the data survives without the SVG.
* The visual tooltip is \`aria-hidden\`. A permanent \`sr-only\` \`role="status"\` element, outside the conditional tooltip, carries the same
  text, so the first point read is announced and not only the following ones.
* A masked (\`••••\`) or missing (\`—\`) value in the tooltip, the status region and the table is read as the \`UI_AMOUNT_LABELS\` texts, through \`UiAmountText\` and \`speakAmount\`.
* \`touch-none\` on the plot: a tap shows the tooltip and a drag moves it, while the page still scrolls
  everywhere else. Release or cancel hides it.`,
      },
    },
  },
  render: (args) => ({
    props: args,
    template: `<div style="height: 240px;"><ui-line-chart [points]="points" [rangeKey]="rangeKey" [label]="label" [startLabel]="startLabel" [timeColumnLabel]="timeColumnLabel" [valueColumnLabel]="valueColumnLabel" [tooltip]="tooltip" [tooltipDelta]="tooltipDelta" [axisGap]="axisGap" [axisTicks]="axisTicks" [sparkline]="sparkline" [area]="area" [valueFormat]="valueFormat" [tooltipFormat]="tooltipFormat" [deltaFormat]="deltaFormat" [deltaSuffix]="deltaSuffix" [timeFormat]="timeFormat" [axisFormat]="axisFormat" /></div>`,
  }),
  args: {
    points: oneMonthPoints,
    label: 'Net worth over one month',
    startLabel: 'Start',
    timeColumnLabel: 'Date',
    valueColumnLabel: 'Value',
    valueFormat: eur,
    deltaFormat: signedEur,
    timeFormat: dayFormat,
    axisFormat: dayFormat,
    deltaSuffix: '',
    tooltip: 'compact',
    tooltipDelta: true,
    axisGap: 12,
    axisTicks: 'auto',
    sparkline: false,
    area: false,
    rangeKey: null,
  },
  argTypes: {
    points: { control: false, description: 'Series of `{ t, v }` points, ordered by time.' },
    label: { control: 'text', description: 'The SVG\'s accessible name (`role="img"`).' },
    startLabel: {
      control: 'text',
      description: 'Prefix of the reference-line label, e.g. `Start`. Empty hides the label.',
    },
    timeColumnLabel: { control: 'text', description: "Header of the screen-reader table's time column." },
    valueColumnLabel: { control: 'text', description: "Header of the screen-reader table's value column." },
    tooltip: {
      control: 'inline-radio',
      options: ['compact', 'large', 'auto', 'date'],
      description:
        '`compact` (default) sits 12px above the plot with label and caption sizes; `large` is the desktop tooltip of a large chart, at the top of the plot with body and label sizes; `auto` is compact below 64rem and large from 64rem up, with no breakpoint in the consumer; `date` draws no box, only the date of the active point over the cursor, so the consumer can show the value elsewhere through `activeChange`.',
    },
    deltaSuffix: { control: 'text', description: 'Text after the tooltip change, kept when masked.' },
    tooltipDelta: {
      control: 'boolean',
      description: 'Shows the change since the start in the tooltip. Defaults to true.',
    },
    axisGap: {
      control: 'number',
      description:
        'Pixels between the plot and the axis row, 12 by default and 16 for a large chart on a desktop, or "auto" for 12 below 64rem and 16 from 64rem up. The box is plot + gap + 17.',
    },
    axisTicks: {
      control: 'inline-radio',
      options: ['auto', 3, 5],
      description:
        '3 draws start, middle and end only, 5 draws five labels, auto (default) draws 3 below 40rem and 5 above.',
    },
    area: {
      control: 'boolean',
      description:
        'Fills the space under the curve with a monochrome gradient, from the foreground at low opacity to transparent. Hidden in forced colors.',
    },
    sparkline: {
      control: 'boolean',
      description:
        'Draws the curve alone at 1.5px, with no reference line, dot, axis or tooltip, and out of the tab order. Size it with the container.',
    },
    valueFormat: {
      control: false,
      description:
        'Formats a point value for the start label, the screen-reader table and, without tooltipFormat, the tooltip.',
    },
    tooltipFormat: {
      control: false,
      description:
        'Formats a whole point for the tooltip value line, when it reads more than the value (a position value and its unit price). Falls back to valueFormat.',
    },
    activeChange: {
      control: false,
      description:
        'Emits the scrubbed point when the active index changes (pointer, keys), once per index, and null when the cursor leaves, is canceled or Escape is pressed.',
    },
    rangeKey: {
      control: false,
      description:
        'Id of the range the series belongs to. When bound, a new series interpolates only if it comes with a new key; under the same key it redraws at once, with no fade. Null (default) interpolates every new series.',
    },
    deltaFormat: { control: false, description: 'Formats the signed change since the first point, for the tooltip.' },
    timeFormat: { control: false, description: "Formats a point's time for the tooltip and the table." },
    axisFormat: { control: false, description: 'Formats a tick time for the axis.' },
  },
};

export default meta;
type Story = StoryObj<LineChartArgs>;

export const Default: Story = {};

export const HeadlineScrub: Story = {
  name: 'Headline scrub',
  render: () => ({
    props: {
      points: oneMonthPoints,
      valueFormat: eur,
      timeFormat: dayFormat,
      shown: signal<ChartPoint | null>(null),
      eur,
      last: oneMonthPoints.at(-1)!,
    },
    template: `
      <p class="text-heading tabular-nums" data-headline>{{ eur((shown() ?? last).v) }}</p>
      <div style="height: 240px;">
        <ui-line-chart label="Net worth over one month" tooltip="date" area [points]="points" [valueFormat]="valueFormat" [timeFormat]="timeFormat" [axisFormat]="timeFormat" (activeChange)="shown.set($event)" />
      </div>
    `,
  }),
};

export const OneDay: Story = {
  args: {
    points: oneDayPoints,
    label: 'Net worth over one day',
    startLabel: 'Start',
    timeFormat: hourFormat,
    axisFormat: hourFormat,
  },
};

export const Sparkline: Story = {
  render: (args) => ({
    props: { ...args, sparklinePoints },
    template: `<div class="h-6 w-20"><ui-line-chart sparkline [points]="sparklinePoints" [label]="label" [valueFormat]="valueFormat" [timeFormat]="timeFormat" /></div>`,
  }),
  args: { label: 'Change over 7 days' },
};

export const FlatSeries: Story = {
  name: 'Flat series',
  args: { points: flatPoints, label: 'Net worth, unchanged' },
};

export const SinglePoint: Story = {
  name: 'Single point',
  args: { points: singlePoint, label: 'Net worth, a single point' },
};

export const MaskedAmounts: Story = {
  name: 'Masked amounts',
  args: {
    valueFormat: () => '•••• €',
    deltaFormat: () => '•••• €',
    deltaSuffix: 'since the start',
  },
};

export const RangeTransitionSettles: Story = {
  name: 'A range transition settles on the exact target shape',
  tags: ['!dev', '!autodocs'],
  render: () => {
    const points = signal<ChartPoint[]>(oneMonthPoints);

    return {
      props: {
        points,
        valueFormat: eur,
        switchRange: () => points.update((current) => (current === oneDayPoints ? oneMonthPoints : oneDayPoints)),
      },
      template: `
        <div style="width: 640px; height: 240px;">
          <ui-line-chart [points]="points()" label="Net worth" startLabel="Start" [valueFormat]="valueFormat" />
        </div>
        <button class="cursor-pointer" type="button" (click)="switchRange()">Switch range</button>
      `,
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Switch range' }));
    await new Promise((resolve) => setTimeout(resolve, 400));

    const plotHeight = plotHeightFor(240, false, 12, false);
    const padding = plotPaddingFor(plotHeight, false);
    const target = buildGeometry(oneDayPoints, 640, plotHeight, { x: 0, top: padding, bottom: padding });

    await expect(canvasElement.querySelector('[data-chart-line]')).toHaveAttribute('d', target?.line);
  },
};

export const SameRangeReloadDrawsAtOnce: Story = {
  name: 'A reload of the same range draws at once, a new range interpolates',
  tags: ['!dev', '!autodocs'],
  render: () => {
    const points = signal<ChartPoint[]>(oneMonthPoints);
    const rangeKey = signal('1M');

    return {
      props: {
        points,
        rangeKey,
        valueFormat: eur,
        reload: () => points.set(oneMonthPoints.map((point) => ({ ...point, v: point.v + 4000 }))),
        switchRange: () => {
          rangeKey.set('1D');
          points.set(oneDayPoints);
        },
      },
      template: `
        <div style="width: 640px; height: 240px;">
          <ui-line-chart [points]="points()" [rangeKey]="rangeKey()" label="Net worth" startLabel="Start" [valueFormat]="valueFormat" />
        </div>
        <button class="cursor-pointer" type="button" (click)="reload()">Reload</button>
        <button class="cursor-pointer" type="button" (click)="switchRange()">Switch range</button>
      `,
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fading = (): Animation[] => canvasElement.querySelector('svg')!.getAnimations({ subtree: true });

    await userEvent.click(canvas.getByRole('button', { name: 'Reload' }));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    await expect(canvasElement.querySelector('[data-chart-start-label]')).not.toHaveClass('opacity-0');
    await expect(fading()).toHaveLength(0);

    await userEvent.click(canvas.getByRole('button', { name: 'Switch range' }));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    await expect(canvasElement.querySelector('[data-chart-start-label]')).toHaveClass('opacity-0');
  },
};

export const ScreenReaderTableDoesNotWiden: Story = {
  name: 'The screen-reader table does not widen its host',
  tags: ['!dev', '!autodocs'],
  render: (args) => ({
    props: args,
    template: `<div data-frame style="width: 326px; height: 205px; overflow: visible;"><ui-line-chart [points]="points" [label]="label" [valueFormat]="valueFormat" [timeFormat]="timeFormat" /></div>`,
  }),
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector('table') as HTMLElement;

    await expect(table.parentElement as HTMLElement).toHaveClass('sr-only');
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth);
  },
};
