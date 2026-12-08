import Decimal from 'decimal.js';

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP });

export const D = (v: Decimal.Value) => new Decimal(v ?? 0);
export const ZERO = new Decimal(0);

export function safeDiv(a: Decimal.Value, b: Decimal.Value): Decimal {
  const denom = D(b);
  if (denom.isZero()) return ZERO;
  return D(a).div(denom);
}

export function roundToPrecision(v: Decimal.Value, precision: number): Decimal {
  return D(v).toDecimalPlaces(precision, Decimal.ROUND_HALF_UP);
}

export function formatQty(v: Decimal.Value, precision = 3): string {
  return D(v).toDecimalPlaces(precision, Decimal.ROUND_HALF_UP).toFixed();
}

export function formatMoney(v: Decimal.Value, currency = 'UZS'): string {
  const num = D(v).toNumber();
  try {
    return new Intl.NumberFormat('uz-UZ', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${formatQty(v, 2)} ${currency}`;
  }
}

export function isIntegerUnit(isDiscrete: boolean, value: Decimal.Value): boolean {
  return !isDiscrete || D(value).isInteger();
}
