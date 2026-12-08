import Decimal from 'decimal.js';
import { D, ZERO } from './quantity';

export interface WACState {
  qty: Decimal;
  value: Decimal;
}

export interface WACResult {
  unitCost: Decimal;
  issueCost: Decimal;
  remaining: WACState;
}

/**
 * Moving weighted average:
 *  avg = (prevValue + incomingValue) / (prevQty + incomingQty)
 *  issueCost = issueQty × avg
 */
export function weightedAverageCost(st: WACState): Decimal {
  if (st.qty.isZero()) return ZERO;
  return st.value.div(st.qty);
}

export function receiveWAC(
  st: WACState,
  inQty: Decimal.Value,
  inUnitCost: Decimal.Value
): WACState {
  const q = D(inQty);
  const v = q.mul(D(inUnitCost));
  return { qty: st.qty.add(q), value: st.value.add(v) };
}

export function issueWAC(st: WACState, issueQty: Decimal.Value): WACResult {
  const q = D(issueQty);
  if (q.gt(st.qty)) {
    throw new Error(
      `Cannot issue ${q.toString()}: only ${st.qty.toString()} available`
    );
  }
  const avg = weightedAverageCost(st);
  const cost = avg.mul(q);
  return {
    unitCost: avg,
    issueCost: cost,
    remaining: { qty: st.qty.sub(q), value: st.value.sub(cost) },
  };
}
