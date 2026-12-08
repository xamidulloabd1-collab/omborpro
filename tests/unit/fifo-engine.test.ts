import { describe, it, expect } from 'vitest';
import { allocateFifo } from '@/lib/inventory/fifo-engine';
import type { InventoryCostLayer } from '@/types';

function layer(
  id: string,
  qty: number,
  unitCost: number,
  date: string
): InventoryCostLayer {
  return {
    id,
    workspaceId: 'w1',
    productId: 'p1',
    warehouseId: 'wh1',
    sourceMovementId: `m_${id}`,
    acquisitionDate: date,
    receiptDate: date,
    originalQty: String(qty),
    remainingQty: String(qty),
    unitCost: String(unitCost),
    currency: 'UZS',
  };
}

describe('FIFO costing engine', () => {
  it('TEST 1 — receive 100@10k + 50@12k, issue 120 = 1,240,000', () => {
    const layers = [
      layer('L1', 100, 10000, '2026-01-01T00:00:00Z'),
      layer('L2', 50, 12000, '2026-01-02T00:00:00Z'),
    ];
    const result = allocateFifo('issue_1', 120, layers);
    expect(result.totalCost.toString()).toBe('1240000');
    const remaining = result.updatedLayers.reduce(
      (s, l) => s + Number(l.remainingQty),
      0
    );
    expect(remaining).toBe(30);
    // remaining valuation = 30 × 12,000 = 360,000
    const val = result.updatedLayers.reduce(
      (s, l) => s + Number(l.remainingQty) * Number(l.unitCost),
      0
    );
    expect(val).toBe(360000);
  });

  it('throws when layers insufficient', () => {
    const layers = [layer('L1', 10, 1000, '2026-01-01T00:00:00Z')];
    expect(() => allocateFifo('issue_2', 20, layers)).toThrow();
  });
});
