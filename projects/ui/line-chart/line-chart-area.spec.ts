import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { type ChartPoint, UiLineChart } from './line-chart';

const points: ChartPoint[] = [
  { t: Date.UTC(2026, 7, 25), v: 142120.75 },
  { t: Date.UTC(2026, 8, 10), v: 143000 },
  { t: Date.UTC(2026, 8, 25), v: 144539.35 },
];
const time = (t: number): string => new Date(t).toISOString().slice(0, 10);

describe('UiLineChart area', () => {
  it('draws no area by default', async () => {
    const { fixture } = await render(`<ui-line-chart label="x" [points]="points" />`, {
      imports: [UiLineChart],
      componentProperties: { points },
    });

    expect(fixture.nativeElement.querySelector('[data-chart-area]')).toBeNull();
    expect(fixture.nativeElement.querySelector('linearGradient')).toBeNull();
  });

  it('closes the line to the plot bottom and fills it with a monochrome gradient', async () => {
    const { fixture } = await render(`<ui-line-chart label="x" area [points]="points" />`, {
      imports: [UiLineChart],
      componentProperties: { points },
    });
    const svg: SVGSVGElement = fixture.nativeElement.querySelector('svg');
    const area = svg.querySelector('[data-chart-area]')!;
    const line = svg.querySelector('[data-chart-line]')!;
    const gradient = svg.querySelector('linearGradient')!;
    const stops = gradient.querySelectorAll('stop');

    expect(area.getAttribute('d')).toMatch(
      new RegExp(`^${line.getAttribute('d')!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} L`),
    );
    expect(area.getAttribute('d')).toMatch(/ Z$/);
    expect(area).toHaveAttribute('fill', `url(#${gradient.id})`);
    expect(area).toHaveClass('forced-colors:hidden');
    expect(stops[0]).toHaveAttribute('stop-opacity', '0.18');
    expect(stops[1]).toHaveAttribute('stop-opacity', '0');
    expect(stops[0]!.getAttribute('style')).toContain('var(--foreground)');
  });

  it('gives each chart its own gradient id', async () => {
    const { fixture } = await render(
      `<ui-line-chart label="a" area [points]="points" /><ui-line-chart label="b" area [points]="points" />`,
      { imports: [UiLineChart], componentProperties: { points } },
    );
    const ids = [...fixture.nativeElement.querySelectorAll('linearGradient')].map((node: Element) => node.id);

    expect(ids).toHaveLength(2);
    expect(ids[0]).toMatch(/^ui-line-chart-area-\d+$/);
    expect(ids[0]).not.toBe(ids[1]);
  });
});

describe('UiLineChart date tooltip', () => {
  const widths = (width: number): (() => void) => {
    const spy = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(width);

    return () => spy.mockRestore();
  };

  it('shows only the date, with no box, and keeps the crosshair and the dot', async () => {
    const { fixture } = await render(
      `<ui-line-chart label="x" tooltip="date" [points]="points" [timeFormat]="time" />`,
      { imports: [UiLineChart], componentProperties: { points, time } },
    );

    screen.getByRole('img').focus();
    await userEvent.keyboard('{ArrowRight}');
    fixture.detectChanges();

    const caption = fixture.nativeElement.querySelectorAll('[data-chart-cursor-date]');

    expect(screen.queryByTestId('chart-tooltip')).toBeNull();
    expect(caption).toHaveLength(1);
    expect(caption[0]).toHaveTextContent('2026-08-25');
    expect(caption[0]).toHaveAttribute('aria-hidden', 'true');
    expect(fixture.nativeElement.querySelector('[data-chart-crosshair]')).toBeInTheDocument();
    expect(fixture.nativeElement.querySelector('[data-chart-active]')).toBeInTheDocument();
  });

  it('renders no caption without an active point', async () => {
    const { fixture } = await render(`<ui-line-chart label="x" tooltip="date" [points]="points" />`, {
      imports: [UiLineChart],
      componentProperties: { points },
    });

    expect(fixture.nativeElement.querySelector('[data-chart-cursor-date]')).toBeNull();
  });

  it('clamps the caption inside the chart at both edges and follows the point in the middle', async () => {
    const restore = widths(100);
    const { fixture } = await render(`<ui-line-chart label="x" tooltip="date" [points]="points" />`, {
      imports: [UiLineChart],
      componentProperties: { points },
    });
    const svg: SVGSVGElement = fixture.nativeElement.querySelector('svg');
    const left = (): string => fixture.nativeElement.querySelector('[data-chart-cursor-date]').style.left;

    fireEvent.pointerMove(svg, { clientX: 0 });
    fixture.detectChanges();
    expect(left()).toBe(`${(50 / 640) * 100}%`);

    fireEvent.pointerMove(svg, { clientX: 99999 });
    fixture.detectChanges();
    expect(left()).toBe(`${(590 / 640) * 100}%`);

    fireEvent.pointerMove(svg, { clientX: 320 });
    fixture.detectChanges();
    expect(parseFloat(left())).toBeCloseTo((16 / 31) * 100, 3);
    restore();
  });
});

