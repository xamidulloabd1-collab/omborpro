import Decimal from 'decimal.js';
import type { UnitConversion } from '@/types';
import { D } from './quantity';

export function convertQty(
  qty: Decimal.Value,
  fromUnitId: string,
  toUnitId: string,
  conversions: UnitConversion[]
): Decimal {
  if (fromUnitId === toUnitId) return D(qty);

  const direct = conversions.find(
    (c) => c.fromUnitId === fromUnitId && c.toUnitId === toUnitId
  );
  if (direct) return D(qty).mul(direct.factor);

  const inverse = conversions.find(
    (c) => c.fromUnitId === toUnitId && c.toUnitId === fromUnitId
  );
  if (inverse) {
    const f = D(inverse.factor);
    if (f.isZero()) throw new Error('Invalid zero conversion factor');
    return D(qty).div(f);
  }

  throw new Error(`No conversion path from ${fromUnitId} to ${toUnitId}`);
}
