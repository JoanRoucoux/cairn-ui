import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const testPath = expect.getState().testPath ?? '';
const theme = readFileSync(join(dirname(testPath), '..', 'styles', 'theme.css'), 'utf8');

const blockAt = (css: string, open: number): string => {
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
  }
  return '';
};

const utility = (name: string): string => {
  const start = theme.indexOf(`@utility ${name} {`);
  return start < 0 ? '' : blockAt(theme, theme.indexOf('{', start));
};

const conditionBlock = (css: string, condition: string): string => {
  const start = css.indexOf(condition);
  return start < 0 ? '' : blockAt(css, css.indexOf('{', start));
};

const CONDITIONS = [
  '@media (prefers-reduced-transparency: reduce)',
  '@media (prefers-contrast: more)',
  '@media (forced-colors: active)',
  '@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))',
];

describe('theme utilities', () => {
  it('removes the glass-thin utility', () => {
    expect(utility('glass-thin')).toBe('');
  });

  it('paints surface-card from the card tokens and keeps its border in forced colors', () => {
    const body = utility('surface-card');

    expect(body).toContain('background: var(--card)');
    expect(body).toContain('border: 1px solid var(--card-border)');
    expect(body).toContain('box-shadow: var(--card-shadow)');
    expect(conditionBlock(body, '@media (forced-colors: active)')).toContain('border-color: CanvasText');
  });

  it('paints surface-rail from the rail tokens', () => {
    const body = utility('surface-rail');

    expect(body).toContain('background: var(--rail)');
    expect(body).toContain('border-right: 1px solid var(--rail-border)');
  });

  it.each([
    ['glass-regular', 'float'],
    ['glass-thick', 'thick'],
  ])('paints %s as a single fill with a hairline border and no sheen or rim', (name, shadow) => {
    const body = utility(name);

    expect(body).toContain(`background: var(--${name})`);
    expect(body).toContain('border: 1px solid var(--glass-border)');
    expect(body).toContain(`backdrop-filter: blur(var(--glass-blur-${name.slice(6)})) saturate(180%)`);
    expect(body).toContain('inset 0 1px 0 var(--glass-light)');
    expect(body).toContain(`var(--glass-shadow-${shadow})`);
    expect(body).not.toContain('--glass-sheen');
    expect(body).not.toContain('--glass-rim');
    expect(body).not.toContain('--glass-edge');
  });

  it.each(['surface-card', 'surface-rail', 'glass-regular', 'glass-thick', 'glass-fill', 'glass-field', 'bg-ambient'])(
    'declares the %s utility',
    (name) => {
      expect(utility(name)).not.toBe('');
    },
  );

  it.each([
    ['glass-regular', '--background', true],
    ['glass-thick', '--card', true],
    ['glass-fill', '--muted', false],
    ['glass-field', '--card', false],
  ] as const)(
    'falls %s back to %s under reduced transparency, more contrast, forced colors and without backdrop-filter',
    (name, twin, blurs) => {
      const body = utility(name);

      for (const condition of CONDITIONS) {
        const block = conditionBlock(body, condition);
        expect(block, condition).not.toBe('');
        expect(block, condition).toContain(`var(${twin})`);
        expect(block, condition).toContain('border-color: var(--border)');
        if (blurs) {
          expect(block, condition).toContain('backdrop-filter: none');
          expect(block, condition).toContain('-webkit-backdrop-filter: none');
        }
      }
    },
  );

  it('falls bg-ambient back to the background under reduced transparency, more contrast and forced colors', () => {
    const body = utility('bg-ambient');

    for (const condition of CONDITIONS.slice(0, 3)) {
      expect(conditionBlock(body, condition), condition).toContain('background: var(--background)');
    }
  });

  it('pins the bg-ambient layer to the large viewport height so a collapsing toolbar never resizes it', () => {
    const body = utility('bg-ambient');

    expect(body).toContain('position: fixed');
    expect(body).toContain('top: 0');
    expect(body).toContain('left: 0');
    expect(body).toContain('right: 0');
    expect(body).toContain('height: 100lvh');
    expect(body).not.toContain('inset: 0');
  });

  it('never animates or transitions backdrop-filter', () => {
    const transitions = theme.match(/transition[^;]*;/g) ?? [];

    expect(transitions.filter((declaration) => declaration.includes('backdrop-filter'))).toEqual([]);
  });
});
