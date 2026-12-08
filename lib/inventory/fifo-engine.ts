import Decimal from 'decimal.js';
import type { InventoryCostLayer, CostAllocation } from '@/types';
import { D, ZERO } from './quantity';
import { newId } from '../id';

export interface FifoAllocationResult {
  allocations: CostAllocation[];
  totalCost: Decimal;
  consumedQty: Decimal;
  updatedLayers: InventoryCostLayer[];
}

/**
 * FIFO allocation:
 *  1. Sort available layers by acquisitionDate (then id as tie-breaker).
 *  2. Consume needed qty from earliest layers.
 *  3. Return allocations + updated remainingQty per layer.
 *  Throws if insufficient layers — negative stock is not allowed.
 */
export function allocateFifo(
  issueMovementId: string,
  neededQty: Decimal.Value,
  layers: InventoryCostLayer[]
): FifoAllocationResult {
  const needed = D(neededQty);
  if (needed.lte(0)) throw new Error('Issue qty must be positive');

  const eligible = layers
    .filter((l) => D(l.remainingQty).gt(0))
    .sort((a, b) => {
      const da = new Date(a.acquisitionDate).getTime();
      const db = new Date(b.acquisitionDate).getTime();
      if (da !== db) return da - db;
      return a.id.localeCompare(b.id);
    });

  const totalAvailable = eligible.reduce(
    (s, l) => s.add(D(l.remainingQty)),
    ZERO
  );
  if (totalAvailable.lt(needed)) {
    throw new Error(
      `Insufficient FIFO layers: need ${needed.toString()}, have ${totalAvailable.toString()}`
    );
  }

  let remaining = needed;
  const allocations: CostAllocation[] = [];
  const updatedLayers: InventoryCostLayer[] = [];

  for (const layer of eligible) {
    if (remaining.lte(0)) break;

    const layerQty = D(layer.remainingQty);
    const take = Decimal.min(layerQty, remaining);
    const unitCost = D(layer.unitCost);
    const total = take.mul(unitCost);

    allocations.push({
      id: newId('alloc_'),
      workspaceId: layer.workspaceId,
      issueMovementId,
      costLayerId: layer.id,
      qty: take.toString(),
      unitCost: unitCost.toString(),
      totalCost: total.toString(),
    });

    updatedLayers.push({
      ...layer,
      remainingQty: layerQty.sub(take).toString(),
    });

    remaining = remaining.sub(take);
  }

  const totalCost = allocations.reduce(
    (s, a) => s.add(D(a.totalCost)),
    ZERO
  );

  return {
    allocations,
    totalCost,
    consumedQty: needed,
    updatedLayers,
  };
}
