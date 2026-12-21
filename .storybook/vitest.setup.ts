import { afterEach } from 'vitest';

import { markTestRun } from './test-run';

markTestRun();

const nextFrames = (): Promise<void> =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

afterEach(async () => {
  if (window.scrollX !== 0 || window.scrollY !== 0) {
    window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    await nextFrames();
  }
});
