import Decimal from 'decimal.js';
import type { StockMovement, StockReservation } from '@/types';
import { D, ZERO } from './quantity';

export interface BalanceKey {
  productId: string;
  variantId?: string;
  warehouseId: string;
}

export interface BalanceSnapshot {
  onHand: Decimal;
  reserved: Decimal;
  available: Decimal;
  inTransit: Decimal;
}

/**
 * Compute stock balance from canonical posted movements + active reservations.
 *  +  OPENING, RECEIPT, TRANSFER_RECEIPT, CUSTOMER_RETURN, ADJUSTMENT_POSITIVE
 *  −  ISSUE, TRANSFER_DISPATCH, SUPPLIER_RETURN, WRITE_OFF, ADJUSTMENT_NEGATIVE
 *  Only status === 'POSTED' counts.
 */
export function computeBalance(
  movements: StockMovement[],
  reservations: StockReservation[],
  key: BalanceKey
): BalanceSnapshot {
  let onHand = ZERO;
  let reserved = ZERO;
  let inTransit = ZERO;

  for (const m of movements) {
    if (m.status !== 'POSTED') continue;
    if (m.productId !== key.productId) continue;
    if ((m.variantId ?? undefined) !== (key.variantId ?? undefined)) continue;
    if (m.warehouseId !== key.warehouseId) continue;

    const qty = D(m.baseQty);
    switch (m.type) {
      case 'OPENING':
      case 'RECEIPT':
      case 'TRANSFER_RECEIPT':
      case 'CUSTOMER_RETURN':
      case 'ADJUSTMENT_POSITIVE':
        onHand = onHand.add(qty);
        break;
      case 'ISSUE':
      case 'SUPPLIER_RETURN':
      case 'WRITE_OFF':
      case 'ADJUSTMENT_NEGATIVE':
        onHand = onHand.sub(qty);
        break;
      case 'TRANSFER_DISPATCH':
        onHand = onHand.sub(qty);
        inTransit = inTransit.add(qty);
        break;
      case 'LOCATION_MOVE':
      case 'REVERSAL':
        // No net change on hand for location move; reversal handled explicitly
        break;
    }
  }

  for (const r of reservations) {
    if (r.status !== 'ACTIVE') continue;
    if (r.productId !== key.productId) continue;
    if ((r.variantId ?? undefined) !== (key.variantId ?? undefined)) continue;
    if (r.warehouseId !== key.warehouseId) continue;
    reserved = reserved.add(D(r.qty));
  }

  const available = onHand.sub(reserved);
  return { onHand, reserved, available, inTransit };
}

/**
 * Compute in-transit for a specific (product, source → dest) pair,
 * i.e. dispatched minus received.
 */
export function computeTransferInTransit(
  movements: StockMovement[],
  productId: string,
  variantId: string | undefined,
  sourceWarehouseId: string
): Decimal {
  let dispatched = ZERO;
  let received = ZERO;

  for (const m of movements) {
    if (m.status !== 'POSTED') continue;
    if (m.productId !== productId) continue;
    if ((m.variantId ?? undefined) !== (variantId ?? undefined)) continue;
    if (m.warehouseId !== sourceWarehouseId) continue;
    if (m.type === 'TRANSFER_DISPATCH') dispatched = dispatched.add(D(m.baseQty));
    if (m.type === 'TRANSFER_RECEIPT') received = received.add(D(m.baseQty));
  }

  return dispatched.sub(received);
}
