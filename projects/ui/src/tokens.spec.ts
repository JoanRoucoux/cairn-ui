import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const testPath = expect.getState().testPath ?? '';
const stylesDir = join(dirname(testPath), '..', 'styles');
const tokens = readFileSync(join(stylesDir, 'tokens.css'), 'utf8');
const theme = readFileSync(join(stylesDir, 'theme.css'), 'utf8');

const THEME_TO_TOKEN_ALIASES: Record<string, string> = {
  '--text-caption--letter-spacing': '--tracking-caption',
  '--text-label--letter-spacing': '--tracking-label',
  '--text-heading--letter-spacing': '--tracking-display',
  '--text-display--letter-spacing': '--tracking-display',
};

const parseDeclarations = (css: string): Map<string, string> => {
  const declarations = new Map<string, string>();

  for (const [, name, value] of css.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) {
    declarations.set(`--${name}`, value!.trim());
  }

  return declarations;
};

type Rgb = [number, number, number];
type Scheme = 'light' | 'dark';

const colorOf = (name: string, scheme: Scheme): string => {
  const line = tokens.split('\n').find((candidate) => candidate.trim().startsWith(`${name}:`))!;
  const pair = /light-dark\((.+)\);/.exec(line)![1]!;
  const [light, dark] = pair.split(/,\s(?=#|rgb)/);

  return (scheme === 'light' ? light : dark)!.trim();
};

const parseColor = (value: string): { rgb: Rgb; alpha: number } => {
  if (value.startsWith('#')) {
    const n = parseInt(value.slice(1), 16);

    return { rgb: [n >> 16, (n >> 8) & 255, n & 255], alpha: 1 };
  }

  const [r, g, b, a] = value.match(/[\d.]+/g)!.map(Number);

  return { rgb: [r!, g!, b!], alpha: a! };
};

const over = (top: string, ground: Rgb): Rgb => {
  const { rgb, alpha } = parseColor(top);

  return rgb.map((channel, i) => channel * alpha + ground[i]! * (1 - alpha)) as Rgb;
};

const luminance = (rgb: Rgb): number => {
  const [r, g, b] = rgb.map((channel) => {
    const c = channel / 255;

    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

const contrast = (a: Rgb, b: Rgb): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);

  return (hi! + 0.05) / (lo! + 0.05);
};

describe('text contrast', () => {
  const TEXT = ['--foreground', '--muted-foreground', '--subtle-foreground', '--positive', '--negative', '--stale'];
  const GROUNDS = ['--background', '--card', '--elevated', '--muted'];

  it.each(['light', 'dark'] as const)('keeps every text token at 4.5:1 or more in %s', (scheme) => {
    const failures: string[] = [];

    for (const text of TEXT) {
      const foreground = parseColor(colorOf(text, scheme)).rgb;
      const grounds = new Map<string, Rgb>(GROUNDS.map((g) => [g, parseColor(colorOf(g, scheme)).rgb]));

      for (const base of ['--background', '--card']) {
        grounds.set(`--soft over ${base}`, over(colorOf('--soft', scheme), grounds.get(base)!));
      }

      for (const [ground, rgb] of grounds) {
        const ratio = contrast(foreground, rgb);

        if (ratio < 4.5) {
          failures.push(`${text} on ${ground}: ${ratio.toFixed(2)}`);
        }
      }
    }

    expect(failures).toEqual([]);
  });

  it.each(['light', 'dark'] as const)('keeps the secondary text distinct from the tertiary one in %s', (scheme) => {
    expect(colorOf('--muted-foreground', scheme)).not.toBe(colorOf('--subtle-foreground', scheme));
  });
});

describe('non-text contrast', () => {
  const GROUNDS = ['--background', '--card', '--elevated', '--muted'];

  it.each(['light', 'dark'] as const)('keeps --control-border and --ring at 3:1 or more in %s', (scheme) => {
    const failures: string[] = [];

    for (const token of ['--control-border', '--ring']) {
      const color = parseColor(colorOf(token, scheme)).rgb;

      for (const ground of GROUNDS) {
        const ratio = contrast(color, parseColor(colorOf(ground, scheme)).rgb);

        if (ratio < 3) {
          failures.push(`${token} on ${ground}: ${ratio.toFixed(2)}`);
        }
      }
    }

    expect(failures).toEqual([]);
  });
});

const GLASS_COLOR_TOKENS = [
  '--ambient-base',
  '--ambient-glow-1',
  '--ambient-glow-2',
  '--ambient-glow-3',
  '--ambient-glow-4',
  '--glass-thin',
  '--glass-regular',
  '--glass-thick',
  '--glass-sheen',
  '--glass-rim-1',
  '--glass-rim-2',
  '--glass-rim-3',
  '--glass-rim-4',
  '--glass-light',
  '--glass-fill',
  '--glass-field',
  '--glass-field-border',
];

const glassSurfaces = (scheme: Scheme): Map<string, Rgb> => {
  const base = parseColor(colorOf('--ambient-base', scheme)).rgb;
  const grounds = new Map<string, Rgb>([['--ambient-base', base]]);

  for (const n of [1, 2, 3, 4]) {
    grounds.set(`--ambient-glow-${n}`, over(colorOf(`--ambient-glow-${n}`, scheme), base));
  }

  const surfaces = new Map<string, Rgb>();

  for (const [ground, rgb] of grounds) {
    for (const material of ['--glass-thin', '--glass-regular', '--glass-thick']) {
      surfaces.set(`${material} over ${ground}`, over(colorOf(material, scheme), rgb));
    }

    surfaces.set(
      `--glass-fill over --glass-thin over ${ground}`,
      over(colorOf('--glass-fill', scheme), over(colorOf('--glass-thin', scheme), rgb)),
    );
  }

  return surfaces;
};

describe('glass contrast', () => {
  const TEXT = ['--foreground', '--muted-foreground', '--subtle-foreground', '--positive', '--negative', '--stale'];

  it.each(['light', 'dark'] as const)(
    'keeps every text token at 4.5:1 on every material over the worst ground in %s',
    (scheme) => {
      const failures: string[] = [];
      const surfaces = glassSurfaces(scheme);

      for (const text of TEXT) {
        const foreground = parseColor(colorOf(text, scheme)).rgb;

        for (const [surface, rgb] of surfaces) {
          const ratio = contrast(foreground, rgb);

          if (ratio < 4.5) {
            failures.push(`${text} on ${surface}: ${ratio.toFixed(2)}`);
          }
        }
      }

      expect(failures).toEqual([]);
    },
  );

  it.each(['light', 'dark'] as const)('keeps --control-border and --ring at 3:1 on every material in %s', (scheme) => {
    const failures: string[] = [];
    const surfaces = glassSurfaces(scheme);

    for (const token of ['--control-border', '--ring']) {
      const color = parseColor(colorOf(token, scheme)).rgb;

      for (const [surface, rgb] of surfaces) {
        const ratio = contrast(color, rgb);

        if (ratio < 3) {
          failures.push(`${token} on ${surface}: ${ratio.toFixed(2)}`);
        }
      }
    }

    expect(failures).toEqual([]);
  });

  it('declares every glass and ambient token with a light and a dark value', () => {
    for (const token of GLASS_COLOR_TOKENS) {
      for (const scheme of ['light', 'dark'] as const) {
        expect(parseColor(colorOf(token, scheme)).alpha).toBeGreaterThan(0);
      }
    }
  });

  it('declares the blur, edge, shadow, composed ground and float radii', () => {
    const values = parseDeclarations(tokens);

    expect(values.get('--glass-blur-thin')).toBe('20px');
    expect(values.get('--glass-blur-regular')).toBe('24px');
    expect(values.get('--glass-blur-thick')).toBe('40px');
    expect(values.get('--radius-control')).toBe('0.75rem');
    expect(values.get('--radius-float')).toBe('1.25rem');
    expect(values.get('--radius-dialog')).toBe('1.75rem');
    expect(values.get('--radius-sheet')).toBe('2.375rem');

    for (const token of [
      '--ambient',
      '--glass-edge',
      '--glass-shadow-card',
      '--glass-shadow-float',
      '--glass-shadow-thick',
    ]) {
      expect(values.has(token)).toBe(true);
    }
  });

  it('mirrors the float radii in theme.css', () => {
    const themeValues = parseDeclarations(theme);
    const tokenValues = parseDeclarations(tokens);

    for (const token of ['--radius-control', '--radius-float', '--radius-dialog', '--radius-sheet']) {
      expect(themeValues.get(token)).toBeDefined();
      expect(themeValues.get(token)).toBe(tokenValues.get(token));
    }
  });
});

describe('design tokens', () => {
  it.each([
    '--background',
    '--foreground',
    '--card',
    '--card-foreground',
    '--elevated',
    '--border',
    '--control-border',
    '--hairline',
    '--muted',
    '--muted-foreground',
    '--subtle-foreground',
    '--primary',
    '--primary-to',
    '--primary-foreground',
    '--soft',
    '--glow',
    '--ring',
    '--positive',
    '--negative',
    '--stale',
    '--ramp-1',
    '--ramp-6',
    '--destructive',
    '--destructive-foreground',
    '--font-sans',
    '--numeric',
    '--text-caption',
    '--text-label',
    '--text-body',
    '--text-title',
    '--text-heading',
    '--text-display',
    '--tracking-display',
    '--tracking-caption',
    '--tracking-label',
    '--gutter',
    '--inset-card',
    '--stack-group',
    '--stack-section',
    '--row-min',
    '--header-height',
    '--radius-control',
    '--radius-container',
    '--radius-pill',
    '--duration-press',
    '--duration-fast',
    '--duration-base',
    '--duration-exit',
    '--ease-out',
    '--ease-sheet',
    '--press-scale',
    '--enter-scale',
    '--pulse-duration',
    '--duration-spin',
    '--duration-highlight',
    '--toast-duration',
    '--chevron-down',
  ])('declares %s', (token) => {
    expect(tokens).toContain(`${token}:`);
  });

  it('declares every color token with a light and a dark value', () => {
    const colorBlock = tokens.slice(tokens.indexOf('--background:'), tokens.indexOf('--font-sans:'));
    const declarations = colorBlock.match(/^\s+--[a-z0-9-]+:.*$/gm) ?? [];

    expect(declarations.length).toBeGreaterThan(20);
    expect(declarations.filter((line) => !line.includes('light-dark('))).toEqual([]);
  });

  it('neutralizes press, entry scale and pulse under reduced motion', () => {
    const reduced = tokens.slice(tokens.indexOf('prefers-reduced-motion'));

    expect(reduced).toContain('--press-scale: 1');
    expect(reduced).toContain('--enter-scale: 1');
    expect(reduced).toContain('--pulse-duration: 0ms');
  });

  it('slows the spinner and shortens the highlight under reduced motion', () => {
    const reduced = tokens.slice(tokens.indexOf('prefers-reduced-motion'));

    expect(reduced).toContain('--duration-spin: 1600ms');
    expect(reduced).toContain('--duration-highlight: 600ms');
  });

  it('declares the motion durations of the handoff', () => {
    const values = parseDeclarations(tokens.slice(0, tokens.indexOf('prefers-reduced-motion')));

    expect(values.get('--duration-spin')).toBe('800ms');
    expect(values.get('--duration-highlight')).toBe('1200ms');
    expect(values.get('--toast-duration')).toBe('5000ms');
  });

  it('defaults every Tailwind transition to the Cairn curve and duration', () => {
    const values = parseDeclarations(theme);

    expect(values.get('--default-transition-timing-function')).toBe('var(--ease-out)');
    expect(values.get('--default-transition-duration')).toBe('var(--duration-fast)');
  });

  it('gives text-label a normal tracking, so it resets a caption tracking it replaces at a breakpoint', () => {
    expect(parseDeclarations(theme).get('--text-label--letter-spacing')).toBe('normal');
  });

  it('registers the spinner and pulse animations on the Cairn tokens', () => {
    const values = parseDeclarations(theme);

    expect(values.get('--animate-cairn-spin')).toBe('cairn-spin var(--duration-spin) linear infinite');
    expect(values.get('--animate-cairn-pulse')).toBe(
      'cairn-pulse var(--pulse-duration) var(--ease-out) infinite alternate',
    );
  });

  it('draws the chevron-down in the --muted-foreground of each scheme', () => {
    const [light, dark] = /--muted-foreground:\s*light-dark\(#([0-9a-f]{6}),\s*#([0-9a-f]{6})\)/.exec(tokens)!.slice(1);
    const chevrons = [...tokens.matchAll(/--chevron-down:\s*url\("[^"]*stroke='%23([0-9a-f]{6})'/g)].map(
      ([, color]) => color,
    );

    expect(chevrons).toEqual([light, dark, light, dark]);
  });

  it('stays a pure token sheet', () => {
    expect(tokens).not.toMatch(/^\s*(body|h1|p|\*)\s*\{/m);
  });

  it('keeps every literal value in theme.css equal to its source in tokens.css', () => {
    const themeValues = parseDeclarations(theme);
    const tokenValues = parseDeclarations(tokens);
    let compared = 0;

    for (const [name, value] of themeValues) {
      const tokenName = THEME_TO_TOKEN_ALIASES[name] ?? name;
      const tokenValue = tokenValues.get(tokenName);

      if (tokenValue === undefined) {
        continue;
      }

      compared += 1;
      expect(value).toBe(tokenValue);
    }

    expect(compared).toBeGreaterThan(10);
  });
});
