import { formatAmount, splitAmount } from './format-amount';

const EUR = { locale: 'fr-FR', currency: 'EUR' };
const nbsp = ' ';
const minus = '−';
const euro = '€';
const bullets = '••••';
const groupSeparator = new Intl.NumberFormat('fr-FR').format(1000).charAt(1);

describe('formatAmount', () => {
  it('formats euros the French way', () => {
    expect(formatAmount(144539.35, EUR)).toBe(`144${groupSeparator}539,35${nbsp}${euro}`);
  });

  it('signs a gain and a loss explicitly, with the typographic minus', () => {
    expect(formatAmount(361.4, { ...EUR, signed: true })).toBe(`+361,40${nbsp}${euro}`);
    expect(formatAmount(-240.72, { ...EUR, signed: true })).toBe(`${minus}240,72${nbsp}${euro}`);
  });

  it('never signs zero, not even negative zero', () => {
    expect(formatAmount(0, { ...EUR, signed: true })).toBe(`0,00${nbsp}${euro}`);
    expect(formatAmount(-0, { ...EUR, signed: true })).toBe(`0,00${nbsp}${euro}`);
  });

  it('formats a plain number without a currency', () => {
    expect(formatAmount(1354, { locale: 'fr-FR', fractionDigits: 0 })).toBe(`1${groupSeparator}354`);
  });

  it('signs a negative value even when not in signed mode', () => {
    expect(formatAmount(-1354, { locale: 'fr-FR', fractionDigits: 0 })).toBe(`${minus}1${groupSeparator}354`);
  });

  it('renders a missing value as an em dash', () => {
    expect(formatAmount(null, EUR)).toBe('—');
    expect(formatAmount(undefined, EUR)).toBe('—');
  });

  it('masks the figure and keeps the currency', () => {
    expect(formatAmount(144539.35, EUR, true)).toBe(`${bullets}${nbsp}${euro}`);
    expect(formatAmount(1354, { locale: 'fr-FR' }, true)).toBe(bullets);
  });

  it('follows the locale', () => {
    expect(formatAmount(1234.5, { locale: 'en-US', currency: 'EUR' })).toBe(`${euro}1,234.50`);
  });
});

describe('splitAmount', () => {
  it('cuts at the decimal separator and keeps the currency in the tail', () => {
    expect(splitAmount(100885.14, EUR)).toEqual({ head: `100${groupSeparator}885`, tail: `,14${nbsp}${euro}` });
  });

  it('keeps a leading currency in the head', () => {
    expect(splitAmount(100885.14, { locale: 'en-US', currency: 'USD' })).toEqual({ head: '$100,885', tail: '.14' });
  });

  it('returns null for a missing value or nothing to set apart', () => {
    expect(splitAmount(null, EUR)).toBeNull();
    expect(splitAmount(1204, { locale: 'en-US', currency: 'USD', fractionDigits: 0 })).toBeNull();
  });
});