describe('UiLineChart date caption width', () => {
  it('clamps with the width of the current caption, not the previous one', async () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.hasAttribute('data-chart-cursor-date') ? (this.textContent ?? '').trim().length * 10 : 0;
    });
    const label = (t: number): string => (t === points[0]!.t ? 'xxxxxxxxxx' : 'xxxxx');
    const { fixture } = await render(
      `<ui-line-chart label="x" tooltip="date" [points]="points" [timeFormat]="label" />`,
      { imports: [UiLineChart], componentProperties: { points, label } },
    );
    const svg: SVGSVGElement = fixture.nativeElement.querySelector('svg');
    const left = (): number => parseFloat(fixture.nativeElement.querySelector('[data-chart-cursor-date]').style.left);

    fireEvent.pointerMove(svg, { clientX: 0 });
    await fixture.whenStable();
    expect(left()).toBeCloseTo((50 / 640) * 100, 3);

    fireEvent.pointerMove(svg, { clientX: 99999 });
    await fixture.whenStable();
    expect(left()).toBeCloseTo(((640 - 25) / 640) * 100, 3);
    spy.mockRestore();
  });
});

describe('UiLineChart activeChange', () => {
  const setup = async (): Promise<{ svg: SVGSVGElement; seen: (ChartPoint | null)[] }> => {
    const seen: (ChartPoint | null)[] = [];
    const { fixture } = await render(
      `<ui-line-chart label="x" [points]="points" (activeChange)="onChange($event)" />`,
      { imports: [UiLineChart], componentProperties: { points, onChange: (p: ChartPoint | null) => seen.push(p) } },
    );

    return { svg: fixture.nativeElement.querySelector('svg'), seen };
  };

  it('emits the point on pointer moves, once per index, and null on leave', async () => {
    const { svg, seen } = await setup();

    fireEvent.pointerMove(svg, { clientX: 0 });
    fireEvent.pointerMove(svg, { clientX: 1 });
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ t: points[0]!.t, v: points[0]!.v });

    fireEvent.pointerMove(svg, { clientX: 99999 });
    expect(seen).toHaveLength(2);
    expect(seen[1]).toMatchObject({ v: points[2]!.v });

    fireEvent.pointerLeave(svg);
    expect(seen).toHaveLength(3);
    expect(seen[2]).toBeNull();

    fireEvent.pointerLeave(svg);
    expect(seen).toHaveLength(3);
  });

  it('emits on arrow keys and null on Escape, and nothing at first render', async () => {
    const { seen } = await setup();

    expect(seen).toEqual([]);

    screen.getByRole('img').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(seen.map((p) => p?.v)).toEqual([points[0]!.v, points[1]!.v]);

    await userEvent.keyboard('{End}{End}');
    expect(seen).toHaveLength(3);

    await userEvent.keyboard('{Escape}');
    expect(seen).toHaveLength(4);
    expect(seen[3]).toBeNull();
  });

  it('releases the scrubbed point when focus leaves the chart', async () => {
    const { seen } = await setup();

    screen.getByRole('img').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(seen).toHaveLength(1);

    await userEvent.tab();
    expect(seen).toHaveLength(2);
    expect(seen[1]).toBeNull();
  });

  it('emits the new point when the series reloads under the same key while a point is active', async () => {
    const seen: (ChartPoint | null)[] = [];
    const { fixture, rerender } = await render(
      `<ui-line-chart label="x" rangeKey="1M" [points]="points" (activeChange)="onChange($event)" />`,
      { imports: [UiLineChart], componentProperties: { points, onChange: (p: ChartPoint | null) => seen.push(p) } },
    );

    fireEvent.pointerMove(fixture.nativeElement.querySelector('svg'), { clientX: 99999 });
    await rerender({
      componentProperties: {
        points: points.map((point) => ({ ...point, v: point.v + 1000 })),
        onChange: (p: ChartPoint | null) => seen.push(p),
      },
    });

    expect(seen.map((p) => p?.v)).toEqual([points[2]!.v, points[2]!.v + 1000]);
  });

  it('emits the new point when a reduced motion range change settles at once', async () => {
    const original = globalThis.matchMedia;
    globalThis.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as unknown as typeof matchMedia;
    const seen: (ChartPoint | null)[] = [];
    const longer = [5, 6, 7, 8].map((v, t) => ({ t, v }));
    const { fixture, rerender } = await render(
      `<ui-line-chart label="x" [rangeKey]="key" [points]="points" (activeChange)="onChange($event)" />`,
      {
        imports: [UiLineChart],
        componentProperties: { points, key: '1M', onChange: (p: ChartPoint | null) => seen.push(p) },
      },
    );

    fireEvent.pointerMove(fixture.nativeElement.querySelector('svg'), { clientX: 99999 });
    await rerender({
      componentProperties: { points: longer, key: '1Y', onChange: (p: ChartPoint | null) => seen.push(p) },
    });

    expect(seen.map((p) => p?.v)).toEqual([points[2]!.v, 7]);
    globalThis.matchMedia = original;
  });

  it('emits null on pointer cancel', async () => {
    const { svg, seen } = await setup();

    fireEvent.pointerDown(svg, { clientX: 0 });
    fireEvent.pointerCancel(svg);

    expect(seen.at(-1)).toBeNull();
  });
});
