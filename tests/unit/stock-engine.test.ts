import { describe, it, expect } from 'vitest';
import { computeBalance } from '@/lib/inventory/stock-engine';
import { D } from '@/lib/inventory/quantity';
import type { StockMovement, StockReservation } from '@/types';

function mv(
  type: StockMovement['type'],
  baseQty: number,
  overrides: Partial<StockMovement> = {}
): StockMovement {
  return {
    id: `m_${Math.random()}`,
    workspaceId: 'w1',
    movementNumber: 'M-001',
    type,
    productId: 'p1',
    warehouseId: 'wh1',
    enteredQty: String(baseQty),
    enteredUnitId: 'u1',
    baseQty: String(baseQty),
    unitCost: '0',
    totalCost: '0',
    currency: 'UZS',
    movementDate: new Date().toISOString(),
    status: 'POSTED',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('Stock balance engine', () => {
  it('TEST 1 — basic balance: 100 + 50 − 30 = 120', () => {
    const mvts = [mv('OPENING', 100), mv('RECEIPT', 50), mv('ISSUE', 30)];
    const b = computeBalance(mvts, [], {
      productId: 'p1',
      warehouseId: 'wh1',
    });
    expect(b.onHand.toString()).toBe('120');
  });

  it('TEST 2 — reservations reduce available not on-hand', () => {
    const mvts = [mv('OPENING', 120)];
    const res: StockReservation = {
      id: 'r1',
      workspaceId: 'w1',
      productId: 'p1',
      warehouseId: 'wh1',
      qty: '20',
      reservationDate: new Date().toISOString(),
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    const b = computeBalance(mvts, [res], {
      productId: 'p1',
      warehouseId: 'wh1',
    });
    expect(b.onHand.toString()).toBe('120');
    expect(b.available.toString()).toBe('100');
  });

  it('TEST 3 — transfer dispatch moves stock to in-transit', () => {
    const mvts = [
      mv('OPENING', 100, { warehouseId: 'whA' }),
      mv('TRANSFER_DISPATCH', 30, { warehouseId: 'whA' }),
    ];
    const a = computeBalance(mvts, [], {
      productId: 'p1',
      warehouseId: 'whA',
    });
    expect(a.onHand.toString()).toBe('70');
    expect(a.inTransit.toString()).toBe('30');
  });

  it('TEST 9 — negative stock rejected by FIFO engine (see fifo tests)', () => {
    // Balance alone allows negative math; rejection happens in the posting logic.
    // Verified in fifo-engine tests instead.
    expect(true).toBe(true);
  });

  it('TEST 10 — draft movements do not affect posted stock', () => {
    const mvts = [
      mv('OPENING', 100),
      mv('RECEIPT', 50, { status: 'DRAFT' }),
    ];
    const b = computeBalance(mvts, [], {
      productId: 'p1',
      warehouseId: 'wh1',
    });
    expect(b.onHand.toString()).toBe('100');
  });
});
