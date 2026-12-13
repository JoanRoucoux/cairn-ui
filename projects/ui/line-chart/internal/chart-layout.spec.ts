import { dateCaptionStyle, tooltipClassesFor } from './chart-layout';

describe('dateCaptionStyle', () => {
  it('centres on x, clamped to the box at both edges', () => {
    expect(dateCaptionStyle(100, 40, 200)).toBe('left: 50%; transform: translateX(-50%)');
    expect(dateCaptionStyle(0, 40, 200)).toBe('left: 10%; transform: translateX(-50%)');
    expect(dateCaptionStyle(200, 40, 200)).toBe('left: 90%; transform: translateX(-50%)');
  });

  it('stays centred when the caption is wider than the box', () => {
    expect(dateCaptionStyle(10, 300, 200)).toBe('left: 75%; transform: translateX(-50%)');
  });
});

describe('tooltipClassesFor', () => {
  it('sizes the date mode like compact', () => {
    expect(tooltipClassesFor('date', true)).toBe(tooltipClassesFor('compact', true));
  });
});
