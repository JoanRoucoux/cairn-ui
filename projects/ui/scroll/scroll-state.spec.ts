import { TestBed } from '@angular/core/testing';

import { type ScrollState, injectScrollState } from './scroll-state';

describe('injectScrollState', () => {
  let frames: FrameRequestCallback[];
  let scrollY: number;

  const scrollTo = (y: number): void => {
    scrollY = y;
    window.dispatchEvent(new Event('scroll'));
    frames.splice(0).forEach((frame) => frame(0));
  };

  const create = (): ScrollState => TestBed.runInInjectionContext(() => injectScrollState());

  beforeEach(() => {
    frames = [];
    scrollY = 0;
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollY);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback));
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('starts at the top, not scrolled, with no direction', () => {
    const state = create();

    expect(state.y()).toBe(0);
    expect(state.scrolled()).toBe(false);
    expect(state.direction()).toBeNull();
    expect(state.atTop()).toBe(true);
  });

  it('reads the current position when it is created', () => {
    scrollY = 120;

    const state = create();

    expect(state.y()).toBe(120);
    expect(state.scrolled()).toBe(true);
    expect(state.atTop()).toBe(false);
  });

  it('is scrolled past 8px and at the top only at 0', () => {
    const state = create();

    scrollTo(8);
    expect(state.scrolled()).toBe(false);
    expect(state.atTop()).toBe(false);

    scrollTo(9);
    expect(state.scrolled()).toBe(true);

    scrollTo(0);
    expect(state.scrolled()).toBe(false);
    expect(state.atTop()).toBe(true);
  });

  it('keeps its direction and position through the bounce past either end of the page', () => {
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(window.innerHeight + 500);
    const state = create();

    scrollTo(480);
    scrollTo(560);
    expect(state.y()).toBe(500);
    scrollTo(520);
    scrollTo(500);
    expect(state.direction()).toBe('down');

    scrollTo(20);
    scrollTo(-60);
    expect(state.y()).toBe(0);
    scrollTo(-20);
    scrollTo(0);
    expect(state.direction()).toBe('up');
  });

  it('reads once per animation frame however many scroll events arrive', () => {
    const state = create();

    scrollY = 50;
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('scroll'));

    expect(frames).toHaveLength(1);
    expect(state.y()).toBe(0);

    frames.splice(0).forEach((frame) => frame(0));

    expect(state.y()).toBe(50);
  });

  it('keeps the direction until 4px have accumulated in the new one', () => {
    const state = create();

    scrollTo(100);
    expect(state.direction()).toBe('down');

    scrollTo(97);
    expect(state.direction()).toBe('down');

    scrollTo(96);
    expect(state.direction()).toBe('down');

    scrollTo(95);
    expect(state.direction()).toBe('up');

    scrollTo(98);
    expect(state.direction()).toBe('up');

    scrollTo(99);
    expect(state.direction()).toBe('up');

    scrollTo(100);
    expect(state.direction()).toBe('down');
  });

  it('measures a reversal from the furthest point reached', () => {
    const state = create();

    scrollTo(100);
    scrollTo(110);
    scrollTo(107);
    expect(state.direction()).toBe('down');

    scrollTo(105);
    expect(state.direction()).toBe('up');
  });

  it('follows an upward scroll and ignores a frame where nothing moved', () => {
    const state = create();

    scrollTo(200);
    scrollTo(190);
    scrollTo(180);
    scrollTo(180);
    expect(state.direction()).toBe('up');

    scrollTo(184);
    expect(state.direction()).toBe('up');

    scrollTo(185);
    expect(state.direction()).toBe('down');
  });

  it('ignores a move of 4px or less from rest', () => {
    const state = create();

    scrollTo(4);
    expect(state.direction()).toBeNull();

    scrollTo(0);
    expect(state.direction()).toBeNull();

    scrollTo(5);
    expect(state.direction()).toBe('down');
  });

  it('stops listening when its context is destroyed', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const state = create();

    TestBed.resetTestingModule();
    scrollTo(300);

    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
    expect(state.y()).toBe(0);
  });

  it('keeps its defaults when there is no window', () => {
    vi.stubGlobal('window', undefined);

    const state = create();

    expect(state.y()).toBe(0);
    expect(state.scrolled()).toBe(false);
    expect(state.direction()).toBeNull();
    expect(state.atTop()).toBe(true);

    vi.unstubAllGlobals();
  });

  it('ignores a frame that fires after destruction', () => {
    const state = create();
    scrollY = 200;
    window.dispatchEvent(new Event('scroll'));

    TestBed.resetTestingModule();
    frames.splice(0).forEach((frame) => frame(0));

    expect(state.y()).toBe(0);
  });
});
