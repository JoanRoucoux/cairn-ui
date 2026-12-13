import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const testPath = expect.getState().testPath ?? '';
const stylesDir = join(dirname(testPath), '..', 'styles');
const tokens = readFileSync(join(stylesDir, 'tokens.css'), 'utf8');
const theme = readFileSync(join(stylesDir, 'theme.css'), 'utf8');

const THEME_TO_TOKEN_ALIASES: Record<string, string> = {
  '--text-caption--letter-spacing': '--tracking-caption',
  '--text-label--letter-spacing': '--tracking-label',
  '--text-hero--letter-spacing': '--tracking-display',
  '--text-heading--letter-spacing': '--tracking-display',
  '--text-display--letter-spacing': '--tracking-display',
};

const parseDeclarations = (css: string): Map<string, string> => {
  const declarations = new Map<string, string>();

  for (const [, name, value] of css.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) {
    if (!declarations.has(`--${name}`)) {
      declarations.set(`--${name}`, value!.trim());
    }
  }

  return declarations;
};

type Rgb = [number, number, number];
type Scheme = 'light' | 'dark';

const colorOf = (name: string, scheme: Scheme): string => {
  const line = tokens.split('\n').find((candidate) => candidate.trim().startsWith(`${name}:`))!;
  const pair = /light-dark\((.+)\);/.exec(line)![1]!;
  const [light, dark] = pair.split(/,\s(?=#|rgb|transparent)/);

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

const TEXT_TOKENS = [
  '--foreground',
  '--muted-foreground',
  '--subtle-foreground',
  '--positive',
  '--negative',
  '--stale',
];

const failuresBelow = (tokenNames: string[], min: number, surfaces: Map<string, Rgb>, scheme: Scheme): string[] =>
  tokenNames.flatMap((token) => {
    const color = parseColor(colorOf(token, scheme)).rgb;

    return [...surfaces]
      .map(([surface, rgb]) => ({ surface, ratio: contrast(color, rgb) }))
      .filter(({ ratio }) => ratio < min)
      .map(({ surface, ratio }) => `${token} on ${surface}: ${ratio.toFixed(2)}`);
  });

const opaqueGrounds = (scheme: Scheme): Map<string, Rgb> =>
  new Map(['--background', '--card', '--elevated', '--muted'].map((g) => [g, parseColor(colorOf(g, scheme)).rgb]));

describe('text contrast', () => {
  it.each(['light', 'dark'] as const)('keeps every text token at 4.5:1 or more in %s', (scheme) => {
    const grounds = opaqueGrounds(scheme);

    for (const base of ['--background', '--card']) {
      grounds.set(`--soft over ${base}`, over(colorOf('--soft', scheme), grounds.get(base)!));
    }

    expect(failuresBelow(TEXT_TOKENS, 4.5, grounds, scheme)).toEqual([]);
  });

  it.each(['light', 'dark'] as const)('keeps the secondary text distinct from the tertiary one in %s', (scheme) => {
    expect(colorOf('--muted-foreground', scheme)).not.toBe(colorOf('--subtle-foreground', scheme));
  });

  it.each(['light', 'dark'] as const)('keeps --control-border and --ring at 3:1 or more in %s', (scheme) => {
    expect(failuresBelow(['--control-border', '--ring'], 3, opaqueGrounds(scheme), scheme)).toEqual([]);
  });
});

const REMOVED_TOKENS = [
  '--glass-thin',
  '--glass-blur-thin',
  '--glass-shadow-card',
  '--glass-sheen',
  '--glass-rim-1',
  '--glass-rim-2',
  '--glass-rim-3',
  '--glass-rim-4',
  '--glass-edge',
  '--ambient-glow-1',
  '--ambient-glow-2',
  '--ambient-glow-3',
  '--ambient-glow-4',
];

const FLOATING_COLOR_TOKENS = [
  '--rail',
  '--rail-border',
  '--card-border',
  '--ambient-base',
  '--glass-regular',
  '--glass-thick',
  '--glass-border',
  '--glass-light',
  '--glass-fill',
  '--glass-thumb',
  '--glass-field',
];

const phoneGround = (scheme: Scheme): string => {
  const block = /@media \(width < 64rem\) \{\s*:root \{([^}]*)\}/.exec(tokens)![1]!;
  const pair = /--ambient-base:\s*light-dark\((.+)\);/.exec(block)![1]!;
  const [light, dark] = pair.split(/,\s(?=#|rgb)/);

  return (scheme === 'light' ? light : dark)!.trim();
};

const floatingSurfaces = (scheme: Scheme): Map<string, Rgb> => {
  const grounds = new Map<string, Rgb>([
    ['ground', parseColor(colorOf('--ambient-base', scheme)).rgb],
    ['phone ground', parseColor(phoneGround(scheme)).rgb],
  ]);
  const card = parseColor(colorOf('--card', scheme)).rgb;
  const fill = colorOf('--glass-fill', scheme);
  const regular = colorOf('--glass-regular', scheme);
  const surfaces = new Map<string, Rgb>(grounds);

  for (const token of ['--card', '--muted', '--elevated', '--background']) {
    surfaces.set(token, parseColor(colorOf(token, scheme)).rgb);
  }

  for (const [name, rgb] of grounds) {
    surfaces.set(`--soft over ${name}`, over(colorOf('--soft', scheme), rgb));
    surfaces.set(`--glass-fill over ${name}`, over(fill, rgb));
    surfaces.set(`--glass-regular over ${name}`, over(regular, rgb));
    surfaces.set(`--glass-thick over ${name}`, over(colorOf('--glass-thick', scheme), rgb));
  }

  surfaces.set('--glass-fill over --card', over(fill, card));
  surfaces.set('--glass-regular over --card', over(regular, card));

  return surfaces;
};

describe('floating glass contrast', () => {
  it.each(['light', 'dark'] as const)(
    'keeps every text token at 4.5:1 on the ground, the solid surfaces and the materials in %s',
    (scheme) => {
      expect(failuresBelow(TEXT_TOKENS, 4.5, floatingSurfaces(scheme), scheme)).toEqual([]);
    },
  );

  it.each(['light', 'dark'] as const)(
    'keeps --control-border and --ring at 3:1 on the ground, the solid surfaces and the materials in %s',
    (scheme) => {
      const boundaries = new Map([...floatingSurfaces(scheme)].filter(([name]) => !name.startsWith('--soft')));

      expect(failuresBelow(['--control-border', '--ring'], 3, boundaries, scheme)).toEqual([]);
    },
  );

  it('removes the 0.15.0 glass-everywhere tokens', () => {
    const values = parseDeclarations(tokens);

    expect(REMOVED_TOKENS.filter((token) => values.has(token))).toEqual([]);
  });

  it('declares the floating glass tokens', () => {
    for (const token of FLOATING_COLOR_TOKENS) {
      for (const scheme of ['light', 'dark'] as const) {
        expect(colorOf(token, scheme), token).not.toBe('');
      }
    }

    expect(parseColor(phoneGround('dark')).rgb).toEqual([0, 0, 0]);
    expect(tokens).toMatch(/--content-max: 70rem;/);
    expect(tokens).toMatch(/@media \(min-width: 105rem\) \{\s*:root \{\s*--content-max: 82rem;/);
    expect(tokens).toMatch(/--text-hero: 3\.125rem;/);
    expect(tokens).toMatch(/--text-hero--line-height: 1\.05;/);
    expect(tokens).toMatch(/@media \(min-width: 64rem\) \{[^@]*--text-hero: 4\.5rem;/);
    expect(parseDeclarations(tokens).get('--ambient')).toBe('var(--ambient-base)');
  });

  it('pairs the card shadow per scheme like the chevron', () => {
    const values = [...tokens.matchAll(/--card-shadow:\s*([^;]+);/g)].map(([, value]) => value);

    expect(values).toHaveLength(4);
    expect(values[0]).toBe('0 1px 2px rgb(0 0 0 / 0.05), 0 12px 32px -16px rgb(0 0 0 / 0.16)');
    expect(values).toEqual([values[0], 'none', values[0], 'none']);
  });

  it('declares the blur, shadow and float radii', () => {
    const values = parseDeclarations(tokens);

    expect(values.get('--glass-blur-regular')).toBe('24px');
    expect(values.get('--glass-blur-thick')).toBe('40px');
  });

  it('mirrors the radii in theme.css', () => {
    const themeValues = parseDeclarations(theme);
    const tokenValues = parseDeclarations(tokens);

    for (const token of [
      '--radius-control',
      '--radius-container',
      '--radius-float',
      '--radius-dialog',
      '--radius-sheet',
    ]) {
      expect(themeValues.get(token)).toBeDefined();
      expect(themeValues.get(token)).toBe(tokenValues.get(token));
    }

    expect(tokenValues.get('--radius-container')).toBe('1rem');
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
