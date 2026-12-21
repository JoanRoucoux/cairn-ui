import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const uiDir = join(dirname(expect.getState().testPath ?? ''), '..');
const { exports } = JSON.parse(readFileSync(join(uiDir, 'package.json'), 'utf8')) as {
  exports: Record<string, unknown>;
};
const entries = Object.values(exports)
  .filter((target): target is string => typeof target === 'string' && target.endsWith('/index.ts'))
  .map((target) => dirname(target));

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return sources(path);
    }
    return /\.(ts|html)$/.test(entry.name) && !/\.(spec|stories)\.ts$/.test(entry.name) && !/fixtures/.test(entry.name)
      ? [path]
      : [];
  });

const NOT_A_CLASS = /(ui-[a-z-]+-|--ramp-)$/;

describe('Tailwind class literals', () => {
  it('never glue a class token to an interpolation, which the scanner of a consumer build cannot see', () => {
    expect(entries).not.toEqual([]);

    const offenders = entries
      .flatMap((entry) => sources(join(uiDir, entry)))
      .flatMap((file) =>
        readFileSync(file, 'utf8')
          .split('\n')
          .flatMap((line, index) =>
            [...line.matchAll(/[A-Za-z0-9\])%-]\$\{/g)]
              .filter((match) => !NOT_A_CLASS.test(line.slice(0, match.index + 1)))
              .map(() => `${file.slice(uiDir.length + 1)}:${index + 1}: ${line.trim()}`),
          ),
      );

    expect(offenders).toEqual([]);
  });
});
