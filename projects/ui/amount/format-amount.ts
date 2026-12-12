const MINUS = '−';
const EM_DASH = '—';
const BULLETS = '••••';

export type AmountFormatOptions = {
  locale: string;
  currency?: string;
  signed?: boolean;
  fractionDigits?: number;
};

export type AmountSplit = { head: string; tail: string };

/**
 * Splits a formatted amount where the decimal separator starts, for a headline figure whose cents and currency
 * are shown smaller. Returns `null` for a missing value or when there is nothing to set apart.
 *
 * @example
 * splitAmount(100885.14, { locale: 'fr-FR', currency: 'EUR' });
 */
export function splitAmount(value: number | null | undefined, options: AmountFormatOptions): AmountSplit | null {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return null;
  }
  const digits = options.fractionDigits ?? 2;
  const format = new Intl.NumberFormat(options.locale, {
    ...(options.currency ? { style: 'currency', currency: options.currency } : {}),
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  const parts = format.formatToParts(Math.abs(value));
  const decimal = parts.findIndex((part) => part.type === 'decimal');
  const lastInteger = parts.map((part) => part.type).lastIndexOf('integer');
  const cut = decimal === -1 ? lastInteger + 1 : decimal;
  const tail = parts
    .slice(cut)
    .map((part) => part.value)
    .join('');
  if (!tail) {
    return null;
  }
  const full = formatAmount(value, options);
  return { head: full.slice(0, full.length - tail.length), tail };
}

/**
 * Formats a number or an amount for the locale, for the eye. A missing value is an em dash, a masked one four
 * bullets: use `speakAmount` or `UiAmountText` for assistive text.
 *
 * @example
 * formatAmount(1204.37, { locale: 'fr-FR', currency: 'EUR' });
 */
export function formatAmount(value: number | null | undefined, options: AmountFormatOptions, masked = false): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return EM_DASH;
  }
  const digits = options.fractionDigits ?? 2;
  const format = new Intl.NumberFormat(options.locale, {
    ...(options.currency ? { style: 'currency', currency: options.currency } : {}),
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  const magnitude = Math.abs(value);
  const parts = format.formatToParts(magnitude);

  if (masked) {
    let replaced = false;
    return parts
      .map((part) => {
        if (['integer', 'group', 'decimal', 'fraction'].includes(part.type)) {
          if (replaced) {
            return '';
          }
          replaced = true;
          return BULLETS;
        }
        return part.value;
      })
      .join('');
  }

  const text = parts.map((part) => part.value).join('');
  const isZero = Number(format.format(magnitude).replace(/[^\d]/g, '')) === 0;
  if (!options.signed || isZero) {
    return value < 0 && !isZero ? `${MINUS}${text}` : text;
  }
  return `${value > 0 ? '+' : MINUS}${text}`;
}
