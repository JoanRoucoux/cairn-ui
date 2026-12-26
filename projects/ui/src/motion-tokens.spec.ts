import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const testPath = expect.getState().testPath ?? '';
const stylesDir = join(dirname(testPath), '..', 'styles');
const tokens = readFileSync(join(stylesDir, 'tokens.css'), 'utf8');
const theme = readFileSync(join(stylesDir, 'theme.css'), 'utf8');

const CURVE = 'cubic-bezier(0.2, 0.1, 0.25, 1)';

describe('move motion tokens', () => {
  const [full, reduced] = tokens.split('prefers-reduced-motion') as [string, string];

  it('declares the move curve, for the tokens and for the ease-move utility', () => {
    expect(full).toContain(`--ease-move: ${CURVE};`);
    expect(theme).toContain(`--ease-move: ${CURVE};`);
  });

  it('declares the move duration, shortened under reduced motion', () => {
    expect(full).toContain('--duration-move: 320ms;');
    expect(full).toContain('--duration-sheet: 480ms;');
    expect(reduced).toContain('--duration-move: 150ms;');
    expect(reduced).toContain('--duration-sheet: 150ms;');
  });
});
